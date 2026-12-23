// Is a scene's picture what the reader sees? The landing's frames lie one over another, and a painter runs from a little
// before its scene shows until the next one has covered it. A painter that tells something from a beginning asks here when
// to begin: it waits there until its picture is seen, and begins again once it has been out of sight for a while.

/** where the picture is looked for, in shares of it */
const PLACES = [
	[0.5, 0.6],
	[0.2, 0.4],
	[0.8, 0.4],
	[0.2, 0.85],
	[0.8, 0.85],
	[0.5, 0.1],
	[0.5, 0.97]
] as const;
/** it has come once so many of them show it (a scene coming in shows from one corner), and gone once none does */
const COME = 3;
/** gone for longer than this, s, it begins again */
const GAP = 1;

/** how many of its places in the window are open to it, and in how many of those it shows; nothing where that cannot be
 *  told: under the head line's open menu, or while one page turns into another (the browser then names the document
 *  itself at every place) */
const showing = (canvas: HTMLCanvasElement): { open: number; mine: number } | undefined => {
	const holder = canvas.isConnected ? (canvas.closest('.frame') ?? canvas.closest('.stage')) : null;
	const out = { open: 0, mine: 0 };
	if (!holder) return out;
	const r = canvas.getBoundingClientRect();
	let veiled = false;
	for (const [u, w] of PLACES) {
		const [x, y] = [r.left + u * r.width, r.top + w * r.height];
		if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) continue;
		const at = document.elementFromPoint(x, y);
		if (!at) continue;
		if (at === document.documentElement || at.closest('.top, .scrim')) {
			veiled = true;
			continue;
		}
		out.open++;
		if (holder.contains(at)) out.mine++;
	}
	return veiled && !out.open ? undefined : out;
};

/** kept for the canvas, so a painter made anew on it (a turn of the screen) goes on from where the last one was */
const KEPT = new WeakMap<HTMLCanvasElement, { seen: boolean; away: number; last: number }>();

export const watch = (canvas: HTMLCanvasElement) => {
	const it = KEPT.get(canvas) ?? { seen: false, away: Infinity, last: -1 };
	KEPT.set(canvas, it);
	/** whether the picture is seen now; as it last was, where that cannot be told */
	const seen = () => {
		if (typeof document === 'undefined') return true;
		const now = showing(canvas);
		if (now) it.seen = now.mine > 0 && (it.seen || now.mine >= Math.min(COME, now.open));
		return it.seen;
	};
	return {
		seen,
		/** Asked once a frame (`now` and `dt`, s): `away`, wait at the beginning; `back`, begin; `on`, go on. */
		step(now: number, dt: number): 'away' | 'back' | 'on' {
			// not drawn for a while (the page in another tab, the scene too far off to run): that is away, too
			if (it.last >= 0 && now - it.last > GAP) it.away = Infinity;
			it.last = now;
			const was = it.away;
			it.away = seen() ? 0 : was + dt;
			return it.away > GAP ? 'away' : was > GAP ? 'back' : 'on';
		}
	};
};
