// What each frame shows and where its panel's reading is about, in the wide photograph (0..1), and where
// the panel stands so that it covers least of it (`?panel=b|f`, panel.svelte.ts). The frame covers its
// window with the photograph around the scene's point of interest (FilmScene), so the same box lands
// elsewhere at every size: it is placed again whenever the frame's size changes.
import { FADE_WORD, MARGIN } from '../motion.js';
import { scenes } from './index.js';
import type { SceneId } from './types.js';

/** x0, y0, x1, y1 of the wide photograph. */
type Box = readonly [number, number, number, number];
/** `subject`: what the frame shows (the building, the people, the stack and its plume); `at`: the place
 *  the panel's reading is about, which a pointer goes to — none where the frame points at its own. */
export type Spot = { subject: Box; at: readonly [number, number] | null };

/** The tower of the opening's ways g…: the tower, and the top of its sunlit face, where the air leaves. */
const TOWER: Spot = { subject: [0.5, 0.22, 0.74, 0.96], at: [0.565, 0.375] };
/** The office of the opening's ways j…: the people at their desks. The frame rings one of them itself. */
const OFFICE: Spot = { subject: [0.1, 0.36, 1, 0.98], at: null };

/** The school through a day (?renew=a): what it writes on the sky, the school and its lawn; the roof. */
const DAY: Spot = { subject: [0.1, 0.32, 0.97, 0.98], at: [0.5, 0.49] };

const SPOTS: Record<Exclude<SceneId, 'open'>, Spot> = {
	// the building's face, its windows lit or not; a window in the middle of it
	probabilistic: { subject: [0.42, 0.04, 1, 1], at: [0.7, 0.45] },
	// the seven blocks and the lines between their roofs; a block the lines meet at
	ai: { subject: [0.05, 0.38, 0.95, 0.93], at: [0.56, 0.44] },
	// the stack and its plume; the stack's mouth
	exergy: { subject: [0.2, 0.02, 0.64, 1], at: [0.597, 0.545] },
	// the school and the panels on its roof; the roof
	renewable: { subject: [0.27, 0.4, 0.97, 0.86], at: [0.62, 0.47] },
	// the one at the desk, and the air from the window to them; the one at the desk
	environment: { subject: [0.22, 0.32, 0.92, 0.88], at: [0.35, 0.52] }
};

/** The frame's spot. The opening's ways bring their own photographs: the tower's and the office's are
 *  known; another is taken to be about its point of interest. */
export const spotOf = (id: SceneId): Spot => {
	if (id === 'renewable' && /\/renew-a/.test(scenes.renewable.stem)) return DAY;
	if (id !== 'open') return SPOTS[id];
	const stem = scenes.open.stem;
	if (/\/open-g/.test(stem)) return TOWER;
	if (/\/open-j/.test(stem)) return OFFICE;
	const [fx, fy] = scenes.open.focus;
	return { subject: [Math.max(0, fx - 0.22), Math.max(0, fy - 0.3), Math.min(1, fx + 0.22), Math.min(1, fy + 0.3)], at: [fx, fy] };
};

/** Where a point of the wide photograph (16:9) lands on a frame w × h (CSS px) that it covers around
 *  `focus`, the picture zoomed by `zoom` about (50 %, 62 %) as the landing's film does (FilmScene, Landing). */
export const onFrame = (focus: readonly [number, number], w: number, h: number, zoom = 1) => {
	const ac = w / h;
	const ai = 16 / 9;
	const zw = ac > ai ? [1, ai / ac] : [ac / ai, 1];
	const c = [(1 - zw[0]) * focus[0], (1 - zw[1]) * focus[1]];
	return (u: number, v: number): [number, number] => {
		const x = ((u - c[0]) / zw[0]) * w;
		const y = ((v - c[1]) / zw[1]) * h;
		return [0.5 * w + (x - 0.5 * w) * zoom, 0.62 * h + (y - 0.62 * h) * zoom];
	};
};

export type Rect = { x0: number; y0: number; x1: number; y1: number };
const area = (r: Rect) => Math.max(0, r.x1 - r.x0) * Math.max(0, r.y1 - r.y0);
const meet = (a: Rect, b: Rect): Rect => ({ x0: Math.max(a.x0, b.x0), y0: Math.max(a.y0, b.y0), x1: Math.min(a.x1, b.x1), y1: Math.min(a.y1, b.y1) });
export const grow = (r: Rect, d: number): Rect => ({ x0: r.x0 - d, y0: r.y0 - d, x1: r.x1 + d, y1: r.y1 + d });
/** The point of a rectangle nearest to p. */
const nearest = (r: Rect, p: readonly [number, number]): [number, number] => [Math.min(Math.max(p[0], r.x0), r.x1), Math.min(Math.max(p[1], r.y0), r.y1)];
/** Whether the segment a–b passes through r's inside or ends in it (the part of it inside r, clipped). */
export const crosses = (r: Rect, a: readonly [number, number], b: readonly [number, number]) => {
	const d = [b[0] - a[0], b[1] - a[1]];
	const p = [-d[0], d[0], -d[1], d[1]];
	const q = [a[0] - r.x0, r.x1 - a[0], a[1] - r.y0, r.y1 - a[1]];
	let t0 = 0;
	let t1 = 1;
	for (let i = 0; i < 4; i++) {
		if (p[i] === 0) {
			if (q[i] <= 0) return false;
			continue;
		}
		const t = q[i] / p[i];
		if (p[i] < 0) t0 = Math.max(t0, t);
		else t1 = Math.min(t1, t);
	}
	return t0 < t1;
};

export type Frame = {
	/** The frame's size (CSS px) and its picture's point of interest. */
	w: number;
	h: number;
	focus: readonly [number, number];
	zoom: number;
	/** The head line's height, the page's side margin and the margin kept at the foot. */
	head: number;
	gut: number;
	foot: number;
	/** The words on the frame (its own coordinates), kept clear. */
	words: Rect | null;
	/** Whether a hairline from a to b would cross a line of the words (their box, if not given). */
	across?: (a: readonly [number, number], b: readonly [number, number]) => boolean;
	/** The lines of the words, which a panel that cannot keep clear of the words covers as little of as it can. */
	lines?: readonly Rect[];
	/** The panel's own place on the words' line, where it goes when no place on the frame is clear of them
	 *  and that place is whole on the frame. */
	nest?: { x: number; y: number } | null;
	/** Whether the words stand at the top (the opening) or at the foot. */
	high: boolean;
	/** The panel's size. */
	pw: number;
	ph: number;
};

export type Placed = { x: number; y: number; at: [number, number] | null; covered: number };

/** Where the panel goes. `corner` (?panel=f): whichever of the frame's corners and sides covers least of
 *  what it shows, the place it stands now kept when it covers no more than a little more. `pointer`
 *  (?panel=b): anywhere clear of the words, as little over the subject as can be and near what it reads,
 *  so that a short hairline can go there. */
export const place = (spot: Spot, f: Frame, how: 'corner' | 'pointer'): Placed => {
	const map = onFrame(f.focus, f.w, f.h, f.zoom);
	const [sx0, sy0] = map(spot.subject[0], spot.subject[1]);
	const [sx1, sy1] = map(spot.subject[2], spot.subject[3]);
	const subject: Rect = { x0: sx0, y0: sy0, x1: sx1, y1: sy1 };
	// the place read, where it is in the frame (a frame far wider than the picture's own shape can crop it away)
	const seen = spot.at ? map(spot.at[0], spot.at[1]) : null;
	const at = seen && seen[0] >= 0 && seen[0] <= f.w && seen[1] >= 0 && seen[1] <= f.h ? seen : null;
	// Not higher than the band under the head line where what passes is thinned out (motion.ts), so that a panel set
	// high still stands whole.
	const under = f.head + MARGIN + FADE_WORD;
	const lo = { x: f.gut, y: under + 4 };
	const hi = { x: f.w - f.gut - f.pw, y: f.h - f.foot - f.ph };
	const words = f.words ? grow(f.words, 20) : null;
	const pa = f.pw * f.ph;
	const rect = (x: number, y: number): Rect => ({ x0: x, y0: y, x1: x + f.pw, y1: y + f.ph });
	const hidden = (r: Rect) => area(meet(r, subject));
	const clear = (r: Rect) => !words || area(meet(r, words)) === 0;
	const home = { x: hi.x, y: f.high && f.words ? Math.max(lo.y, f.words.y0) : hi.y };
	const done = (x: number, y: number): Placed => ({ x, y, at, covered: hidden(rect(x, y)) });

	if (how === 'corner') {
		const top = f.high && f.words ? Math.max(lo.y, f.words.y0) : lo.y;
		const mid = Math.max(lo.y, (f.h - f.ph) / 2);
		const spots = [home, { x: hi.x, y: f.high ? hi.y : top }, { x: hi.x, y: mid }, { x: lo.x, y: top }, { x: lo.x, y: hi.y }, { x: lo.x, y: mid }].filter(
			(p) => p.y >= lo.y - 0.5 && p.y <= hi.y + 0.5 && p.x >= -0.5 && p.x + f.pw <= f.w + 0.5 && clear(rect(p.x, p.y))
		);
		if (!spots.length) {
			// No corner clear of the words (a very short window). The panel's own place on their line, if it is
			// whole on the frame, whole to see (below the band under the head line) and clear of their lines;
			// else, of the places where it is so, the one over least of their lines and then of the subject.
			const over = (r: Rect) => (f.lines?.length ? f.lines.reduce((s, l) => s + area(meet(r, l)), 0) : words ? area(meet(r, words)) : 0);
			const whole = (p: { x: number; y: number }) => p.x >= -0.5 && p.x + f.pw <= f.w + 0.5 && p.y >= under - 0.5 && p.y + f.ph <= f.h + 0.5;
			if (f.nest && whole(f.nest) && over(rect(f.nest.x, f.nest.y)) === 0) return done(f.nest.x, f.nest.y);
			const x0 = Math.max(0, Math.min(lo.x, f.w - f.pw));
			const x1 = Math.max(x0, Math.min(hi.x, f.w - f.pw));
			// a frame too short for the panel whole and whole to see: where most of it is seen
			const seen = (y: number) => Math.min(1, Math.max(0, (y - f.head - MARGIN) / FADE_WORD)) * Math.min(1, Math.max(0, (f.h - y) / f.ph));
			let y0 = Math.max(lo.y, under);
			let y1 = f.h - f.ph;
			if (y1 < y0) {
				for (let y = f.head + MARGIN; y <= y0; y++) if (seen(y) > seen(y1) + 1e-9) y1 = y;
				y0 = y1;
			}
			// every 8 px, and the far ends themselves
			const steps = (a: number, b: number) => [...Array.from({ length: Math.floor((b - a) / 8) + 1 }, (_, k) => a + 8 * k), b];
			let pick = { x: x1, y: y0 };
			let least = [Infinity, Infinity];
			for (const y of steps(y0, y1))
				for (const x of steps(x0, x1)) {
					const r = rect(x, y);
					const s = [over(r), hidden(r)];
					if (s[0] < least[0] - 1 || (s[0] <= least[0] + 1 && s[1] < least[1])) {
						least = s;
						pick = { x, y };
					}
				}
			return done(pick.x, pick.y);
		}
		const least = Math.min(...spots.map((p) => hidden(rect(p.x, p.y))));
		const pick = spots.find((p) => hidden(rect(p.x, p.y)) <= least + 0.03 * pa) ?? spots[0];
		return done(pick.x, pick.y);
	}

	const diag = Math.hypot(f.w, f.h);
	let best: { x: number; y: number } | null = null;
	let score = Infinity;
	const step = 8;
	for (let y = lo.y; y <= Math.max(lo.y, hi.y); y += step) {
		for (let x = lo.x; x <= Math.max(lo.x, hi.x); x += step) {
			const r = rect(x, y);
			// (a window too short or narrow for the panel by its margins offers no place: see 'corner')
			if (r.x1 > f.w || r.y1 > f.h || !clear(r)) continue;
			let s = (3 * hidden(r)) / pa;
			if (at) {
				if (at[0] > r.x0 - 12 && at[0] < r.x1 + 12 && at[1] > r.y0 - 12 && at[1] < r.y1 + 12) continue;
				const from = nearest(r, at);
				const d = Math.hypot(at[0] - from[0], at[1] - from[1]);
				if (f.across ? f.across(from, at) : words && crosses(words, from, at)) continue;
				s += d / diag + (d < 40 ? 0.3 : 0);
			} else s += (0.5 * Math.hypot(x - home.x, y - home.y)) / diag;
			if (s < score) {
				score = s;
				best = { x, y };
			}
		}
	}
	// No place clear of the words and of the place read (a short window): where it covers least, as f does;
	// the hairline is drawn only if it then has a way to go (Placed).
	return best ? done(best.x, best.y) : place(spot, f, 'corner');
};

/** Where the hairline leaves the panel (its own coordinates): the point of its edge nearest to `at`,
 *  kept off the corners. */
export const leaveAt = (pw: number, ph: number, at: readonly [number, number]): [number, number] => {
	const m = 10;
	return [Math.min(Math.max(at[0], m), pw - m), Math.min(Math.max(at[1], m), ph - m)].map((v, i) => {
		const lim = i ? ph : pw;
		const p = i ? at[1] : at[0];
		return p <= 0 ? 0 : p >= lim ? lim : v;
	}) as [number, number];
};
