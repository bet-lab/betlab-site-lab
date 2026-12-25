// Board state API for the preview server: GET/POST /<kind>/<project>/api/board, one state per
// project, kept outside the repository in <stateDir>/<kind>/<project>/:
//   revs/<n>.json       every saved revision; the board is the one with the highest n
//   board-events.jsonl  one line per change, with whoever made it (see who.mjs)
//   board.json          a mark saying the board is in revs/ (in a folder from before revisions, the board)
// A change reads the newest revision n, applies itself and makes revision n+1. A revision is
// written whole under a temporary name and linked into place, and a link fails when the name is
// taken, so each revision is made once, from the one before it. Two servers may share a state
// folder (one per checkout, on one machine, seeing each other's processes): when the other made n+1
// first, the change is applied again on top of that, so neither writes over a change the other has
// saved, and there is no lock to lose. Revisions are never deleted, and must not be: a freed name
// could be made again from an old revision, and a folder whose board.json is a mark but whose revs/
// holds none is refused rather than read as an empty board (save a new board's first mark whose
// history is gone too: that reads as a first save that stopped before its revision). No change is
// saved while board.json holds no mark (save for an older server writing at the same moment, below;
// or board.json removed by hand at that moment, which the save puts back), so an older server never
// finds a saved change it could start over. In a folder from before revisions, the first read makes
// board.json the first revision (the same board, not a change) and then puts the mark in its place
// (a board.json byte for byte equal to revs/<its rev> is that first revision whose mark is not in
// yet: a server stopped between the two, or a folder it could not write). A new board's first save
// makes its project folder where there is none (a folder made ahead, by hand, is kept as it is,
// with its permissions; none is ever replaced), puts in a first mark (`began: empty`), then
// revision 1. A first mark with no revision and no line in the history under it is a first save
// that stopped before its revision, nothing saved: it reads as an empty board, and the next first
// change goes in under it (a first mark over a revision is a mark like any other, and stays); a
// server that cannot list or write the project folder waits a second at most for a revision under it
// (it may be another first save's, between its mark and its revision), out of the queue of requests,
// and is refused with none by then, or where the folder was replaced meanwhile (see FirstPending). Any
// other mark without a revision is refused. An older server cannot read the mark as a board, so it
// refuses to save there instead of saving where this version does not read. An older server must
// not be saving in a folder while this version marks it or makes it: a save it began before can
// land just before and be written over, or just after and write over the mark. Nothing here guards
// against that; keep older servers off a shared folder. A board found in board.json beside
// revisions (an older server saved there after all) is not built over: the API refuses until a
// person makes it the next revision or removes it. A folder that cannot be written is still read
// (the board in board.json); a change there is refused until the first revision and the mark can go
// in. Revisions with board.json left unmarked are the exception: the start puts the mark in beside
// them, and where it cannot (the folder takes no writes) or cannot tell whether one is needed (the
// folder, its revs/, its kind folder or the state folder cannot be listed), the server does not
// start, since a version from before revisions would read that board as empty (the start skips only
// a board every request refuses: one reached through a link, or inside the backups, or with the
// backups folder a link). A new board's folder is made beside the
// others, so its kind folder (<stateDir>/<kind>/) must take writes, unless the folder was made
// ahead. A mark put in place of a board (in a folder from before revisions, or before projects)
// keeps that file's group and every mode bit (not its access lists); where it cannot (the file is a
// link, another account's, or in a group a new file here cannot be given, or a bit will not be
// set), the change or the move is refused rather than change who can read the board, and no first
// revision is made from it (the board is read as it is). Other new files (revisions, the history, a
// new board's folder and first mark) take the server's defaults: accounts sharing a state folder
// share it through its group (a folder that passes its group on, and a umask that lets the group
// read and write).
// The shape is BoardState in src/lib/board/types.ts; the op rules mirror src/lib/board/ops.ts.
//
// On the state folder the installer gives the preview's servers (isReal), a change that no person made on a
// page and no session says it writes down is refused (strayOf in who.mjs): a test's or a script's, sent there
// by mistake.
//
// Before projects there was one board, betlab's, in <stateDir>/board.json. The first start of this
// version copies it (and its history) to <stateDir>/backup/before-projects-<time>-<pid>-<n>/, puts it in
// <stateDir>/sites/betlab/, and leaves in the old place a file an older server cannot read as a
// board — so a server not yet restarted on this version refuses to save (its page says so) instead
// of starting a second betlab board there. A move cut short is finished on the next start. An older
// server must be stopped before this version starts on the same folder: a save it has already begun
// would land where this version does not read it. Going back to an older version means stopping this
// one and copying the newest revs/<n>.json to the board.json that version reads; coming back means
// making the board it saved last the next revision by hand (numbered above the newest revision and no lower than its
// highest request number, as STATE.md says) and putting the mark back, with every server on the folder stopped (a revision
// put in by hand while a server saves can hide that save; see change).
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { historyIn, namesIn, senderOf, strayOf, whoOf } from './who.mjs';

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
// A style canvas or one piece of it (the hub's common 스타일 참고 page), for request targets only:
// "taste:<canvas>" or "taste:<canvas>/<piece id>".
const TASTE_TARGET = /^taste:[a-z0-9][a-z0-9-]{0,63}(\/[A-Za-z0-9][A-Za-z0-9_-]{0,63})?$/;
/**
 * The hub's common store: the state of what every project shares (the 「공통」 pages of the sidebar), answered at
 * /shared/common/api/board (serve.mjs) and kept like a board in <state>/shared/common/. It holds one thing only: the
 * style canvases and pieces the owner discarded on 스타일 참고, as entries "taste:<canvas>[/<piece>]" whose bucket is
 * 'drop' (or cleared). Every other change is refused there (validate), and a board keeps its own entries as before.
 */
export const COMMON = 'shared/common';
const REQUEST_ID = /^r\d{1,9}$/;
const TASTE_ID = /^(t\d{1,3}|own-\d{1,4})$/;

const empty = () => ({ v: 1, rev: 0, items: {}, requests: [], taste: {} });
const KEY = /^[a-z0-9][a-z0-9-]{0,63}\/[a-z0-9][a-z0-9-]{0,63}$/;
// A project key: <kind>/<project>. The kind backup is the state folder's place for the copies a move makes, never a
// board's (a project folder there would be taken for a copy).
const isKey = (key) => typeof key === 'string' && KEY.test(key) && !key.startsWith('backup/');
const LEGACY_KEY = 'sites/betlab';
const text = (o) => JSON.stringify(o, null, '\t') + '\n';
/** board.json once revisions began (see the top of this file). */
const REVS_MARK = text({ moved: 'revs/', board: 'the highest revs/<n>.json' });
/** A new board's first mark, put in before its first revision (see the top of this file). */
const BEGAN_MARK = Buffer.from(text({ moved: 'revs/', board: 'the highest revs/<n>.json', began: 'empty' }));
/** The mark the move from before projects leaves in the old place (backup: its copy, or null where there was no board). */
const moveMark = (backup) => text({ moved: `${LEGACY_KEY}/board.json`, backup });
/** Whether a board.json at the state folder's root is that mark. A revisions mark there (moved: 'revs/') is not: a server
 * of an earlier version saved betlab in the state folder itself (through sites/betlab leading back to it), and the board
 * is in <state>/revs/, not moved. */
const isMoveMark = (o) => isObj(o) && o.moved === `${LEGACY_KEY}/board.json`;
/** Whether <state>/revs is a folder (not a link) holding a revision (<n>.json): betlab's revisions saved in the state folder itself by a server of an
 * earlier version (through sites/betlab leading back to it), whatever board.json there says now (a person may have taken
 * it away). Not moved, nor where betlab is read: betlab waits until a person puts them in place. A kind named revs holds
 * project folders, no revision, so is not taken for them. Throws where that cannot be looked at. */
const revsAtRoot = (base) => {
	const p = path.join(base, 'revs');
	// Only a folder of its own: an older server made it so (a link there leads to another folder — another board's revs/,
	// say — whose revisions are not betlab's; a file holds none).
	if (fs.lstatSync(p, { throwIfNoEntry: false })?.isDirectory() !== true) return false;
	return newestIn(p) !== undefined;
};
/** What a board.json at the state folder's root is now: 'none' (not there), 'moved' (the move's mark) or 'board'
 * (anything else: a board, a link that leads nowhere, which is not absent, and what cannot be read or looked at,
 * which is unread instead where that is given). A file that comes in after a read found none (another server's mark,
 * say) is read again, so what is there decides, not that it came in; one that keeps coming and going under the reads
 * counts as a board. */
const legacyNow = (legacy, unread = 'board') => {
	for (let tries = 0; tries < 3; tries++) {
		let raw;
		try {
			raw = fs.readFileSync(legacy, 'utf8');
		} catch (e) {
			if (e.code !== 'ENOENT') return unread;
			try {
				const st = fs.lstatSync(legacy, { throwIfNoEntry: false });
				if (st === undefined) return 'none';
				if (st.isSymbolicLink()) return 'board';
			} catch {
				return unread;
			}
			continue;
		}
		try {
			return isMoveMark(JSON.parse(raw)) ? 'moved' : 'board';
		} catch {
			return 'board';
		}
	}
	return 'board';
};

/** Whether a process with this id is running on this machine (another user's counts as running). */
function alive(pid) {
	try {
		process.kill(pid, 0);
		return true;
	} catch (e) {
		return e.code === 'EPERM';
	}
}

/** Whether a process ended but its parent has not collected it yet (it still answers as alive). */
function zombie(pid) {
	try {
		if (process.platform === 'linux') {
			const stat = fs.readFileSync(`/proc/${pid}/stat`, 'utf8');
			return stat.slice(stat.lastIndexOf(')') + 1).trimStart().startsWith('Z');
		}
		const r = spawnSync('ps', ['-o', 'stat=', '-p', String(pid)], { encoding: 'utf8', timeout: 5000 });
		return r.status === 0 && r.stdout.trim().startsWith('Z');
	} catch {
		return false;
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
/** Remove one name of a file, never what a folder put under that name meanwhile would hold (not recursive). */
const quietUnlink = (p) => {
	try {
		fs.unlinkSync(p);
	} catch (e) {
		if (e.code !== 'ENOENT') console.error(`board api: could not remove ${p}: ${e?.message ?? e}`);
	}
};

/** A temporary name lives for milliseconds; one untouched this long was left behind. */
const STALE_MS = 60_000;

/**
 * Remove what processes that ended (killed while writing) left under temporary names in a folder: a
 * name whose process is not running on this machine and that has not been touched for a minute. A
 * running process's names are never removed, however old (a writer may be paused; one whose id was
 * reused leaves its name until that process ends, which is harmless clutter). Servers sharing a
 * state folder run on one machine and see each other's processes (one process id namespace: not in
 * separate containers); the minute is a margin (a slow disk), not a way around that, and is not
 * waited for a file that has another name too (see below). In a folder with the sticky bit, only
 * the account that owns the file under a name (or the folder) can remove it — for the temporary
 * link the move puts on another account's history, that history's owner: it stays until such an
 * account's server sweeps it (harmless clutter too). True when a name of a process that ended was
 * kept only because it was young: sweep again soon.
 */
function sweep(where) {
	let pending = false;
	try {
		for (const name of fs.readdirSync(where)) {
			const m = TMP_NAME.exec(name);
			if (!m) continue;
			const p = path.join(where, name);
			let st;
			try {
				st = fs.lstatSync(p);
			} catch {
				continue; // gone meanwhile
			}
			// A file that has another name too (the move's link of the history, a revision already
			// linked into place) is not waited on: removing this name loses nothing, and its time is
			// the other name's (a history written to every few seconds would never look old). Its age is
			// taken either way: a clock set back leaves the names written before it in the future.
			const old = (st.isFile() && st.nlink > 1) || Math.abs(Date.now() - st.mtimeMs) > STALE_MS;
			const pid = Number(m[1]);
			// A process that ended but was not collected by its parent answers as alive: an old name
			// is looked at again for that.
			const ended = pid !== process.pid && (!alive(pid) || (old && zombie(pid)));
			if (ended && old) quietRm(p);
			else if (ended) pending = true;
		}
	} catch (e) {
		if (e.code !== 'ENOENT') console.error(`board api: could not clear old temporary files in ${where}: ${e?.message ?? e}`);
	}
	return pending;
}

/** What a volume may leave out of a name when it compares names: Unicode's default ignorable code points (a soft hyphen,
 * the joiners, the direction marks, the variation selectors, the byte order mark, …), as ext4 with casefold does, and with
 * them the ones HFS+ leaves out (the zeros of its case fold table: U+200C–U+200F, U+202A–U+202E, U+206A–U+206F, U+FEFF):
 * al\u00adpha and al\u200cpha are alpha there. */
const IGNORED_IN_NAMES = /\p{Default_Ignorable_Code_Point}/gu;

/** A folder's name as a volume that ignores case may fold it (Sites, or ſites with a long s, for sites; aßet or aẞet, a
 * sharp s small or capital, for asset; al\u00adpha or al\u200cpha, with a character a volume leaves out, for alpha): wider than any one volume
 * folds, so a folder a key reaches on this volume is never taken for another's. Lower first, so a capital sharp s (which
 * has no upper case of its own) becomes the small one, and that goes to ss on the way up. */
const foldName = (name) => name.normalize('NFKC').replace(IGNORED_IN_NAMES, '').toLowerCase().toUpperCase().toLowerCase();

/** The folders of a state that hold temporary names: the state folder, backup/, and each kind, project and revs/ folder. */
function sweepState(base) {
	const NAME = /^[a-z0-9][a-z0-9-]{0,63}$/; // of a folded name (see foldName)
	const folders = (p) => {
		let names;
		try {
			names = fs.readdirSync(p).filter((name) => NAME.test(foldName(name)));
		} catch (e) {
			if (e.code !== 'ENOENT') console.error(`board api: could not list ${p}: ${e?.message ?? e}`);
			return [];
		}
		// A link to a folder counts too; one that cannot be followed is passed over, not the rest.
		return names
			.map((name) => path.join(p, name))
			.filter((q) => {
				try {
					return fs.statSync(q, { throwIfNoEntry: false })?.isDirectory() === true;
				} catch (e) {
					console.error(`board api: could not look at ${q}: ${e?.message ?? e}`);
					return false;
				}
			});
	};
	// backup/ is swept as a kind and its backups as projects (they hold no temporary names; it does
	// no harm), so a board of a kind named backup is swept too.
	let pending = sweep(base);
	for (const kind of folders(base)) {
		if (sweep(kind)) pending = true;
		for (const project of folders(kind)) {
			if (sweep(project)) pending = true;
			if (sweep(path.join(project, 'revs'))) pending = true;
		}
	}
	return pending;
}

/** A temporary name (see tmpIn): `.tmp-<process id>-<random>`. */
const TMP_NAME = /^\.tmp-(\d+)-/;

/** A temporary name in a folder, this process's and this call's alone. */
const tmpIn = (where) => path.join(where, `.tmp-${process.pid}-${Math.random().toString(36).slice(2)}`);

/**
 * Put content under a name that is still free: written whole as a new file (never through a name
 * that is already there), then linked. False when the name is taken. due() is called between the
 * two: what it throws leaves nothing in (see change).
 */
function place(content, name, due = () => {}) {
	const tmp = tmpIn(path.dirname(name));
	try {
		fs.writeFileSync(tmp, content, { flag: 'wx' });
		due(); // the last moment before it is in (see change)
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

/**
 * Put content in place of a name, whole (written as a new file, then renamed over it). The new file
 * keeps the old one's group and every mode bit, so it reads the same to every account (access lists
 * are not carried over). Where that cannot be (the old file is a link, another account's, or in a
 * group a new file here cannot be given), the old file stays and this throws. With expect, only over
 * a name that still holds those bytes, looked at right before the new file takes its place: false
 * otherwise, nothing replaced (a file put there within that last moment is still replaced).
 */
function replace(content, name, expect) {
	const tmp = tmpIn(path.dirname(name));
	try {
		fs.writeFileSync(tmp, content, { flag: 'wx' });
		const was = fs.lstatSync(name, { throwIfNoEntry: false });
		if (was && !takeOn(tmp, was)) {
			throw new Error(`${name} is a link, another account's, or in a group a new file here cannot be given: putting a new file in its place would change who can read it (do this as an account that owns it and is in its group, or make it a file of this account and one of its groups)`);
		}
		if (expect !== undefined && !bytesOf(name)?.equals(expect)) return false;
		fs.renameSync(tmp, name);
		return true;
	} finally {
		quietRm(tmp);
	}
}

/** Whether a new file could take the place of a name and read the same to every account (see replace). */
function canTakeOn(name) {
	const was = fs.lstatSync(name, { throwIfNoEntry: false });
	if (!was) return true;
	// What takeOn turns away whatever the folder allows (a link, another account's file) is judged before a file is
	// made to try: a folder that cannot be written must not pass a link off as a write error.
	if (!was.isFile()) return false;
	const me = process.getuid?.();
	if (me !== undefined && was.uid !== me) return false;
	const tmp = tmpIn(path.dirname(name));
	try {
		fs.writeFileSync(tmp, '', { flag: 'wx' });
		return takeOn(tmp, was);
	} finally {
		quietRm(tmp);
	}
}

/**
 * Give a new file an old one's group and every mode bit, if the old one is a file of this account's
 * (see replace). False where the system will not have it so (a group a new file here cannot be
 * given, a special bit it may not set, or one it clears without a word): then nothing is replaced.
 * Any other error (an I/O error, say) is not that answer and is thrown: it may pass.
 */
const REFUSED = new Set(['EPERM', 'EACCES', 'ENOTSUP', 'EOPNOTSUPP', 'EINVAL']);
function takeOn(tmp, was) {
	if (!was.isFile()) return false; // a link: who could read it depends on what it points at
	const me = process.getuid?.();
	if (me !== undefined && was.uid !== me) return false;
	const gid = fs.statSync(tmp).gid;
	try {
		if (gid !== was.gid) fs.chownSync(tmp, -1, was.gid);
		fs.chmodSync(tmp, was.mode & 0o7777);
	} catch (e) {
		if (REFUSED.has(e?.code)) return false;
		throw e;
	}
	const now = fs.statSync(tmp);
	return now.gid === was.gid && (now.mode & 0o7777) === (was.mode & 0o7777);
}

/**
 * Add a line to the history. A history that is there is opened without asking to make it, which
 * some systems refuse for another account's file in a folder with the sticky bit.
 */
function appendLine(events, line) {
	const { O_WRONLY, O_APPEND, O_CREAT, O_EXCL } = fs.constants;
	let fd;
	for (let i = 0; fd === undefined; i++) {
		try {
			fd = fs.openSync(events, O_WRONLY | O_APPEND);
		} catch (e) {
			if (e.code !== 'ENOENT' || i >= 3) throw e;
			try {
				// Made only where there is none: one another server made meanwhile is opened as above.
				fd = fs.openSync(events, O_WRONLY | O_APPEND | O_CREAT | O_EXCL, 0o666);
			} catch (e2) {
				if (e2.code !== 'EEXIST') throw e2;
			}
		}
	}
	try {
		fs.writeFileSync(fd, line); // the whole line, at the end (O_APPEND)
	} finally {
		fs.closeSync(fd);
	}
}

const REV_NAME = /^(0|[1-9]\d*)\.json$/;

const PAUSE = new Int32Array(new SharedArrayBuffer(4));
/** Wait a random moment, longer as tries go on (see change). */
const pause = (attempt) => Atomics.wait(PAUSE, 0, 0, Math.random() * Math.min(1 + attempt, 20));
/** How long a first save that cannot go in waits, at most, for another first save's revision under its first mark (see
 * FirstPending), before it is refused. */
const FIRST_WAIT_MS = 1000;

/** How long a start waits, at most, for the move's lock while another running server holds it (see moveLock). */
const MOVE_LOCK_WAIT_MS = 2000;
/** O_EXLOCK of open(2) on macOS and the BSDs: what is opened is locked as it opens (as flock does), or with O_NONBLOCK the
 * open fails at once where another open holds that lock. */
const O_EXLOCK = 0x20;
/**
 * Take the move's lock on a state folder, so that two starts never both find the old board.json as it was and then both
 * put their mark over it (see markOld in moveLegacy). It is held only from that look to the mark taking its place, with
 * nothing waited for in between. It is a lock the system holds for the process and lets go of when the process ends,
 * however it ends, and it leaves no file: a server stopped while it held it leaves nothing to remove, whatever account it
 * ran as. On Linux it is a socket in the abstract namespace named after the state folder's device and inode (one name
 * whatever path reaches the folder; servers sharing a folder run on one machine, in one network namespace); on macOS
 * and the BSDs, an exclusive lock on the state folder itself (O_EXLOCK), which any account that can list the folder can
 * take. Another start in this same process cannot take it while it is held either. Windows is not a target and has none
 * (two of its starts at once could both mark). Waited for while it is held, MOVE_LOCK_WAIT_MS at most. Returns the
 * release, or why the lock was not had.
 */
function moveLock(base) {
	const until = performance.now() + MOVE_LOCK_WAIT_MS;
	const take = () => {
		if (process.platform === 'linux') {
			const st = fs.statSync(base, { bigint: true });
			const server = net.createServer();
			server.on('error', () => {}); // a name already taken leaves it not listening (said here); its error comes later
			server.listen({ path: `\0board-api-move-${st.dev}-${st.ino}` });
			if (!server.listening) return undefined;
			server.unref();
			return () => server.close();
		}
		if (process.platform === 'win32') return () => {};
		let fd;
		try {
			fd = fs.openSync(base, fs.constants.O_RDONLY | O_EXLOCK | fs.constants.O_NONBLOCK);
		} catch (e) {
			if (e.code === 'EAGAIN' || e.code === 'EWOULDBLOCK') return undefined;
			throw e;
		}
		return () => {
			try {
				fs.closeSync(fd); // the lock goes with the descriptor, whatever close reports
			} catch (e) {
				console.error(`board api: could not close ${base}: ${e?.message ?? e}`);
			}
		};
	};
	for (let attempt = 0; ; attempt++) {
		const release = take();
		if (release) return { release };
		if (performance.now() >= until) return { why: `the move's lock on ${base} was held for longer than a move takes (another running server holds it, or this system refuses its socket): look at what runs there` };
		pause(attempt);
	}
}

/** The highest revision number in a revs/ folder, or undefined when it holds none. `listed` is called where the folder
 * was there to list (empty or not). */
function newestIn(revs, listed = () => {}) {
	let names;
	try {
		names = fs.readdirSync(revs);
	} catch (e) {
		if (e.code === 'ENOENT') return undefined;
		throw e;
	}
	listed();
	let n;
	for (const name of names) {
		const m = REV_NAME.exec(name);
		const k = m ? Number(m[1]) : NaN;
		if (Number.isSafeInteger(k) && (n === undefined || k > n)) n = k;
	}
	return n;
}

/**
 * Whether a project's folder holds a saved board: a revision, or a board.json (a board from before
 * revisions, or a mark, which over an emptied revs/ the API refuses rather than hide). A first mark
 * with no revision and nothing in the history is a first save that stopped before saving anything:
 * no board (where the build still has the board's page, the next first change goes in under it).
 */
export function hasState(stateDir, key) {
	if (!isKey(key)) return false;
	const dir = path.join(path.resolve(stateDir), ...key.split('/'));
	if (newestIn(path.join(dir, 'revs')) !== undefined) return true;
	// betlab's board from before projects (the state folder's own board.json) not moved yet (the move left for the
	// next start) is this board's state: answered (refused while it waits), not taken for no board. Read without
	// waiting (see readNoWait); anything there that is not a regular file (a folder, a FIFO) is something there too,
	// as an unreadable board is. A name that leads nowhere (absent, a link to nothing) is no board.
	if (key === LEGACY_KEY) {
		if (revsAtRoot(path.resolve(stateDir))) return true;
		let raw;
		try {
			raw = readNoWait(path.join(path.resolve(stateDir), 'board.json'));
		} catch (e) {
			if (!['ENOTDIR', 'ELOOP'].includes(e.code)) throw e;
		}
		if (raw === null) return true;
		if (raw !== undefined) {
			let o;
			try {
				o = JSON.parse(raw.toString('utf8'));
			} catch {
				o = undefined;
			}
			if (!isMoveMark(o)) return true;
		}
	}
	const absent = (e) => {
		if (e.code === 'ENOENT') return false;
		throw e;
	};
	// A board.json that is not a regular file but leads somewhere (a link to another board's first mark,
	// say) is something there, which the API refuses rather than hide. A link that leads nowhere is not
	// (read below as absent): a project with no board page stays unknown.
	const named = fs.lstatSync(path.join(dir, 'board.json'), { throwIfNoEntry: false });
	if (named && !named.isFile()) {
		try {
			fs.statSync(path.join(dir, 'board.json'));
			return true;
		} catch (e) {
			if (!['ENOENT', 'ENOTDIR', 'ELOOP'].includes(e.code)) throw e;
			return false;
		}
	}
	let raw;
	try {
		raw = fs.readFileSync(path.join(dir, 'board.json'));
	} catch (e) {
		return absent(e);
	}
	if (!raw.equals(BEGAN_MARK)) return true;
	try {
		return fs.statSync(path.join(dir, 'board-events.jsonl')).size > 0;
	} catch (e) {
		return absent(e);
	}
}

/**
 * The newest finished backup of an earlier move (a backup is put in place whole, by rename) that holds these bytes as its
 * board and this history (bytes, or null for none) as its history, as a backup made now would. Only names a move gives
 * count (before-projects-<time, in UTC>, then the process's id and its count, the id alone or neither in earlier
 * versions; an id and a count are never 0), newest
 * first by their time; a backup that holds anything else is passed over, so a folder put there by hand under such a name
 * (a time no move gave, say) cannot hide one that holds them, and a backup without the history (or with less of it) is
 * not taken for one. Only a folder holding regular files is read (a FIFO would hold the start).
 */
function backupHolding(base, raw, history) {
	let names;
	try {
		// A time a move gives is one toISOString() wrote (its : and . made -): one no calendar has (month 99, say) is none.
		const given = (n) => {
			const m = /^before-projects-(\d{4}-\d{2}-\d{2})T(\d{2})-(\d{2})-(\d{2})-(\d{3})Z(-[1-9]\d*){0,2}$/.exec(n);
			if (!m) return false;
			const iso = `${m[1]}T${m[2]}:${m[3]}:${m[4]}.${m[5]}Z`;
			const t = new Date(iso);
			return !Number.isNaN(t.getTime()) && t.toISOString() === iso;
		};
		names = fs
			.readdirSync(path.join(base, 'backup'))
			.filter(given)
			.sort()
			.reverse();
	} catch {
		return undefined;
	}
	for (const name of names) {
		const dir = path.join(base, 'backup', name);
		try {
			if (!fs.lstatSync(dir).isDirectory()) continue;
			const b = path.join(dir, 'board.json');
			if (!fs.lstatSync(b).isFile() || !fs.readFileSync(b).equals(raw)) continue;
			const e = path.join(dir, 'board-events.jsonl');
			const st = fs.lstatSync(e, { throwIfNoEntry: false });
			if (history === null ? !st : st?.isFile() && fs.readFileSync(e).equals(history)) return dir;
		} catch {
			// gone meanwhile, or not to be read: not this one
		}
	}
	return undefined;
}

const bytesOf = (p) => {
	try {
		return fs.readFileSync(p);
	} catch {
		return undefined;
	}
};

/**
 * A file's bytes, read on a request: opened without waiting (a FIFO put there would otherwise hold the whole
 * server) and read only where it is a regular file. Undefined where nothing is there (ENOENT), null where something
 * other than a regular file is (a folder, a FIFO); any other error is thrown.
 */
function readNoWait(p) {
	let fd;
	try {
		fd = fs.openSync(p, fs.constants.O_RDONLY | (fs.constants.O_NONBLOCK ?? 0));
	} catch (e) {
		if (e.code === 'ENOENT') return undefined;
		throw e;
	}
	try {
		return fs.fstatSync(fd).isFile() ? fs.readFileSync(fd) : null;
	} finally {
		fs.closeSync(fd);
	}
}

/**
 * The first name on a board's way from the state folder (its kind folder, then its project folder) that is a link, or
 * undefined where neither is: a board's kind and project folders must be folders of their own. A link's place can change
 * whenever a folder is made in the state, by this server or another (a link to backup/../x, to y/.., to alpha/revs/..),
 * and the board would then be read and written somewhere else: another project's folder, the folder of backups, the
 * state folder itself. A name not there (or under a plain file) is no link. The state folder itself may be one.
 * `seen` gets what was there on the way (see noteWay): true or false for each folder looked at, null for one that could
 * not be.
 */
function linkOnTheWay(base, key, seen = []) {
	let p = base;
	for (const part of key.split('/')) {
		p = path.join(p, part);
		let st;
		try {
			st = fs.lstatSync(p, { throwIfNoEntry: false });
		} catch (e) {
			if (e.code === 'ENOTDIR') return undefined;
			seen.push(null);
			throw e;
		}
		seen.push(st !== undefined); // what was there, for a first save that follows (see storeOf)
		if (!st) return undefined;
		if (st.isSymbolicLink()) return p;
	}
	return undefined;
}

/** The folder of backups (<state>/backup) must be a folder of its own, as a board's kind and project folders must (see
 * linkOnTheWay): a link there could lead to any folder (a project's, one above the state folder by another real path of it,
 * one not there yet that a folder made later would become), so no board is read or saved, and no move made, until it is
 * a folder or is removed. Throws where it is a link. Not there, or a plain file, holds no copies. */
function backupsAt(base) {
	const b = path.join(base, 'backup');
	const st = fs.lstatSync(b, { throwIfNoEntry: false, bigint: true });
	if (st?.isSymbolicLink()) {
		throw new Error(`${b} is a link: no board is read or saved, and the move waits, until it is a folder of its own or is removed (the copies there could be any board's folder)`);
	}
	return st?.isDirectory() ? st : undefined;
}

/** Tell `saw` (the move's everThere) what a look on betlab's way (linkOnTheWay's or inBackupsOf's `seen`) found: sites/
 * there, and the new place, each there or not to be told (null: one that cannot be looked at, nor the new place under it). */
function noteWay(saw, way) {
	way.forEach((v, i) => {
		if (v === false) return;
		saw.kind = true;
		if (i === 1 || v === null) saw.target = true;
	});
}

/**
 * Whether betlab's new place (sites/betlab) holds revisions with no board.json beside them: put in by hand from the state
 * folder itself (see revsAtRoot and the move's log), or a first save of an earlier version cut short after its revision.
 * The revisions mark goes in there, as a read there would put it, at the start before anything else of the move (see
 * markNewPlace), so no version that reads the new place's board.json (one from before revisions, rolled back to before any
 * request) takes it for no board. Only where the new place is one this version reads (no link on the way,
 * not in the folder of backups, not the state folder itself, a folder with revs/ a folder of its own); elsewhere false,
 * as where the folder of backups is a link (refused on every request, see guard in createBoardApi; markRevisionsBeside
 * passes such a board over too). Undefined where anything looked at throws (an I/O error, say; other than a plain file on
 * the way): revisions may be there with no mark beside them. Looked at afresh each time. `saw`, where given (the move's
 * everThere), is told what every look here found: sites/ and the new place, there or not to be told.
 */
function revisionsUnmarked(base, saw) {
	const target = path.join(base, ...LEGACY_KEY.split('/'));
	// Every look here tells saw what it found (see noteWay), whatever it then decides.
	const way = [];
	const inWay = [];
	try {
		try {
			if (linkOnTheWay(base, LEGACY_KEY, way) || inBackupsOf(base, LEGACY_KEY, inWay)) return false;
		} finally {
			if (saw) {
				noteWay(saw, way);
				noteWay(saw, inWay);
			}
		}
	} catch (e) {
		// The folder of backups a link: refused on every request. A folder that cannot be looked at now: not to be told.
		return e?.code === undefined ? false : undefined;
	}
	try {
		const home = fs.statSync(base, { bigint: true });
		let now;
		try {
			now = fs.statSync(target, { throwIfNoEntry: false, bigint: true });
		} catch (e) {
			if (saw) saw.target = true;
			throw e;
		}
		if (now && saw) saw.kind = saw.target = true;
		if (!now || (now.ino === home.ino && now.dev === home.dev)) return false;
		if (!now.isDirectory()) return false; // a plain file there: no new place, nor revisions in it
		const revs = path.join(target, 'revs');
		if (fs.lstatSync(revs, { throwIfNoEntry: false })?.isDirectory() !== true) return false;
		return fs.lstatSync(path.join(target, 'board.json'), { throwIfNoEntry: false }) === undefined && newestIn(revs) !== undefined;
	} catch (e) {
		// A plain file on the way (sites/, the new place, revs/ made one meanwhile): no new place, nor revisions in it.
		return e?.code === 'ENOTDIR' ? false : undefined;
	}
}

/**
 * At the start, every board but betlab (the move puts its mark in, before the old place's; see revisionsUnmarked) whose
 * revs/ holds a revision with no board.json beside it (a first save of an earlier version cut short after its revision,
 * before its mark) gets the revisions mark, as a read there would put it, so a version that reads board.json (one from
 * before revisions, rolled back to before any request) does not take the board for none. Only a board this version
 * reads: a project key, kind and project folders of their own (no link on the way, see linkOnTheWay), not in the folder
 * of backups (a board that is, or where the folder of backups is a link, is refused on every request), revs/ a folder of
 * its own.
 * Names are folded as a volume that ignores case would fold them (Sites/Alpha, made by hand, is read as sites/alpha
 * there) and looked at under the key's own spelling: one that is no board's on this volume is then not there. Taken
 * meanwhile: what came in is judged by the read. A board whose mark cannot be written, or that cannot be looked at
 * (revs/ not to be listed, say; looked at twice, so one error that passes does not count), stops the start for a person
 * to fix first (see revisionsStop), as does the state folder, or a kind folder of its own that could hold boards, that
 * cannot be listed: a board in it, still reached by its key, could not be told to need the mark.
 */
function markRevisionsBeside(base) {
	// Each look below is made twice where it fails: one error alone (an I/O error that passes) does not stop the start.
	const twice = (look) => {
		try {
			return look();
		} catch {
			return look();
		}
	};
	const list = (p) => {
		try {
			return twice(() => {
				try {
					return [...new Set(fs.readdirSync(p).map(foldName))];
				} catch (e) {
					if (e?.code === 'ENOENT' || e?.code === 'ENOTDIR') return [];
					throw e;
				}
			});
		} catch (e) {
			throw revisionsStop(p, `it cannot be listed (${e?.message ?? e}), so no board in it can be told to need the revisions mark`);
		}
	};
	for (const kind of list(base)) {
		if (!isKey(`${kind}/x`)) continue;
		const kindDir = path.join(base, kind);
		let st;
		try {
			st = twice(() => {
				try {
					return fs.lstatSync(kindDir, { throwIfNoEntry: false });
				} catch (e) {
					if (e?.code === 'ENOTDIR') return undefined;
					throw e;
				}
			});
		} catch (e) {
			throw revisionsStop(kindDir, `it cannot be looked at (${e?.message ?? e})`);
		}
		if (st?.isDirectory() !== true) continue; // not there by this spelling, a file, or a link (refused on every request)
		for (const project of list(kindDir)) {
			const key = `${kind}/${project}`;
			if (!isKey(key) || key === LEGACY_KEY) continue;
			const dir = path.join(base, kind, project);
			const file = path.join(dir, 'board.json');
			const revs = path.join(dir, 'revs');
			// Looked at twice where it fails (see twice).
			let failed;
			for (let tries = 0; tries < 2; tries++) {
				failed = undefined;
				try {
					if (linkOnTheWay(base, key) || inBackupsOf(base, key)) break;
				} catch (e) {
					// The folder of backups a link: refused on every request (see guard in createBoardApi). A folder that
					// cannot be looked at now (an I/O error, say): whether the board needs the mark cannot be told.
					if (e?.code === undefined) break;
					failed = new Error(`whether it is reached through a link, or is in ${path.join(base, 'backup')}, cannot be told (${e?.message ?? e})`);
					continue;
				}
				try {
					if (fs.lstatSync(dir, { throwIfNoEntry: false })?.isDirectory() !== true) break;
					if (fs.lstatSync(revs, { throwIfNoEntry: false })?.isDirectory() !== true) break;
					if (fs.lstatSync(file, { throwIfNoEntry: false }) !== undefined) break;
					if (newestIn(revs) === undefined) break;
					placeRevisionsMark(file);
					break;
				} catch (e) {
					if (e?.code === 'ENOENT' || e?.code === 'ENOTDIR') break; // gone meanwhile: nothing to mark
					failed = new Error(`it could not be looked at, or its revisions marked (${e?.message ?? e})`);
				}
			}
			if (failed) throw revisionsStop(dir, failed.message);
		}
	}
}

/** Whether a board's kind or project folder is the folder of backups (by file number: on a volume that ignores case,
 * Backup/ for backup/, say): a board there would be read and written in a copy of the move. With no link on the way (see
 * linkOnTheWay) and the folder of backups a folder of its own (see backupsAt), no other folder can be in it. Throws
 * where the folder of backups is a link. `seen` gets what was there on the way, as linkOnTheWay's does. */
function inBackupsOf(base, key, seen = []) {
	const backups = backupsAt(base);
	if (!backups) return false;
	let p = base;
	for (const part of key.split('/')) {
		p = path.join(p, part);
		let st;
		try {
			st = fs.lstatSync(p, { throwIfNoEntry: false, bigint: true });
		} catch (e) {
			if (e.code === 'ENOTDIR') return false;
			seen.push(null);
			throw e;
		}
		seen.push(st !== undefined);
		if (!st) return false;
		if (st.dev === backups.dev && st.ino === backups.ino) return true;
	}
	return false;
}

/** Throws where no folder may be made in the state now: where the folder of backups is a link (see backupsAt). Looked at
 * right before every folder this server makes in the state other than backup/ itself. */
function mayMakeFolders(base) {
	backupsAt(base);
}

/** Backups made by this process, so two made in one millisecond (a move left and tried again) are named apart. */
let backupsMade = 0;

/** What stops a start for a person to fix first (a link that leads to no board, a board this account cannot mark). */
class StopStart extends Error {}

/** A first save that cannot go in (its folder cannot be listed or written, say: the cause) under a first mark with no revision under
 * it: another first save between its mark and its revision, or one that stopped there, nothing saved. Tried again a moment
 * later, for FIRST_WAIT_MS at most, out of the queue of requests (see handle), so the server goes on answering meanwhile;
 * with no revision by then, refused for its cause. The folders it waits in (the project folder, and revs/ from the first
 * wait that finds it there) are kept by file number: a try again finds them the same, or the save is refused (a folder
 * put in their place meanwhile, a board restored by hand say, is not the one the change was read from). */
class FirstPending extends Error {
	/** folders: each path with its file number as the look that found no revision found it (see idOf). */
	constructor(cause, folders) {
		super(cause?.message ?? String(cause), { cause });
		this.folders = folders;
	}
	static idOf(p) {
		try {
			const st = fs.lstatSync(p, { throwIfNoEntry: false, bigint: true });
			return st ? `${st.dev}:${st.ino}` : undefined;
		} catch (e) {
			return `error ${e?.code}`;
		}
	}
	/** Throws where a folder held (path to file number, see handle) is another now (or not there, or not to be looked at). */
	static same(held) {
		for (const [p, id] of held) {
			if (id !== undefined && FirstPending.idOf(p) !== id) {
				throw new Error(`${p} changed while this save waited for another first save's revision: not saved (save again)`);
			}
		}
	}
}

/** The revisions mark put in at a start (see markRevisionsBeside, markNewPlace): place() into a free name. False where the
 * name is taken, also where putting it in failed (this account cannot write the folder, say) but the name is there now:
 * another server's first save or start put a mark in meanwhile, and what came in is judged by the read. Otherwise the
 * error is thrown. */
function placeRevisionsMark(file) {
	try {
		return place(REVS_MARK, file);
	} catch (e) {
		let there;
		try {
			there = fs.lstatSync(file, { throwIfNoEntry: false });
		} catch {
			there = undefined;
		}
		if (there === undefined) throw e;
		return false;
	}
}

/** What stops the start where a board's folder may hold revisions with no board.json beside them and the revisions mark
 * cannot be put in there, or whether it does cannot be told: a server running so would leave the board to a version that
 * reads board.json (one from before revisions, rolled back to before any request) as none, or as a place to move the board
 * from before projects into over its revisions. */
function revisionsStop(dir, why) {
	const file = path.join(dir, 'board.json');
	return new StopStart(`${dir}: ${why}. Where ${path.join(dir, 'revs')} holds revisions and ${file} is not there, a version from before revisions would read this board as empty (or move an older board in over it). Make ${dir} and the folders on its way, and its revs/, readable and writable by this account (or put the revisions mark in ${file} by hand: {"moved": "revs/", "board": "the highest revs/<n>.json"}), then start again; do not go back to an earlier version meanwhile`);
}

/**
 * The one-time move of the board from before projects (see the top of this file). Returns 'board' where the move
 * was left for the next start (a copy, the new place or the history's link failed for now, or the new place holds
 * what this version does not read or change there): the board waits for the move. Where the old board could not be
 * read, 'unread': the board waits until the old place reads as the move's mark (with a copy or with none), which
 * another server's start may put in meanwhile, or the next start.
 * Anything else that goes wrong in the move (an I/O error, a board that cannot be replaced, a state folder that
 * cannot be written) stops the move, not the start (but for what is to be fixed first: see StopStart, revisionsStop):
 * a board from before projects still there unmarked (or one that cannot be looked at) waits for the next start
 * ('board'); with none there, the board waits only until the old place is marked ('mark': an older server could begin
 * a board there meanwhile); with the move done, nothing waits (false).
 */
function migrateLegacy(base, seen = {}) {
	try {
		const left = moveLegacy(base, seen);
		return left === true ? 'board' : left === 'unread' ? 'unread' : false;
	} catch (e) {
		if (e instanceof StopStart) throw e;
		const legacy = path.join(base, 'board.json');
		let waits;
		try {
			// Revisions at the root wait whatever board.json says (see revsAtRoot); a mark another server's start put in
			// meanwhile (no board there) ends the wait as the move's own would; one that cannot be read now waits as one
			// the move could not read ('unread').
			waits = revsAtRoot(base) ? 'board' : { none: 'mark', moved: false, board: 'board', unread: 'unread' }[legacyNow(legacy, 'unread')];
		} catch {
			waits = 'board';
		}
		const why = { board: ': left as it is for the next start', unread: ': left as it is until it reads as moved', mark: ': its place is not marked yet' }[waits] ?? '';
		console.error(`board api: the move of ${legacy} stopped (${e?.message ?? e})${why}`);
		return waits;
	}
}

function moveLegacy(base, seen) {
	let deferred = false;
	const legacy = path.join(base, 'board.json');
	const target = path.join(base, ...LEGACY_KEY.split('/'));
	const targetBoard = path.join(target, 'board.json');
	const events = path.join(base, 'board-events.jsonl');
	const targetEvents = path.join(target, 'board-events.jsonl');
	const markText = moveMark;
	// Whether sites/ and the new place were there at any look of this start (markNewPlace's, the first, a step's and its
	// link and backups checks, one again, placeMoved's, backHome's): one seen there is never made by this move, even where a later look (a step looked at
	// again, see lookAgain) finds none (see where it is made).
	const everThere = { kind: false, target: false };
	/** The new place's revisions mark (see revisionsUnmarked), put in at the start before the old place is read, marked or
	 * left as it is: where revisions are there with no board.json beside them, whatever the move does next (marks the old
	 * place, or leaves the old board there beside a new place that differs, or for the next start, as where the old place
	 * cannot be read now), a version that reads board.json
	 * (one from before revisions, rolled back to before any request) neither takes betlab for none nor moves the old board
	 * in over them. Taken meanwhile (another server's start putting the same mark in, say): what came in is judged by the
	 * read. Where it cannot be written, or whether it is needed cannot be told (looked at twice: one error alone, an I/O
	 * error that passes, does not stop the start), the start stops (see revisionsStop). */
	const markNewPlace = () => {
		const unmarked = revisionsUnmarked(base, everThere) ?? revisionsUnmarked(base, everThere);
		if (unmarked === undefined) throw revisionsStop(target, `whether it holds revisions with no board.json beside them cannot be told (it, or its revs/, cannot be looked at or listed)`);
		if (!unmarked) return;
		try {
			placeRevisionsMark(targetBoard);
		} catch (e) {
			throw revisionsStop(target, `the revisions mark could not be put in ${targetBoard} (${e?.message ?? e})`);
		}
	};
	/** Whether two names are two names of one regular file. A link counts as not (linking a link may make a second
	 * link that points elsewhere from the new place, a relative one above all), and so does a name that cannot be
	 * looked at, so the old name is then kept and a broken new place never stops the start, nor the other projects
	 * with it. One name reached twice (the new place a link back to the old folder) is not two names either.
	 * `strict` throws where a name cannot be looked at (other than one under a plain file) instead, where the move
	 * must know (see markWithEvents). */
	const oneFile = (a, b, strict = false) => {
		const at = (p, look = fs.lstatSync) => {
			try {
				return look(p, { throwIfNoEntry: false, bigint: true }); // file numbers past 2^53 stay apart
			} catch (e) {
				if (e.code === 'ENOTDIR') return undefined;
				if (strict) throw e;
				console.error(`board api: could not look at ${p}: ${e?.message ?? e}`);
				return undefined;
			}
		};
		const x = at(a);
		if (!x?.isFile()) return false;
		const y = at(b);
		if (!y?.isFile() || x.ino !== y.ino || x.dev !== y.dev) return false;
		const fa = at(path.dirname(a), fs.statSync);
		const fb = at(path.dirname(b), fs.statSync);
		const oneFolder = !fa || !fb || (fa.ino === fb.ino && fa.dev === fb.dev);
		return !(oneFolder && foldName(path.basename(a)) === foldName(path.basename(b)));
	};
	/** The old name of a history already in the new place (as one file) is removed. */
	const dropOldEvents = () => {
		if (!oneFile(events, targetEvents)) return;
		try {
			quietUnlink(events);
		} catch (e) {
			// The history stays under both names (one file): the next start drops the old one.
			console.error(`board api: could not remove ${events}: ${e?.message ?? e}`);
		}
	};
	// The new place's revisions mark before anything else of the move (an error there, making the state folder or the
	// old place's look below say, would leave the start going on without it: no later look marks betlab, see
	// markRevisionsBeside); each step puts it in again where it went missing since.
	markNewPlace();
	fs.mkdirSync(base, { recursive: true });
	sweep(base); // a mark a killed server was still writing
	sweep(path.join(base, 'backup')); // a backup a killed server was still writing
	// A board from before projects that is a link to nothing is not absent: an older version would read it as no
	// board, and a mark cannot go in its place. Looked at first, so nothing below goes on past it.
	const linkToNothing = () => {
		if (!fs.lstatSync(legacy, { throwIfNoEntry: false })?.isSymbolicLink()) return false;
		try {
			fs.statSync(legacy);
			return false;
		} catch {
			return true; // not there, or not to be reached (through a file, a loop, a folder not entered)
		}
	};
	const refuseLink = () => {
		throw new StopStart(`${legacy} is a link that leads to no board: replace it with a regular file holding the board (or remove it if there is none), then start again`);
	};
	if (linkToNothing()) refuseLink();
	// A new place that is the old folder itself (a link back to it) is no new place: its board would be the one
	// the mark goes over, its history the name the move removes. Left for a person to look at.
	// (Not there, or under a plain file: no new place yet, so not the old folder.) A new place that cannot be looked
	// at now (an I/O error, say) may be the old folder itself: a board from before projects is then neither moved
	// nor marked, and the move is left for the next start (the board waits; see step). With none there, or the move
	// done, there is nothing the mark could cover, and the start goes on as it would.
	let at;
	let unsure;
	try {
		at = fs.statSync(target, { throwIfNoEntry: false, bigint: true });
	} catch (e) {
		unsure = e;
	}
	const home = fs.statSync(base, { bigint: true });
	if (at && at.ino === home.ino && at.dev === home.dev) {
		console.error(`board api: ${legacy} left as it is: ${target} is ${base} itself`);
		// A board from before projects there waits, as any the move leaves (anything there but the move's mark, a
		// revisions mark included): were the link made a folder while this server runs and the board put aside, betlab
		// would otherwise read as a new, empty board, and a change go in without the old one.
		if (revsAtRoot(base)) return true;
		return legacyNow(legacy) === 'board';
	}
	/** Looked at again before the board is put in and before the mark goes in: a new place that led nowhere above may
	 * lead to the old folder once a folder is made on its way (the folder of backups, made for the copy, say, under a
	 * link to backup/..). Where it is, or that cannot be told, nothing more is put in or marked (the board waits). */
	if (at !== undefined || unsure !== undefined) everThere.target = true;
	const backHome = () => {
		let now;
		try {
			now = fs.statSync(target, { throwIfNoEntry: false, bigint: true });
		} catch (e) {
			everThere.target = true; // not to be told: never made
			if (e.code === 'ENOTDIR') return false; // under a plain file: no new place, so not the old folder
			console.error(`board api: ${legacy} left as it is: ${target} cannot be looked at (${e?.message ?? e})`);
			return true;
		}
		if (now !== undefined) everThere.target = true;
		if (now === undefined || now.ino !== home.ino || now.dev !== home.dev) return false;
		console.error(`board api: ${legacy} left as it is: ${target} is ${base} itself (now)`);
		return true;
	};
	// Two servers starting at once may both run this. Each step either puts something under a name
	// that is still free (a link) or does what the other would do too, so the move ends the same.
	/** Where the new place leads now: its file number, or that it is not there, or the error that looking gives. */
	const placeNow = () => {
		let now;
		try {
			const st = fs.statSync(target, { throwIfNoEntry: false, bigint: true });
			now = st ? `${st.dev}:${st.ino}` : 'none';
		} catch (e) {
			now = `error ${e?.code}`;
		}
		// Recorded at every look (see everThere): there, or not to be told.
		if (now !== 'none') everThere.target = true;
		try {
			if (fs.lstatSync(path.dirname(target), { throwIfNoEntry: false }) !== undefined) everThere.kind = true;
		} catch {
			everThere.kind = true;
		}
		return now;
	};
	const step = (again) => {
		// Where the new place leads as this step looks at it. Making the copy can make a new place that led nowhere lead
		// somewhere (a link to backup/../x, say, where backup/ was not there): all this step saw of it would then be of
		// another place, so where it leads elsewhere once the copy is made, the move is looked at again (see placeMoved).
		const seenAt = placeNow();
		const placeMoved = () => {
			if (placeNow() === seenAt) return false;
			console.error(`board api: ${target} leads elsewhere now that the copy is made: the move is looked at again`);
			return true;
		};
		// The old board changed while the move looked at it (another server's move or save, say, or it could not be
		// read again): looked at once more; where that happens again, the move is left for the next start (the
		// board waits), as a board may stand there unmarked.
		const lookAgain = () => {
			if (!again) return step(true);
			console.error(`board api: ${legacy} left as it is: it kept changing while the move looked at it`);
			deferred = true;
		};
		// The new place's revisions mark first (see markNewPlace), whatever the old place holds (nothing, the move's mark,
		// a board from before projects, or what cannot be read now) and whatever comes of the move below.
		markNewPlace();
		let raw;
		try {
			raw = fs.readFileSync(legacy);
		} catch (e) {
			if (e.code !== 'ENOENT') {
				// Unreadable is not absent: a board may be there, so nothing is marked. The move is left for the
				// next start, and the start (the other projects with it) goes on. The board waits until the old place
				// reads as the move's mark ('unread', see migrateLegacy): another server's start may mark it meanwhile,
				// with a copy or with none (no board there), and the error may pass.
				console.error(`board api: ${legacy} left as it is: it cannot be read (${e?.message ?? e})`);
				deferred = 'unread';
				return;
			}
			if (linkToNothing()) refuseLink(); // nor is a link that leads to nothing (see above)
		}
		let parsed;
		try {
			parsed = raw === undefined ? undefined : JSON.parse(raw.toString('utf8'));
		} catch {
			parsed = undefined;
		}
		// Revisions at the root (see revsAtRoot), or a mark there other than the move's (a revisions mark): betlab saved in
		// the state folder itself by a server of an earlier version, through sites/betlab leading back to it. No board to
		// move, and its revisions are not where betlab is read, whatever board.json says (taken away, or a move's mark):
		// nothing is marked or moved, left for a person to put in place.
		if (revsAtRoot(base) || (isObj(parsed) && parsed.moved !== undefined && !isMoveMark(parsed))) {
			console.error(`board api: ${legacy} left as it is: the ${LEGACY_KEY} board was saved in ${base} itself (revisions in ${path.join(base, 'revs')}, by a server of an earlier version), not moved: with no server running, copy the state folder elsewhere first; then, only where ${path.dirname(target)} and ${target} are both folders of their own, not links (make them if they are not there), and ${target} is empty, move the revision files (<n>.json) in ${path.join(base, 'revs')} into ${path.join(target, 'revs')} (made) and board-events.jsonl (if there) from ${base} into ${target} — anything else in ${path.join(base, 'revs')} (a project folder of the kind named revs, say) stays —, and board.json with them only where it is a revisions mark ("moved": "revs/") — where it holds a board (saved beside the revisions), put that in ${target}/revs/ by hand as a revision numbered above the highest there and no lower than its own highest request number (r<n>), its rev set to that number (see serve/STATE.md), and take it away from ${base}; a move's mark stays —, then start again; where anything is in ${target} (a board saved there meanwhile, say), move nothing, and choose which board to keep`);
			deferred = true;
			return;
		}
		if (raw === undefined) {
			// No board from before projects: mark the place anyway, so an older server started on
			// this folder cannot begin a betlab board there that this version would never read. The
			// mark goes in only if the name is still free; a board saved there meanwhile is judged
			// like any other.
			// The new place's revisions mark is in (above): no look again for it (another server's start may take both
			// names just before this one).
			if (!place(markText(null), legacy)) lookAgain();
			return;
		}
		if (isMoveMark(parsed)) {
			dropOldEvents(); // a move stopped between its mark and this
			return;
		}
		if (unsure) {
			console.error(`board api: ${legacy} left as it is: ${target} cannot be looked at (${unsure?.message ?? unsure})`);
			deferred = true;
			return;
		}
		// A new place through a link (sites/ or sites/betlab/ a link) is refused on every request (see linkOnTheWay): a board
		// moved there would be out of reach behind the mark, and where it leads may change as folders are made (the copy's,
		// say). Left for a person to look at, as is one where that cannot be told.
		let linked;
		const way = [];
		try {
			linked = linkOnTheWay(base, LEGACY_KEY, way);
		} catch (e) {
			linked = e;
		}
		noteWay(everThere, way); // a look of this start (see everThere)
		if (linked) {
			const what = linked instanceof Error ? `whether ${target} is reached through a link cannot be told (${linked.message})` : `${linked} is a link`;
			console.error(`board api: ${legacy} left as it is: ${what}: make it a folder of its own, then start again`);
			deferred = true;
			return;
		}
		// A new place that is the folder of backups, or a folder of backups that is a link, is refused on every request (see
		// storeOf): a board moved there would be out of reach behind the mark. Left for a person to look at, as is one where
		// that cannot be told.
		let intoBackups;
		const inWay = [];
		try {
			intoBackups = inBackupsOf(base, LEGACY_KEY, inWay);
		} catch (e) {
			intoBackups = e;
		}
		noteWay(everThere, inWay);
		if (intoBackups) {
			const what = intoBackups instanceof Error ? intoBackups.message : `${target} is in ${path.join(base, 'backup')}: make it a folder of its own`;
			console.error(`board api: ${legacy} left as it is: ${what}; then start again`);
			deferred = true;
			return;
		}
		// The mark must read to every account as the board did; where it could not, nothing is moved
		// (nor is a move cut short finished).
		// Another server that finished the move meanwhile is no reason to stop: the move is looked at again.
		const mayMark = () => {
			let can;
			try {
				can = canTakeOn(legacy);
			} catch (e) {
				if (!bytesOf(legacy)?.equals(raw)) return false;
				throw e;
			}
			if (can) return true;
			if (!bytesOf(legacy)?.equals(raw)) return false;
			throw new StopStart(`${legacy} is a link, another account's, or in a group a new file here cannot be given: start this version once as an account that owns it and is in its group (or make it a file of this account and one of its groups)`);
		};
		// Only over the old board as this move read it (raw): a mark another server's move put in meanwhile (naming its own
		// copy), or anything else, is not replaced, and the move is looked at again. That look and the mark taking its
		// place are made holding the move's lock (see moveLock), so two starts never both find the old board and both put
		// their mark over it. Where the lock cannot be had, the move is left for the next start (undefined, as in
		// markWithEvents).
		const markOld = (backup) => {
			let held;
			try {
				held = moveLock(base);
				if (!held.release) {
					console.error(`board api: ${legacy} left as it is: ${held.why}`);
					deferred = true;
					return undefined;
				}
				return replace(markText(path.relative(base, backup)), legacy, raw);
			} catch (e) {
				if (bytesOf(legacy)?.equals(raw)) throw e;
				return false;
			} finally {
				held?.release?.();
			}
		};
		// The old history goes with the mark: linked into the new place first (a free name only;
		// another server's link of this same file is the move itself, anything else stays), then the
		// mark, then the old name removed. Where the mark does not go in, the history stays under both
		// names (one file, so nothing is lost and nothing is taken from the old place) and the next start
		// finishes the move. The link is never taken back: another server may have finished the move
		// meanwhile, and the new name would then be the history's only one. Only a regular file is
		// linked; a history that is a link (or anything else) stays where it is (the backup holds a copy of
		// a link's file, nothing of a folder).
		const markWithEvents = (backup) => {
			// A history that cannot be looked at (an I/O error, say) leaves the move for the next start, as a
			// link that fails below does.
			const leave = (e) => {
				console.error(`board api: ${legacy} left as it is: its history could not be looked at (${e?.message ?? e})`);
				deferred = true;
				return undefined;
			};
			let was;
			let both = false;
			try {
				was = fs.lstatSync(events, { throwIfNoEntry: false });
				// Whether it is already under both names: not knowing (an I/O error, say) is no history of the
				// new place's own (the mark would go in, and the old name go once it can be looked at again).
				if (was?.isFile()) both = oneFile(events, targetEvents, true);
			} catch (e) {
				return leave(e);
			}
			if (was && !was.isFile()) {
				console.error(`board api: ${events} left as it is (not a regular file)`);
			} else if (was && !both) {
				// (Already under both names, from a move cut short: nothing to link, so a new place that
				// cannot be written does not stop the move being finished.)
				// Linked first under a name of this process and looked at there, then linked to the name
				// the history is read under: where the old name became a link meanwhile (linking a link
				// makes a link that points elsewhere from here), nothing is put under that name, and only
				// this process's own name is removed again.
				// A history of its own already at the new place stays, and so does the old one (nothing is
				// linked, so a new place that cannot be written does not stop the move either).
				let theirs;
				try {
					theirs = fs.lstatSync(targetEvents, { throwIfNoEntry: false });
				} catch (e) {
					return leave(e);
				}
				if (theirs) {
					console.error(`board api: ${events} left as it is (${targetEvents} exists)`);
				} else {
					const own = tmpIn(target);
					try {
						fs.linkSync(events, own);
						if (!fs.lstatSync(own).isFile()) {
							console.error(`board api: ${events} left as it is (not a regular file)`);
						} else {
							try {
								fs.linkSync(own, targetEvents);
							} catch (e) {
								if (e.code !== 'EEXIST') throw e;
								// Put there meanwhile: another server's link of this history (the move itself), or a
								// history of its own; not knowing which (an I/O error) leaves the move (below).
								if (!oneFile(events, targetEvents, true)) console.error(`board api: ${events} left as it is (${targetEvents} exists)`);
							}
						}
					} catch (e) {
						if (e.code === 'EXDEV') {
							// The new place on another device: the history cannot be linked there, ever. It stays
							// where it is (nothing lost), and the move goes on.
							console.error(`board api: ${events} left as it is (${target}/ is on another device)`);
						} else if (e.code !== 'ENOENT') {
							// (ENOENT: gone meanwhile, moved by another server.) Any other failure (a new place
							// that cannot be written, say) leaves the old board unmarked and its history where it
							// is, and the start goes on; the next start finishes the move.
							console.error(`board api: ${legacy} left as it is: its history could not be linked into ${target}/ (${e?.message ?? e})`);
							deferred = true;
							return undefined;
						}
					} finally {
						quietUnlink(own);
					}
				}
			}
			// The old name goes only under this server's mark: where the old board changed meanwhile (or
			// could not be read again), the move is looked at again, and a mark another server put in
			// drops it there. Returns whether the mark went in, or undefined where the move is left for the
			// next start (above).
			const marked = markOld(backup);
			if (marked) dropOldEvents();
			return marked;
		};
		// The new place must be one this version reads and changes: a revs/ there that is not a folder, or a
		// board.json or history that is not a regular file (a link, say), is refused there (see load), so a
		// board moved in would be out of reach. Left for a person to look at before anything is moved or marked,
		// as is a new place that cannot be looked at (a revs/ that cannot be listed, say): the old board stays
		// as it is, and the start (the other projects with it) goes on. The board waits until a start moves it:
		// what the new place shows meanwhile (an empty board, where only a history link is there) is not it.
		let placed;
		let newestThere;
		try {
			for (const [p, own, what] of [
				[path.join(target, 'revs'), (st) => st.isDirectory(), 'a folder'],
				[targetBoard, (st) => st.isFile(), 'a regular file'],
				[targetEvents, (st) => st.isFile(), 'a regular file']
			]) {
				const st = fs.lstatSync(p, { throwIfNoEntry: false });
				if (st && !own(st)) {
					console.error(`board api: ${legacy} left as it is: ${p} is not ${what} (a link, say)`);
					deferred = true;
					return;
				}
			}
			placed = fs.lstatSync(targetBoard, { throwIfNoEntry: false });
			newestThere = newestIn(path.join(target, 'revs'));
		} catch (e) {
			console.error(`board api: ${legacy} left as it is: ${target}/ cannot be looked at (${e?.message ?? e})`);
			deferred = true;
			return;
		}
		// The backup is written in a temporary folder and put in place whole. Its name carries this
		// process's id and count, so two servers starting in the same millisecond do not meet, nor two
		// backups of one process.
		/** The history a backup made now copies (see makeBackup): bytes, or null where it copies none. */
		const historyNow = () => {
			let st;
			try {
				st = fs.statSync(events);
			} catch (e) {
				const named = fs.lstatSync(events, { throwIfNoEntry: false });
				if (e.code === 'ENOTDIR' || e.code === 'ELOOP' || (e.code === 'ENOENT' && named)) return null;
				if (e.code !== 'ENOENT') throw e;
				const theirs = fs.lstatSync(targetEvents, { throwIfNoEntry: false });
				if (!theirs) return null;
				if (!theirs.isFile()) throw new Error(`${targetEvents} is not a regular file`);
				return fs.readFileSync(targetEvents);
			}
			return st.isFile() ? fs.readFileSync(events) : null;
		};
		const makeBackup = () => {
			const stamp = new Date().toISOString().replace(/[:.]/g, '-');
			const backupDir = path.join(base, 'backup');
			const backup = path.join(backupDir, `before-projects-${stamp}-${process.pid}-${++backupsMade}`);
			fs.mkdirSync(backupDir, { recursive: true });
			const backupTmp = tmpIn(backupDir);
			try {
				fs.mkdirSync(backupTmp);
				fs.writeFileSync(path.join(backupTmp, 'board.json'), raw);
				// A history that is not a file (a folder, say), or a link that cannot be followed (through a
				// file, a loop), is not copied; the move leaves it where it is.
				let history;
				let unreachable = false;
				try {
					history = fs.statSync(events); // throwIfNoEntry: false would pass ENOTDIR off as absent
				} catch (e) {
					// Absent is copied from where another server may have moved it (below); a link that is
					// there but leads nowhere (not there, through a file, a loop) is not. Any other error stops
					// the move before the mark goes in.
					const named = fs.lstatSync(events, { throwIfNoEntry: false });
					if (e.code === 'ENOTDIR' || e.code === 'ELOOP' || (e.code === 'ENOENT' && named)) unreachable = true;
					else if (e.code !== 'ENOENT') throw e;
				}
				try {
					if (unreachable || (history && !history.isFile())) {
						console.error(`board api: backup without history (${events} is not a regular file, or cannot be followed)`);
					} else {
						fs.copyFileSync(events, path.join(backupTmp, 'board-events.jsonl'));
					}
				} catch (e) {
					if (e.code !== 'ENOENT') throw e;
					// None, or moved to the new place by another server meanwhile. Then this backup only
					// duplicates that server's, made first; the history is copied from there (it may hold changes
					// saved since, never fewer than before projects). Where it is there but cannot be copied (EACCES,
					// EIO, say), no backup is made: the move is left for the next start rather than marked under a copy
					// without its history.
					try {
						fs.copyFileSync(targetEvents, path.join(backupTmp, 'board-events.jsonl'));
					} catch (e2) {
						if (e2.code !== 'ENOENT') throw e2;
					}
				}
				fs.renameSync(backupTmp, backup);
			} finally {
				quietRm(backupTmp);
			}
			return backup;
		};
		if (placed || newestThere !== undefined) {
			// A move cut short after the board went in but before the mark: the old board's bytes are at the
			// new place, as its board.json (nothing read there since), or as the revision the first read
			// there made of it (named after the board's own rev; a server went on serving while the move
			// could not be finished, say no copy could be made). Marking the old board then loses nothing:
			// finish the move, under the newest backup that holds these bytes, or a new one (a new board
			// put there by hand, say a link made a file holding the board, has none). Only where the new
			// place reads as load reads it: with no revisions, its board.json; with revisions, under a mark
			// (or none) or a board.json that is that first revision byte for byte. Anything else (a board
			// saved beside revisions it was not made into, say) is refused there, so the move would end
			// where nothing can be read: left for a person to look at, as is a new board that is not a file
			// (a link back to the old one say, which the mark would then cover, turned away above).
			// The new place is read as it is: a name that is not there reads as absent, but one that cannot be read
			// now (an I/O error, say) is no board that differs (a later request may read it, and serve that place
			// beside the old board, unmarked): the move is left for the next start (below).
			const there = (p) => {
				try {
					return fs.readFileSync(p);
				} catch (e) {
					if (e.code === 'ENOENT') return undefined;
					throw e;
				}
			};
			const sameThere = (p) => there(p)?.equals(raw) === true;
			const noRevisions = newestThere === undefined;
			const markThere = () => {
				if (!placed) return true;
				const bytes = there(targetBoard);
				let o;
				try {
					o = JSON.parse(bytes?.toString('utf8'));
				} catch {
					o = undefined;
				}
				return isObj(o) && o.moved !== undefined;
			};
			// Looked at only where needed, and only a regular file counts: a name there that is not one (a folder,
			// a FIFO, say) is not read (a FIFO would hold the start) and is not the first revision.
			const madeFirst = () => {
				if (!Number.isSafeInteger(parsed?.rev)) return false;
				const first = path.join(target, 'revs', `${parsed.rev}.json`);
				return fs.lstatSync(first, { throwIfNoEntry: false })?.isFile() === true && sameThere(first);
			};
			// With revisions there, the board then read is the newest: one that cannot be read as it (a file that
			// cannot be opened, say) would leave the board unreadable behind the mark, where the old board still read.
			// It must be a regular file itself: this server never makes a revision a link, and a link may lead to a
			// name the move removes (the old history's, say), so the board would be unreadable right after the mark.
			const newestReads = () => {
				const p = path.join(target, 'revs', `${newestThere}.json`);
				if (!fs.lstatSync(p).isFile()) throw new Error(`${p} is not a regular file (a link, say)`);
				const bytes = fs.readFileSync(p, 'utf8');
				let s;
				try {
					s = JSON.parse(bytes);
				} catch {
					s = undefined;
				}
				if (!whole(s) || s.rev !== newestThere) throw new Error(`${p} holds no board of revision ${newestThere}`);
			};
			// A first save there that stopped before saving anything (its first mark alone: no revision, nothing in
			// the history) is no board, nor a place to move one into: anything this start put there could meet another
			// server's start, or a save, doing the same (below).
			let finish;
			let stoppedThere = false;
			try {
				const boardIsOld = placed?.isFile() === true && sameThere(targetBoard);
				finish = (boardIsOld && noRevisions) || ((boardIsOld || markThere()) && madeFirst());
				if (!finish && noRevisions && placed?.isFile() && there(targetBoard)?.equals(BEGAN_MARK)) {
					const history = fs.statSync(targetEvents, { throwIfNoEntry: false });
					stoppedThere = !history || history.size === 0;
				}
				if (finish && !noRevisions) newestReads();
			} catch (e) {
				console.error(`board api: ${legacy} left as it is: the board at ${target}/ cannot be read (${e?.message ?? e})`);
				deferred = true;
				return;
			}
			if (finish) {
				if (!mayMark()) return lookAgain();
				// Reused only where it holds the history as a backup made now would (the old one where it can be followed
				// to a regular file; where none is there, the new place's; otherwise none); not knowing it makes one.
				let backup;
				try {
					backup = backupHolding(base, raw, historyNow());
				} catch (e) {
					console.error(`board api: ${events} could not be looked at for the backup (${e?.message ?? e})`);
				}
				if (!backup) {
					// No copy, no mark: the old board stays as it is, and the start (the other projects with it)
					// goes on, as when nothing could be finished.
					try {
						backup = makeBackup();
					} catch (e) {
						console.error(`board api: ${legacy} left as it is: no copy could be made (${e?.message ?? e})`);
						deferred = true;
						return;
					}
					if (placeMoved()) return lookAgain();
				}
				if (backHome()) {
					deferred = true;
					return;
				}
				if (!noRevisions && !placed) {
					// Revisions there and no board.json as this step looked (the mark markNewPlace put in taken away since, say):
					// the revisions mark goes in before the old place's, as there. Taken meanwhile: looked at again.
					try {
						if (!placeRevisionsMark(targetBoard)) return lookAgain();
					} catch (e) {
						throw revisionsStop(target, `the revisions mark could not be put in ${targetBoard} (${e?.message ?? e})`);
					}
				}
				const marked = markWithEvents(backup);
				if (marked === undefined) return;
				if (!marked) return lookAgain();
				console.log(`board api: finished moving ${legacy} to ${target}/ (copy in ${backup})`);
				return;
			}
			if (stoppedThere) {
				// Not shown as the board (an empty one, which a change would build on without the old board): the move is
				// left for one person (the board waits), who, from the check to the start, alone, moves that mark away with
				// every server on the folder stopped, once it is seen to be still that mark (STATE.md); the next start then
				// moves the old board. Moved, not removed: a board put there since is kept wherever it goes.
				console.error(`board api: ${legacy} left as it is: ${targetBoard} is only the first mark of a first save that stopped (no revision, no history): one person, alone from the check to the start: with every server on this folder stopped, check that it still holds only that mark ("began": "empty") and that ${target}/ still holds no revision, move it out of the state folder (keep it), then start again`);
				deferred = true;
				return;
			}
			console.error(`board api: ${legacy} left as it is: ${target}/ already holds a board that differs`);
			// What the start left here (this name, these bytes) is no board put there since: requests serve the new
			// place's board past it (see storeOf).
			try {
				const st = fs.lstatSync(legacy, { bigint: true });
				seen.left = { dev: st.dev, ino: st.ino, raw };
			} catch (e) {
				console.error(`board api: could not look at ${legacy} again: ${e?.message ?? e}`);
			}
			return;
		}
		if (!mayMark()) return lookAgain();
		// No copy, no move: the old board stays as it is, and the start goes on (as in a move cut short).
		let backup;
		try {
			backup = makeBackup();
		} catch (e) {
			console.error(`board api: ${legacy} left as it is: no copy could be made (${e?.message ?? e})`);
			deferred = true;
			return;
		}
		// What was seen of the new place above is of the place it leads to now (the copy is one more where it is looked at
		// again).
		if (placeMoved()) return lookAgain();
		// The board goes in whole, into a free name only: a board another server put there meanwhile
		// is judged, not replaced. Then the old place is marked, the history with it.
		// A new place the board cannot be put in (a folder that cannot be written, say) leaves the old board as
		// it is (the copy stays, one more), and the start goes on.
		let put;
		try {
			// Made only where no look of this start saw it (everThere) nor is it there now, and then only once
			// mayMakeFolders lets it (one there is used as it is; one gone since a look saw it is not made again: putting
			// the board in fails and the move waits).
			if (!everThere.target && !fs.existsSync(target)) {
				mayMakeFolders(base);
				// One at a time, none recursive: sites/ only where no look of this start saw one (one gone since fails the
				// new place's mkdir, ENOENT: the move waits); one made meanwhile (EEXIST) is used.
				const make = (p) => {
					try {
						fs.mkdirSync(p);
					} catch (e) {
						if (e.code !== 'EEXIST') throw e;
					}
				};
				if (!everThere.kind) make(path.dirname(target));
				everThere.kind = true;
				make(target);
				everThere.target = true; // made: one taken away since is not made again, by a later look either
			}
			// Made now, it is looked at again: a folder of backups made a link meanwhile would hold the board behind the mark.
			const madeWay = [];
			try {
				if (inBackupsOf(base, LEGACY_KEY, madeWay)) throw new Error(`${target} is in ${path.join(base, 'backup')}`);
			} finally {
				noteWay(everThere, madeWay);
			}
			// And the old folder itself (see backHome): the board would be put over itself, and the mark then go over it.
			if (backHome()) {
				deferred = true;
				return;
			}
			put = place(raw, targetBoard);
		} catch (e) {
			console.error(`board api: ${legacy} left as it is: the board could not be put in ${target}/ (${e?.message ?? e})`);
			deferred = true;
			return;
		}
		if (!put) return lookAgain();
		if (backHome()) {
			deferred = true;
			return;
		}
		const marked = markWithEvents(backup);
		if (marked === undefined) return;
		if (!marked) return lookAgain();
		console.log(`board api: moved ${legacy} to ${target}/ (copy in ${backup})`);
	};
	step(false);
	return deferred;
}

class BadRequest extends Error {
	/** `state`: the board as it is, for a page whose change was refused because it had not seen it. */
	constructor(message, status = 400, state = undefined) {
		super(message);
		this.status = status;
		this.state = state;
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

/**
 * `was`: the text a changed note (or request) was written over, null where there was none. With it the change is
 * refused if the board holds another by now (see refuseUnseen); a page or a hand that leaves it out writes over
 * whatever is there.
 */
function wasText(body, field) {
	if (!('was' in body)) return;
	if (!isObj(body.patch) || !(field in body.patch)) fail(`was goes with patch.${field}`);
	if (body.was !== null) str(body.was, MAX_TEXT, 'was');
}

/** Validate a POST body for the store `key` (a project's board, or COMMON) and return the op, or throw BadRequest. */
export function validate(body, key) {
	if (!isObj(body)) fail('body must be a JSON object');
	if (key === COMMON) {
		// a discarded style canvas or piece, or one brought back: nothing else
		onlyKeys(body, ['op', 'id', 'patch'], 'body');
		if (body.op !== 'item') fail('the common store takes only item');
		id(body.id, TASTE_TARGET, 'id');
		onlyKeys(body.patch, ['bucket'], 'patch');
		if (body.patch.bucket !== 'drop' && body.patch.bucket !== null) fail('bad patch.bucket');
		return body;
	}
	switch (body.op) {
		case 'item': {
			onlyKeys(body, ['op', 'id', 'patch', 'was', 'seed'], 'body');
			id(body.id, ITEM_ID, 'id');
			// null clears the element's own bucket (it then follows its study again).
			itemFields(body.patch, 'patch');
			wasText(body, 'note');
			// `seed`: pages built while verdicts were still saved along with a change send it. It is
			// accepted, so those pages keep working, and not used.
			delete body.seed;
			return body;
		}
		case 'request.add': {
			onlyKeys(body, ['op', 'targets', 'text'], 'body');
			if (!Array.isArray(body.targets) || body.targets.length > MAX_TARGETS) fail('bad targets');
			body.targets.forEach((t) => {
				if (typeof t !== 'string' || !(ITEM_ID.test(t) || PIN_ID.test(t) || TASTE_TARGET.test(t))) fail('bad target');
			});
			if (new Set(body.targets).size !== body.targets.length) fail('a target is named twice');
			str(body.text, MAX_TEXT, 'text');
			if (body.targets.length === 0 && body.text.trim() === '') fail('empty request');
			return body;
		}
		case 'request.set': {
			onlyKeys(body, ['op', 'id', 'patch', 'was'], 'body');
			id(body.id, REQUEST_ID, 'id');
			const p = body.patch;
			onlyKeys(p, ['status', 'reply', 'text'], 'patch');
			if ('status' in p && !STATUSES.includes(p.status)) fail('bad patch.status');
			if ('reply' in p) str(p.reply, MAX_REPLY, 'patch.reply');
			if ('text' in p) str(p.text, MAX_TEXT, 'patch.text');
			wasText(body, 'text');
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

/** A text sent with what it was written over goes only over that (or where it is already): the board holds another by
 * now, so somebody else's, which whoever wrote this one has not seen. */
function refuseUnseen(s, op, there, text) {
	const now = there ?? null;
	if (op.was !== undefined && now !== op.was && now !== text) throw new BadRequest('the text was changed meanwhile', 409, s);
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
			refuseUnseen(s, op, cur?.note, op.patch.note);
			const from = cur && cur.bucket !== undefined && cur.bt === undefined ? { ...cur, bt: cur.t ?? '' } : cur;
			s.items[op.id] = { ...from, ...op.patch, t: now };
			if (op.patch.bucket === null) delete s.items[op.id].bucket;
			if ('bucket' in op.patch) s.items[op.id].bt = now;
			break;
		}
		case 'request.add': {
			const req = { id: `r${rev}`, t: now, targets: op.targets, text: op.text, status: 'open' };
			// Taken only on a board put in by hand under too low a revision number (STATE.md says how to number it): refused,
			// rather than saved as a board no read accepts (two requests under one id).
			if (s.requests.some((x) => x.id === req.id)) {
				throw new Error(`request id ${req.id} is taken already on revision ${s.rev} (a board put in by hand under too low a number?): renumber that revision as serve/STATE.md says`);
			}
			s.requests.push(req);
			s.rev = rev;
			return { newId: req.id };
		}
		case 'request.set': {
			const r = s.requests.find((x) => x.id === op.id);
			if (!r) throw new BadRequest('no such request', 404);
			refuseUnseen(s, op, r.text, op.patch.text);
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

/** Whether a state folder is the one the installer gives the preview's servers (serve/install.sh): the boards people
 * decide on. Asked at each change, by the folder itself, so a link to it is it too. */
function isReal(dir) {
	const [here, real] = [dir, path.join(os.homedir(), 'Library/Application Support/betlab-site')].map((p) => {
		try {
			return fs.statSync(p);
		} catch {
			return undefined;
		}
	});
	return !!here && !!real && here.dev === real.dev && here.ino === real.ino;
}

export function createBoardApi(stateDir) {
	const base = path.resolve(stateDir);
	fs.mkdirSync(base, { recursive: true });
	// What killed servers left under temporary names anywhere in the state is swept at the start (first, before the move
	// and the revisions marks: what they left may be what keeps a mark from going in, a quota of files full say),
	// every minute while this server runs (so a board that is only read is swept too), and before a
	// change to any board when a minute has passed or a name is waiting to age.
	// The folders of the boards this server answered for are swept too, though a listing of the
	// state may not reach them (a kind folder that can be entered but not listed, say).
	// Timed by a clock that never goes back (performance.now), not the time of day: a clock set back puts off no sweep.
	let sweptAt = -Infinity;
	const answered = new Set();
	const sweepIfDue = () => {
		if (performance.now() - sweptAt <= STALE_MS) return;
		let pending = sweepState(base);
		for (const dir of answered) {
			if (sweep(dir)) pending = true;
			if (sweep(path.join(dir, 'revs'))) pending = true;
		}
		sweptAt = pending ? -Infinity : performance.now();
	};
	sweepIfDue();
	const nameOf = namesIn(path.join(base, 'people.json'));
	const seen = {};
	const moveDeferred = migrateLegacy(base, seen);
	markRevisionsBeside(base);
	setInterval(sweepIfDue, STALE_MS + 1000).unref();

	/** One project's state: its folder, read and write. A project folder that is the state folder itself (a link
	 * back to it) is not one: the board from before projects there is left for a person to look at, as the move
	 * left it, and is neither read into a revision nor written. Both are looked at on every request, as a link can
	 * come later (the state folder's own path may be a link that is moved too). */
	const stores = new Map();
	/** A board whose kind or project folder is a link (see linkOnTheWay), or whose project folder is in the folder of
	 * backups, is refused. With no link on the way, no two projects are one folder (betlab's under another name, say),
	 * and making a folder moves no board. Looked at on every request and again once a new board's folder is made (see
	 * makeStore's begin). */
	const guard = (key, dir, seen, inSeen) => {
		const link = linkOnTheWay(base, key, seen);
		if (link) throw new Error(`${link} is a link: a board's kind and project folders must be folders of their own (make it one, or move it away)`);
		if (inBackupsOf(base, key, inSeen)) throw new Error(`${dir} is ${path.join(base, 'backup')}, or in it: the copies there are not boards`);
	};
	/** The board's store, once its folder passes the checks. look, where given, gets what this request saw there (the kind
	 * and project folders: kept true once seen), so a first save that follows makes neither where it was there (see
	 * begin). */
	const storeOf = (key, look = {}) => {
		if (!isKey(key)) throw new Error(`bad board key ${key}`);
		const dir = path.join(base, ...key.split('/'));
		const home = fs.statSync(base, { bigint: true });
		const at = fs.statSync(dir, { throwIfNoEntry: false, bigint: true });
		if (at && at.ino === home.ino && at.dev === home.dev) throw new Error(`${dir} is ${base} itself`);
		// Swept from now on, even while the board is refused below (a move that waits, a folder of backups that is a link):
		// what an ended server left there does not stay because no listing of the state reaches the folder. A sweep removes
		// only names of ended processes, so a folder in the backups loses nothing by it.
		answered.add(dir);
		// What the link and backups checks saw on the way counts too (one made just then and taken away before the body
		// is read is not made again).
		const way = [];
		const inWay = [];
		guard(key, dir, way, inWay);
		look.kind = look.kind === true || way[0] === true || inWay[0] === true || at !== undefined;
		look.dir = look.dir === true || way[1] === true || inWay[1] === true || at !== undefined;
		if (key === LEGACY_KEY) {
			// Revisions at the root (see revsAtRoot), there now or since the start: betlab waits until a person puts them in
			// place and starts again, rather than show or save a board beside them.
			if (revsAtRoot(base)) throw new Error(`${path.join(base, 'revs')} holds the ${key} board saved in ${base} itself: put it in ${dir} (see the start's log), then start this server again`);
			// While a move this start left for the next one (no copy could be made, the new place could not be
			// looked at, read or written, or held what this version does not read or change there, the history not
			// linked) is not done, its board is neither read nor changed
			// here: an older server may still save at the old place, and a board shown or saved here (an empty
			// one, where the board could not be put in) would part from it. Done meanwhile (by another server's
			// start), it is served again.
			// Only the mark of a move (naming its copy) ends the wait: a board from before projects that is not
			// there now (put aside by a person while fixing the cause, say) is not moved, nor is it where another
			// server's start then found none and marked the place with no copy.
			// Where there was no board from before projects but its place could not be marked ('mark'), any mark
			// ends the wait: this server puts one in on a request while the name is free (an older server could
			// begin a board there otherwise); a board that came in meanwhile waits for a start to move it. A server
			// whose start did not defer does the same where the name is free now (its start left the place unmarked,
			// sites/betlab then being the state folder itself, or the mark was taken away since): nothing is read or
			// saved until a mark is there, so a rollback to a version from before projects never shows an empty board
			// where a change was saved.
			// A server whose start moved the board (or found none) still looks: a board from before projects there now
			// (put there since by hand, or the state folder itself changed, a link moved to a folder whose board was
			// never moved) is refused until a start moves it, rather than served past with an empty board here. Only
			// the board the start itself left as it is (the new place already held one that differs), under the same
			// name and with the same bytes, is served past.
			// Read without waiting (see readNoWait): anything there that is not a regular file is no mark.
			const legacy = path.join(base, 'board.json');
			const look = () => {
				const raw = readNoWait(legacy);
				let old;
				try {
					old = JSON.parse(raw?.toString('utf8'));
				} catch {
					old = undefined;
				}
				return { raw, old };
			};
			const leftByStart = (raw) => {
				const l = seen.left;
				if (!l || !raw.equals(l.raw)) return false;
				const st = fs.lstatSync(legacy, { throwIfNoEntry: false, bigint: true });
				return st?.dev === l.dev && st?.ino === l.ino;
			};
			let { raw, old } = look();
			// No board.json at the old place: marked here (no board to move), but not where the start could not read it
			// ('unread'): a board may have been there (moved aside to look at it, say), so only a mark another start put in
			// ends that wait.
			if (moveDeferred !== 'board' && moveDeferred !== 'unread' && raw === undefined) {
				try {
					// The new place's revisions mark first (see revisionsUnmarked); where it cannot go in, or whether it is
					// needed cannot be told, the old place is not marked either, and the board waits. Taken meanwhile: what
					// came in is judged by the read.
					const unmarked = revisionsUnmarked(base);
					if (unmarked === undefined) {
						throw new Error(`whether ${path.join(dir, 'revs')} holds revisions with no ${path.join(dir, 'board.json')} beside them cannot be told`);
					}
					if (unmarked) placeRevisionsMark(path.join(dir, 'board.json'));
					place(moveMark(null), legacy);
				} catch (e) {
					console.error(`board api: could not mark ${legacy}: ${e?.message ?? e}`);
				}
				({ raw, old } = look());
			}
			const marked = isMoveMark(old);
			if (!moveDeferred) {
				if (raw === undefined) throw new Error(`${legacy} is not there and could not be marked: the ${key} board waits until it is`);
				if (raw === null || (!marked && !leftByStart(raw))) {
					throw new Error(`${legacy} holds a board from before projects that this server has not moved (put there, or the state folder changed, since it started): start this server again to move it`);
				}
			}
			// Where the start could not read the old place ('unread'), any move's mark there now ends the wait: one with a copy,
			// or one with none that another server's start put in (it found no board there; this server never puts that one
			// in for such a wait, above).
			const done = !moveDeferred || (marked && (moveDeferred !== 'board' || typeof old.backup === 'string'));
			if (!done) throw new Error(`${legacy} is not moved yet (the start logs why): the ${key} board waits until it is (start this server again once that is fixed)`);
		}
		if (!stores.has(key)) {
			stores.set(key, makeStore(dir, () => guard(key, dir), () => mayMakeFolders(base)));
		}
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
	const handle = async function handle(req, res, from, key = LEGACY_KEY) {
		const sent = senderOf(req.headers, from);
		/** The board as it is answered: with who made its choices (see who.mjs), and how whoever asks is shown. Neither is
		 * part of what is saved, so what a board put in by hand has under these names is not what is answered. */
		const shown = (s) => ({ ...s, who: stores.get(key)?.who(s, nameOf), me: nameOf(sent) });
		try {
			// A bad key or folder is refused before the body is read; looked at again right before use. What this look saw (the
			// kind and project folders) is kept for a first save (see storeOf).
			const look = {};
			storeOf(key, look);
			if (req.method === 'GET' || req.method === 'HEAD') {
				const s = await serial(() => storeOf(key).read());
				send(res, 200, shown(s));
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
			const stray = isReal(base) && strayOf(req.headers, from);
			if (stray) throw new BadRequest(stray, 403);
			const buf = await readBody(req);
			let body;
			try {
				body = JSON.parse(buf.toString('utf8'));
			} catch {
				throw new BadRequest('body is not JSON');
			}
			const op = validate(body, key);
			// A first save waiting for another's revision (see FirstPending) is tried again a moment later, out of the queue,
			// for FIRST_WAIT_MS from the first time it waits (not from when the request came: the queue may have held it),
			// in the folders it waited in: each held by its file number from the first wait that found it there (revs/ made
			// by the other first save after the first wait, say), and found the same at every try after and at the last moment
			// before its revision goes in (due).
			// Past that second no try is made and no revision goes in (due): not one that reaches the front of the queue only
			// then (the queue held it), nor one that loses the race for a revision then and would try the next: refused for
			// the cause of the last wait, as one that waited out the second there. The second is timed by a clock that never
			// goes back (performance.now), not the time of day: a clock set back does not make the wait longer.
			let until;
			let cause;
			const held = new Map();
			// Also the last moment before a revision goes in: the folders a waiting save holds are the same still.
			const due = () => {
				FirstPending.same(held);
				if (until !== undefined && performance.now() >= until) throw cause; // looked at last
			};
			let s;
			for (;;) {
				try {
					s = await serial(() => {
						sweepIfDue();
						due();
						return storeOf(key, look).change(op, sent, look, due);
					});
					break;
				} catch (e) {
					if (!(e instanceof FirstPending)) throw e;
					cause = e.cause;
					until ??= performance.now() + FIRST_WAIT_MS;
					if (performance.now() >= until) throw e.cause;
					for (const [p, id] of e.folders) if (held.get(p) === undefined) held.set(p, id);
					await new Promise((r) => setTimeout(r, 10));
				}
			}
			send(res, 200, shown(s));
			return 200;
		} catch (e) {
			if (e instanceof BadRequest) {
				send(res, e.status, { error: e.message, ...(e.state && { state: shown(e.state) }) });
				return e.status;
			}
			console.error('board api:', e);
			send(res, 500, { error: 'server error' });
			return 500;
		}
	};
	/**
	 * Whether this server holds a board for the key though no state may show there: betlab's while the move of its
	 * board from before projects that this start left waits (that board put aside meanwhile, say), so a request is
	 * answered (refused while it waits) rather than taken for no board. Not where there was no such board (only the
	 * place's mark waits): that is no board, which only a build page or saved state makes known. Where the start could
	 * not read the old place ('unread'), only until it reads as the move's mark (any, as storeOf ends that wait).
	 */
	handle.waiting = (key) => {
		if (key !== LEGACY_KEY) return false;
		if (moveDeferred === 'board') return true;
		if (moveDeferred !== 'unread') return false;
		// Until the old place reads as the move's mark (see storeOf): then the wait is over, and betlab is a board only
		// where a build page or saved state makes it one.
		let old;
		try {
			old = JSON.parse(readNoWait(path.join(base, 'board.json'))?.toString('utf8'));
		} catch {
			old = undefined;
		}
		return !isMoveMark(old);
	};
	return handle;
}

function makeStore(dir, check = () => {}, mayMake = () => {}) {
	const file = path.join(dir, 'board.json');
	const revs = path.join(dir, 'revs');
	const events = path.join(dir, 'board-events.jsonl');
	const revFile = (n) => path.join(revs, `${n}.json`);
	/** The newest revision (newestIn), recording in seen (the request's record, see change) that the kind folder, the project
	 * folder and revs/ are there where revs/ could be listed (a revision in it or none): neither this try nor a later one
	 * makes them again. */
	const newestHere = (seen) =>
		newestIn(revs, () => {
			seen.kind = true;
			seen.dir = true;
			seen.revs = true;
		});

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
	/** No line in the history (none written yet, or no history file). */
	const historyEmpty = () => {
		try {
			return fs.statSync(events).size === 0;
		} catch (e) {
			if (e.code === 'ENOENT') return true;
			throw e;
		}
	};
	/**
	 * A first mark with nothing in the history under it: a first save that stopped before its
	 * revision, nothing saved, so the board is empty.
	 */
	const stoppedFirst = (raw) => raw?.equals(BEGAN_MARK) === true && historyEmpty();

	const load = (writing, seen = {}) => {
		// revs/ must be this board's own folder, board.json and the history its own files: a link would
		// read, and save into, another board's revisions, lead the history's lines into a revision, or
		// leave the mark under a name a sweep removes. Looked at before revisions are looked for: revs/ on
		// every read and change; board.json on a change, and on a read once there are revisions (a board
		// from before revisions behind a link is still read as it is, see below); the history on a change
		// (a read does not write it).
		const notOwn = (p, own, what) => {
			const st = fs.lstatSync(p, { throwIfNoEntry: false });
			if (st && !own(st)) throw new Error(`${p} is not ${what} (a link, say): make it one or move it away`);
			return st;
		};
		// What was there as this read looked (the kind folder, the project folder, revs/): one there then and gone since is
		// not made again, here or by a first save that follows (see begin and beginIn).
		const thereNow = (p) => {
			try {
				return fs.lstatSync(p, { throwIfNoEntry: false }) !== undefined;
			} catch (e) {
				if (e.code === 'ENOTDIR') return false;
				throw e;
			}
		};
		// Recorded in seen, the request's record (see change): kept true once seen, or once made.
		if (thereNow(path.dirname(dir))) seen.kind = true;
		if (thereNow(dir)) seen.dir = true;
		if (notOwn(revs, (st) => st.isDirectory(), 'a folder') !== undefined) seen.revs = true;
		if (writing || newestHere(seen) !== undefined) notOwn(file, (st) => st.isFile(), 'a regular file');
		if (writing) notOwn(events, (st) => st.isFile(), 'a regular file');
		for (let i = 0; i < 3; i++) {
			// board.json first, then revs/: a board.json that became a revision is in revs/ by then.
			let raw;
			try {
				raw = fs.readFileSync(file);
			} catch (e) {
				if (e.code !== 'ENOENT') throw e;
				// A link that leads nowhere is not "no board": refused, not shown as an empty board.
				if (fs.lstatSync(file, { throwIfNoEntry: false })?.isSymbolicLink()) throw new Error(`${file} is a link that leads nowhere: make it a file of this board or remove it`);
			}
			let old;
			try {
				old = raw === undefined ? undefined : JSON.parse(raw.toString('utf8'));
			} catch {
				old = undefined;
			}
			const marked = isObj(old) && old.moved !== undefined;
			const n = newestHere(seen);
			if (n !== undefined) {
				// No board.json beside revisions (removed, or a mark that failed after the first save of
				// an earlier version of this file): put it in.
				// A board.json that appeared meanwhile (another server's first save putting its first mark
				// in, say) is read and judged again, also where this server could not have written one (a
				// folder only the other can write): it is there, so nothing is left to put in. A mark that
				// cannot be written does not stop the revisions from being read.
				if (raw === undefined) {
					try {
						if (!placeRevisionsMark(file)) continue;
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
					// That revision must be a regular file of its own (this server never makes a revision a link): a
					// link to board.json reads its bytes too, and would read the mark once it went in.
					const madeFirst =
						isObj(old) &&
						Number.isSafeInteger(old.rev) &&
						fs.lstatSync(revFile(old.rev), { throwIfNoEntry: false })?.isFile() === true &&
						bytesOf(revFile(old.rev))?.equals(raw) === true;
					if (!madeFirst) throw new Error(`${file} holds a board saved beside ${revs} (by an older server?): make it the next revision by hand (see serve/STATE.md for its number), or remove it`);
					// A read goes on unmarked (it is still that revision byte for byte, judged so again next
					// time). A change does not: an older server could still save there and part from it.
					try {
						replace(REVS_MARK, file);
					} catch (e) {
						// Marked by another server meanwhile (it may be another account's): read again.
						if (!bytesOf(file)?.equals(raw)) continue;
						if (writing) throw e;
						console.error(`board api: could not mark ${file}: ${e?.message ?? e}`);
					}
				}
				const s = parse(fs.readFileSync(revFile(n), 'utf8'), revFile(n));
				if (s.rev !== n) throw new Error(`${revFile(n)} holds revision ${s.rev}`);
				return { s, revision: true };
			}
			if (raw === undefined) return { s: empty(), revision: false };
			// A mark read through a link (another board's first mark, say) is neither a board from before
			// revisions nor this board's first save that stopped: refused, not shown as an empty board.
			const at = marked ? fs.lstatSync(file, { throwIfNoEntry: false }) : undefined;
			if (at && !at.isFile()) throw new Error(`${file} is not a regular file (a link, say) and holds a mark: make it a file of this board or move it away`);
			if (stoppedFirst(raw)) return { s: empty(), revision: false };
			// A revision placed under that mark since revs/ was looked at is read.
			if (raw.equals(BEGAN_MARK) && newestHere(seen) !== undefined) continue;
			if (marked) throw new Error(`${file} says the board is in ${revs}, which holds no revision`);
			const s = parse(raw.toString('utf8'), file);
			try {
				// No first revision where the mark could not take board.json's place after it (it would
				// part from board.json): a link, another account's file, a group a new file here cannot be given.
				if (!canTakeOn(file)) {
					throw new Error(`${file} is a link, another account's, or in a group a new file here cannot be given: it is read as it is, and changes wait until an account that owns it and is in its group reads it once (or until it is made a file of this account and one of its groups)`);
				}
				// Made only where it was not there when this read looked, nor is now, once mayMakeFolders lets it; the
				// project folder is not made again. One taken away since is not made again: putting the revision in fails.
				// One this look finds there counts as seen (taken away after it, it is not made again by this request either).
				if (!seen.revs && fs.lstatSync(revs, { throwIfNoEntry: false })) seen.revs = true;
				if (!seen.revs) {
					mayMake();
					try {
						fs.mkdirSync(revs);
					} catch (e) {
						if (e.code !== 'EEXIST') throw e;
					}
					seen.revs = true; // made: one taken away since is not made again either
				}
				place(raw, revFile(s.rev)); // taken: another server's first read did the same; read again either way
			} catch (e) {
				if (!bytesOf(file)?.equals(raw)) continue; // marked by another server meanwhile: read again
				if (writing) throw e;
				console.error(`board api: could not make ${file} the first revision: ${e?.message ?? e}`);
				return { s, revision: false };
			}
		}
		throw new Error(`board state: could not read ${revs}`);
	};
	const read = () => load(false).s;
	const history = historyIn(events);
	/** Who made the choices this board holds (see whoOf). */
	const who = (s, nameOf) => whoOf(history(), s, nameOf);

	/** Whether board.json holds a mark now (not gone, nor a board an older server saved since). */
	const markIn = () => {
		let raw;
		try {
			raw = fs.readFileSync(file);
		} catch (e) {
			if (e.code === 'ENOENT') return false;
			throw e;
		}
		try {
			const o = JSON.parse(raw.toString('utf8'));
			return isObj(o) && o.moved !== undefined;
		} catch {
			return false;
		}
	};

	/**
	 * A new board's first change. Its project folder is made if there is none, never replacing one
	 * made meanwhile (a folder is made only where the name is free). A folder made ahead (by hand:
	 * holding nothing but a revs/ with no revision in it, an empty history and temporary names) is
	 * kept as it is, with its owner, group and permissions. In it go the first mark, revision 1 (into
	 * revs/, made there with the default permissions if missing) and the history line (see the top
	 * of this file). A folder holding anything else (a history without a board, say), or a folder or
	 * revs/ that cannot be listed, entered and written, is refused before anything goes in. False
	 * when another save made the board first.
	 */
	const begin = (s, line, seen = {}, due = () => {}) => {
		// No folder is made while the folder of backups is a link (see mayMakeFolders); where the folders are there already,
		// nothing is made (none made again either: a folder gone meanwhile fails the save below), and the save goes on. A
		// folder there when the change read the board (seen, see load) and gone since is not made again: the save is refused.
		const kindThere = fs.existsSync(path.dirname(dir));
		const dirThere = kindThere && fs.lstatSync(dir, { throwIfNoEntry: false }) !== undefined;
		const gone = (seen.dir && !dirThere && dir) || (seen.kind && !kindThere && path.dirname(dir)) || undefined;
		if (kindThere) seen.kind = true;
		if (dirThere) seen.dir = true;
		if (!kindThere || !dirThere) {
			if (gone) throw new Error(`${gone} was taken away while this save looked at it: it is not made again (save again)`);
			mayMake();
			// One at a time, none recursive: the kind folder only where neither the read nor this look saw it, the project
			// folder in it; a kind folder taken away after this look fails the project folder's mkdir (ENOENT), refused.
			// One made meanwhile by another first save is used (EEXIST).
			const make = (p) => {
				try {
					fs.mkdirSync(p);
				} catch (e) {
					if (e.code !== 'EEXIST') throw e;
				}
			};
			if (!kindThere) make(path.dirname(dir));
			seen.kind = true;
			make(dir);
			seen.dir = true; // made: one taken away since is not made again, by a later try either
		}
		// Made now, the folder is looked at again before anything goes in (a link put on its way, or made of the folder of
		// backups, meanwhile; see guard in createBoardApi).
		check();
		return beginIn(s, line, seen, due);
	};

	/** A new board's first change, in its project folder (see begin). */
	const beginIn = (s, line, seen = {}, due = () => {}) => {
		// The project folder as this save finds it (made by begin, or there): its first mark and revision go into that one.
		const dirId = FirstPending.idOf(dir);
		if (newestHere(seen) !== undefined) return false; // made meanwhile: read again
		// A first save that stopped before its revision left its first mark: the revision goes in under
		// it. Any other board.json put in meanwhile is read again.
		const mark = fs.lstatSync(file, { throwIfNoEntry: false });
		// One that is not a file (a link) is refused: what it leads to is not this board's own mark.
		if (mark && !mark.isFile()) {
			throw new Error(`${file} is not a regular file (a link, say): make it one or move it away, then save again`);
		}
		const began = mark !== undefined;
		if (began && !stoppedFirst(bytesOf(file))) return false;
		// Where this server cannot go on (a folder or revs/ it cannot list, enter or write: one shared with an account that
		// may enter it but not list it, say), another first save may have made the board meanwhile (its revision is in, or
		// its first mark where this look saw none): read again, not refused, also where this server could not have put them
		// in. A first mark with no revision under it may be another first save between its mark and its revision (or one
		// that stopped there, nothing saved): its revision is waited for, out of the queue (see FirstPending). Else refused.
		// The folders are taken by file number before that look and again after it: one there before and another after (a
		// board restored by hand in its place, say) means the look is of no folder a later try will find, and the save is
		// refused; the numbers before are the ones a waiting save holds (see FirstPending).
		const cannot = (e) => {
			const ids = [dir, revs].map((p) => [p, FirstPending.idOf(p)]);
			let meanwhile = false;
			try {
				meanwhile = newestHere(seen) !== undefined || (!began && fs.lstatSync(file, { throwIfNoEntry: false }) !== undefined);
			} catch {}
			const moved = ids.find(([p, id]) => id !== undefined && FirstPending.idOf(p) !== id);
			if (moved) throw new Error(`${moved[0]} changed while this save looked at it: not saved (save again)`);
			if (meanwhile) return false;
			if (began) throw new FirstPending(e, ids);
			throw e;
		};
		let names;
		try {
			names = fs.readdirSync(dir);
		} catch (e) {
			return cannot(e);
		}
		// A revs/ the listing shows (made meanwhile by another writer) was seen, though taken away before the look below: it
		// is not made again. (A name differing only in case that is not this revs/, on a volume that heeds case, is refused
		// below either way.)
		if (names.some((n) => foldName(n) === 'revs')) seen.revs = true;
		// On a volume that ignores case, revs/, board.json and the history may be listed as made (Revs; see foldName):
		// a name that folds to one of them is theirs only where it is that very entry, listed under the volume's spelling:
		// the same file, and no other name listed here is (a hard link in this folder under another name is another entry,
		// refused; names elsewhere, the move's link of the history at the old place say, and temporary names do not count).
		const entry = (p) => {
			const st = fs.lstatSync(p, { throwIfNoEntry: false, bigint: true });
			if (st && p === revs) seen.revs = true;
			return st;
		};
		const own = { revs, 'board.json': file, 'board-events.jsonl': events };
		const known = (name) => {
			if (TMP_NAME.test(name) || Object.hasOwn(own, name)) return true;
			const like = own[Object.keys(own).find((k) => k === foldName(name)) ?? ''];
			if (like === undefined) return false;
			const a = entry(like);
			const b = entry(path.join(dir, name));
			if (a === undefined || b === undefined || a.dev !== b.dev || a.ino !== b.ino) return false;
			return !names.some((n) => {
				if (n === name || TMP_NAME.test(n)) return false;
				const c = entry(path.join(dir, n));
				return c !== undefined && c.dev === a.dev && c.ino === a.ino;
			});
		};
		if (!names.every(known) || !historyEmpty()) {
			// Another first save may have put in its revision and history line since revs/ was looked at.
			if (newestHere(seen) !== undefined) return false;
			throw new Error(`${dir} holds files but no board (no board.json, no revision): look at it, then move it away`);
		}
		// A history put there ahead must be a file, and revs/ a folder: a link could lead the history's
		// lines anywhere (the board's own revisions included), or the revisions into another board's.
		const history = fs.lstatSync(events, { throwIfNoEntry: false });
		if (history && !history.isFile()) {
			throw new Error(`${events} is not a regular file (a link, say): make it one or move it away, then save again`);
		}
		const revsAt = fs.lstatSync(revs, { throwIfNoEntry: false, bigint: true });
		const revsGone = seen.revs === true && !revsAt;
		if (revsAt) seen.revs = true; // for a later try of this change (see change)
		if (revsAt && !revsAt.isDirectory()) {
			throw new Error(`${revs} is not a folder (a link, say): make it one or move it away, then save again`);
		}
		// The first mark goes in before the revision, so no saved change ever stands without a mark an
		// older server refuses; alone, it is read as an empty board (this save stopped there). Taken:
		// another first save put its own in, or a board came in: read again.
		// A folder or revs/ that cannot be listed, entered and written is refused before anything goes in.
		const usable = fs.constants.R_OK | fs.constants.W_OK | fs.constants.X_OK;
		// One taken away since it was looked at is not made again: the save is refused (not waited on, see below).
		if (!revsAt && revsGone) throw new Error(`${revs} was taken away while this save looked at it: it is not made again (save again)`);
		// revs/ is made only where it was not there when looked at above, nor when the change read the board (seen, see
		// load), once mayMakeFolders lets it, with a plain mkdir (one made meanwhile by another first save, or by a person, is
		// used as it is, with its owner, group and permissions: no folder is ever put in place of another); the project
		// folder is not made again.
		try {
			fs.accessSync(dir, usable);
			if (!revsAt) {
				mayMake();
				try {
					fs.mkdirSync(revs);
				} catch (e) {
					if (e.code !== 'EEXIST') throw e;
				}
				seen.revs = true; // made: one taken away since is not made again, by a later try either
			}
		} catch (e) {
			return cannot(e); // a folder only the other can write, say
		}
		// The revs/ the revision goes into is the one there now (by file number), as found above, or as made (or one put in
		// its place since: it is looked at as one found here, and must be a folder this server can use too).
		const at = revsAt ?? fs.lstatSync(revs, { throwIfNoEntry: false, bigint: true });
		if (!at) throw new Error(`${revs} was taken away while this save made it: it is not made again (save again)`);
		if (!at.isDirectory()) throw new Error(`${revs} is not a folder (a link, say): make it one or move it away, then save again`);
		const revsId = `${at.dev}:${at.ino}`;
		try {
			fs.accessSync(revs, usable);
			if (!began && !place(BEGAN_MARK, file)) return false;
		} catch (e) {
			return cannot(e); // a folder only the other can write, say
		}
		// At the last moment before the revision goes in: the project folder and revs/ (by file number) are the ones taken
		// above still (not a board restored by hand in their place, say: refused), and revs/ holds no revision (another
		// first save's, or a restored board's put in before revs/ was taken: read again, and go on top of it); then a
		// waiting save's second is not past (see change), looked at last. What a person puts in after this look, before the
		// link, is not seen: STATE.md says to stop the servers before putting revisions or folders in by hand.
		const again = new Error('read again');
		const stillHere = () => {
			const moved = [
				[dir, dirId],
				[revs, revsId],
			].find(([p, id]) => FirstPending.idOf(p) !== id);
			if (moved) throw new Error(`${moved[0]} changed while this first save put its board in: not saved (save again)`);
			if (newestIn(revs) !== undefined) throw again;
			due();
		};
		try {
			if (!place(text(s), revFile(s.rev), stillHere)) return false;
		} catch (e) {
			if (e === again) return false;
			throw e;
		}
		// Saved. The first mark stays: over a revision it is a mark like any other.
		try {
			appendLine(events, line);
		} catch (e) {
			console.error(`board api: first change saved, history not written: ${e?.message ?? e}`);
		}
		return true;
	};

	/**
	 * Make one change the revision after the newest (another server may share the folder). A change
	 * that lost the race for a revision waits a moment before trying again, a random one that grows
	 * with the tries (up to 20 ms), so servers that keep meeting fall out of step instead of one
	 * losing every time. due() is called at the last moment before each revision goes in (in place,
	 * its file written, before it is linked into place): it throws when a save that waited for
	 * another first save's revision is past its second (see handle). A server puts in only the
	 * number after the newest it read, so between servers a revision above another is always built
	 * on it; a person who puts one in by hand while a server saves can hide that save (answered 200,
	 * read under the hand's revision): STATE.md says to stop the servers first.
	 */
	const change = (op, sent, before = {}, due = () => {}) => {
		// What this request saw before (storeOf, see createBoardApi), as it read (load) or as a first save looked (begin,
		// beginIn), on any try: a folder seen is not made again, by a later try either, nor by this request's next call
		// (a first save tried again out of the queue, see FirstPending): kept in the request's record itself.
		const seen = before;
		seen.kind = seen.kind === true;
		seen.dir = seen.dir === true;
		seen.revs = seen.revs === true;
		for (let attempt = 0; attempt < 100; attempt++) {
			// The project folder and revs/ by file number before and after the read: one put in place of another meanwhile
			// (a board restored by hand, say) is read again; one put in after the read refuses the save at the last moment
			// before its revision goes in (dueHere), so a change made on one board never goes into another. (Servers never
			// put a folder in place of one: they only make one where none is.)
			const ids = [dir, revs].map(FirstPending.idOf);
			// A folder there now was seen by this change: one taken away before the read (or a later try) looks at it is not
			// made again (see begin, beginIn and load).
			if (/^\d/.test(ids[0] ?? '')) seen.kind = seen.dir = true;
			if (/^\d/.test(ids[1] ?? '')) seen.kind = seen.dir = seen.revs = true;
			const { s, revision } = load(true, seen);
			if ([dir, revs].some((p, i) => FirstPending.idOf(p) !== ids[i])) {
				pause(attempt);
				continue;
			}
			const dueHere = () => {
				const moved = [dir, revs].find((p, i) => ids[i] !== undefined && FirstPending.idOf(p) !== ids[i]);
				if (moved) throw new Error(`${moved} changed while this save read the board: not saved (save again)`);
				due(); // the time last
			};
			const now = new Date().toISOString();
			const extra = apply(s, op, now);
			if (!Number.isSafeInteger(s.rev)) throw new Error('board state: revision number out of range');
			// A board no read accepts is never saved (a request id past nine digits, say, on a board numbered so by hand):
			// the change is refused, the board stays as it was.
			if (!whole(s)) throw new Error(`board state: this change would make revision ${s.rev} a board no read accepts: not saved`);
			const { was: _seen, ...change } = op;
			const line = JSON.stringify({ t: now, ...sent, ...change, ...extra, rev: s.rev }) + '\n';
			if (!revision) {
				if (!begin(s, line, seen, dueHere)) {
					pause(attempt);
					continue;
				}
				return s;
			}
			// board.json holds a mark when a change goes in, so no saved change is ever without one an
			// older server refuses. When it does not now (an older server's board came in since the
			// read, or it was removed), it is read and judged again.
			if (!markIn()) continue;
			// Taken: another server made this revision first. Apply the change again on top of it.
			if (!place(text(s), revFile(s.rev), dueHere)) {
				pause(attempt);
				continue;
			}
			// The change is saved once its revision is in place. What follows must not turn that into
			// an error: the page would send the change again.
			try {
				// board.json removed between the look and the save (by hand): put the mark back now.
				if (!fs.existsSync(file)) place(REVS_MARK, file);
			} catch (e) {
				console.error(`board api: change saved, but ${file} was gone and could not be marked: ${e?.message ?? e}`);
			}
			try {
				appendLine(events, line);
			} catch (e) {
				console.error('board api: change saved, but the history line was not written:', e?.message ?? e);
			}
			return s;
		}
		throw new Error('board state: other saves kept coming first; not saved');
	};

	return { read, change, who };
}
