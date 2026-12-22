// The renewables scene as a year over one building (`?geo=z2`, scenes.ts `trialPhoto`): a small office building and the
// ground under it, both cut by one plane and seen straight on. Winter comes in from one side like weather, stands half
// across the picture for a while, summer on the other side, and goes on; then summer comes back the same way. The rooms
// and the ground keep their shape; what changes below is only how warm the ground round the boreholes is, and it is late.
//
// Nothing is drawn but the photograph's own states (`renew-year-*`, MEDIA.md):
// - outdoors, the same picture in winter, let in where the season has come. When it comes to a place is read from a map
//   made from the two pictures (`-when-`): the sky first and softly, each tree at once and twig by twig, the lawn from
//   the tips of its grass, the panels one by one, and back in another order (the lawn's snow the last to go);
// - the rooms on the winter side with their lamps on;
// - the ground, the same soil a little bluer or a little warmer, as much as its temperature says.
//
// The ground's temperature is the heat equation round each borehole (`makeGround`), added up on the cut plane: the year
// takes CYCLE seconds, so the soil's real diffusivity, 0.45–0.7 × 10⁻⁶ m²/s, is 0.5–0.8 m² per second here. The fluid in a
// borehole is colder than the ground while its side is in winter (the heat pumps take heat out) and warmer in summer (they
// put it back).
import type { FrameId, MakePainter, View } from '../scenes.js';
import { claimAI, leaveAI, ownsAI } from './ai-owner.js';
import { makePlate, scaleOf, stagePhoto } from './ai-plate.js';
import { clamp, ease } from './depth-cam.js';

const STEM = 'renew-year';

/** the places in the two photographs, their px */
type Geo = {
	w: number;
	h: number;
	/** px to a metre on the cut plane */
	m: number;
	/** the outdoors ends here (the `when` map's height, and past the winter picture's last row) */
	low: number;
	/** the rooms, left to right and top to bottom, between the cut faces */
	cols: readonly (readonly [number, number])[];
	rows: readonly (readonly [number, number])[];
	/** the ground's top (the lawn's cut edge), the building's lowest slab and the plant room set into it */
	soil: number;
	slab: readonly [number, number, number];
	cellar: readonly [number, number, number];
	/** the boreholes' middles, the top of their fill, and the two pipes that join them (x from the outer one to the wall) */
	holes: readonly number[];
	top: number;
	head: readonly [number, number];
	runs: readonly (readonly [number, number])[];
	/** the pipes themselves, which keep their own colour: a borehole's two legs, from its middle, and the joining pipes' rows */
	legs: readonly (readonly [number, number])[];
	pipes: readonly (readonly [number, number])[];
};
const GEO: Record<FrameId, Geo> = {
	L: {
		w: 2336,
		h: 1752,
		m: 61.5,
		low: 1079,
		cols: [[553, 828], [839, 1104], [1232, 1497], [1508, 1784]],
		rows: [[391, 597], [619, 823], [846, 1052]],
		soil: 1058,
		slab: [553, 1783, 1073],
		cellar: [762, 1573, 1362],
		holes: [202, 313, 424, 1912, 2023, 2133],
		top: 1200,
		head: [1134, 1155],
		runs: [[193, 780], [1556, 2143]],
		legs: [[-13, -5], [5.5, 13.5]],
		pipes: [[1131, 1139.5], [1151, 1159.5]]
	},
	V: {
		w: 1817,
		h: 2272,
		m: 58.6,
		low: 1390,
		cols: [[324, 585], [595, 847], [969, 1221], [1232, 1494]],
		rows: [[735, 930], [951, 1147], [1168, 1364]],
		soil: 1371,
		slab: [323, 1494, 1385],
		cellar: [522, 1295, 1661],
		holes: [104, 210, 1607, 1713],
		top: 1505,
		head: [1444, 1463],
		runs: [[94, 540], [1277, 1723]],
		legs: [[-13, -4], [5, 13]],
		pipes: [[1440, 1448.5], [1459, 1467.5]]
	}
};

/** a year, s */
const CYCLE = 28;
/** where the season's front stands (0–1 across the picture) at what second: in to the middle, a while there, and on */
const RUN = [
	[0, -0.46, 0.3],
	[3.4, 0.462, 0.018],
	[7.4, 0.511, 0.018],
	[11.1, 1.46, 0.3]
] as const;
/** winter sets out, and summer after it */
const WINTER = 0.8;
const SUMMER = 14.9;
/** the still (reduced motion): the two seasons side by side, the winter side's ground gone cold */
const STILL_T = WINTER + 6.8;
/** out of sight for so long, the year begins again when the picture is next seen */
const GAP = 1;
/** where the picture is looked for (is it this scene that is seen, or another over it?) */
const SIGHT = [[0.5, 0.6], [0.2, 0.4], [0.8, 0.4], [0.2, 0.85], [0.8, 0.85], [0.5, 0.1], [0.5, 0.97]] as const;

/** the front s seconds after it set out (a cubic through RUN, each point with its own speed) */
const front = (s: number) => {
	if (s <= 0) return RUN[0][1];
	for (let i = 1; i < RUN.length; i++) {
		const [t1, f1, v1] = RUN[i];
		if (s > t1) continue;
		const [t0, f0, v0] = RUN[i - 1];
		const d = t1 - t0;
		const k = (s - t0) / d;
		const k2 = k * k;
		const k3 = k2 * k;
		return (2 * k3 - 3 * k2 + 1) * f0 + (k3 - 2 * k2 + k) * d * v0 + (3 * k2 - 2 * k3) * f1 + (k3 - k2) * d * v1;
	}
	return RUN[RUN.length - 1][1];
};
/** how long after setting out the front is at x */
const arrival = (x: number) => {
	let a = 0;
	let b: number = RUN[RUN.length - 1][0];
	for (let i = 0; i < 24; i++) {
		const c = (a + b) / 2;
		if (front(c) < x) a = c;
		else b = c;
	}
	return b;
};
/** how much winter it is at x (0–1), `late` seconds after the front, over `take` seconds */
const winterAt = (at: number, t: number, late: number, take: number) => ease((t - WINTER - at - late) / take) * (1 - ease((t - SUMMER - at - late) / take));

// ── the ground

/** a cell of the picture of it, m */
const CELL = 0.125;
const STEP = 1 / 60;
/** the rings round a borehole: how wide, m, and how many */
const RING = 0.2;
const RINGS = 50;
/** m²/s of the picture's own time, by depth under the lawn (m): topsoil, the stony earth, the sand and gravel, the dense ground */
const SOIL = [[1.2, 0.5], [3.1, 0.62], [5.4, 0.52], [99, 0.78]] as const;
/** two soils meet, and the boreholes' warmth ends above their fill, over so much, m */
const MEET = 0.35;
const TOP = 0.42;
/** how fast the innermost ring takes the fluid's temperature, 1/s */
const BORE = 60;
/** the soil's colour turns as far as its temperature goes, times this */
const GAIN = 1.25;
/** the boreholes' fill, pale and smooth, turns less than the soil: half its width, px of the photograph, and how much of its own colour it keeps */
const FILL = 21;
const PALE = 0.66;

/** the ground's temperature on the cut plane, 1 the fluid's in summer, −1 in winter, 0 the undisturbed ground */
const makeGround = (g: Geo) => {
	const c = CELL * g.m;
	const nx = Math.ceil(g.w / c);
	const ny = Math.ceil((g.h - g.soil) / c) + 1;
	const apart = (a: number, b: number) => Math.abs(a - b) / g.m / RING - 0.5;
	/** at so many rings from the borehole */
	const read = (T: Float32Array, u: number) => {
		if (u <= 0) return T[0];
		if (u >= RINGS - 1) return 0;
		const i = Math.floor(u);
		return T[i] + (T[i + 1] - T[i]) * (u - i);
	};
	/** a borehole in each soil, ring by ring, and when the season comes to it */
	const holes = g.holes.map((x) => ({ x, at: arrival(x / g.w), T: SOIL.map(() => new Float32Array(RINGS)) }));
	const step = (t: number) => {
		SOIL.forEach(([, a], l) => {
			// what the others have done to the ground here
			const rest = holes.map((h) => holes.reduce((s, o) => (o === h ? s : s + read(o.T[l], apart(o.x, h.x))), 0));
			const k = (a * STEP) / (RING * RING);
			holes.forEach((h, n) => {
				const T = h.T[l];
				// the heat through each ring's outer face, from the borehole outward; the ground far off stays as it is
				let q = 0;
				for (let i = 0; i < RINGS; i++) {
					const go = (i + 1) * (T[i] - (i < RINGS - 1 ? T[i + 1] : 0));
					T[i] += (k * (q - go)) / (i + 0.5);
					q = go;
				}
				T[0] = (T[0] + BORE * STEP * (1 - 2 * winterAt(h.at, t, 0, 1.1) - rest[n])) / (1 + BORE * STEP);
			});
		});
	};
	// two years run through beforehand: the ground remembers the last ones
	for (let s = -2 * CYCLE * 60; s < 0; s++) step((s + 2 * CYCLE * 60) % (CYCLE * 60) * STEP);
	const first = holes.map((h) => h.T.map((T) => T.slice()));
	let steps = 0;

	/** each row's two soils and how much of the second, and how much of the boreholes' warmth there is */
	const rows = Array.from({ length: ny }, (_, j) => {
		const y = (j + 0.5) * CELL;
		const l = SOIL.findIndex(([d]) => y < d + MEET);
		return { l, w: l < SOIL.length - 1 ? clamp((y - SOIL[l][0] + MEET) / (2 * MEET)) : 0, deep: 1 / (1 + Math.exp(-(y - (g.top - g.soil) / g.m) / TOP)) };
	});
	const across = SOIL.map(() => new Float32Array(nx));
	const all = new Float32Array(nx * ny);
	return {
		nx,
		ny,
		c,
		T() {
			across.forEach((A, l) => {
				for (let i = 0; i < nx; i++) A[i] = holes.reduce((s, h) => s + read(h.T[l], apart(h.x, (i + 0.5) * c)), 0);
			});
			rows.forEach(({ l, w, deep }, j) => {
				const [A, B] = [across[l], across[Math.min(l + 1, SOIL.length - 1)]];
				for (let i = 0; i < nx; i++) all[j * nx + i] = (A[i] + (B[i] - A[i]) * w) * deep;
			});
			return all;
		},
		/** to a second of the year (from its beginning if that is behind) */
		to(t: number) {
			const want = Math.round(t / STEP);
			if (want < steps) {
				holes.forEach((h, n) => h.T.forEach((T, l) => T.set(first[n][l])));
				steps = 0;
			}
			for (; steps < want; steps++) step(steps * STEP);
		},
		/** the year is over: the next goes on from the ground it left */
		wrap() {
			steps -= CYCLE * 60;
		}
	};
};
type Ground = ReturnType<typeof makeGround>;

const canvasOf = (w: number, h: number, read = false) => {
	const c = document.createElement('canvas');
	c.width = Math.max(1, Math.round(w));
	c.height = Math.max(1, Math.round(h));
	const x = c.getContext('2d', { willReadFrequently: read })!;
	x.imageSmoothingQuality = 'high';
	return { c, x };
};
type Sheet = ReturnType<typeof canvasOf>;

/** the year goes on where it was when the stage makes a new painter on the same canvas (another language, a turn of the screen) */
const YEARS = new WeakMap<HTMLCanvasElement, { t: number; last: number; away: number }>();

/** a step from 0 to 1 in 256 parts, the ease of a place turning */
const TURN = new Uint8ClampedArray(256).map((_, i) => Math.round(255 * ease(i / 255)));

export const makeRenewYear: MakePainter = ({ front: ctx, back, frame }) => {
	const g = GEO[frame];
	const canvas = ctx.canvas;
	const me = claimAI(canvas);
	const active = () => ownsAI(canvas, me);
	const year = YEARS.get(canvas) ?? { t: 0, last: -1, away: Infinity };
	YEARS.set(canvas, year);
	let view: View | undefined;
	let dpr = 1;

	const winter = makePlate(frame, STEM, 'winter', active, () => again());
	const warm = makePlate(frame, STEM, 'warm', active, () => again());
	const when = makePlate(frame, STEM, 'when', active, () => again());
	const shown = stagePhoto(canvas, frame, STEM, active, () => again());
	const photo = () => canvas.parentElement?.querySelector<HTMLImageElement>(`img.${frame}`) ?? null;

	let ground: Ground | undefined;

	const rooms = g.cols.flatMap(([x0, x1]) => g.rows.map(([y0, y1], r) => ({ x0, x1, y0, y1, at: arrival((x0 + x1) / 2 / g.w), late: 0.1 + 0.16 * r })));

	// what is laid over the photograph, each kept as it is until it changes
	/** outdoors: the winter picture at the box's size, the season's map at one part to a CSS px, and the two together */
	let snow: Sheet | undefined;
	let mask: Sheet | undefined;
	let out: Sheet | undefined;
	let map: { w: number; h: number; from: Float32Array[]; per: Float32Array; lo: Float32Array[]; hi: Float32Array[]; px: ImageData } | undefined;
	/** the ground: its picture gone cool and gone warm, the field, and the two as the field says */
	let cold: Sheet | undefined;
	let mild: Sheet | undefined;
	let field: Sheet[] | undefined;
	let half: Sheet | undefined;
	let earth: Sheet | undefined;
	let had = '';
	/** the front the outdoors was last drawn for */
	let drawn: { back: boolean; f: number } | undefined;
	let lamps = '';
	let count = 0;
	/** the lit rooms come up once their picture is in, however late */
	let glow = 0;
	/** the moment the ground was last drawn for */
	let soiled = -1;
	/** a canvas gives its memory back at once when it has no size to speak of */
	const clear = () => {
		for (const s of [snow, mask, out, cold, mild, half, earth, ...(field ?? [])]) if (s) s.c.width = s.c.height = 1;
		had = '';
	};

	/** the box's px (device) of a place in the photograph */
	const X = (x: number) => (view!.ox + (x / g.w) * view!.dw) * dpr;
	const Y = (y: number) => (view!.oy + (y / g.h) * view!.dh) * dpr;

	/** everything that depends on the box or on a picture that has come in */
	const lay = () => {
		const [wi, wh, im] = [winter.img(), when.img(), photo()];
		if (!view || !wi || !wh || !im || !shown()) return false;
		const key = [canvas.width, canvas.height, view.ox, view.oy, view.dw, wi.src, wh.src, im.currentSrc].join();
		if (key === had) return true;
		clear();
		const [W, H] = [canvas.width, canvas.height];
		const [dw, dh] = [view.dw * dpr, view.dh * dpr];

		// outdoors
		const low = clamp(Math.ceil(Y(g.low)), 1, H);
		snow = canvasOf(W, low);
		snow.x.drawImage(wi, view.ox * dpr, view.oy * dpr, dw, dh);
		out = canvasOf(W, low);
		const [mw, mh] = [Math.ceil(view.W), Math.ceil(low / dpr)];
		mask = canvasOf(mw, mh, true);
		const read = canvasOf(mw, mh, true);
		const th = wh.naturalHeight / 3;
		const tall = ((th / wh.naturalWidth) * g.w) / g.h;
		const layer = (j: number) => {
			// the map ends with the lawn: under it, its last row
			read.x.clearRect(0, 0, mw, mh);
			read.x.drawImage(wh, 0, j * th, wh.naturalWidth, th, view!.ox, view!.oy, view!.dw, view!.dh * tall);
			return read.x.getImageData(0, 0, mw, mh).data;
		};
		const from = [new Float32Array(mw * mh), new Float32Array(mw * mh)];
		const per = new Float32Array(mw * mh);
		const lo = [new Float32Array(mw).fill(9), new Float32Array(mw).fill(9)];
		const hi = [new Float32Array(mw).fill(-9), new Float32Array(mw).fill(-9)];
		const wide = layer(2);
		for (let p = 0; p < mw * mh; p++) per[p] = 1 / Math.max(0.01, (wide[4 * p] / 255) * 0.4);
		for (const d of [0, 1]) {
			const v = layer(d);
			for (let j = 0, p = 0; j < mh; j++)
				for (let i = 0; i < mw; i++, p++) {
					const w = 1 / per[p];
					const a = (i + 0.5 - view.ox) / view.dw + (v[4 * p] / 255) * 0.6 - 0.3 - w / 2;
					from[d][p] = a;
					if (a < lo[d][i]) lo[d][i] = a;
					if (a + w > hi[d][i]) hi[d][i] = a + w;
				}
		}
		read.c.width = read.c.height = 1;
		map = { w: mw, h: mh, from, per, lo, hi, px: mask.x.createImageData(mw, mh) };
		drawn = undefined;

		// the ground: the photograph's own soil, its colour turned a little and its grain kept
		const y0 = Math.floor(Y(g.soil));
		const eh = Math.max(1, H - y0);
		const tone = (hue: string, much: number, light: string, lit: number) => {
			const s = canvasOf(W, eh);
			s.x.drawImage(im, view!.ox * dpr, view!.oy * dpr - y0, dw, dh);
			for (const [c, a, op] of [[hue, much, 'color'], [light, lit, 'soft-light']] as const) {
				s.x.globalCompositeOperation = op;
				s.x.globalAlpha = a;
				s.x.fillStyle = c;
				s.x.fillRect(0, 0, W, eh);
			}
			s.x.globalAlpha = 1;
			s.x.globalCompositeOperation = 'source-over';
			return s;
		};
		cold = tone('#5f8098', 0.64, '#e0ecf5', 0.32);
		mild = tone('#a26f49', 0.5, '#ffe2c8', 0.24);
		half = canvasOf(W, eh);
		earth = canvasOf(W, eh);
		// what is drawn larger on them is the soft field alone
		half.x.imageSmoothingQuality = earth.x.imageSmoothingQuality = 'low';
		ground ??= makeGround(g);
		// one for each: WebKit loses the first of two pictures put on one small canvas and drawn from it in one frame
		field = [canvasOf(ground.nx, ground.ny, true), canvasOf(ground.nx, ground.ny, true)];
		had = key;
		lamps = '';
		count = 0;
		return true;
	};

	/** the outdoors with the season's front at f, only where it has moved since it was last drawn */
	const weather = (t: number) => {
		const summer = t >= SUMMER;
		const f = front(t - (summer ? SUMMER : WINTER));
		if (!map || !mask || !out || !snow || (drawn && drawn.back === summer && drawn.f === f)) return false;
		const d = summer ? 1 : 0;
		// the columns still turning, or done turning since
		let [a, b] = [0, map.w];
		if (drawn && drawn.back === summer) {
			const [f0, f1] = [Math.min(f, drawn.f), Math.max(f, drawn.f)];
			while (a < b && (map.hi[d][a] < f0 || map.lo[d][a] > f1)) a++;
			while (b > a && (map.hi[d][b - 1] < f0 || map.lo[d][b - 1] > f1)) b--;
		}
		drawn = { back: summer, f };
		if (b <= a) return false;
		const { from, per, px, w, h } = map;
		const start = from[d];
		const data = px.data;
		for (let j = 0; j < h; j++)
			for (let i = a, p = j * w + a; i < b; i++, p++) {
				const k = (f - start[p]) * per[p];
				const v = k <= 0 ? 0 : k >= 1 ? 255 : TURN[(k * 255) | 0];
				data[4 * p + 3] = summer ? 255 - v : v;
			}
		mask.x.putImageData(px, 0, 0, a, 0, b - a, h);
		// whole device px, so the edge of what is drawn again leaves no line
		const [x0, x1] = [Math.max(0, Math.floor((a - 1) * dpr)), Math.min(out.c.width, Math.ceil((b + 1) * dpr))];
		const o = out.x;
		o.save();
		o.beginPath();
		o.rect(x0, 0, x1 - x0, out.c.height);
		o.clip();
		o.clearRect(x0, 0, x1 - x0, out.c.height);
		o.drawImage(mask.c, 0, 0, w * dpr, h * dpr);
		o.globalCompositeOperation = 'source-in';
		o.drawImage(snow.c, 0, 0);
		o.restore();
		return true;
	};

	/** the ground as warm as it is now */
	const soil = () => {
		if (!ground || !field || !half || !earth || !cold || !mild) return;
		const T = ground.T();
		const [fw, fh] = [ground.nx, ground.ny];
		const px = field[0].x.createImageData(fw, fh);
		const y0 = Math.floor(Y(g.soil));
		const cell = (ground.c / g.w) * view!.dw * dpr;
		const e = earth.x;
		// the one is made in place, the other beside it and laid over
		for (const [sign, tone, f, { x: s, c }] of [[-1, cold, field[0], earth], [1, mild, field[1], half]] as const) {
			let some = 0;
			for (let p = 0; p < fw * fh; p++) some |= px.data[4 * p + 3] = Math.round(255 * clamp(T[p] * sign * GAIN));
			if (!some && s !== e) continue;
			f.x.putImageData(px, 0, 0);
			s.globalCompositeOperation = 'copy';
			s.drawImage(f.c, X(0), Y(g.soil) - y0, fw * cell, fh * cell);
			s.globalCompositeOperation = 'source-in';
			s.drawImage(tone.c, 0, 0);
			s.globalCompositeOperation = 'source-over';
			if (s !== e) e.drawImage(c, 0, 0);
		}
		// not over the pipes: their colour is their own, as the concrete's is
		const off = (x0: number, x1: number, a: number, b: number) => e.clearRect(X(x0), a - y0, X(x1) - X(x0), b - a);
		for (const x of g.holes) for (const [a, b] of g.legs) off(x + a, x + b, Y(g.head[0]), y0 + earth.c.height);
		for (const [x0, x1] of g.runs) for (const [a, b] of g.pipes) off(x0, x1, Y(a), Y(b));
		e.globalCompositeOperation = 'destination-out';
		for (const x of g.holes) {
			const [x0, x1] = [X(x - FILL - 2), X(x + FILL + 2)];
			const soft = e.createLinearGradient(x0, 0, x1, 0);
			for (const [at, a] of [[0, 0], [0.1, PALE], [0.9, PALE], [1, 0]]) soft.addColorStop(at, `rgba(0,0,0,${a})`);
			e.fillStyle = soft;
			e.fillRect(x0, Y(g.top) - y0, x1 - x0, earth.c.height);
		}
		e.globalCompositeOperation = 'source-over';
		const [a, b, y] = g.cellar;
		e.clearRect(Math.round(X(a)), 0, Math.round(X(b)) - Math.round(X(a)), Math.round(Y(y)) - y0);
		e.clearRect(Math.round(X(g.slab[0])), 0, Math.round(X(g.slab[1])) - Math.round(X(g.slab[0])), Math.round(Y(g.slab[2])) - y0);
	};

	const draw = (force = false) => {
		if (!active()) return;
		if (!view || view.W < 2 || view.H < 2 || !lay()) {
			ctx.save();
			ctx.setTransform(1, 0, 0, 1, 0, 0);
			ctx.clearRect(0, 0, canvas.width, canvas.height);
			ctx.restore();
			return;
		}
		const t = year.t;
		let changed = weather(t) || force;
		const on = rooms.map((r) => glow * winterAt(r.at, t, r.late, 0.85));
		const now = on.map((a) => a.toFixed(3)).join();
		if (now !== lamps) {
			lamps = now;
			changed = true;
		}
		// the ground is slow: a few times a second
		if (force || (count++ % 4 === 0 && t !== soiled)) {
			ground!.to(t);
			soil();
			soiled = t;
			changed = true;
		}
		if (!changed) return;
		ctx.save();
		ctx.setTransform(1, 0, 0, 1, 0, 0);
		ctx.clearRect(0, 0, canvas.width, canvas.height);
		ctx.drawImage(earth!.c, 0, Math.floor(Y(g.soil)));
		ctx.drawImage(out!.c, 0, 0);
		const im = warm.img();
		if (im) {
			const [kx, ky] = [im.naturalWidth / g.w, im.naturalHeight / g.h];
			rooms.forEach((r, i) => {
				if (on[i] < 0.004) return;
				ctx.globalAlpha = on[i];
				ctx.drawImage(im, r.x0 * kx, r.y0 * ky, (r.x1 - r.x0) * kx, (r.y1 - r.y0) * ky, X(r.x0), Y(r.y0), X(r.x1) - X(r.x0), Y(r.y1) - Y(r.y0));
			});
		}
		ctx.restore();
	};
	const again = () => draw(true);

	/** whether this picture is what is seen, or another scene lies over it */
	const inView = () => {
		if (typeof document === 'undefined') return true;
		if (!canvas.isConnected) return false;
		const holder = canvas.closest('.frame') ?? canvas.closest('.stage');
		if (!holder) return false;
		const r = canvas.getBoundingClientRect();
		return SIGHT.some(([u, w]) => {
			const [x, y] = [r.left + u * r.width, r.top + w * r.height];
			if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) return false;
			const at = document.elementFromPoint(x, y);
			return !!at && holder.contains(at);
		});
	};

	return {
		resize(v) {
			view = v;
			dpr = scaleOf(canvas, v);
			// the photograph in front is whole: nothing is seen of what lies behind it
			back.save();
			back.setTransform(1, 0, 0, 1, 0, 0);
			back.clearRect(0, 0, back.canvas.width, back.canvas.height);
			back.restore();
			winter.want(v, dpr);
			warm.want(v, dpr);
			when.want(v, 0);
			draw(true);
		},
		frame(now, dt) {
			if (!view) return;
			// the scene runs a little before it shows, and another can lie over it: the year begins when the picture is
			// seen, and begins again when it has been out of sight for a while
			if (year.last >= 0 && now - year.last > GAP) year.away = Infinity;
			year.last = now;
			if (inView()) {
				if (year.away > GAP) year.t = 0;
				year.away = 0;
			} else year.away += dt;
			// and it waits for its pictures
			if (warm.img()) glow = Math.min(1, glow + dt / 0.8);
			if (year.away <= GAP && had) {
				year.t += dt;
				if (year.t >= CYCLE) {
					year.t -= CYCLE;
					ground?.wrap();
				}
			} else if (year.away > GAP) year.t = 0;
			draw();
		},
		still() {
			year.t = STILL_T;
			glow = 1;
			draw(true);
		},
		dispose() {
			leaveAI(canvas, me);
			clear();
		}
	};
};
