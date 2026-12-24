// How many pixels a drawing has for one of CSS. A window shows it at its own, up to two (and about 8 megapixels in all);
// a machine that cannot keep up draws fewer. What is drawn are round spots of light with a soft rim: with fewer pixels
// they are a little softer, and they move as they should.

/** the shares of its own pixels a drawing goes down to, one after another, while the picture does not keep up */
const SHARES = [1, 0.8, 0.64, 0.5];
/** so many frames are looked at together, and so many of them, the longest, left out (a place that comes in, a tab that
 *  comes back); after a step the next ones are not looked at */
const LOOK = 30, ODD = 3, SETTLE = 10;
/** a picture that changes less often than this (ms from one to the next) does not keep up, unless the screen itself
 *  shows no more (a phone that saves its battery shows 30 a second): then it may take a quarter more than the screen does */
const LATE = 19.5, MORE = 1.28;
const KEPT = 'e1v4-fine';

let step = 0, done = false, read = false;
/** ms from one of the screen's own frames to the next, as they come while there is next to nothing to draw */
let own = 0;
let last = 0, skip = SETTLE, slow = 0, first = 0;
let gaps: number[] = [];

/** What the last page came to is where the next one starts; and the screen's own pace, before anything is drawn on it. */
function begin() {
	read = true;
	try {
		const was = JSON.parse(sessionStorage.getItem(KEPT) ?? 'null') as { step: number; done: boolean } | null;
		if (was && SHARES[was.step]) ({ step, done } = was);
	} catch {
		/* (no storage: every page finds out for itself) */
	}
	const seen: number[] = [];
	let at = 0;
	const look = (now: number) => {
		if (at) seen.push(now - at);
		at = now;
		if (seen.length < 24) requestAnimationFrame(look);
		else own = seen.sort((a, b) => a - b)[8];
	};
	requestAnimationFrame(look);
}

const keep = () => {
	try {
		sessionStorage.setItem(KEPT, JSON.stringify({ step, done }));
	} catch {
		/* (as above) */
	}
};

/** The pixels for one of CSS that a drawing of w × h CSS px has now. `most`: never more than so many. */
export function fineness(w: number, h: number, most = 2): number {
	if (!read) begin();
	let r = Math.min(window.devicePixelRatio || 1, most);
	if (w * h * r * r > 8.3e6) r = Math.sqrt(8.3e6 / (w * h));
	// (a screen of few pixels has little to give)
	return Math.max(r > 1 ? 1 : 0.8 * r, r * SHARES[step]);
}

/** A drawing says that it is being drawn. Where the pictures come too slowly the drawings go down a step (they ask for
 *  their fineness before each picture), and where even the last step brings no more of them it was not the pixels that
 *  held them up: they have them all again, and nothing more is tried. */
export function beat() {
	if (done) return;
	const now = performance.now(), gap = now - last;
	// (two drawings on one page are one frame)
	if (gap < 3) return;
	last = now;
	// (nothing was drawn for a while: it was out of sight, or the tab was)
	if (gap > 250) {
		gaps = [];
		skip = SETTLE;
		return;
	}
	if (skip > 0) {
		skip--;
		return;
	}
	gaps.push(gap);
	if (gaps.length < LOOK) return;
	const pace = gaps.sort((a, b) => a - b).slice(0, LOOK - ODD).reduce((a, b) => a + b, 0) / (LOOK - ODD);
	gaps = [];
	if (pace <= Math.max(LATE, own * MORE)) {
		slow = 0;
		return;
	}
	// (one slow stretch may have come from elsewhere)
	if (step === 0 && ++slow < 2) return;
	if (step === 0) first = pace;
	if (step < SHARES.length - 1) step++;
	else {
		if (first && pace > first * 0.87) step = 0;
		done = true;
	}
	slow = 0;
	skip = SETTLE;
	keep();
}

/**
 * Calls `change` each time the screen's pixel ratio changes (zoom, a move to another screen). The CSS
 * size stays the same then, so a size observer says nothing. Returns what ends the watch.
 */
export function watchRatio(change: () => void): () => void {
	// a query matches one ratio only, so each change arms the next one
	let query: MediaQueryList;
	const arm = () => {
		query = matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`);
		query.addEventListener('change', onChange);
	};
	const disarm = () => query.removeEventListener('change', onChange);
	const onChange = () => {
		disarm();
		arm();
		change();
	};
	arm();
	return disarm;
}
