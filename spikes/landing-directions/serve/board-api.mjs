// Board state API for the preview server: GET/POST /api/board.
// State lives outside the repository in <stateDir>/board.json (written atomically: temp file,
// then rename) with one line per change appended to <stateDir>/board-events.jsonl.
// The shape is BoardState in src/lib/board/types.ts; the op rules mirror src/lib/board/ops.ts.
import fs from 'node:fs';
import path from 'node:path';

const MAX_BODY = 64 * 1024;
const MAX_TEXT = 4000;
const MAX_REPLY = 8000;
const MAX_REASONS = 8;
const MAX_REASON = 40;
const MAX_TARGETS = 64;

const BUCKETS = ['landing', 'element', 'drop', 'undecided'];
const STATUSES = ['open', 'doing', 'done'];
const VERDICTS = ['yes', 'no', 'edit'];
// "<study>" or "<study>:<n>"
const ITEM_ID = /^[a-z0-9][a-z0-9-]{0,63}(:\d{1,3})?$/;
// A moment of a study, for request targets only: "<slug>@<pos>" (phone-width page: "@m<pos>").
const PIN_ID = /^[a-z0-9][a-z0-9-]{0,63}@m?\d{1,3}(\.\d{1,2})?$/;
const REQUEST_ID = /^r\d{1,9}$/;
const TASTE_ID = /^(t\d{1,3}|own-\d{1,4})$/;
// The time format of entries: Date.prototype.toISOString(). Such strings compare as text.
const ISO_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;

const empty = () => ({ v: 1, rev: 0, items: {}, requests: [], taste: {} });

class BadRequest extends Error {
	constructor(message, status = 400) {
		super(message);
		this.status = status;
	}
}
const fail = (msg) => {
	throw new BadRequest(msg);
};

const isObj = (x) => typeof x === 'object' && x !== null && !Array.isArray(x);
const onlyKeys = (o, keys, where) => {
	if (!isObj(o)) fail(`${where} must be an object`);
	for (const k of Object.keys(o)) if (!keys.includes(k)) fail(`unknown field ${where}.${k}`);
};
const str = (x, max, where) => {
	if (typeof x !== 'string') fail(`${where} must be a string`);
	if (x.length > max) fail(`${where} is longer than ${max} characters`);
	return x;
};
const id = (x, re, where) => {
	if (typeof x !== 'string' || !re.test(x)) fail(`bad ${where}`);
	return x;
};

// ---- a state on file that may be changed and written back (the page's rule: ops.ts, wholeState) ----
const isStr = (x) => typeof x === 'string';
const strings = (x) => Array.isArray(x) && x.every(isStr);
/** A list of strings in which none comes twice (request targets: the pages key their chips by them). */
const distinct = (x) => strings(x) && new Set(x).size === x.length;
/** A known field is either absent or of its kind; unknown keys are left alone. */
const opt = (o, k, ok) => o[k] === undefined || ok(o[k]);
const wholeItem = (x) =>
	isObj(x) &&
	opt(x, 'bucket', (v) => BUCKETS.includes(v)) &&
	opt(x, 'like', (v) => v === -1 || v === 0 || v === 1) &&
	opt(x, 'reasons', strings) &&
	opt(x, 'note', isStr) &&
	opt(x, 't', isStr) &&
	opt(x, 'bt', isStr);
const wholeRequest = (x) =>
	isObj(x) &&
	isStr(x.id) &&
	REQUEST_ID.test(x.id) &&
	isStr(x.t) &&
	distinct(x.targets) &&
	isStr(x.text) &&
	STATUSES.includes(x.status) &&
	opt(x, 'reply', isStr);
const wholeTaste = (x) =>
	isObj(x) && opt(x, 'verdict', (v) => VERDICTS.includes(v)) && opt(x, 'text', isStr) && opt(x, 't', isStr);
function whole(s) {
	if (!isObj(s) || s.v !== 1 || !Number.isSafeInteger(s.rev) || s.rev < 0) return false;
	const all = (v, ok) => v === undefined || (isObj(v) && Object.values(v).every(ok));
	if (!all(s.items, wholeItem) || !all(s.taste, wholeTaste)) return false;
	if (s.requests !== undefined) {
		if (!Array.isArray(s.requests) || !s.requests.every(wholeRequest)) return false;
		if (new Set(s.requests.map((r) => r.id)).size !== s.requests.length) return false;
	}
	return true;
}

/** The fields of an entry a client may set. `clear` allows bucket: null. */
function itemFields(p, where, clear) {
	onlyKeys(p, ['bucket', 'like', 'reasons', 'note'], where);
	if ('bucket' in p && !(clear && p.bucket === null) && !BUCKETS.includes(p.bucket)) fail(`bad ${where}.bucket`);
	if ('like' in p && ![-1, 0, 1].includes(p.like)) fail(`bad ${where}.like`);
	if ('reasons' in p) {
		if (!Array.isArray(p.reasons) || p.reasons.length > MAX_REASONS) fail(`bad ${where}.reasons`);
		p.reasons.forEach((r, i) => str(r, MAX_REASON, `${where}.reasons[${i}]`));
	}
	if ('note' in p) str(p.note, MAX_TEXT, `${where}.note`);
}

/** Validate a POST body and return the op, or throw BadRequest. */
export function validate(body) {
	if (!isObj(body)) fail('body must be a JSON object');
	switch (body.op) {
		case 'item': {
			onlyKeys(body, ['op', 'id', 'patch', 'seed'], 'body');
			id(body.id, ITEM_ID, 'id');
			// null clears the element's own bucket (it then follows its study again).
			itemFields(body.patch, 'patch', true);
			// A verdict the owner gave in conversation (the page's seed for this entry) and when:
			// `apply` saves it along when the entry on file is older than it.
			if ('seed' in body) {
				onlyKeys(body.seed, ['t', 'fields'], 'seed');
				if (typeof body.seed.t !== 'string' || !ISO_TIME.test(body.seed.t)) fail('bad seed.t');
				itemFields(body.seed.fields, 'seed.fields', false);
			}
			return body;
		}
		case 'request.add': {
			onlyKeys(body, ['op', 'targets', 'text'], 'body');
			if (!Array.isArray(body.targets) || body.targets.length > MAX_TARGETS) fail('bad targets');
			body.targets.forEach((t) => {
				if (typeof t !== 'string' || !(ITEM_ID.test(t) || PIN_ID.test(t))) fail('bad target');
			});
			if (new Set(body.targets).size !== body.targets.length) fail('a target is named twice');
			str(body.text, MAX_TEXT, 'text');
			if (body.targets.length === 0 && body.text.trim() === '') fail('empty request');
			return body;
		}
		case 'request.set': {
			onlyKeys(body, ['op', 'id', 'patch'], 'body');
			id(body.id, REQUEST_ID, 'id');
			const p = body.patch;
			onlyKeys(p, ['status', 'reply', 'text'], 'patch');
			if ('status' in p && !STATUSES.includes(p.status)) fail('bad patch.status');
			if ('reply' in p) str(p.reply, MAX_REPLY, 'patch.reply');
			if ('text' in p) str(p.text, MAX_TEXT, 'patch.text');
			return body;
		}
		case 'request.remove': {
			onlyKeys(body, ['op', 'id'], 'body');
			id(body.id, REQUEST_ID, 'id');
			return body;
		}
		case 'taste': {
			onlyKeys(body, ['op', 'id', 'patch'], 'body');
			id(body.id, TASTE_ID, 'id');
			const p = body.patch;
			onlyKeys(p, ['verdict', 'text'], 'patch');
			if ('verdict' in p && !VERDICTS.includes(p.verdict)) fail('bad patch.verdict');
			if ('text' in p) str(p.text, MAX_TEXT, 'patch.text');
			return body;
		}
		case 'taste.add': {
			onlyKeys(body, ['op', 'text'], 'body');
			str(body.text, MAX_TEXT, 'text');
			if (body.text.trim() === '') fail('empty text');
			return body;
		}
		default:
			fail('unknown op');
	}
}

// Verdicts the owner gave in conversation, with their time: the page's timed seed. The server
// applies them itself, so a change from a page that does not send them (a tab left open from
// before they existed) is saved under them too. The file is read on every change (no restart when
// it changes); when it cannot be read or is not whole, what was read before is used. The file
// carries `rev`, which goes up with every change to it. A file whose `rev` is not lower than the
// one held is taken whole — a corrected time or a withdrawn verdict takes effect; a file with a
// lower `rev` (an older checkout passing through the working tree) is left unread. Until the file
// has been read once, entries are not changed at all: saving one without its verdict would stamp
// its old fields as the newest, and no later read could undo that.
const SEED_FILE = process.env.BETLAB_BOARD_SEED || new URL('../src/lib/board/seed-timed.json', import.meta.url);
let lastSeed = null;
function timedSeed() {
	try {
		const o = JSON.parse(fs.readFileSync(SEED_FILE, 'utf8'));
		if (!isObj(o) || !Number.isInteger(o.rev) || !isObj(o.verdicts)) throw new Error('not a verdict file');
		const out = {};
		for (const [id, v] of Object.entries(o.verdicts)) {
			if (!ITEM_ID.test(id) || !wholeItem(v) || !isStr(v.t) || !ISO_TIME.test(v.t)) throw new Error(`bad entry ${id}`);
			const { t, ...fields } = v;
			out[id] = { t, fields };
		}
		if (!lastSeed || o.rev >= lastSeed.rev) lastSeed = { rev: o.rev, verdicts: out };
	} catch (e) {
		console.error(`board api: the verdict file could not be read (${e?.message ?? e}); ${lastSeed ? 'using the last copy read' : 'entries are not changed until it can'}`);
	}
	return lastSeed?.verdicts ?? null;
}

/** Apply a validated op to a state, in place. Returns extra fields for the event line. */
function apply(s, op, now, seeds = {}) {
	const rev = s.rev + 1;
	switch (op.op) {
		case 'item': {
			// Saving stamps the whole entry with `now`. If the entry on file is older than a verdict
			// the owner gave in conversation, that verdict's fields are saved along — otherwise the
			// entry's old fields (a bucket pressed before the verdict) would count as the newest once a
			// like or a note is edited. Decided here, against the entry as it is on file now, so a
			// tab that has not caught up cannot write the seed over a later choice from another tab.
			// The verdict is the server's own (the timed seed on file) or the one the page sent,
			// whichever is later; a page that sends none is covered by the server's.
			const cur = s.items[op.id];
			const mine = seeds[op.id];
			// (The server's own verdict for an entry is the one that counts; what a page sends is used
			// only for an entry the server has none for — a page built earlier may carry another time.)
			const seed = mine ?? op.seed;
			// The verdict is weighed against the entry's bucket alone: `bt`, the time the bucket was
			// chosen on the board (entries saved before `bt` existed have only `t`). A like or a note
			// since the verdict does not make the old bucket the later word; a bucket chosen after it
			// does. An entry saved for the first time starts from the verdict as well, so a page that
			// does not know the verdict reads it from the entry. (The page's rule: merge.ts.)
			// An entry with no bucket (only a like or a note) has no bucket time. The verdict's note
			// never replaces a note the owner wrote on the board.
			const chosen = cur ? (cur.bt ?? (cur.bucket === undefined ? '' : (cur.t ?? ''))) : '';
			let from = cur;
			if (seed && (!cur || seed.t > chosen)) {
				from = { ...cur, ...seed.fields, bt: seed.t };
				if (cur?.note !== undefined) from.note = cur.note;
			} else if (cur && cur.bucket !== undefined && cur.bt === undefined && cur.t) {
				// saved before `bt` existed: its `t` so far is the time its bucket is known by — kept
				// as `bt` before this change moves `t` (a like must not make an old bucket look new)
				from = { ...cur, bt: cur.t };
			}
			s.items[op.id] = { ...from, ...op.patch, t: now };
			if (op.patch.bucket === null) delete s.items[op.id].bucket;
			if ('bucket' in op.patch) s.items[op.id].bt = now;
			break;
		}
		case 'request.add': {
			const req = { id: `r${rev}`, t: now, targets: op.targets, text: op.text, status: 'open' };
			s.requests.push(req);
			s.rev = rev;
			return { newId: req.id };
		}
		case 'request.set': {
			const r = s.requests.find((x) => x.id === op.id);
			if (!r) throw new BadRequest('no such request', 404);
			Object.assign(r, op.patch);
			break;
		}
		case 'request.remove': {
			const i = s.requests.findIndex((x) => x.id === op.id);
			if (i < 0) throw new BadRequest('no such request', 404);
			s.requests.splice(i, 1);
			break;
		}
		case 'taste':
			if (op.id.startsWith('own-') && !s.taste[op.id]) throw new BadRequest('no such statement', 404);
			s.taste[op.id] = { ...s.taste[op.id], ...op.patch, t: now };
			break;
		case 'taste.add': {
			const n = Object.keys(s.taste)
				.filter((k) => k.startsWith('own-'))
				.reduce((m, k) => Math.max(m, Number(k.slice(4)) || 0), 0);
			const newId = `own-${n + 1}`;
			s.taste[newId] = { text: op.text, t: now };
			s.rev = rev;
			return { newId };
		}
	}
	s.rev = rev;
	return {};
}

export function createBoardApi(stateDir) {
	const dir = path.resolve(stateDir);
	const file = path.join(dir, 'board.json');
	const events = path.join(dir, 'board-events.jsonl');
	fs.mkdirSync(dir, { recursive: true });
	timedSeed(); // read once now, so a later failed read has a copy to fall back on

	const read = () => {
		let raw;
		try {
			raw = fs.readFileSync(file, 'utf8');
		} catch (e) {
			if (e.code === 'ENOENT') return empty();
			throw e;
		}
		// A file that does not parse is left untouched for a person to look at; the API refuses
		// to write over it.
		const s = JSON.parse(raw);
		// The same goes for a file damaged in part (requests that are not a list, an entry or a
		// request whose fields are not of their kind, …): writing would lose or harden the damage.
		if (!whole(s)) throw new Error('board.json has an unknown shape');
		return { ...empty(), ...s };
	};
	const write = (s) => {
		const tmp = `${file}.tmp-${process.pid}`;
		fs.writeFileSync(tmp, JSON.stringify(s, null, '\t') + '\n');
		fs.renameSync(tmp, file);
	};

	// Every request runs after the previous one finished, so two POSTs never interleave a
	// read-modify-write.
	let queue = Promise.resolve();
	const serial = (fn) => {
		const run = queue.then(fn, fn);
		queue = run.catch(() => {});
		return run;
	};

	const send = (res, status, obj) => {
		res.writeHead(status, {
			'content-type': 'application/json; charset=utf-8',
			'cache-control': 'no-store'
		});
		res.end(JSON.stringify(obj));
	};

	const readBody = (req) =>
		new Promise((resolve, reject) => {
			let size = 0;
			const chunks = [];
			let over = false;
			req.on('data', (c) => {
				size += c.length;
				if (size > MAX_BODY) {
					over = true;
					return;
				}
				chunks.push(c);
			});
			req.on('end', () =>
				over ? reject(new BadRequest(`body is larger than ${MAX_BODY} bytes`)) : resolve(Buffer.concat(chunks))
			);
			req.on('error', reject);
		});

	/** Handle /api/board. Resolves to the HTTP status written. */
	return async function handle(req, res, from) {
		try {
			if (req.method === 'GET' || req.method === 'HEAD') {
				const s = await serial(read);
				send(res, 200, s);
				return 200;
			}
			if (req.method !== 'POST') {
				res.writeHead(405, { allow: 'GET, POST' }).end();
				return 405;
			}
			// Requiring a JSON content type makes a cross-site form or fetch need a CORS preflight,
			// which this server never grants.
			if (!/^application\/json\b/i.test(req.headers['content-type'] ?? '')) {
				throw new BadRequest('content-type must be application/json');
			}
			const buf = await readBody(req);
			let body;
			try {
				body = JSON.parse(buf.toString('utf8'));
			} catch {
				throw new BadRequest('body is not JSON');
			}
			const op = validate(body);
			const s = await serial(() => {
				const s = read();
				const now = new Date().toISOString();
				const seeds = timedSeed();
				if (op.op === 'item' && !seeds) throw new BadRequest('the verdict file cannot be read: entries are not changed until it can', 503);
				const extra = apply(s, op, now, seeds ?? {});
				write(s);
				// The change is saved once the state file is written. A history line that cannot be
				// appended must not turn that into an error: the page would send the change again.
				try {
					fs.appendFileSync(events, JSON.stringify({ t: now, from, ...op, ...extra, rev: s.rev }) + '\n');
				} catch (e) {
					console.error('board api: change saved, but the history line was not written:', e?.message ?? e);
				}
				return s;
			});
			send(res, 200, s);
			return 200;
		} catch (e) {
			if (e instanceof BadRequest) {
				send(res, e.status, { error: e.message });
				return e.status;
			}
			console.error('board api:', e);
			send(res, 500, { error: 'server error' });
			return 500;
		}
	};
}
