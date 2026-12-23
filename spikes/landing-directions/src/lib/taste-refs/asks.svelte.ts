// The requests being written on 스타일 참고, one for each canvas, kept in this browser until they are on a board. One stays
// with its canvas while another is open, and the windows of a browser share them.

export type Ask = {
	text: string;
	/** The piece it is about ('': the canvas whole), and whose board it is for ('<kind>/<project>'). */
	piece: string;
	to: string;
	/**
	 * It has left for that board as it is here, with no word since of whether it arrived: the requests there that said
	 * the very same before it. Where there is one more, that is this one.
	 */
	known?: string[];
};

const KEPT = 'hub-taste-request:';
const asks = $state<Record<string, Ask>>({});
/** Those the browser did not take: this page alone has them as they are. */
const unkept = new Set<string>();

const texts = (list: unknown[]) => list.every((x) => typeof x === 'string');
function parse(raw: string | null): Ask | undefined {
	try {
		const { text, piece, to, known } = JSON.parse(raw ?? '');
		if (texts([text, piece, to])) return { text, piece, to, known: Array.isArray(known) && texts(known) ? known : undefined };
	} catch {
		// None, or not ours to read.
	}
}
function show(canvas: string, ask: Ask | undefined) {
	if (ask) asks[canvas] = ask;
	else delete asks[canvas];
}

export const askOf = (canvas: string): Ask | undefined => asks[canvas];
/** Those that have left, with no word since. */
export const asksLeft = () => Object.entries(asks).filter(([, ask]) => ask.known);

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
