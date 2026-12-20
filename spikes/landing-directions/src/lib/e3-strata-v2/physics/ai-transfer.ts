// The landing's AI scene as transfer learning (`?ai=s`, scenes.ts `trialPhoto`): two buildings across an
// empty paved square on an overcast day, photographed as the scene's neighbours are (MEDIA.md). On the left
// an old limestone civic building with years of metered days; on the right a new white building, only a
// few of whose rooms have been metered yet.
//
// Everything is drawn on the photograph's own surfaces, measured from it: the windows of the two fronts
// (both face the camera square on, so a window is a rectangle of the photograph), and the paving, whose
// receding joints meet at the photograph's vanishing point (a point of the ground at a joint X', in camera
// heights, and a row y lies at x = vx + X' (y − hy)). Light in a window is screened onto the photograph's
// own glass, as a room's light shows through it, so its reflections stay. One muted warm light, for what has
// been metered and learned: in the windows of both buildings, and in the fine points of light on the paving that
// are the model, seven strips of slabs, one for each part of a day, the points reaching toward the viewer as far
// as that part of the day is full (paler while they learn, warmer once fitted to the new building). The photograph
// is cut to give the fronts more of the frame, and its paving is pressed a little darker, so the light reads.
//
// One cycle of CYCLE seconds:
// 1. learn: days pass in the old building, an hour's brightening crossing its front; each column of windows
//    keeps what its part of the day has been, and so does its strip of points at the building's foot, so the
//    front and the points take the same shape together, uneven at first and steadier day by day;
// 2. carry: the points move slab by slab across the square to the new building's foot, leaving points behind
//    that thin and fade, the most near the old building, so the way the model went reads even in a still;
// 3. fit: the new building's few metered windows brighten, and the points ease to what they say (the day's
//    peak later, its morning lower) as they turn warmer;
// 4. apply: the light comes on in the new building's windows, the ground floor first, in the shape the points
//    brought; a day then passes in the new building as it did in the old; then both fronts go out, the new
//    one's top floor first, and the cycle begins again.
// Nothing floats in the air and nothing runs along a line: the light stays in the windows and on the slabs.
import type { FrameId, MakePainter, View } from '../scenes.js';
import { claimAI, ownsAI } from './ai-owner.js';
import { bump, clamp, ease } from './depth-cam.js';

/** a window, photograph px: x0, y0, x1, y1 */
type Rect = readonly [number, number, number, number];
/** a window and where it reads the day's shape (0–6 along the band), and its floor (0 the ground, 1 the one above) */
type Win = { r: Rect; k: number; floor: number };
type Geo = {
	/** the photograph's size */
	w: number;
	h: number;
	/** the paving's vanishing point */
	vx: number;
	hy: number;
	/** the receding joints met in the photograph, X' (camera heights), and their step past either end */
	joints: readonly number[];
	step: number;
	/** the band's rows on the paving (photograph y): its far edge, and how near it reaches where a part of the day is full */
	band: readonly [number, number];
	/** the first slab of the band at the old building's foot and at the new building's */
	from: number;
	to: number;
	old: Win[];
	neu: Win[];
	/** which of the new building's windows have been metered (indexes into `neu`) */
	metered: readonly number[];
};

/** the windows of a front's upper floors: columns (x0, x1) × floors (y0, y1, from the top), the columns' places on the band, gaps left out */
const front = (cols: readonly (readonly [number, number])[], floors: readonly (readonly [number, number])[], ks: readonly number[], skip: (c: number, f: number) => boolean = () => false): Win[] => {
	const out: Win[] = [];
	floors.forEach(([y0, y1], f) =>
		cols.forEach(([x0, x1], c) => {
			if (!skip(c, f)) out.push({ r: [x0, y0, x1, y1], k: ks[c], floor: floors.length - f });
		})
	);
	return out;
};
/** a ground floor whose windows do not stand under the floors' columns */
const ground = (wins: readonly (readonly [number, number, number])[], y0: number, y1: number): Win[] => wins.map(([x0, x1, k]) => ({ r: [x0, y0, x1, y1], k, floor: 0 }));

/** the stage shows a part of the photograph, x0, y0, w × h of it, at the frame's size: what was measured on the
 *  whole photograph, moved there (a joint's X' changes only if the part is cut out of square) */
const cut = (o: Geo, x0: number, y0: number, w: number, h: number): Geo => {
	const sx = w / o.w;
	const sy = h / o.h;
	const px = (x: number) => (x - x0) / sx;
	const py = (y: number) => (y - y0) / sy;
	const win = (v: Win): Win => ({ ...v, r: [px(v.r[0]), py(v.r[1]), px(v.r[2]), py(v.r[3])] });
	return {
		...o,
		vx: px(o.vx),
		hy: py(o.hy),
		joints: o.joints.map((j) => (j * sy) / sx),
		step: (o.step * sy) / sx,
		band: [py(o.band[0]), py(o.band[1])],
		old: o.old.map(win),
		neu: o.neu.map(win)
	};
};

const GEO: Record<FrameId, Geo> = {
	L: (() => {
		// the old front: seven columns (the first cut by the frame), three floors over a ground floor with a door
		const oldCols = [[0, 40], [115, 180], [255, 320], [395, 460], [535, 600], [675, 740], [820, 872]] as const;
		const oldK = [0, 1, 2, 3, 4, 5, 6];
		const old = [
			...front(oldCols, [[783, 880], [938, 1040], [1100, 1205]], oldK),
			...ground([[0, 22, 0], [108, 165, 1], [388, 448, 3], [530, 592, 4], [673, 735, 5], [820, 872, 6]], 1278, 1393)
		];
		// the new front: three columns of the main block (its loggias left out) and one of the lower block to
		// the right, which has no top floor
		const newCols = [[1533, 1652], [1737, 1857], [1938, 2060], [2132, 2232]] as const;
		const newK = [0.6, 2.4, 4.2, 6];
		const neu = [
			...front(newCols, [[668, 778], [822, 935], [975, 1088], [1130, 1243]], newK, (c, f) => c === 3 && f === 0),
			...ground([[1533, 1652, 0.6], [1737, 1857, 2.4], [1938, 2060, 4.2], [2132, 2232, 6]], 1293, 1433)
		];
		const whole: Geo = {
			w: 2336,
			h: 1752,
			vx: 1164,
			hy: 1364.6,
			joints: [
				-5.566, -5.256, -4.944, -4.644, -4.332, -4.038, -3.728, -3.424, -3.112, -2.802, -2.49, -2.178, -1.864, -1.55, -1.234, -0.92, -0.608, -0.292, 0.026, 0.34, 0.656,
				0.974, 1.294, 1.612, 1.932, 2.26, 2.576, 2.892, 3.212, 3.522, 3.854, 4.166, 4.478, 4.788, 5.12
			],
			step: 0.3148,
			// just in front of the joint along the buildings' feet
			band: [1500, 1640],
			// under the old building's middle, and under the new building's
			from: 5,
			to: 24,
			old,
			neu,
			// the main block's lowest upper floor, its second column; the lower block's top floor; the ground
			// floor's third window
			metered: [12, 6, 17]
		};
		// the sky cut down to a quarter of the frame, the fronts the larger for it
		return cut(whole, 118, 176, 2100, 1575);
	})(),
	V: (() => {
		const oldCols = [[0, 48], [140, 219], [309, 388], [486, 550]] as const;
		const oldK = [0, 2.2, 4.3, 6];
		const old = [...front(oldCols, [[1006, 1135], [1209, 1341], [1416, 1556]], oldK), ...ground([[0, 35, 0], [134, 210, 2.2], [309, 384, 4.3], [486, 548, 6]], 1650, 1797)];
		const newCols = [[1352, 1497], [1600, 1745]] as const;
		const newK = [1.4, 4.6];
		const neu = [...front(newCols, [[855, 1005], [1057, 1207], [1257, 1405], [1457, 1607]], newK), ...ground([[1352, 1497, 1.4], [1600, 1745, 4.6]], 1666, 1851)];
		const whole: Geo = {
			w: 1817,
			h: 2272,
			vx: 902,
			hy: 1761.7,
			joints: [
				-3.674, -3.418, -3.126, -2.842, -2.564, -2.278, -1.994, -1.708, -1.42, -1.132, -0.844, -0.556, -0.266, 0.026, 0.316, 0.606, 0.898, 1.194, 1.484, 1.782, 2.08, 2.37, 2.66,
				2.958, 3.254, 3.55
			],
			step: 0.2883,
			band: [1940, 2100],
			from: 1,
			to: 19,
			old,
			neu,
			// the lowest upper floor's first column, and the second column one floor below the top
			metered: [6, 3]
		};
		return cut(whole, 91, 227, 1635, 2044);
	})()
};

/** the old building's day, one value for each of the band's seven slabs, and the new building's (its peak later, its morning lower) */
const DAY_OLD = [0.16, 0.5, 0.84, 1, 0.9, 0.58, 0.24];
const DAY_NEW = [0.1, 0.32, 0.6, 0.84, 1, 0.86, 0.44];
const SLABS = DAY_OLD.length;
/** a day's shape at a place along the band (0–6), nothing a slab beyond either end */
const shape = (d: readonly number[], x: number) => {
	if (x <= -1 || x >= SLABS) return 0;
	const i = Math.floor(x);
	const f = x - i;
	const a = i < 0 ? 0 : d[i];
	const b = i + 1 >= SLABS ? 0 : d[i + 1];
	return a + (b - a) * f;
};

/** one cycle, s, and its steps */
const CYCLE = 20;
/** learn: DAYS days pass in the old building, and the band records them */
const LEARN = [0.4, 7.2] as const;
const DAYS = 3;
const DAY = (LEARN[1] - LEARN[0]) / DAYS;
/** a day's unevenness: how far a metered hour strays from the building's usual day */
const STRAY = 0.28;
/** carry: the band moves to the new building's foot */
const CARRY = [7.4, 10.8] as const;
/** fit: the metered windows brighten, the band's shape eases to them and turns warm */
const FIT = [10.8, 12.4] as const;
/** apply: the warm comes on in the new front's windows, a floor every RISE seconds from the ground, each
 *  window a little apart from its neighbours */
const APPLY = 12.4;
const RISE = 0.32;
const APART = 0.3;
/** the band fades as its light goes in, and its trail after it */
const BAND_OUT = [14.4, 16.0] as const;
const TRAIL_OUT = [15.0, 16.8] as const;
/** a day passes in the new building */
const RUN = [15.6, 18.0] as const;
/** both fronts go out, for the next cycle */
const OUT = [18.0, 19.7] as const;
/** the trail the band leaves on the slabs: how fast it fades, s (slow enough to join the two buildings in the still) */
const TRAIL = 6;
/** the still (reduced motion): the old front holding what it taught, the band fitted and warm at the new
 *  building's foot with its trail back across the square, the new front's lower floors lit and its upper ones
 *  coming on */
const STILL_T = 14.0;

/** seeded noise per slab and day, −1…1 */
const noise = (i: number, d: number) => {
	const s = Math.sin(i * 12.9898 + d * 78.233) * 43758.5453;
	return 2 * (s - Math.floor(s)) - 1;
};
/** a small fixed draw, 0–1 */
const draw01 = (a: number, b: number) => {
	const s = Math.sin(a * 91.17 + b * 47.31 + 3.7) * 24634.6345;
	return s - Math.floor(s);
};

/** the one light: a room's, screened onto its glass, and the model's points on the paving, paler while they learn and
 *  warmer once fitted to the new building */
const GLOW = [255, 176, 112] as const;
const POINT = [255, 236, 214] as const;
const POINT_WARM = [255, 210, 162] as const;
const mix3 = (a: readonly number[], b: readonly number[], k: number) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const rgba = (c: readonly number[], a: number) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${clamp(a).toFixed(3)})`;

/** the band's points: COLS across a slab, ROWS from its far edge to its nearest, a fixed ratio apart toward the
 *  viewer so they keep the paving's perspective */
const COLS = 9;
const ROWS = 30;
/** a full part of the day reaches the band's nearest row */
const FULL = 1.04;

/** where the band is at a moment (its first slab), carried from slab `a` to slab `b` */
const placeAt = (a: number, b: number, t: number) => a + (b - a) * ease((t - CARRY[0]) / (CARRY[1] - CARRY[0]));
/** how far the band has been fitted to the new building */
const fitted = (t: number) => ease((t - FIT[0]) / (FIT[1] - FIT[0]));
/** the hour on a learning day, as a place along the band (−0.5 … 6.5), and the day */
const hourAt = (t: number) => {
	const u = (t - LEARN[0]) / DAY;
	const d = Math.floor(u);
	return { d, h: (u - d) * SLABS - 0.5 };
};
/** what the old building metered at hour slab k on day d */
const metered = (k: number, d: number) => clamp(DAY_OLD[k] + STRAY * noise(k, d), 0, 1.1);
/** what slab k holds after n days: the mean of the days recorded on it */
const recorded = (k: number, n: number) => {
	if (n <= 0) return 0;
	let m = 0;
	for (let d = 0; d < n; d++) m += metered(k, d);
	return m / n;
};
/** the band's value on slab k (0–6) at a moment, before it is carried: each slab takes the hour's metered
 *  value as the hour passes it, eased in */
const learned = (t: number, k: number) => {
	if (t >= LEARN[1]) return recorded(k, DAYS);
	if (t < LEARN[0]) return 0;
	const { d, h } = hourAt(t);
	// the moment the hour passed this slab today, and what it held before
	const passed = h >= k;
	const n = d + (passed ? 1 : 0);
	const tp = LEARN[0] + (d - (passed ? 0 : 1) + (k + 0.5) / SLABS) * DAY;
	// eased in over 0.45 s, or over what is left of learning (the last day's last slab), so the mean is reached
	// as learning ends and does not jump to it
	const span = Math.max(0.05, Math.min(0.45, LEARN[1] - tp));
	return recorded(k, n - 1) + (recorded(k, n) - recorded(k, n - 1)) * ease((t - tp) / span);
};
/** what has been learned at a place along the band (slab units, 0–6), nothing a slab beyond either end */
const learnedAt = (t: number, x: number) => {
	if (x <= -1 || x >= SLABS) return 0;
	const i = Math.floor(x);
	const f = x - i;
	const at = (k: number) => (k < 0 || k >= SLABS ? 0 : learned(t, k));
	return at(i) + (at(i + 1) - at(i)) * f;
};
/** the band's shape at a moment, at a place along it: what was learned, eased to the new building's day as it is fitted */
const bandShape = (t: number, x: number) => {
	const k = fitted(t);
	return learnedAt(t, x) * (1 - k) + shape(DAY_NEW, x) * k;
};
/** the old building's level at a moment while it learns: the hour's metered value, fading in and out at the ends
 *  of learning and, briefly, between one day and the next (a day's last hour does not jump to the next one's first) */
const DUSK = 0.22;
/** 0 at the turn from one learning day to the next, 1 a little either side of it */
const dusk = (t: number) => {
	const into = t - (LEARN[0] + hourAt(t).d * DAY);
	return ease(into / DUSK) * ease((DAY - into) / DUSK);
};
const oldLevel = (t: number) => {
	if (t <= LEARN[0] || t >= LEARN[1]) return 0;
	const { d, h } = hourAt(t);
	const i = Math.floor(clamp(h, 0, SLABS - 1));
	const f = clamp(h - i, 0, 1);
	const a = metered(i, d);
	const b = i + 1 < SLABS ? metered(i + 1, d) : a;
	return (a + (b - a) * f) * ease((t - LEARN[0]) / 0.6) * ease((LEARN[1] - t) / 0.6) * dusk(t);
};
/** what the fronts hold of the day, out at the cycle's end */
const held = (t: number) => 1 - ease((t - OUT[0]) / (OUT[1] - OUT[0]));

/** the loop goes on where it was when the stage makes a new painter on the same canvas (a turn of the screen);
 *  a scene first seen in motion begins with the old building learning, so the hand-over reads in its order */
const CLOCKS = new WeakMap<HTMLCanvasElement, number>();

/** how a painter lets go of the stage's image when the stage makes the next one on the same canvas */
const RELEASE = new WeakMap<HTMLCanvasElement, () => void>();

/** the band's three brightest slabs, counted from its first, on the old building's day and on the new one's: they stay in
 *  the box, the band moved along the paving as far as it has to (a box narrower than the photograph crops its sides) */
const PEAK_OLD = [2, 4] as const;
const PEAK_NEW = [3, 5] as const;

/** the trail's samples along the carry, fixed, so a slab the band has passed only fades */
const TRAIL_N = 96;

export const makeAITransfer: MakePainter = ({ front: ctx, frame }) => {
	const g = GEO[frame];
	const me = claimAI(ctx.canvas);
	/** the canvas is still this painter's: a painter the stage has replaced draws nothing more */
	const active = () => ownsAI(ctx.canvas, me);
	let view: View | undefined;
	let clock = CLOCKS.get(ctx.canvas) ?? 0;
	/** a photograph point → the box */
	const X = (x: number) => (view ? view.ox + (x / g.w) * view.dw : 0);
	const Y = (y: number) => (view ? view.oy + (y / g.h) * view.dh : 0);
	/** the slab boundary k (a receding joint), past the measured ones at the step */
	const joint = (k: number) => {
		const n = g.joints.length;
		if (k < 0) return g.joints[0] + k * g.step;
		if (k > n - 1) return g.joints[n - 1] + (k - n + 1) * g.step;
		return g.joints[k];
	};
	// the band's rows: from its far edge toward the viewer, each a fixed ratio farther below the horizon
	const [ya, yb] = g.band;
	const rowY = (m: number) => g.hy + (ya - g.hy) * ((yb - g.hy) / (ya - g.hy)) ** (m / ROWS);
	/** each point's own size, fixed: the band is fine grain, not a grid */
	const grain = (j: number, i: number, m: number) => 0.7 + 0.6 * draw01(j * 31 + i, m + 11);

	// the photograph as the stage shows it, so a window's light can be screened onto its own glass: the file the
	// stage's image chose, read again as a plain image (the stage's own reports a size corrected for its srcset's
	// density, not the file's pixels), from the cache
	const shown = ctx.canvas.parentElement?.querySelector<HTMLImageElement>(frame === 'L' ? 'img.L' : 'img.V') ?? null;
	let photo: HTMLImageElement | null = null;
	let asked = '';
	/** a file that did not load: asked again only when the stage's image loads or the box changes, not every frame */
	let failed = '';
	/** the latest request: an answer to an earlier one (the same file asked again meanwhile) is let go */
	let request = 0;
	const take = (again = false) => {
		if (!active() || !shown?.complete || shown.naturalWidth < 1) return;
		const src = shown.currentSrc || shown.src;
		if (!src || (src === asked && !(again && failed === src))) return;
		asked = src;
		failed = '';
		const mine = ++request;
		const im = new Image();
		im.decoding = 'async';
		im.onload = () => {
			if (!active() || mine !== request) return;
			photo = im;
			draw(clock % CYCLE);
		};
		im.onerror = () => {
			if (mine === request) failed = src;
		};
		im.src = src;
	};
	const ready = () => !!photo && photo.complete && photo.naturalWidth > 0;
	// every file the stage's image loads, or fails to (its srcset may choose a larger one after a resize, when no
	// frame comes to ask, as with less motion). The painter before this one on the canvas lets go of its own here;
	// one the stage replaced with another version's lets go at the image's next load or failure, which that
	// version's own photograph brings at once (no other version shows this one's)
	const release = () => {
		shown?.removeEventListener('load', loaded);
		shown?.removeEventListener('error', loaded);
		if (RELEASE.get(ctx.canvas) === release) RELEASE.delete(ctx.canvas);
	};
	const loaded = () => {
		if (active()) take(true);
		else release();
	};
	RELEASE.get(ctx.canvas)?.();
	shown?.addEventListener('load', loaded);
	shown?.addEventListener('error', loaded);
	RELEASE.set(ctx.canvas, release);
	take();

	// the band's first slab at either building, as the box shows the paving
	let from = g.from;
	let to = g.to;
	const lo = Math.floor(Math.min(g.from, g.to)) - 2;
	const hi = Math.ceil(Math.max(g.from, g.to)) + SLABS + 2;
	// the trail: what the band leaves on slab j at sample i of the carry, as value × e^(sample time / TRAIL), and the
	// strongest of it up to each sample; at a moment t, × e^(−t / TRAIL) is the strongest left, faded since
	const left: Float64Array[] = [];
	for (let j = lo; j < hi; j++) left.push(new Float64Array(TRAIL_N));
	const sample = () => {
		for (let j = lo; j < hi; j++) {
			const row = left[j - lo];
			let m = 0;
			for (let i = 0; i < TRAIL_N; i++) {
				const tt = CARRY[0] + ((CARRY[1] - CARRY[0]) * i) / (TRAIL_N - 1);
				m = Math.max(m, bandShape(CARRY[0], j - placeAt(from, to, tt)) * Math.exp((tt - CARRY[0]) / TRAIL));
				row[i] = m;
			}
		}
	};
	sample();
	const trailAt = (j: number, t: number) => {
		if (t <= CARRY[0] || j < lo || j >= hi) return 0;
		const i = Math.min(TRAIL_N - 1, Math.floor(((t - CARRY[0]) / (CARRY[1] - CARRY[0])) * (TRAIL_N - 1)));
		return left[j - lo][i] * Math.exp(-(t - CARRY[0]) / TRAIL);
	};
	/** the band's ends for the box: its brightest slabs wholly inside it, each end moved toward the middle only as far as it
	 *  has to */
	const ends = () => {
		if (!view || view.dw < 1) return;
		// the box's edges as photograph x, and the first and the last joint inside them in both of the band's rows (a joint
		// leans outward toward the viewer, so its far end is in the lower row)
		const x0 = (-view.ox / view.dw) * g.w;
		const x1 = ((view.W - view.ox) / view.dw) * g.w;
		const across = (k: number) => [g.vx + joint(k) * (ya - g.hy), g.vx + joint(k) * (yb - g.hy)];
		const outL = (k: number) => Math.min(...across(k));
		const outR = (k: number) => Math.max(...across(k));
		let first = g.from + PEAK_OLD[0];
		while (first > lo && outL(first - 1) >= x0) first--;
		while (first < hi && outL(first) < x0) first++;
		let last = g.to + PEAK_NEW[1] + 1;
		while (last < hi && outR(last + 1) <= x1) last++;
		while (last > lo && outR(last) > x1) last--;
		const a = Math.max(g.from, first - PEAK_OLD[0]);
		const b = Math.max(a, Math.min(g.to, last - PEAK_NEW[1] - 1));
		if (a === from && b === to) return;
		from = a;
		to = b;
		sample();
	};

	/** a window's light, screened onto the photograph's glass inside the window's frame */
	const light = (w: Win, tone: readonly number[], a: number) => {
		if (a < 0.004 || !view || !photo) return;
		const inset = 4;
		const x0 = X(w.r[0] + inset);
		const x1 = X(w.r[2] - inset);
		const y0 = Y(w.r[1] + inset);
		const y1 = Y(w.r[3] - inset);
		if (x1 < 0 || x0 > view.W || y1 < 0 || y0 > view.H || x1 - x0 < 1 || y1 - y0 < 1) return;
		const k = photo.naturalWidth / g.w;
		ctx.globalCompositeOperation = 'source-over';
		ctx.drawImage(photo, (w.r[0] + inset) * k, (w.r[1] + inset) * k, (w.r[2] - w.r[0] - 2 * inset) * k, (w.r[3] - w.r[1] - 2 * inset) * k, x0, y0, x1 - x0, y1 - y0);
		// a little more at the head of the window, as a room's light reads through glass
		const grad = ctx.createLinearGradient(0, y0, 0, y1);
		grad.addColorStop(0, rgba(tone, a * 1.12));
		grad.addColorStop(1, rgba(tone, a * 0.8));
		ctx.globalCompositeOperation = 'screen';
		ctx.fillStyle = grad;
		ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
		ctx.globalCompositeOperation = 'source-over';
	};

	/** the points of slab j from row m0 up to (not reaching) row m1, fractional at its near end, on `c`: one path, one
	 *  fill. Each point sits a little off its place in the grid, so the band reads as grain and not as a pattern of the
	 *  paving; `glow` draws them larger, for the halo */
	const points = (c: CanvasRenderingContext2D, j: number, m0: number, m1: number, tone: readonly number[], a: number, big: number, glow = 1) => {
		if (!view || a < 0.01 || m1 <= m0) return;
		const s = view.dh / g.h;
		const ja = joint(j);
		const jb = joint(j + 1);
		const end = Math.min(ROWS, m1);
		c.beginPath();
		for (let m = Math.ceil(m0); m < end; m++) {
			// the nearest row grows in as the value reaches it, and the farthest rows are finer, so the band has no hard edge
			const part = clamp(end - m) * Math.min(1, (m + 1) / 3);
			if (part < 0.05) break;
			for (let i = 0; i < COLS; i++) {
				const y = rowY(m + 0.5 + 0.7 * (draw01(j * 17 + i, m + 5) - 0.5));
				const depth = y - g.hy;
				// a point a fifth of the gap between points, never finer than a hair
				const gap = Math.abs(((jb - ja) * depth * s) / COLS);
				const r = Math.max(0.45, 0.17 * gap) * big * part * grain(j, i, m) * glow;
				const xx = X(g.vx + (ja + ((i + 0.5 + 0.7 * (draw01(j * 13 + i, m + 9) - 0.5)) / COLS) * (jb - ja)) * depth);
				const yy = Y(y);
				c.moveTo(xx + r, yy);
				c.arc(xx, yy, r, 0, Math.PI * 2);
			}
		}
		c.fillStyle = rgba(tone, a);
		c.fill();
	};
	/** the band's points this frame: slab, rows from and to, tone, strength, size */
	type Group = [number, number, number, readonly number[], number, number];
	const groups: Group[] = [];
	/** the halo: the points drawn again, larger, on a canvas a quarter the size, and laid over them smoothed up, so each
	 *  point reads as a little light on the paving and the band as a soft sheet of it */
	const halo = typeof document === 'undefined' ? null : document.createElement('canvas');
	const HALO = 4;
	const lay = (list: Group[]) => {
		const hc = halo?.getContext('2d');
		if (halo && hc && list.length) {
			const w = Math.max(1, Math.ceil(ctx.canvas.width / HALO));
			const h = Math.max(1, Math.ceil(ctx.canvas.height / HALO));
			if (halo.width !== w || halo.height !== h) {
				halo.width = w;
				halo.height = h;
			}
			hc.setTransform(1, 0, 0, 1, 0, 0);
			hc.clearRect(0, 0, w, h);
			const m = ctx.getTransform();
			hc.setTransform(m.a / HALO, m.b / HALO, m.c / HALO, m.d / HALO, m.e / HALO, m.f / HALO);
			for (const [j, m0, m1, tone, a, big] of list) points(hc, j, m0, m1, tone, a * 0.7, big, 3.6);
			ctx.save();
			ctx.setTransform(1, 0, 0, 1, 0, 0);
			ctx.imageSmoothingEnabled = true;
			ctx.imageSmoothingQuality = 'high';
			ctx.drawImage(halo, 0, 0, w * HALO, h * HALO);
			ctx.restore();
		}
		for (const [j, m0, m1, tone, a, big] of list) points(ctx, j, m0, m1, tone, a, big);
	};
	/** how many rows a value reaches */
	const reach = (v: number) => clamp(v / FULL) * ROWS;

	const draw = (t: number) => {
		if (!active()) return;
		ctx.save();
		ctx.setTransform(1, 0, 0, 1, 0, 0);
		ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
		ctx.restore();
		if (!view || view.W < 2 || view.H < 2) return;
		ctx.save();
		ctx.beginPath();
		ctx.rect(0, 0, view.W, view.H);
		ctx.clip();

		const keep = held(t);
		if (ready()) {
			// ---- the old front: every room metered; each column keeps what its part of the day has been, and the
			// hours of each learning day cross it
			const lv = oldLevel(t);
			const learning = t > LEARN[0] && t < LEARN[1];
			const { h: hour } = learning ? hourAt(t) : { h: -9 };
			g.old.forEach((w, i) => {
				// rooms differ
				const room = 0.78 + 0.4 * draw01(i, 3);
				const over = Math.exp(-(((w.k - hour) / 1.1) ** 2));
				light(w, GLOW, 0.1 + (0.55 * learnedAt(t, w.k) * keep + 0.3 * lv * (0.35 + 0.65 * over)) * room);
			});

			// ---- the new front: its few metered windows, and the warm the fitted model brings into the rest
			// a day in the new building, as in the old: the hour's level, most in the columns it has reached
			const going = t > RUN[0] && t < RUN[1];
			const hourN = going ? ((t - RUN[0]) / (RUN[1] - RUN[0])) * SLABS - 0.5 : -9;
			const levelN = going ? shape(DAY_NEW, clamp(hourN, 0, SLABS - 1)) * bump(t, RUN[0], RUN[1]) ** 0.3 : 0;
			g.neu.forEach((w, i) => {
				const truth = shape(DAY_NEW, w.k);
				const run = levelN * (0.35 + 0.65 * Math.exp(-(((w.k - hourN) / 1.1) ** 2)));
				const room = 0.85 + 0.3 * draw01(100 + i, 3);
				if (g.metered.includes(i)) {
					// lit as the old building's windows are, and brighter while the model is fitted to them; dimmer at the
					// cycle's end, and back as the next begins
					const pulse = bump(t, FIT[0] - 0.3, FIT[1] + 0.2);
					light(w, GLOW, (0.18 + 0.22 * truth + 0.3 * pulse + 0.14 * run) * (0.4 + 0.6 * keep * ease(t / 0.8)));
					return;
				}
				const apart = APART * draw01(100 + i, 7);
				// on from the ground floor up, out from the top floor down
				const on = ease((t - (APPLY + w.floor * RISE + apart)) / 0.7) * (1 - ease((t - (OUT[0] + (4 - w.floor) * 0.22 + apart)) / 0.6));
				light(w, GLOW, (0.16 + 0.48 * truth + 0.16 * run) * room * on);
			});
		}

		// ---- the band and its trail: points on the paving, reaching toward the viewer as far as each part of the day is full
		const p = placeAt(from, to, t);
		const show = ease((t - LEARN[0]) / 1.0) * (1 - ease((t - BAND_OUT[0]) / (BAND_OUT[1] - BAND_OUT[0])));
		const tone = mix3(POINT, POINT_WARM, fitted(t));
		const trail = 1 - ease((t - TRAIL_OUT[0]) / (TRAIL_OUT[1] - TRAIL_OUT[0]));
		// the hour being recorded, while the band learns
		const lit = t > LEARN[0] && t < LEARN[1] ? hourAt(t).h : -9;
		const fresh = lit > -9 ? ease((t - LEARN[0]) / 0.6) * ease((LEARN[1] - t) / 0.6) * dusk(t) : 0;
		for (let j = lo; j < hi; j++) {
			const x = j - p;
			const v = x > -1 && x < SLABS ? bandShape(t, x) : 0;
			const own = v > 0 ? reach(v) : 0;
			// what the band left here as it passed: beyond its own points, and under them as the band fades
			const tv = t > CARRY[0] && trail > 0.005 ? trailAt(j, t) * trail : 0;
			const behind = tv > 0 ? reach(tv) : 0;
			if (tv > 0) {
				const a = 0.36 + 0.55 * clamp(tv);
				if (behind > own + 0.05) groups.push([j, own, behind, POINT, a, 0.9]);
				const under = Math.min(own, behind);
				if (under > 0.05 && show < 0.995) groups.push([j, 0, under, POINT, a * (1 - show), 0.9]);
			}
			if (own > 0.05 && show > 0.005) {
				const now = lit > -9 ? Math.exp(-(((x - lit) / 0.55) ** 2)) * fresh : 0;
				groups.push([j, 0, own, tone, (0.85 + 0.15 * now) * show, 1 + 0.2 * now]);
			}
		}
		lay(groups);
		groups.length = 0;
		ctx.restore();
	};

	return {
		resize(v) {
			view = v;
			ends();
			// the stage's image may choose another file at another size
			take(true);
			draw(clock % CYCLE);
		},
		frame(_t, dt) {
			if (!view) return;
			take();
			clock += dt;
			CLOCKS.set(ctx.canvas, clock);
			draw(clock % CYCLE);
		},
		still() {
			// the next such moment, never an earlier one, and the cycle goes on from it when the motion comes back
			const k = Math.floor(clock / CYCLE);
			const mark = k * CYCLE + STILL_T;
			clock = clock <= mark ? mark : mark + CYCLE;
			CLOCKS.set(ctx.canvas, clock);
			draw(clock % CYCLE);
		}
	};
};
