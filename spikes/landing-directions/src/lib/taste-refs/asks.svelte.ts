// The requests being written on 스타일 참고, one for each canvas, kept in this browser until they are on a board. One stays
// with its canvas while another is open, and the windows of a browser share them.

/** What a request says, the piece it is about ('': the canvas whole), and whose board it is for ('<kind>/<project>'). */
type Said = { text: string; piece: string; to: string };
/** One that has left, as it was then, with the requests on that board that said the very same before it: one more there is
 * this one. */
export type Left = Said & { known: string[] };
/** A request being written; `left`, with no word since of whether it arrived, is what was last sent of it. */
export type Ask = Said & { left?: Left };

const KEPT = 'hub-taste-request:';
const asks = $state<Record<string, Ask>>({});
/** Those the browser did not take: this page alone has them as they are. */
const unkept = new Set<string>();

const texts = (list: unknown): list is string[] => Array.isArray(list) && list.every((x) => typeof x === 'string');
const said = (x?: Partial<Said>): Said | undefined => {
	const { text, piece, to } = x ?? {};
	return texts([text, piece, to]) ? ({ text, piece, to } as Said) : undefined;
};
function parse(raw: string | null): Ask | undefined {
	try {
		const kept = JSON.parse(raw ?? '');
		const ask = said(kept);
		const left = said(kept.left);
		return ask && { ...ask, left: left && texts(kept.left.known) ? { ...left, known: kept.left.known } : undefined };
	} catch {
		// None, or not ours to read.
	}
}
function show(canvas: string, ask: Ask | undefined) {
	if (ask) asks[canvas] = ask;
	else delete asks[canvas];
}

export const askOf = (canvas: string): Ask | undefined => asks[canvas];
/** What has left, with no word since. */
export const asksLeft = () => Object.entries(asks).flatMap(([canvas, { left }]) => (left ? [{ canvas, left }] : []));

/** A canvas's request as it is from now on; without a text (sent, or taken out again) there is none. */
export function keepAsk(canvas: string, ask?: Ask) {
	const now = ask?.text ? ask : undefined;
	if (!now && !asks[canvas]) return;
	show(canvas, now);
	try {
		if (now) localStorage.setItem(KEPT + canvas, JSON.stringify(now));
		else localStorage.removeItem(KEPT + canvas);
		unkept.delete(canvas);
	} catch {
		// Not fatal: it is kept for this visit only.
		unkept.add(canvas);
	}
}
/**
 * What had left is on its board: it is not being written any more. What was typed since is, and so is the same for another
 * board; another piece opened meanwhile makes it no other request.
 */
export function askArrived(canvas: string, left: Left) {
	const now = asks[canvas];
	const last = now?.left;
	// (another may have left since, from another window)
	if (!last || last.text !== left.text || last.piece !== left.piece || last.to !== left.to) return;
	keepAsk(canvas, now.text === left.text && now.to === left.to ? undefined : { ...now, left: undefined });
}
/** What the browser keeps by now, in the place of what the page had of it. */
export function readAsks() {
	try {
		const kept = Object.keys(localStorage).flatMap((key) => (key.startsWith(KEPT) ? [key.slice(KEPT.length)] : []));
		for (const canvas of new Set([...kept, ...Object.keys(asks)])) if (!unkept.has(canvas)) show(canvas, parse(localStorage.getItem(KEPT + canvas)));
	} catch {
		// Nothing was kept.
	}
}
/** Another window of this browser has written one. */
export function askStored({ key, newValue }: StorageEvent) {
	if (key?.startsWith(KEPT)) show(key.slice(KEPT.length), parse(newValue));
}
