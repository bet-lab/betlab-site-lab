// Board state API for the preview server: GET/POST /<kind>/<project>/api/board, one state per
// project, kept outside the repository in <stateDir>/<kind>/<project>/:
//   revs/<n>.json       every saved revision; the board is the one with the highest n
//   board-events.jsonl  one line per change
//   board.json          a mark saying the board is in revs/ (in a folder from before revisions, the board)
// A change reads the newest revision n, applies itself and makes revision n+1. A revision is
// written whole under a temporary name and linked into place, and a link fails when the name is
// taken, so each revision is made once, from the one before it. Two servers may share a state
// folder (one per checkout): when the other made n+1 first, the change is applied again on top of
// that, so neither writes over a change the other has saved, and there is no lock to lose.
// Revisions are never deleted, and must not be: a freed name could be made again from an old
// revision, and a folder whose board.json is a mark but whose revs/ holds none is refused rather
// than read as an empty board. No change is saved while board.json holds no mark (save for an older
// server writing at the same moment, below), so an older server never finds a saved change it could
// start over. In a folder from before revisions, the first read makes board.json the first revision
// (the same board, not a change) and then puts the mark in its place (a board.json byte for byte
// equal to revs/<its rev> is that first revision whose mark is not in yet: a server stopped between
// the two, or a folder it could not write). A new board's first save puts in a mark of its own
// (began: empty) before its first revision; with no revision and no line in the history it reads as
// an empty board (that save stopped in between), and otherwise like the mark. A change built on an
// empty board goes in only under that first mark. An older server cannot read either mark as a
// board, so it refuses to save there instead of saving where this version does not read. An older
// server must not be saving in a folder while this version marks it: a save it began before the
// mark can land just before the mark and be written over, or just after it and write over the mark
// (a new board's first mark goes in before its first revision, so such a save can then stand beside
// or above that revision). Nothing here guards against that; keep older servers off a shared
// folder. A board found in board.json beside revisions (an older server saved there after all) is
// not built over: the API refuses until a person makes it the next revision or removes it. A folder
// that cannot be written is still read (the board in board.json, or the revisions with board.json
// left unmarked); a change there is refused until the first revision and the mark can go in.
// The shape is BoardState in src/lib/board/types.ts; the op rules mirror src/lib/board/ops.ts.
//
// Before projects there was one board, betlab's, in <stateDir>/board.json. The first start of this
// version copies it (and its history) to <stateDir>/backup/before-projects-<time>-<pid>/, puts it in
// <stateDir>/sites/betlab/, and leaves in the old place a file an older server cannot read as a
// board — so a server not yet restarted on this version refuses to save (its page says so) instead
// of starting a second betlab board there. A move cut short is finished on the next start. An older
// server must be stopped before this version starts on the same folder: a save it has already begun
// would land where this version does not read it. Going back to an older version means stopping this
// one and copying the newest revs/<n>.json to the board.json that version reads; coming back means
// making the board it saved last the next revision by hand and putting the mark back.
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
const text = (o) => JSON.stringify(o, null, '\t') + '\n';
/** board.json once revisions began (see the top of this file). */
const REVS_MARK = text({ moved: 'revs/', board: 'the highest revs/<n>.json' });
/**
 * board.json of a board begun empty, put in before its first revision. With no revision in revs/ and
 * no line in the history, it is an empty board (a first save stopped between this mark and its
 * revision); otherwise it is the mark above.
 */
const NEW_MARK = text({ moved: 'revs/', board: 'the highest revs/<n>.json', began: 'empty' });
const NEW_MARK_BYTES = Buffer.from(NEW_MARK);

/** Whether a process with this id is running on this machine (another user's counts as running). */
function alive(pid) {
	try {
		process.kill(pid, 0);
		return true;
	} catch (e) {
		return e.code === 'EPERM';
	}
}

/** Remove a name without failing what called it (a temporary name left over is cleared by sweep). */
const quietRm = (p) => {
	try {
		fs.rmSync(p, { recursive: true, force: true });
	} catch (e) {
		console.error(`board api: could not remove ${p}: ${e?.message ?? e}`);
	}
};

/** Remove what processes that ended (killed while writing) left under temporary names in a folder. */
function sweep(where) {
	try {
		for (const name of fs.readdirSync(where)) {
			const m = /^\.tmp-(\d+)-/.exec(name);
			if (m && Number(m[1]) !== process.pid && !alive(Number(m[1]))) quietRm(path.join(where, name));
		}
	} catch (e) {
		if (e.code !== 'ENOENT') console.error(`board api: could not clear old temporary files in ${where}: ${e?.message ?? e}`);
	}
}

/** A temporary name in a folder, this process's and this call's alone. */
const tmpIn = (where) => path.join(where, `.tmp-${process.pid}-${Math.random().toString(36).slice(2)}`);

/**
 * Put content under a name that is still free: written whole as a new file (never through a name
 * that is already there), then linked. False when the name is taken.
 */
function place(content, name) {
	const tmp = tmpIn(path.dirname(name));
	try {
		fs.writeFileSync(tmp, content, { flag: 'wx' });
		try {
			fs.linkSync(tmp, name);
			return true;
		} catch (e) {
			if (e.code === 'EEXIST') return false;
			throw e;
		}
	} finally {
		quietRm(tmp);
	}
}

/** Put content in place of a name, whole (written as a new file, then renamed over it). */
function replace(content, name) {
	const tmp = tmpIn(path.dirname(name));
	try {
		fs.writeFileSync(tmp, content, { flag: 'wx' });
		fs.renameSync(tmp, name);
	} finally {
		quietRm(tmp);
	}
}

const REV_NAME = /^(0|[1-9]\d*)\.json$/;

/** The highest revision number in a revs/ folder, or undefined when it holds none. */
function newestIn(revs) {
	let names;
	try {
		names = fs.readdirSync(revs);
	} catch (e) {
		if (e.code === 'ENOENT') return undefined;
		throw e;
	}
	let n;
	for (const name of names) {
		const m = REV_NAME.exec(name);
		const k = m ? Number(m[1]) : NaN;
		if (Number.isSafeInteger(k) && (n === undefined || k > n)) n = k;
	}
	return n;
}

/** Whether a project's folder holds a saved board (a revision, or board.json from before revisions). */
export function hasState(stateDir, key) {
	if (!KEY.test(key)) return false;
	const dir = path.join(path.resolve(stateDir), ...key.split('/'));
	if (newestIn(path.join(dir, 'revs')) !== undefined) return true;
	const absent = (e) => {
		if (e.code === 'ENOENT') return false;
		throw e;
	};
	let raw;
	try {
		raw = fs.readFileSync(path.join(dir, 'board.json'));
	} catch (e) {
		return absent(e);
	}
	if (!raw.equals(NEW_MARK_BYTES)) return true;
	// A first mark with nothing in the history holds no saved change (with a history it stands over
	// an emptied revs/, which the API refuses rather than hide).
	try {
		return fs.statSync(path.join(dir, 'board-events.jsonl')).size > 0;
	} catch (e) {
		return absent(e);
	}
}

/** The newest finished backup of an earlier move (a backup is put in place whole, by rename). */
function newestBackup(base) {
	try {
		const names = fs.readdirSync(path.join(base, 'backup')).filter((n) => n.startsWith('before-projects-')).sort();
		return names.length ? path.join(base, 'backup', names.at(-1)) : undefined;
	} catch {
		return undefined;
	}
}

const bytesOf = (p) => {
	try {
		return fs.readFileSync(p);
	} catch {
		return undefined;
	}
};

/** The one-time move of the board from before projects (see the top of this file). */
function migrateLegacy(base) {
	const legacy = path.join(base, 'board.json');
	const target = path.join(base, ...LEGACY_KEY.split('/'));
	const targetBoard = path.join(target, 'board.json');
	const events = path.join(base, 'board-events.jsonl');
	const targetEvents = path.join(target, 'board-events.jsonl');
	const markText = (backup) => text({ moved: `${LEGACY_KEY}/board.json`, backup });
	/** The old history goes after the board, into a free name only (a link), unless the new place has one. */
	const moveEvents = () => {
		try {
			fs.linkSync(events, targetEvents);
		} catch (e) {
			if (e.code === 'ENOENT') return; // none, or moved by another server meanwhile
			if (e.code !== 'EEXIST') throw e;
			const a = fs.statSync(events, { throwIfNoEntry: false });
			const b = fs.statSync(targetEvents, { throwIfNoEntry: false });
			if (!a || !b || a.ino !== b.ino || a.dev !== b.dev) {
				// Another server's link of this same file is the move itself; anything else stays.
				if (a) console.error(`board api: ${events} left as it is (${targetEvents} exists)`);
				return;
			}
		}
		quietRm(events);
	};
	fs.mkdirSync(base, { recursive: true });
	sweep(path.join(base, 'backup')); // a backup a killed server was still writing
	// Two servers starting at once may both run this. Each step either puts something under a name
	// that is still free (a link) or does what the other would do too, so the move ends the same.
	const step = (again) => {
		let raw;
		try {
			raw = fs.readFileSync(legacy);
		} catch (e) {
			if (e.code !== 'ENOENT') throw e; // unreadable is not absent: stop rather than start empty
		}
		if (raw === undefined) {
			// No board from before projects: mark the place anyway, so an older server started on
			// this folder cannot begin a betlab board there that this version would never read. The
			// mark goes in only if the name is still free; a board saved there meanwhile is judged
			// like any other.
			if (!place(markText(null), legacy) && !again) step(true);
			return;
		}
		let parsed;
		try {
			parsed = JSON.parse(raw.toString('utf8'));
		} catch {
			parsed = undefined;
		}
		if (parsed && parsed.moved) return; // already moved
		if (fs.existsSync(targetBoard) || newestIn(path.join(target, 'revs')) !== undefined) {
			// A move cut short after the board went in but before the mark: the old board, the
			// newest backup and the new board are still the same bytes (nothing was read or saved at
			// the new place since; the first read there makes it a revision). Finish the move.
			// Anything else is left for a person to look at.
			const backup = newestBackup(base);
			const same = (p) => bytesOf(p)?.equals(raw) === true;
			if (backup && same(path.join(backup, 'board.json')) && same(targetBoard)) {
				moveEvents();
				replace(markText(path.relative(base, backup)), legacy);
				console.log(`board api: finished moving ${legacy} to ${target}/ (copy in ${backup})`);
				return;
			}
			console.error(`board api: ${legacy} left as it is: ${target}/ already holds a board that differs`);
			return;
		}
		// The backup is written in a temporary folder and put in place whole. Its name carries this
		// process's id, so two servers starting in the same millisecond do not meet.
		const stamp = new Date().toISOString().replace(/[:.]/g, '-');
		const backupDir = path.join(base, 'backup');
		const backup = path.join(backupDir, `before-projects-${stamp}-${process.pid}`);
		fs.mkdirSync(backupDir, { recursive: true });
		const backupTmp = tmpIn(backupDir);
		try {
			fs.mkdirSync(backupTmp);
			fs.writeFileSync(path.join(backupTmp, 'board.json'), raw);
			try {
				fs.copyFileSync(events, path.join(backupTmp, 'board-events.jsonl'));
			} catch (e) {
				if (e.code !== 'ENOENT') throw e;
				// None, or moved to the new place by another server meanwhile. Then this backup only
				// duplicates that server's, made first; the history is copied from there if it can be
				// (it may hold changes saved since, never fewer than before projects).
				try {
					fs.copyFileSync(targetEvents, path.join(backupTmp, 'board-events.jsonl'));
				} catch (e2) {
					if (e2.code !== 'ENOENT') console.error(`board api: backup without history (${targetEvents}: ${e2?.message ?? e2})`);
				}
			}
			fs.renameSync(backupTmp, backup);
		} finally {
			quietRm(backupTmp);
		}
		// The board goes in whole, into a free name only: a board another server put there meanwhile
		// is judged, not replaced. Then the history; only then is the old place marked.
		fs.mkdirSync(target, { recursive: true });
		if (!place(raw, targetBoard)) {
			if (!again) step(true);
			return;
		}
		moveEvents();
		replace(markText(path.relative(base, backup)), legacy);
		console.log(`board api: moved ${legacy} to ${target}/ (copy in ${backup})`);
	};
	step(false);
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
	// read-modify-write in this process (between processes, see makeStore).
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
	const revs = path.join(dir, 'revs');
	const events = path.join(dir, 'board-events.jsonl');
	const revFile = (n) => path.join(revs, `${n}.json`);

	/**
	 * A saved state. A file that does not parse is left untouched for a person to look at, and so is
	 * one damaged in part (requests that are not a list, an entry or a request whose fields are not of
	 * their kind, …): a change made on top of it would lose or harden the damage.
	 */
	const parse = (raw, where) => {
		const s = JSON.parse(raw);
		if (!whole(s)) throw new Error(`${where} has an unknown shape`);
		return { ...empty(), ...s };
	};

	/**
	 * The board now: the newest revision (in a folder from before revisions, board.json becomes the
	 * first). Writing to the folder is a step on the way, not the point of a read: when it fails (a
	 * folder that cannot be written), a read still answers. A change (`writing`) needs the first
	 * revision in place, or the next one would stand without it. Returns the board and whether it
	 * is a revision (not an empty board, nor one read from board.json alone).
	 */
	const load = (writing) => {
		for (let i = 0; i < 3; i++) {
			// board.json first, then revs/: a board.json that became a revision is in revs/ by then.
			let raw;
			try {
				raw = fs.readFileSync(file);
			} catch (e) {
				if (e.code !== 'ENOENT') throw e;
			}
			let old;
			try {
				old = raw === undefined ? undefined : JSON.parse(raw.toString('utf8'));
			} catch {
				old = undefined;
			}
			const marked = isObj(old) && old.moved !== undefined;
			const n = newestIn(revs);
			if (n !== undefined) {
				// No board.json beside revisions (removed, or a mark that failed after the first save of
				// an earlier version of this file): put it in.
				// A board.json that appeared meanwhile is read and judged again; a mark that cannot be
				// written does not stop the revisions from being read.
				if (raw === undefined) {
					try {
						if (!place(REVS_MARK, file)) continue;
					} catch (e) {
						if (writing) throw e;
						console.error(`board api: could not mark ${file}: ${e?.message ?? e}`);
					}
				}
				if (raw !== undefined && !marked) {
					// The board the first revision was made from (its server stopped or has yet to mark
					// it) is marked here. Any other board there was saved beside the revisions, by an
					// older server: building on the revisions would drop it, so nothing is read or saved
					// until a person makes it the next revision or removes it.
					const madeFirst = isObj(old) && Number.isSafeInteger(old.rev) && bytesOf(revFile(old.rev))?.equals(raw) === true;
					if (!madeFirst) throw new Error(`${file} holds a board saved beside ${revs} (by an older server?): make it the next revision by hand, or remove it`);
					// A read goes on unmarked (it is still that revision byte for byte, judged so again next
					// time). A change does not: an older server could still save there and part from it.
					try {
						replace(REVS_MARK, file);
					} catch (e) {
						if (writing) throw e;
						console.error(`board api: could not mark ${file}: ${e?.message ?? e}`);
					}
				}
				const s = parse(fs.readFileSync(revFile(n), 'utf8'), revFile(n));
				if (s.rev !== n) throw new Error(`${revFile(n)} holds revision ${s.rev}`);
				return { s, revision: true };
			}
			if (raw === undefined) return { s: empty(), revision: false };
			if (raw.equals(NEW_MARK_BYTES)) {
				// A first mark whose save stopped before its revision: nothing was saved. A change is
				// put in the history only after its revision, so once the history holds one, revs/ held
				// a revision: one placed since revs/ was looked at is read, and an emptied revs/ is
				// refused like any other (a history copied in from elsewhere is refused too).
				if (!historyHasLines()) return { s: empty(), revision: false };
				if (newestIn(revs) !== undefined) continue;
			}
			if (marked) throw new Error(`${file} says the board is in ${revs}, which holds no revision`);
			const s = parse(raw.toString('utf8'), file);
			try {
				fs.mkdirSync(revs, { recursive: true });
				place(raw, revFile(s.rev)); // taken: another server's first read did the same; read again either way
			} catch (e) {
				if (writing) throw e;
				console.error(`board api: could not make ${file} the first revision: ${e?.message ?? e}`);
				return { s, revision: false };
			}
		}
		throw new Error(`board state: could not read ${revs}`);
	};
	const read = () => load(false).s;

	/** Whether the history holds a change. */
	const historyHasLines = () => {
		try {
			return fs.statSync(events).size > 0;
		} catch (e) {
			if (e.code === 'ENOENT') return false;
			throw e;
		}
	};
	/**
	 * What board.json holds now: 'absent', a new board's 'first' mark, another 'mark', or 'other' (a
	 * board, or what does not parse).
	 */
	const markIn = () => {
		let raw;
		try {
			raw = fs.readFileSync(file);
		} catch (e) {
			if (e.code === 'ENOENT') return 'absent';
			throw e;
		}
		if (raw.equals(NEW_MARK_BYTES)) return 'first';
		try {
			const o = JSON.parse(raw.toString('utf8'));
			return isObj(o) && o.moved !== undefined ? 'mark' : 'other';
		} catch {
			return 'other';
		}
	};

	let swept = false;
	/** Make one change the revision after the newest (another server may share the folder). */
	const change = (op, from) => {
		if (!swept) {
			sweep(dir);
			sweep(revs);
			swept = true;
		}
		for (let attempt = 0; attempt < 100; attempt++) {
			const { s, revision } = load(true);
			const now = new Date().toISOString();
			const extra = apply(s, op, now);
			if (!Number.isSafeInteger(s.rev)) throw new Error('board state: revision number out of range');
			fs.mkdirSync(revs, { recursive: true });
			// board.json holds a mark before a change goes in, so no saved change is ever without one an
			// older server refuses. A new board's first mark goes in here (a folder that cannot take it
			// refuses the change; taken: another server put one in first, read again). Anything else
			// that came in since the read (an older server's board) is read and judged again.
			const inFile = markIn();
			if (inFile === 'other') continue;
			// Built on an empty board, the change goes in only under a first mark: a plain mark means
			// another server has since made a board there its first revision, numbered as that board
			// was, and this revision would stand below it unread.
			if (!revision && inFile === 'mark') continue;
			if (inFile === 'absent' && !place(NEW_MARK, file)) continue;
			// Taken: another server made this revision first. Apply the change again on top of it.
			if (!place(text(s), revFile(s.rev))) continue;
			// The change is saved once its revision is in place. What follows must not turn that into
			// an error: the page would send the change again.
			try {
				fs.appendFileSync(events, JSON.stringify({ t: now, from, ...op, ...extra, rev: s.rev }) + '\n');
			} catch (e) {
				console.error('board api: change saved, but the history line was not written:', e?.message ?? e);
			}
			return s;
		}
		throw new Error('board state: other saves kept coming first; not saved');
	};

	return { read, change };
}
