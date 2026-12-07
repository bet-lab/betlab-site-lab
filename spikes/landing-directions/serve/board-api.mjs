// Board state API for the preview server: GET/POST /<kind>/<project>/api/board, one state per
// project. State lives outside the repository in <stateDir>/<kind>/<project>/board.json (written
// atomically: temp file, then rename) with one line per change appended to board-events.jsonl
// beside it. Two servers may share a state folder (one per checkout): every change is read, applied
// and written under a lock file, so neither writes over the other's change.
// The shape is BoardState in src/lib/board/types.ts; the op rules mirror src/lib/board/ops.ts.
//
// Before projects there was one board, betlab's, in <stateDir>/board.json. The first start of this
// version copies it (and its history) to <stateDir>/backup/before-projects-<time>/, puts it in
// <stateDir>/sites/betlab/, and leaves in the old place a file an older server cannot read as a
// board — so a server not yet restarted on this version refuses to save (its page says so) instead
// of starting a second betlab board there. A move cut short is finished on the next start. An older
// server must be stopped before this version starts on the same folder: a save it has already begun
// would land in the old place.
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

const empty = () => ({ v: 1, rev: 0, items: {}, requests: [], taste: {} });
const KEY = /^[a-z0-9][a-z0-9-]{0,63}\/[a-z0-9][a-z0-9-]{0,63}$/;
const LEGACY_KEY = 'sites/betlab';

/** Wait without giving up the thread (the read-change-write below is synchronous). */
const pause = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);

/** Whether a process with this id is running on this machine (another user's counts as running). */
function alive(pid) {
	try {
		process.kill(pid, 0);
		return true;
	} catch (e) {
		return e.code === 'EPERM';
	}
}

const readOwner = (lock) => {
	try {
		return JSON.parse(fs.readFileSync(path.join(lock, 'owner'), 'utf8'));
	} catch {
		return undefined;
	}
};

/**
 * Run fn while holding <dir>/.lock (a directory: making one is atomic; the owner file inside names
 * the process). Another running process's lock is waited for, never taken. A lock whose process has
 * ended is taken over: it is renamed away first and checked to be the one judged dead, so two
 * processes taking over the same lock cannot remove a fresh one. A lock without an owner file (its
 * process ended between making it and naming itself) is taken over once older than STALE_MS.
 */
const STALE_MS = 15000;
function locked(dir, fn) {
	const lock = path.join(dir, '.lock');
	const token = `${process.pid}-${Date.now()}-${Math.random().toString(36).slice(2)}`;
	const until = Date.now() + 5000;
	for (;;) {
		try {
			fs.mkdirSync(lock);
			fs.writeFileSync(path.join(lock, 'owner'), JSON.stringify({ pid: process.pid, token }));
			break;
		} catch (e) {
			if (e.code !== 'EEXIST') throw e;
			const owner = readOwner(lock);
			let dead = owner ? !alive(owner.pid) : false;
			if (!owner) {
				try {
					dead = Date.now() - fs.statSync(lock).mtimeMs > STALE_MS;
				} catch {
					continue; // released meanwhile
				}
			}
			if (dead) {
				const grave = `${lock}.dead-${token}`;
				try {
					fs.renameSync(lock, grave);
				} catch {
					continue; // someone else took it over or it was released
				}
				const moved = readOwner(grave);
				if (moved?.token === owner?.token) fs.rmSync(grave, { recursive: true, force: true });
				else {
					// Renamed a lock made after the dead one was judged: give it back.
					try {
						fs.renameSync(grave, lock);
					} catch {
						fs.rmSync(grave, { recursive: true, force: true });
					}
				}
				continue;
			}
			if (Date.now() > until) throw new Error(`board state is locked (${lock})`);
			pause(20);
		}
	}
	try {
		return fn();
	} finally {
		if (readOwner(lock)?.token === token) fs.rmSync(lock, { recursive: true, force: true });
	}
}

/** The newest backup made by an earlier move whose board.json has exactly these bytes. */
function backupWith(base, raw) {
	const dir = path.join(base, 'backup');
	let names = [];
	try {
		names = fs.readdirSync(dir).filter((n) => n.startsWith('before-projects-')).sort().reverse();
	} catch {
		return undefined;
	}
	for (const n of names) {
		try {
			if (fs.readFileSync(path.join(dir, n, 'board.json'), 'utf8') === raw) return path.join(dir, n);
		} catch {
			/* not a finished backup */
		}
	}
	return undefined;
}

/** The one-time move of the board from before projects (see the top of this file). */
function migrateLegacy(base) {
	const legacy = path.join(base, 'board.json');
	const target = path.join(base, ...LEGACY_KEY.split('/'));
	const events = path.join(base, 'board-events.jsonl');
	const targetEvents = path.join(target, 'board-events.jsonl');
	/** Put the mark in the old place (atomically), so an older server refuses to save there. */
	const mark = (backup) => {
		const tmp = `${legacy}.tmp-${process.pid}`;
		fs.writeFileSync(tmp, JSON.stringify({ moved: `${LEGACY_KEY}/board.json`, backup }, null, '\t') + '\n');
		fs.renameSync(tmp, legacy);
	};
	/** The old history goes after the board, unless the new place already has one. */
	const moveEvents = () => {
		if (!fs.existsSync(events)) return;
		if (fs.existsSync(targetEvents)) {
			console.error(`board api: ${events} left as it is (${targetEvents} exists)`);
			return;
		}
		fs.renameSync(events, targetEvents);
	};
	fs.mkdirSync(base, { recursive: true });
	locked(base, () => {
		let raw;
		try {
			raw = fs.readFileSync(legacy, 'utf8');
		} catch (e) {
			if (e.code !== 'ENOENT') throw e;
			// No board from before projects: mark the place anyway, so an older server started on
			// this folder cannot begin a betlab board there that this version would never read.
			mark(null);
			return;
		}
		let parsed;
		try {
			parsed = JSON.parse(raw);
		} catch {
			parsed = undefined;
		}
		if (parsed && parsed.moved) return; // already moved
		if (fs.existsSync(path.join(target, 'board.json'))) {
			// A move cut short after the board went in but before the mark: the old file is still
			// exactly the backup, so nothing was saved there since. Finish the move.
			const backup = backupWith(base, raw);
			if (backup) {
				moveEvents();
				mark(path.relative(base, backup));
				console.log(`board api: finished moving ${legacy} to ${target}/ (copy in ${backup})`);
				return;
			}
			console.error(`board api: ${legacy} and ${target}/board.json both exist and the first differs from every backup; the second is used, the first left as it is`);
			return;
		}
		const stamp = new Date().toISOString().replace(/[:.]/g, '-');
		const backup = path.join(base, 'backup', `before-projects-${stamp}`);
		fs.mkdirSync(backup, { recursive: true });
		if (fs.existsSync(events)) fs.copyFileSync(events, path.join(backup, 'board-events.jsonl'), fs.constants.COPYFILE_EXCL);
		// The board's copy goes last: a backup holding board.json is a finished one (see backupWith).
		fs.copyFileSync(legacy, path.join(backup, 'board.json'), fs.constants.COPYFILE_EXCL);
		fs.mkdirSync(target, { recursive: true });
		// The board goes in whole (copied, then put in place by rename), then the history; only then
		// is the old place marked.
		const tmp = path.join(target, `board.json.tmp-${process.pid}`);
		fs.copyFileSync(legacy, tmp);
		fs.renameSync(tmp, path.join(target, 'board.json'));
		moveEvents();
		mark(path.relative(base, backup));
		console.log(`board api: moved ${legacy} to ${target}/ (copy in ${backup})`);
	});
}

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

/** The fields of an entry a client may set. bucket: null clears the bucket. */
function itemFields(p, where) {
	onlyKeys(p, ['bucket', 'like', 'reasons', 'note'], where);
	if ('bucket' in p && p.bucket !== null && !BUCKETS.includes(p.bucket)) fail(`bad ${where}.bucket`);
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
			itemFields(body.patch, 'patch');
			// `seed`: pages built while verdicts were still saved along with a change send it. It is
			// accepted, so those pages keep working, and not used.
			delete body.seed;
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

/** Apply a validated op to a state, in place. Returns extra fields for the event line. */
function apply(s, op, now) {
	const rev = s.rev + 1;
	switch (op.op) {
		case 'item': {
			// The saved entry holds only what the owner did on the board. A verdict given in
			// conversation is never written into it: the page lays it over the entry when it shows it
			// (src/lib/board/merge.ts), so a verdict that is corrected or withdrawn leaves nothing
			// here to undo.
			// `bt` is the time the bucket was chosen on the board; `t` the time of the last change of
			// any kind. An entry saved before `bt` existed gets one now, before `t` moves: its `t` so
			// far is the best that is known of when its bucket was chosen (an entry without even
			// that: before any verdict). Otherwise a like or a note would make an old bucket look
			// newly chosen. (The page's rule: `kept` in merge.ts.)
			const cur = s.items[op.id];
			const from = cur && cur.bucket !== undefined && cur.bt === undefined ? { ...cur, bt: cur.t ?? '' } : cur;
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
	const base = path.resolve(stateDir);
	fs.mkdirSync(base, { recursive: true });
	migrateLegacy(base);

	/** One project's state: its folder, read and write. */
	const stores = new Map();
	const storeOf = (key) => {
		if (!KEY.test(key)) throw new Error(`bad board key ${key}`);
		if (!stores.has(key)) stores.set(key, makeStore(path.join(base, ...key.split('/'))));
		return stores.get(key);
	};

	// Every request runs after the previous one finished, so two POSTs never interleave a
	// read-modify-write in this process (the lock does the same between processes).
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

	/** Handle one project's board API. Resolves to the HTTP status written. */
	return async function handle(req, res, from, key = LEGACY_KEY) {
		try {
			const store = storeOf(key);
			if (req.method === 'GET' || req.method === 'HEAD') {
				const s = await serial(store.read);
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
			const s = await serial(() => store.change(op, from));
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

function makeStore(dir) {
	const file = path.join(dir, 'board.json');
	const events = path.join(dir, 'board-events.jsonl');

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

	/** Read, apply and write one change under the lock (another server may share the folder). */
	const change = (op, from) => {
		fs.mkdirSync(dir, { recursive: true });
		return locked(dir, () => {
			const s = read();
			const now = new Date().toISOString();
			const extra = apply(s, op, now);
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
	};

	return { read, change };
}
