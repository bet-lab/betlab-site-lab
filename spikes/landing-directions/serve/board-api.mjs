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
// would land in the old place. Going back to an older server on the same folder means putting
// sites/betlab/board.json back in the old place (over the mark).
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

/** The owner written in a lock file, or undefined (gone, being written, or not a lock file). */
const readOwner = (lock) => {
	try {
		return JSON.parse(fs.readFileSync(lock, 'utf8'));
	} catch {
		return undefined;
	}
};

const ageOf = (p) => {
	try {
		return Date.now() - fs.statSync(p).mtimeMs;
	} catch {
		return undefined; // gone
	}
};

/** Take a file or folder out of the way atomically (rename), then delete it. False when it was gone. */
const discard = (p, tag) => {
	const away = `${p}.gone-${tag}`;
	try {
		fs.renameSync(p, away);
	} catch (e) {
		if (e.code === 'ENOENT') return false;
		throw e;
	}
	fs.rmSync(away, { recursive: true, force: true });
	return true;
};

/**
 * Run fn(held) while holding <dir>/.lock; held() says whether the lock is still this call's.
 *
 * The lock is a file naming its owner (process id and a token). It is written under a temporary name
 * and linked into place, which fails when the name is taken, so a lock always names its owner; it is
 * released by renaming it away, so it never stands half deleted. A running owner's lock is waited
 * for (up to 10 s, then the change is refused). A lock is taken over when its owner has ended, when
 * it is older than HUNG_MS (a change takes milliseconds; this also covers a process id used again),
 * or, naming no owner (a folder left by an earlier version), when older than STALE_MS.
 *
 * Taking over renames the lock away. If two processes take over at once, one may take away a lock the
 * other has just made; every write checks held() and the board's revision just before it lands (see
 * makeStore), so a writer that lost its lock, or whose board changed under it, refuses that change
 * (the page sends it again) instead of writing over another one. What is left is the instant between
 * that check and the rename that follows it: another process would have to read, change and write
 * the whole board inside it, right after a server died holding the lock or held it past HUNG_MS.
 */
const HUNG_MS = 60000;
const STALE_MS = 15000;
function locked(dir, fn) {
	const lock = path.join(dir, '.lock');
	const token = `${process.pid}-${Date.now()}-${Math.random().toString(36).slice(2)}`;
	const until = Date.now() + 10000;
	const dead = (owner) => {
		const age = ageOf(lock);
		if (age === undefined) return false; // released meanwhile
		if (!owner) return age > STALE_MS;
		return !alive(owner.pid) || age > HUNG_MS;
	};
	const takeOver = (judged) => {
		const grave = `${lock}.gone-${token}`;
		try {
			fs.renameSync(lock, grave);
		} catch (e) {
			if (e.code === 'ENOENT') return;
			throw e;
		}
		// A lock made after the dead one was judged is not put back (its owner may have released it
		// meanwhile): its owner finds it gone before writing (held()) and refuses that one change.
		fs.rmSync(grave, { recursive: true, force: true });
	};
	const tmp = `${lock}.new-${token}`;
	fs.writeFileSync(tmp, JSON.stringify({ pid: process.pid, token }));
	try {
		for (;;) {
			try {
				fs.linkSync(tmp, lock);
				break;
			} catch (e) {
				if (e.code !== 'EEXIST') throw e;
			}
			if (Date.now() > until) throw new Error(`board state is locked (${lock})`);
			const owner = readOwner(lock);
			if (dead(owner)) takeOver(owner);
			else pause(1 + Math.random() * 4); // a change takes milliseconds; the jitter keeps waiters out of step
		}
	} finally {
		fs.rmSync(tmp, { force: true });
	}
	const held = () => readOwner(lock)?.token === token;
	try {
		// Clear the temporary names of processes that ended (killed while waiting); never in the way.
		try {
			for (const name of fs.readdirSync(dir)) {
				const m = /^\.lock\.(?:new|gone)-(\d+)-/.exec(name);
				if (m && Number(m[1]) !== process.pid && !alive(Number(m[1]))) fs.rmSync(path.join(dir, name), { recursive: true, force: true });
			}
		} catch (e) {
			console.error(`board api: could not clear old lock names in ${dir}: ${e?.message ?? e}`);
		}
		return fn(held);
	} finally {
		if (held()) discard(lock, token);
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
	const events = path.join(base, 'board-events.jsonl');
	const targetEvents = path.join(target, 'board-events.jsonl');
	const markText = (backup) => JSON.stringify({ moved: `${LEGACY_KEY}/board.json`, backup }, null, '\t') + '\n';
	/** The old history goes after the board, unless the new place already has one. */
	const moveEvents = () => {
		if (!fs.existsSync(events)) return;
		if (fs.existsSync(targetEvents)) {
			console.error(`board api: ${events} left as it is (${targetEvents} exists)`);
			return;
		}
		try {
			fs.renameSync(events, targetEvents);
		} catch (e) {
			if (e.code !== 'ENOENT') throw e; // moved by another server meanwhile
		}
	};
	fs.mkdirSync(base, { recursive: true });
	const step = (again, held) => {
		let raw;
		try {
			raw = fs.readFileSync(legacy);
		} catch (e) {
			if (e.code !== 'ENOENT') throw e; // unreadable is not absent: stop rather than start empty
		}
		if (raw === undefined) {
			// No board from before projects: mark the place anyway, so an older server started on
			// this folder cannot begin a betlab board there that this version would never read. The
			// mark goes in only if the name is still free (a link fails when it is taken).
			const tmp = `${legacy}.tmp-${process.pid}`;
			fs.writeFileSync(tmp, markText(null));
			let appeared = false;
			try {
				fs.linkSync(tmp, legacy);
			} catch (e) {
				if (e.code !== 'EEXIST') throw e;
				appeared = true; // a board was saved there meanwhile: judge it like any other
			} finally {
				fs.rmSync(tmp, { force: true });
			}
			if (appeared && !again) step(true, held);
			return;
		}
		let parsed;
		try {
			parsed = JSON.parse(raw.toString('utf8'));
		} catch {
			parsed = undefined;
		}
		if (parsed && parsed.moved) return; // already moved
		/** Put the mark in the old place (atomically, over the old board). */
		const mark = (backup) => {
			const tmp = `${legacy}.tmp-${process.pid}`;
			fs.writeFileSync(tmp, markText(backup));
			fs.renameSync(tmp, legacy);
		};
		if (fs.existsSync(path.join(target, 'board.json'))) {
			// A move cut short after the board went in but before the mark: the old board, the
			// newest backup and the new board are still the same bytes (nothing was saved to either
			// since). Finish the move. Anything else is left for a person to look at.
			const backup = newestBackup(base);
			const same = (p) => bytesOf(p)?.equals(raw) === true;
			if (backup && same(path.join(backup, 'board.json')) && same(path.join(target, 'board.json'))) {
				if (!held()) throw new Error('board state move: lock lost before marking the old place');
				moveEvents();
				mark(path.relative(base, backup));
				console.log(`board api: finished moving ${legacy} to ${target}/ (copy in ${backup})`);
				return;
			}
			console.error(`board api: ${legacy} and ${target}/board.json both exist and differ; the second is used, the first left as it is`);
			return;
		}
		// The backup is written in a temporary folder and put in place whole.
		const stamp = new Date().toISOString().replace(/[:.]/g, '-');
		const backup = path.join(base, 'backup', `before-projects-${stamp}`);
		const backupTmp = path.join(base, 'backup', `.tmp-${process.pid}-${stamp}`);
		fs.mkdirSync(backupTmp, { recursive: true });
		fs.writeFileSync(path.join(backupTmp, 'board.json'), raw);
		if (fs.existsSync(events)) fs.copyFileSync(events, path.join(backupTmp, 'board-events.jsonl'));
		fs.renameSync(backupTmp, backup);
		// The board goes in whole (written, then put in place by rename), then the history; only
		// then is the old place marked.
		fs.mkdirSync(target, { recursive: true });
		const tmp = path.join(target, `board.json.tmp-${process.pid}`);
		fs.writeFileSync(tmp, raw);
		// Only into a free name: a board another server put there meanwhile is judged, not replaced.
		try {
			fs.linkSync(tmp, path.join(target, 'board.json'));
		} catch (e) {
			if (e.code !== 'EEXIST') throw e;
			if (!again) step(true, held);
			return;
		} finally {
			fs.rmSync(tmp, { force: true });
		}
		if (!held()) throw new Error('board state move: lock lost before marking the old place');
		moveEvents();
		mark(path.relative(base, backup));
		console.log(`board api: moved ${legacy} to ${target}/ (copy in ${backup})`);
	};
	locked(base, (held) => step(false, held));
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
	/** The revision now on disk (0 for no file). */
	const revOnDisk = () => {
		try {
			return JSON.parse(fs.readFileSync(file, 'utf8')).rev ?? 0;
		} catch (e) {
			if (e.code === 'ENOENT') return 0;
			throw e;
		}
	};
	/**
	 * Write s over the board read at revision base. Just before it lands, the lock must still be
	 * this writer's and the board still at base; otherwise nothing is written (the page sends again).
	 */
	const write = (s, held, base) => {
		const tmp = `${file}.tmp-${process.pid}`;
		fs.writeFileSync(tmp, JSON.stringify(s, null, '\t') + '\n');
		if (!held() || revOnDisk() !== base) {
			fs.rmSync(tmp, { force: true });
			throw new Error('board state changed while saving; not saved');
		}
		fs.renameSync(tmp, file);
	};

	/** Read, apply and write one change under the lock (another server may share the folder). */
	const change = (op, from) => {
		fs.mkdirSync(dir, { recursive: true });
		return locked(dir, (held) => {
			const s = read();
			const base = s.rev;
			const now = new Date().toISOString();
			const extra = apply(s, op, now);
			write(s, held, base);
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
