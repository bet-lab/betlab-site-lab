// The landing's AI scene as transfer learning (`?ai=s`, scenes.ts `trialPhoto`): two buildings across an
// empty paved square on an overcast day, photographed as the scene's neighbours are (MEDIA.md). On the left
// an old limestone civic building with years of metered days; on the right a new white building, only a
// few of whose rooms have been metered yet.
//
// Everything is drawn on the photograph's own surfaces, measured from it: the windows of the two fronts
// (both face the camera square on, so a window is a rectangle of the photograph), and the paving, whose
// receding joints meet at the photograph's vanishing point (a point of the ground at a joint X', in camera
// heights, and a row y lies at x = vx + X' (y − hy)). Light in a window is screened onto the photograph's
// own glass, as a room's light shows through it, so its reflections stay. Three tones only:
// - white light in a window: what has been metered there; every window of the old building, only two or
//   three of the new one's;
// - pale blue-grey on the paving: the model, a band of seven slabs, one for each part of a day;
// - one muted warm: the model once it is fitted to the new building, and what it predicts there.
//
// One cycle of CYCLE seconds:
// 1. learn: days pass in the old building, its windows brightening and dimming with each hour, most of all
//    the columns over the slab being recorded; at its foot the band records each hour on its slab as it
//    passes, left to right, so the light moves across the front and along the band together; the band
//    begins uneven and evens out as the days add up;
// 2. carry: the band moves slab by slab along the paving to the new building's foot, leaving a fading
//    trail on the slabs behind it, so the way it went reads even in a still;
// 3. fit: the new building's few metered windows brighten, and the band's shape eases toward what they say
//    (its peak later, its morning lower) as it turns warm;
// 4. apply: the warm comes on in the new building's windows one by one, the ground floor first, the band
//    fading as it goes in; a day then passes in the new building as it did in the old; then the windows go
//    out one by one, the top floor first, and the cycle begins again.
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
	/** the band's rows on the paving (photograph y) */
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
		return {
			w: 2336,
			h: 1752,
			vx: 1164,
			hy: 1364.6,
			joints: [
				-5.566, -5.256, -4.944, -4.644, -4.332, -4.038, -3.728, -3.424, -3.112, -2.802, -2.49, -2.178, -1.864, -1.55, -1.234, -0.92, -0.608, -0.292, 0.026, 0.34, 0.656,
				0.974, 1.294, 1.612, 1.932, 2.26, 2.576, 2.892, 3.212, 3.522, 3.854, 4.166, 4.478, 4.788, 5.12
			],
			step: 0.3148,
			band: [1598, 1646],
			// under the old building's middle, and under the new building's
			from: 5,
			to: 24,
			old,
			neu,
			// the main block's lowest upper floor, its second column; the lower block's top floor; the ground
			// floor's third window
			metered: [12, 6, 17]
		};
	})(),
	V: (() => {
		const oldCols = [[0, 48], [140, 219], [309, 388], [486, 550]] as const;
		const oldK = [0, 2.2, 4.3, 6];
		const old = [...front(oldCols, [[1006, 1135], [1209, 1341], [1416, 1556]], oldK), ...ground([[0, 35, 0], [134, 210, 2.2], [309, 384, 4.3], [486, 548, 6]], 1650, 1797)];
		const newCols = [[1352, 1497], [1600, 1745]] as const;
		const newK = [1.4, 4.6];
		const neu = [...front(newCols, [[855, 1005], [1057, 1207], [1257, 1405], [1457, 1607]], newK), ...ground([[1352, 1497, 1.4], [1600, 1745, 4.6]], 1666, 1851)];
		return {
			w: 1817,
			h: 2272,
			vx: 902,
			hy: 1761.7,
			joints: [
				-3.674, -3.418, -3.126, -2.842, -2.564, -2.278, -1.994, -1.708, -1.42, -1.132, -0.844, -0.556, -0.266, 0.026, 0.316, 0.606, 0.898, 1.194, 1.484, 1.782, 2.08, 2.37, 2.66,
				2.958, 3.254, 3.55
			],
			step: 0.2883,
			band: [1975, 2035],
			from: 1,
			to: 19,
			old,
			neu,
			// the lowest upper floor's first column, and the second column one floor below the top
			metered: [6, 3]
		};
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
const LEARN = [0.4, 7.6] as const;
const DAYS = 3;
const DAY = (LEARN[1] - LEARN[0]) / DAYS;
/** a day's unevenness: how far a metered hour strays from the building's usual day */
const STRAY = 0.28;
/** carry: the band moves to the new building's foot */
const CARRY = [7.8, 11.4] as const;
/** fit: the metered windows brighten, the band's shape eases to them and turns warm */
const FIT = [11.4, 13.2] as const;
/** apply: the warm comes on in the new front's windows, a floor every RISE seconds from the ground, each
 *  window a little apart from its neighbours */
const APPLY = 13.2;
const RISE = 0.32;
const APART = 0.3;
/** the band fades as its light goes in */
const BAND_OUT = [13.8, 15.6] as const;
/** a day passes in the new building */
const RUN = [15.6, 18.0] as const;
/** the new front's warm fades, for the next cycle */
const OUT = [17.9, 19.7] as const;
/** the trail the band leaves on the slabs: how fast it fades, s (slow enough to join the two buildings in the still) */
const TRAIL = 6;
/** the still (reduced motion): the band fitted and warm at the new building's foot, its trail back to the old
 *  building still on the paving, the ground floor coming on */
const STILL_T = 13.7;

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

/** the tones: a room's white light, the pale blue-grey of the model, the muted warm of the fitted model and of a room lit by it */
const LIGHT = [255, 251, 244] as const;
const INK = [92, 120, 152] as const;
const WARM = [196, 132, 88] as const;
const GLOW = [255, 176, 112] as const;
const mix3 = (a: readonly number[], b: readonly number[], k: number) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const rgba = (c: readonly number[], a: number) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${clamp(a).toFixed(3)})`;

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
/** the band's shape at a moment, at a place along it (slab units, 0–6 on the band) */
const bandShape = (t: number, x: number) => {
	if (x <= -1 || x >= SLABS) return 0;
	const i = Math.floor(x);
	const f = x - i;
	const at = (k: number) => (k < 0 || k >= SLABS ? 0 : learned(t, k));
	const v = at(i) + (at(i + 1) - at(i)) * f;
	const k = fitted(t);
	return v * (1 - k) + shape(DAY_NEW, x) * k;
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
	/** the four corners of slab j in the band's rows [ya, yb], in the box */
	const slab = (j: number, ya: number, yb: number) => {
		const a = joint(j);
		const b = joint(j + 1);
		return [
			[X(g.vx + a * (ya - g.hy)), Y(ya)],
			[X(g.vx + b * (ya - g.hy)), Y(ya)],
			[X(g.vx + b * (yb - g.hy)), Y(yb)],
			[X(g.vx + a * (yb - g.hy)), Y(yb)]
		] as const;
	};
	const poly = (c: CanvasRenderingContext2D, q: readonly (readonly [number, number])[]) => {
		c.beginPath();
		c.moveTo(q[0][0], q[0][1]);
		for (let i = 1; i < q.length; i++) c.lineTo(q[i][0], q[i][1]);
		c.closePath();
	};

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
	// every file the stage's image loads (its srcset may choose a larger one after a resize, when no frame comes
	// to ask, as with less motion). The painter before this one on the canvas lets go of its own here; one the
	// stage replaced with another version's lets go at the image's next load, which that version's own photograph
	// brings at once (no other version shows this one's)
	const release = () => {
		shown?.removeEventListener('load', loaded);
		if (RELEASE.get(ctx.canvas) === release) RELEASE.delete(ctx.canvas);
	};
	const loaded = () => {
		if (active()) take(true);
		else release();
	};
	RELEASE.get(ctx.canvas)?.();
	shown?.addEventListener('load', loaded);
	RELEASE.set(ctx.canvas, release);
	take();
	/** the band is drawn here first, to soften its edges across the rows */
	const soft = typeof document === 'undefined' ? null : document.createElement('canvas');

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
		const [ya, yb] = g.band;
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

		if (ready()) {
			// ---- the old front: every room metered, and the hours of each learning day in all its windows, most
			// in the columns over the slab being recorded
			const lv = oldLevel(t);
			const learning = t > LEARN[0] && t < LEARN[1];
			const { d: day, h: hour } = learning ? hourAt(t) : { d: -1, h: -9 };
			g.old.forEach((w, i) => {
				// rooms differ, and differently each day
				const room = 0.45 + 0.8 * draw01(i, day + 3);
				const over = Math.exp(-(((w.k - hour) / 1.1) ** 2));
				light(w, LIGHT, 0.12 + 0.36 * lv * room * (0.45 + 0.75 * over));
			});

			// ---- the new front: its few metered windows, and the warm the fitted model brings into the rest
			// a day in the new building, as in the old: the hour's level, most in the columns it has reached
			const going = t > RUN[0] && t < RUN[1];
			const hourN = going ? ((t - RUN[0]) / (RUN[1] - RUN[0])) * SLABS - 0.5 : -9;
			const levelN = going ? shape(DAY_NEW, clamp(hourN, 0, SLABS - 1)) * bump(t, RUN[0], RUN[1]) ** 0.3 : 0;
			g.neu.forEach((w, i) => {
				const truth = shape(DAY_NEW, w.k);
				const run = levelN * (0.45 + 0.75 * Math.exp(-(((w.k - hourN) / 1.1) ** 2)));
				if (g.metered.includes(i)) {
					// lit as the old building's windows are, and brighter while the model is fitted to them
					const pulse = bump(t, FIT[0] - 0.3, FIT[1] + 0.2);
					light(w, LIGHT, 0.1 + 0.06 * truth + 0.24 * pulse + 0.12 * run);
					return;
				}
				const apart = APART * draw01(100 + i, 7);
				// on from the ground floor up, out from the top floor down
				const on = ease((t - (APPLY + w.floor * RISE + apart)) / 0.7) * (1 - ease((t - (OUT[0] + (4 - w.floor) * 0.22 + apart)) / 0.6));
				light(w, GLOW, (0.16 + 0.22 * truth + 0.14 * run) * on);
			});
		}

		// ---- the band and its trail on the paving, drawn on their own and softened across the rows
		const [ya, yb] = g.band;
		const p = placeAt(from, to, t);
		const show = ease((t - LEARN[0]) / 1.0) * (1 - ease((t - BAND_OUT[0]) / (BAND_OUT[1] - BAND_OUT[0])));
		const warm = fitted(t);
		const tone = mix3(INK, WARM, warm);
		const fade = 1 - ease((t - OUT[0]) / (OUT[1] - OUT[0]));
		const sc = soft?.getContext('2d');
		if (soft && sc && (t > CARRY[0] || show > 0.005)) {
			if (soft.width !== ctx.canvas.width || soft.height !== ctx.canvas.height) {
				soft.width = ctx.canvas.width;
				soft.height = ctx.canvas.height;
			}
			sc.setTransform(1, 0, 0, 1, 0, 0);
			sc.clearRect(0, 0, soft.width, soft.height);
			sc.setTransform(ctx.getTransform());
			// the trail: each slab keeps the strongest the band left on it, fading since
			if (t > CARRY[0]) {
				for (let j = lo; j < hi; j++) {
					// the band itself is drawn over it: the trail only where the band has gone
					const a = (trailAt(j, t) - bandShape(t, j - p) * 0.9) * 0.75 * fade;
					if (a < 0.01) continue;
					poly(sc, slab(j, ya, yb));
					sc.fillStyle = rgba(INK, a);
					sc.fill();
				}
			}
			if (show > 0.005) {
				// the hour being recorded, while the band learns
				const lit = t > LEARN[0] && t < LEARN[1] ? hourAt(t).h : -9;
				for (let j = lo; j < hi; j++) {
					const x = j - p;
					if (x <= -2 || x >= SLABS + 1) continue;
					// a slab past either end holds a little, so the band does not stop short
					const tail = x < 0 ? 1 + x / 2 : x > SLABS - 1 ? 1 - (x - SLABS + 1) / 2 : 1;
					const v = bandShape(t, x);
					const now = lit > -9 ? Math.exp(-(((x - lit) / 0.55) ** 2)) * ease((t - LEARN[0]) / 0.6) * ease((LEARN[1] - t) / 0.6) * dusk(t) : 0;
					const a = (0.08 * tail + 0.4 * v + 0.22 * now) * show;
					if (a < 0.01) continue;
					poly(sc, slab(j, ya, yb));
					sc.fillStyle = rgba(tone, a);
					sc.fill();
				}
			}
			// a little softer at the band's two edges, so it reads as a tint of the slabs and not a cut-out
			const top = Y(ya);
			const bot = Y(yb);
			const across = sc.createLinearGradient(0, top, 0, bot);
			across.addColorStop(0, 'rgba(0,0,0,0.4)');
			across.addColorStop(0.16, 'rgba(0,0,0,1)');
			across.addColorStop(0.84, 'rgba(0,0,0,1)');
			across.addColorStop(1, 'rgba(0,0,0,0.4)');
			sc.globalCompositeOperation = 'destination-in';
			sc.fillStyle = across;
			sc.fillRect(0, top - 1, view.W, bot - top + 2);
			sc.globalCompositeOperation = 'source-over';
			ctx.save();
			ctx.setTransform(1, 0, 0, 1, 0, 0);
			ctx.drawImage(soft, 0, 0);
			ctx.restore();
		}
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
