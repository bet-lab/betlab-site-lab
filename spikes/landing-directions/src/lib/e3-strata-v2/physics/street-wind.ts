// The indoor and urban environment as the wind in a street (`?env=a`, scenes.ts `Trial`). Smoke is let go in the photograph's
// own street, in fine threads, as in a wind tunnel, and nothing else is drawn on it. The wind blows across: the threads pass
// over the roofs in good order, and the air down in the street stays there, warm, and turns slowly on itself. Then the wind
// turns: the same threads bend, those before the street's mouth first, and run into it and down it toward its far end, and
// at the block on the right a few of them go in at the windows that stand open. The street and the rooms grow cooler, by the
// two figures; and the wind turns back.
//
// The threads live in the street, in metres (street-wind-air.ts), and are seen through the photograph's camera: a box of
// another size or shape shows the same smoke. A thread's colour is the warmth of its air.
import type { Text } from '#lib/site/topics.js';
import { ownMedia, type FrameId, type MakePainter, type View } from '../scenes.js';
import { claimAI, leaveAI, ownsAI } from './ai-owner.js';
import { stagePhoto } from './ai-plate.js';
import { clamp, ease } from './depth-cam.js';
import { storyOf, watch } from './sight.js';
import { BYTES, EYE, FRONT, HALF, HEAD, OPEN, PACE, ROOF, SILL, WIDE, blow, makeSmoke, rewind, roofAt, showing, smokeTo, windOf, within, type Kind, type Rake, type Smoke, type Wind } from './street-wind-air.js';
import { HALF_WIDTH, Strip, makePen, stroke, wipe, type Pen } from './street-wind-ink.js';

// ---- the camera: level, one vanishing point. Its place in each photograph, and the wide of it that 1 m takes 1 m away. The
// tall photograph is the same street seen from the same window, through another lens.
type Eye = { x: number; y: number; k: number };
const EYES: Record<FrameId, Eye> = { L: { x: WIDE.x, y: WIDE.y, k: WIDE.k }, V: { x: 539.2 / 1080, y: 959.03 / 1351, k: (52.82 * FRONT) / 1080 } };

// ---- the table of the two winds, fetched once -------------------------------------------------------------------------------
let table: Wind | undefined;
let asked: Promise<Wind | undefined> | undefined;
const fetchWind = () =>
	(asked ??= fetch(ownMedia('env-wind.bin'))
		.then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
		.then((b) => (b.byteLength === BYTES ? (table = windOf(new Int8Array(b))) : undefined))
		.catch(() => {
			asked = undefined;
			return undefined;
		}));

/** what a thread is like, by where it was let go: how dense and how wide, and over which part of its life it comes and goes */
const KIND: Record<Kind, { dense: number; wide: number; comes: number; goes: number }> = {
	near: { dense: 1, wide: 1, comes: 0.02, goes: 0.72 },
	far: { dense: 0.7, wide: 1, comes: 0.03, goes: 0.7 },
	kept: { dense: 1, wide: 1, comes: 0.12, goes: 0.55 },
	room: { dense: 1, wide: 0.9, comes: 0.03, goes: 1 }
};

const MOST = 1200;
const [X, Y, A, T, S] = Array.from({ length: 5 }, () => new Float32Array(MOST));
const L = new Uint8Array(MOST);
/** a thread's own places, before the curve through them */
const [QX, QY, QA, QT, QS] = Array.from({ length: 5 }, () => new Float32Array(200));
const QL = new Uint8Array(200);
const CUT = new Uint8Array(200);

/** the last of those shown are paler, over so much of the ranks, so that none goes at once */
const FADES = 0.05;

export type Strands = { back: Strip; front: Strip };
/** the threads as ribbons in a box: `share` of them, as far along as they have grown (s) */
export const strands = (out: Strands, smoke: Smoke, v: View, share: number, grown: number) => {
	const eye = EYES[v.frame];
	const [cx, cy, k] = [v.ox + eye.x * v.dw, v.oy + eye.y * v.dh, eye.k * v.dw];
	const size = clamp(v.dw / 1150, 0.72, 1.2);
	out.back.clear();
	out.front.clear();
	for (const r of smoke.rakes) thread(out, smoke, r, cx, cy, k, size, v, share, grown);
};

const thread = (out: Strands, smoke: Smoke, r: Rake, cx: number, cy: number, k: number, size: number, v: View, share: number, grown: number) => {
	const life = r.every * r.k;
	const far = r.every * PACE[1];
	const kind = KIND[r.kind];
	const room = r.kind === 'room';
	const seen = r.kind === 'kept' ? smoke.shut : 1;
	for (let i = 0; i < r.n; i++) {
		const last = clamp((share - r.rank[i]) / FADES);
		if (last <= 0) continue;
		const n = r.nozzles[i];
		let m = 0;
		let [px, py, pz] = [0, 0, 0];
		for (let j = 0; j < r.k; j++) {
			const at = i * r.k + ((r.head - j + r.k) % r.k);
			const thick = r.thick[at];
			const [x, y, z] = [r.x[at], r.y[at], r.z[at]];
			const age = j * r.every + r.since;
			if (z < 2.5) break;
			const u = age / life;
			let a = last * thick * seen * kind.dense * ease(u / kind.comes) * (kind.goes < 1 ? 1 - ease((u - kind.goes) / (1 - kind.goes)) : 1);
			// paler with distance: soon over the roofs, late in the street
			const over = clamp(Math.max((Math.abs(x) - HALF) / 2, (y - 17) / 3));
			a *= 1 - ease((z - 18) / (r.kind === 'far' ? 40 : 58 - 40 * over));
			// and a little fuller in the street, where the ground behind it is grey
			const deep = r.kind === 'near' ? ease((z - 15) / 6) * (1 - over) : 0;
			a *= 1 + 0.12 * deep;
			if (age > grown) a *= 1 - ease((age - grown) / 0.8);
			let cut = 0;
			if (m) {
				// drawn out thin where the air parts, and not through a wall
				const d = Math.hypot(x - px, y - py, z - pz);
				a *= clamp((3.2 * Math.max(far, 0.2) - d) / (2 * far));
				if (d > 3 * Math.max(far, 0.2) || within((x + px) / 2, (y + py) / 2, (z + pz) / 2)) cut = room ? 0 : 1;
			}
			if (room && z > FRONT - 0.09) {
				// in the room it is seen through the window only
				const [a0, b0] = OPEN[n.to ?? 0];
				const [wx, wy] = [(x * FRONT) / z, EYE + ((y - EYE) * FRONT) / z];
				a *= 1 - ease((z - FRONT) / 1.9);
				a *= ease((wx - a0) / 0.06 + 0.5) * ease((b0 - wx) / 0.06 + 0.5) * ease((wy - SILL) / 0.05) * ease((HEAD - wy) / 0.05);
			}
			const [sx, sy] = [cx + (x * k) / z, cy - ((y - EYE) * k) / z];
			if (m && !cut) {
				// (seen end on, its places fall on one another)
				const d = Math.hypot(sx - QX[m - 1], sy - QY[m - 1]);
				if (d < 1.6) {
					[px, py, pz] = [x, y, z];
					continue;
				}
			}
			QX[m] = sx;
			QY[m] = sy;
			QA[m] = Math.min(1, a);
			QT[m] = r.warm[at];
			QS[m] = size * kind.wide * clamp(12 / z, 0.18, 2) ** (0.32 - 0.14 * deep) * (1 + 1.1 * u);
			QL[m] = z > FRONT && Math.abs(x) > HALF && !room && y > roofAt(x, z) - 1 ? 1 : 0;
			CUT[m] = cut;
			m++;
			[px, py, pz] = [x, y, z];
		}
		if (m < 3) continue;
		// a curve through them
		let c = 0;
		const flush = () => {
			if (c > 1) ribbon(out, c, v);
			c = 0;
		};
		for (let q = 0; q < m - 1; q++) {
			if (CUT[q + 1]) {
				put(c++, QX[q], QY[q], 0, QT[q], QS[q], QL[q]);
				flush();
				continue;
			}
			if (QA[q] < 0.004 && QA[q + 1] < 0.004) {
				if (c) put(c++, QX[q], QY[q], 0, QT[q], QS[q], QL[q]);
				flush();
				continue;
			}
			const p0 = q && !CUT[q] ? q - 1 : q;
			const p3 = q + 2 < m && !CUT[q + 2] ? q + 2 : q + 1;
			const len = Math.hypot(QX[q + 1] - QX[q], QY[q + 1] - QY[q]);
			const parts = Math.min(8, Math.max(1, Math.ceil(len / 8)));
			for (let e = 0; e < parts; e++) {
				const t = e / parts;
				const [t2, t3] = [t * t, t * t * t];
				const [h0, h1, h2, h3] = [-0.5 * t3 + t2 - 0.5 * t, 1.5 * t3 - 2.5 * t2 + 1, -1.5 * t3 + 2 * t2 + 0.5 * t, 0.5 * t3 - 0.5 * t2];
				put(
					c++,
					QX[p0] * h0 + QX[q] * h1 + QX[q + 1] * h2 + QX[p3] * h3,
					QY[p0] * h0 + QY[q] * h1 + QY[q + 1] * h2 + QY[p3] * h3,
					QA[q] + (QA[q + 1] - QA[q]) * t,
					QT[q] + (QT[q + 1] - QT[q]) * t,
					QS[q] + (QS[q + 1] - QS[q]) * t,
					t < 0.5 ? QL[q] : QL[q + 1]
				);
				if (c > MOST - 12) flush();
			}
		}
		put(c++, QX[m - 1], QY[m - 1], QA[m - 1], QT[m - 1], QS[m - 1], QL[m - 1]);
		flush();
	}
};
const put = (c: number, x: number, y: number, a: number, t: number, s: number, l: number) => {
	X[c] = x;
	Y[c] = y;
	A[c] = a;
	T[c] = t;
	S[c] = s;
	L[c] = l;
};

/** the curve's places as a strip, each stretch of it in the half it belongs to */
const ribbon = (out: Strands, c: number, v: View) => {
	let strip: Strip | undefined;
	let layer = -1;
	const end = (i: number) => {
		if (strip) corner(strip, i, c, -1, true);
	};
	for (let i = 0; i < c; i++) {
		const off = X[i] < -40 || X[i] > v.W + 40 || Y[i] < -40 || Y[i] > v.H + 40;
		const next = i + 1 < c && !(X[i + 1] < -40 || X[i + 1] > v.W + 40 || Y[i + 1] < -40 || Y[i + 1] > v.H + 40);
		if (off && !next && (!i || X[i - 1] < -40 || X[i - 1] > v.W + 40 || Y[i - 1] < -40 || Y[i - 1] > v.H + 40)) {
			if (strip) end(i - 1);
			strip = undefined;
			layer = -1;
			continue;
		}
		if (strip) {
			corner(strip, i, c, 1);
			corner(strip, i, c, -1);
		}
		if (L[i] !== layer) {
			if (strip) end(i);
			layer = L[i];
			strip = layer ? out.back : out.front;
			if (strip.count) corner(strip, i, c, 1, true);
			corner(strip, i, c, 1);
			corner(strip, i, c, -1);
		}
	}
	if (strip) end(c - 1);
};
/** (`twice`: a corner of no width, which joins one thread's strip to the next one's) */
const corner = (strip: Strip, i: number, c: number, side: 1 | -1, twice = false) => {
	const [a, b] = [Math.max(0, i - 1), Math.min(c - 1, i + 1)];
	let [dx, dy] = [X[b] - X[a], Y[b] - Y[a]];
	const n = Math.hypot(dx, dy) || 1;
	const w = HALF_WIDTH * S[i];
	dx = (dx / n) * w;
	dy = (dy / n) * w;
	strip.corner(X[i] - dy * side, Y[i] + dx * side, w * side, S[i], twice ? 0 : A[i], T[i]);
	if (twice) strip.corner(X[i] - dy * side, Y[i] + dx * side, w * side, S[i], 0, T[i]);
};

/** the photograph in small, for the ink: how bright it is, and the sky as bright as day */
export const smallOf = (im: CanvasImageSource, w: number, h: number) => {
	const c = document.createElement('canvas');
	[c.width, c.height] = [512, Math.round((512 * h) / w)];
	const x = c.getContext('2d');
	if (!x) return;
	x.fillStyle = '#dde4ea';
	x.fillRect(0, 0, c.width, c.height);
	x.imageSmoothingQuality = 'high';
	x.drawImage(im, 0, 0, c.width, c.height);
	return c;
};

// ---- how many ------------------------------------------------------------------------------------------------------------------
/** all of them (their ranks end below 1) */
const ALL = 1 + FADES;
/** about half in a frame as narrow as a phone's, all from here on, px */
const NARROW = [390, 1000] as const;
const FEWEST = 0.5;
const sharesOf = (W: number) => FEWEST + (ALL - FEWEST) * clamp((W - NARROW[0]) / (NARROW[1] - NARROW[0]));
/** a frame that takes the painter longer than this, ms, on the average of some, is too much for the device: fewer then, by steps */
const [HEAVY, FEWER, LEAST] = [9, 0.72, 0.36];
/** and they go, or come, at this rate, 1/s */
const CHANGES = 0.35;
/** the smoke is moved, and drawn, no more often than this, s: a faster screen shows a picture twice */
const OFTEN = 1 / 75;

// ---- words -------------------------------------------------------------------------------------------------------------------
const NAMES: readonly Text[] = [
	{ en: 'Street feels', ko: '길 체감' },
	{ en: 'Room feels', ko: '방 체감' }
];
/** how warm it feels, °C, in the shut street and in the aired one (UTCI), and in the room (SET): notes/e3-strata-v2.md */
const FEELS = [
	[29.9, 25.4],
	[29.1, 24.9]
] as const;
const FACE = '"Bricolage Grotesque Variable", "Pretendard Variable", system-ui, sans-serif';
const NAME = (px: number) => `500 ${px}px ${FACE}`;
const FIGURE = (px: number) => `${px < 26 ? 400 : 300} ${px}px ${FACE}`;
const INK = 'rgba(23, 24, 27, 0.98)';
const PAPER = 'rgba(255, 255, 255, 0.98)';
/** the height of a capital or a figure, in sizes of its letter */
const CAP = 0.72;
/** px at the frame's edge */
const EDGE = 8;
/** two lines about one middle: the name, and the figure under it */
type Word = { x: number; name: number; base: number; px: number; small: number; wide: number; ink: string };

/** the smoke gives way to the words, softly: a patch to take out of it */
let patch: HTMLCanvasElement | undefined;
const patchOf = () => {
	if (patch) return patch;
	const c = document.createElement('canvas');
	[c.width, c.height] = [128, 64];
	const x = c.getContext('2d');
	if (!x) return;
	const im = x.createImageData(128, 64);
	for (let j = 0; j < 64; j++)
		for (let i = 0; i < 128; i++) {
			const [u, v] = [Math.abs(i - 63.5) / 64, Math.abs(j - 31.5) / 32];
			im.data[(j * 128 + i) * 4 + 3] = 255 * (1 - ease((Math.hypot(u ** 1.6, v ** 1.6) - 0.35) / 0.63));
		}
	x.putImageData(im, 0, 0);
	return (patch = c);
};

/** the round at 17 s, which stands where less motion is asked for: the wind in the street, both figures come to rest */
const STILL = 17;
let posed: Smoke | undefined;
let posing: Promise<void> | undefined;
/** worked out once, some steps at a time, so that the page is not held up by it */
const pose = (w: Wind) =>
	(posing ??= (async () => {
		const steps = smokeTo(w, STILL);
		for (let i = 1; ; i++) {
			const { done, value } = steps.next();
			if (done) {
				posed = value;
				return;
			}
			if (i % 6 === 0) await new Promise((r) => setTimeout(r));
		}
	})());

export const makeStreetWind: MakePainter = ({ back, front: ctx, frame, lang: first }) => {
	let lang = first;
	const canvas = ctx.canvas;
	const me = claimAI(canvas);
	const active = () => ownsAI(canvas, me);
	const story = storyOf<Smoke>(canvas, 'the wind in the street');
	const eye = watch(canvas);
	const out: Strands = { back: new Strip(), front: new Strip() };
	let pen: Pen | undefined = makePen();
	let view: View | undefined;
	let smoke = story.from;
	/** s for which the picture has been seen without its smoke */
	let bare = 0;
	let calm = false;
	/** how much of its age, s, the smoke shows: that which comes late is let come from its nozzles, twice as fast as it goes */
	let grown = smoke ? 99 : 0;
	/** how many are shown, and how many the device is good for */
	let share = 0;
	let good = 1;
	let cost = 0;
	let frames = 0;
	let owed = 0;
	let words: (Word | undefined)[] | undefined;
	let room = Infinity;
	/** the photograph's brightness, small */
	let light: { data: Uint8ClampedArray; w: number; h: number } | undefined;

	const wants = () => sharesOf(view?.W ?? 0) * good;

	// ---- words --------------------------------------------------------------------------------------------------------------
	/** how bright the photograph is about a place of the box, 0–1 (linear) */
	const brightAt = (v: View, x: number, y: number, w: number, h: number) => {
		if (!light) return 1;
		let [sum, n] = [0, 0];
		for (let j = 0; j <= 6; j++)
			for (let i = 0; i <= 8; i++) {
				const [u, t] = [(x + (w * i) / 8 - v.ox) / v.dw, (y + (h * j) / 6 - v.oy) / v.dh];
				if (u < 0 || u > 1 || t < 0 || t > 1) continue;
				const at = (Math.min(light.h - 1, Math.floor(t * light.h)) * light.w + Math.min(light.w - 1, Math.floor(u * light.w))) * 4;
				const [r, g, b] = [0, 1, 2].map((q) => (light!.data[at + q] / 255) ** 2.2);
				sum += 0.2126 * r + 0.7152 * g + 0.0722 * b;
				n++;
			}
		return n ? sum / n : 1;
	};
	/** The street's words stand on the street itself, at the foot of the picture; the room's over the roof, above the windows that
	 *  stand open. One that finds no room is left out. */
	const place = (v: View): (Word | undefined)[] => {
		const { x: ex, y: ey, k } = EYES[v.frame];
		const [cx, cy, m] = [v.ox + ex * v.dw, v.oy + ey * v.dh, k * v.dw];
		const px = Math.round(clamp(v.W * 0.031, 22, 34));
		const small = v.W < 370 ? 12 : v.W < 520 ? 13 : 15;
		const long = (font: string, s: string) => {
			ctx.font = font;
			return ctx.measureText(s).width;
		};
		const wide = NAMES.map((n) => Math.max(long(NAME(small), n[lang]), long(FIGURE(px), '30°')));
		const over = Math.round(px * 0.98 + 2);
		const word = (i: number, x: number, base: number): Word | undefined => {
			const top = base - over - small * CAP;
			if (top < 4 || base > v.H - 4 || wide[i] > v.W - 2 * EDGE) return;
			const at = clamp(x, EDGE + wide[i] / 2, v.W - EDGE - wide[i] / 2);
			const dark = brightAt(v, at - wide[i] / 2, top, wide[i], base - top) < 0.2;
			return { x: at, name: base - over, base, px, small, wide: wide[i], ink: dark ? PAPER : INK };
		};
		const open = OPEN.filter(([a, b]) => cx + (((a + b) / 2) * m) / FRONT < v.W - 4).slice(1);
		const mid = open.length ? (open[0][0] + open[open.length - 1][1]) / 2 : 9;
		const list = [
			word(0, cx, Math.min(v.H - Math.round(px * 0.55), cy + (EYE * m) / 26)),
			word(1, cx + (mid * m) / FRONT, cy - ((ROOF.right - EYE) * m) / FRONT - Math.round(px * 0.62))
		];
		const lines = list.filter((w) => w !== undefined);
		const [high, side, half] = [Math.min(...lines.map((w) => w.name - w.small * CAP)), Math.min(...lines.map((w) => Math.min(w.x, v.W - w.x) - w.wide / 2)), v.W / 2];
		// going up, the stage grows from the middle of its top: the words stay under its edge and off its sides
		room = lines.length ? Math.max(0, Math.min(high - 3, side < half ? v.H * ((half - 2) / (half - Math.max(2, side)) - 1) : Infinity)) : Infinity;
		return list;
	};
	const speak = (v: View, s: Smoke) => {
		words ??= place(v);
		const soft = patchOf();
		for (const to of [back, ctx]) {
			const k = to.canvas.width / v.W;
			to.setTransform(k, 0, 0, k, 0, 0);
			to.globalCompositeOperation = 'destination-out';
			to.globalAlpha = 0.92;
			for (const w of words) {
				if (!w || !soft) continue;
				const [top, foot] = [w.name - w.small * CAP, w.base];
				const [ww, hh] = [w.wide * 1.24 + 18, (foot - top) * 1.28 + 14];
				to.drawImage(soft, w.x - ww / 2, (top + foot - hh) / 2, ww, hh);
			}
			to.globalCompositeOperation = 'source-over';
			to.globalAlpha = 1;
		}
		ctx.textAlign = 'center';
		ctx.textBaseline = 'alphabetic';
		for (const [i, w] of words.entries()) {
			if (!w) continue;
			const [from, to] = FEELS[i];
			const figure = `${Math.round(from + (to - from) * (i ? s.rooms : s.street))}`;
			ctx.fillStyle = w.ink;
			ctx.font = NAME(w.small);
			ctx.fillText(NAMES[i][lang], w.x, w.name);
			ctx.font = FIGURE(w.px);
			// (the sign of the degrees half hangs: the figures' own middle is a little to the left of the name's)
			ctx.fillText(`${figure}°`, w.x + w.px * 0.09, w.base);
		}
	};

	// ---- a frame --------------------------------------------------------------------------------------------------------------
	const draw = () => {
		const v = view;
		if (!v || !active()) return;
		const s = calm ? posed : smoke;
		if (!s || !photo()) {
			wipe(back);
			wipe(ctx);
			return;
		}
		strands(out, s, v, calm ? sharesOf(v.W) : share, calm ? 99 : grown);
		if (!pen?.draw(back, ctx, out.back, out.front, v.W, v.H, [v.ox, v.oy, v.dw, v.dh])) {
			pen = undefined;
			stroke(back, out.back, v.W);
			stroke(ctx, out.front, v.W);
		}
		speak(v, s);
	};
	const tell = () => {
		const im = canvas.parentElement?.querySelector<HTMLImageElement>(`img.${frame}`);
		if (!im || !photo()) return;
		const small = smallOf(im, im.naturalWidth, im.naturalHeight);
		const read = small?.getContext('2d');
		if (!small || !read) return;
		pen?.photo(small);
		light = { data: read.getImageData(0, 0, small.width, small.height).data, w: small.width, h: small.height };
		words = undefined;
		if (calm) draw();
	};
	const photo = stagePhoto(canvas, frame, 'env', active, () => tell());
	tell();
	void fetchWind().then(() => {
		if (active() && calm) still();
	});
	// words set before their faces have come in are set again in them (where they do not come, they stand as they are)
	if (typeof document !== 'undefined')
		for (const f of [NAME(15), FIGURE(24), FIGURE(30)])
			document.fonts?.load(f, `0123456789°${NAMES.map((n) => n.en + n.ko).join('')}`).then(
				() => {
					if (!active()) return;
					words = undefined;
					if (calm) draw();
				},
				() => {}
			);

	const still = () => {
		calm = true;
		draw();
		if (table && !posed) void pose(table).then(() => active() && calm && draw());
	};

	return {
		get room() {
			return room;
		},
		speak(l) {
			lang = l;
			words = undefined;
		},
		resize(v) {
			view = v;
			words = undefined;
			share = wants();
			if (smoke) showing(smoke, share);
			draw();
		},
		frame(_, dt) {
			calm = false;
			if (!view) return;
			const where = eye.step(dt);
			if (!table) {
				bare = where === 'away' ? 0 : bare + dt;
				return;
			}
			if (!smoke) {
				smoke = makeSmoke(table);
				showing(smoke, share);
				if (bare < 0.05) grown = 99;
			}
			owed += dt;
			if (owed < OFTEN) return;
			const from = performance.now();
			if (where === 'away' && smoke.clock > 0) rewind(smoke);
			const to = wants();
			if (share !== to) {
				share = share < to ? Math.min(to, share + CHANGES * owed) : Math.max(to, share - CHANGES * owed);
				showing(smoke, share);
			}
			// smoke that has only begun to come in is let come over the street before anything turns
			blow(table, smoke, owed, where === 'away' || grown < 4);
			grown += 2 * owed;
			owed = 0;
			story.keep(smoke);
			draw();
			cost += (performance.now() - from - cost) / 20;
			if (++frames > 40 && cost > HEAVY && good > LEAST) {
				good = Math.max(LEAST, good * FEWER);
				frames = 0;
			}
		},
		still,
		dispose() {
			leaveAI(canvas, me);
			pen?.drop();
			pen = undefined;
		}
	};
};
