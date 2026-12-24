// Who made each choice on a board, and when. A revision holds what was chosen, not by whom; the board's
// history (board-events.jsonl, see board-api.mjs) has a line for every change. Here a line is given whoever
// sent it, and the lines are read back as "the bucket of this study: so-and-so, on the 9th". Revisions stay
// as they are: what is said of the choices saved before this comes out of the same lines.
//
// The name comes from Tailscale's proxy, in front of this server (tailscale serve). It says who on the
// tailnet a request is from in two headers, and takes the same headers off whatever comes in, so nobody
// there can send another's. A program on this machine reaches the server without it and could send
// anything: the names are labels on a screen, not a lock on what may be done.
//
// <stateDir>/people.json, kept by hand where there is one, says how somebody is shown:
//   { "<login>": "<name>", "<tailnet address>": "<name>" }
// The addresses are for the lines from before names were written, which hold only where a change came from.
// Logins and names are people's: they stay in the state folder, and only the names are answered.
import fs from 'node:fs';

/** The longest name shown. */
const MAX_NAME = 80;
/** Where a request made on this machine itself comes from. */
const HERE = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1']);

const isObj = (x) => typeof x === 'object' && x !== null && !Array.isArray(x);

/** A header's text: as it is, or decoded where it is written in encoded words (RFC 2047, which the proxy uses for
 * anything but plain ASCII). '' for an encoded word that is no text. */
function decoded(value) {
	const word = /=\?([^?\s]+)\?([bq])\?([^?\s]*)\?=(?:\s+(?==\?))?/gi;
	try {
		return value.replace(word, (_, charset, how, text) => {
			const bytes =
				how.toLowerCase() === 'b'
					? Buffer.from(text, 'base64')
					: Buffer.from(text.replaceAll('_', ' ').replace(/=([\da-f]{2})/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16))), 'latin1');
			return new TextDecoder(charset, { fatal: true }).decode(bytes);
		});
	} catch {
		return '';
	}
}

/** A text as one line of at most MAX_NAME letters. */
const tidy = (text) => [...text.replace(/[\s\p{Cc}]+/gu, ' ').trim()].slice(0, MAX_NAME).join('');

/** What is shown as somebody's name; undefined for what is none: no text, or one with an e-mail address in it. */
const nameFrom = (x) => (typeof x !== 'string' || /\S@\S/.test(x) ? undefined : tidy(x) || undefined);

/** The same of what came along with their `login`, which is itself no name. (Both are as they are written: in the history
 * by hand, too.) */
function nameBeside(login, x) {
	const name = nameFrom(x);
	return typeof login === 'string' && name?.toLowerCase() === login.toLowerCase() ? undefined : name;
}

/**
 * Whoever sent a request, as its history line holds it: the address it came `from`, `by` whom where the proxy
 * says, and whether it came from a `page` (a browser names the page a change is sent from; a command, such as
 * a session writing down what was decided in conversation, does not).
 */
export function senderOf(headers, from) {
	const [login, name] = ['tailscale-user-login', 'tailscale-user-name'].map((h) => decoded(headers[h] ?? ''));
	const by = { login: tidy(login), name: nameBeside(tidy(login), name) };
	return { from, ...(by.login && { by }), page: headers.origin !== undefined };
}

/**
 * Why a change is not taken on the boards people decide on, or undefined where it is. What is kept off them is what no
 * person pressed and no session meant to write down: a test's or a script's change sent to the wrong address. So a
 * command has to say that a session writes it down (`x-board-by: session`, see HUB.md), wherever it is sent from; a
 * page has to have been opened through the proxy, not at this machine's own address; and one in a browser that a
 * program drives says so of itself (`x-board-by: automation`, see src/lib/board/sending.ts). This holds back a
 * mistake, not somebody who means to.
 */
export function strayOf(headers, from) {
	const by = headers['x-board-by'];
	const tests = '시험은 --state를 따로 둔 서버에서 합니다.';
	if (by === 'automation') return `자동으로 움직이는 브라우저에서 바꾼 것은 실제 보드에 저장하지 않습니다. ${tests}`;
	if (by === 'session') return undefined;
	// (a browser names the page a change is sent from; a command does not)
	if (headers.origin === undefined) return `명령으로 보낸 것은 표시가 있어야 실제 보드에 저장합니다. 대화에서 정한 것이나 요청의 상태를 적는 것이면 머리말 x-board-by: session을 붙입니다(HUB.md). ${tests}`;
	return HERE.has(from) ? `이 기기의 주소로 연 쪽에서 바꾼 것은 실제 보드에 저장하지 않습니다. 사설망 주소로 열어 주세요. ${tests}` : undefined;
}

/** What `make` makes of a file's text (undefined where there is no such file, or it cannot be read), made
 * again only when the file is another or has changed. `own`: a link is no file of ours. */
function kept(file, make, { own = false } = {}) {
	let at;
	let made;
	return () => {
		let there = false;
		let now;
		try {
			const st = (own ? fs.lstatSync : fs.statSync)(file, { throwIfNoEntry: false });
			there = st?.isFile() === true;
			// (the time of any change to it: one to who may read it counts too)
			now = there ? `${st.dev}:${st.ino}:${st.size}:${st.ctimeMs}` : 'none';
		} catch (e) {
			now = String(e?.code);
		}
		if (now === at) return made;
		at = now;
		let text;
		try {
			if (there) text = fs.readFileSync(file, 'utf8');
		} catch (e) {
			console.error(`board api: could not read ${file}, so no names from it: ${e?.message ?? e}`);
		}
		made = make(text);
		return made;
	};
}

/** The names of <stateDir>/people.json, as a function: how whoever sent a request (or a history line) is shown, or
 * undefined where nobody knows. What is not such a list, or an entry of it that is no name, is said in the log and
 * left out. */
export function namesIn(file) {
	const names = kept(file, (text) => {
		if (text === undefined) return new Map();
		try {
			const o = JSON.parse(text);
			if (!isObj(o)) throw new Error('not a list of names');
			const all = Object.entries(o).map(([k, v]) => [k, nameFrom(v)]);
			const named = all.filter(([, name]) => name);
			if (named.length < all.length) console.error(`board api: ${all.length - named.length} of the ${all.length} entries of ${file} are left out: no name`);
			return new Map(named);
		} catch (e) {
			console.error(`board api: ${file} is left out: ${e?.message ?? e}`);
			return new Map();
		}
	});
	// (a line of the history is held to what a name is here, too: it may be of a time that took a login for one)
	return ({ from, by }) => names().get(by?.login) ?? nameBeside(by?.login, by?.name) ?? names().get(from);
}

/** A board's history as its lines, oldest first; those that cannot be read are left out. */
export const historyIn = (file) =>
	kept(
		file,
		(text = '') =>
			text.split('\n').flatMap((line) => {
				try {
					return [JSON.parse(line)];
				} catch {
					return [];
				}
			}),
		{ own: true }
	);

/** The changes to entries that stand at revision `rev`, the newest first. A line that says the board was taken back
 * to an earlier revision (`restore`, `of`) takes the changes back to those that stood at that one. */
function* standing(lines, rev) {
	const known = lines.filter((l) => isObj(l) && Number.isSafeInteger(l.rev) && l.rev <= rev);
	/** What stood at each revision with a line: its last change, each change holding the one before it. */
	const past = [];
	let tip;
	for (const l of known.sort((a, b) => a.rev - b.rev)) {
		if (l.op === 'restore') tip = past.findLast((p) => p.rev <= l.of)?.tip;
		else if (l.op === 'item' && typeof l.id === 'string' && isObj(l.patch)) tip = { l, before: tip };
		past.push({ rev: l.rev, tip });
	}
	for (; tip; tip = tip.before) yield tip.l;
}

/** The parts of an entry a person decides on, each with whether the entry still holds what a change put there. */
const PARTS = {
	// (an entry saved before `bt` was: its last change, if that chose the bucket)
	bucket: (item, l) => (item.bt ?? item.t) === l.t,
	like: (item, { patch }) => patch.like === (item.like ?? 0),
	// (a part of their own: reasons ticked under somebody's like do not make the like another's)
	reasons: (item, { patch }) => JSON.stringify(patch.reasons) === JSON.stringify(item.reasons ?? []),
	note: (item, { patch }) => patch.note === item.note
};

/**
 * Who decided what a board holds, out of its history: { <id>: { bucket?, like?, reasons?, note? } }, each
 * { name?, said?, t }. `said`: written down by a command, not pressed on a page. Undefined where nothing is
 * known. A part whose last change is not the one the board holds (a line that was never written, a board put
 * in by hand) is left out: nobody is named for what they did not choose.
 */
export function whoOf(lines, { rev, items }, nameOf) {
	const last = new Map();
	for (const l of standing(lines, rev)) {
		for (const part of Object.keys(PARTS)) if (part in l.patch) last.set(l.id, { [part]: l, ...last.get(l.id) });
	}
	const who = [];
	for (const [id, parts] of last) {
		if (!Object.hasOwn(items, id)) continue;
		const mine = Object.entries(parts).filter(([part, l]) => PARTS[part](items[id], l));
		if (!mine.length) continue;
		who.push([
			id,
			Object.fromEntries(
				mine.map(([part, l]) => {
					const name = nameOf(l);
					// (a line from before `page` was written: every change made on this machine then was a command's)
					const said = l.page === undefined ? HERE.has(l.from) : !l.page;
					return [part, { ...(name && { name }), ...(said && { said }), t: l.t }];
				})
			)
		]);
	}
	return who.length ? Object.fromEntries(who) : undefined;
}
