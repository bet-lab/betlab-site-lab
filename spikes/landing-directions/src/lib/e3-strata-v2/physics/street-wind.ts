// The indoor and urban environment as the wind over a street (`?env=a`, scenes.ts `Trial`). Smoke is let go in the photograph's
// own street, in fine threads, as in a wind tunnel, and nothing else is drawn on it. The wind blows across: the threads pass
// over the roofs side by side, and the air down in the street stays there, warm, and turns slowly on itself. Then the wind
// turns to blow along the street. The threads that lie over the roofs are carried off into the distance, new ones come in
// over the viewer's head in long bends, and soon the whole sky runs to the street's vanishing point, and the warm air is
// pushed out of the street by the same wind. How it feels to be in the street is the one figure; and the wind turns back.
//
// The threads live in the street, in metres (street-wind-air.ts), and are seen through the photograph's camera: a box of
// another size or shape shows the same smoke. Those of the sky are drawn between it and the blocks, which cover them. A
// thread's colour is the warmth of its air.
import type { Text } from '#lib/site/topics.js';
import type { FrameId, MakePainter, View } from '../scenes.js';
import { claimAI, leaveAI, ownsAI } from './ai-owner.js';
import { stagePhoto } from './ai-plate.js';
import { clamp, ease } from './depth-cam.js';
import { storyOf, watch } from './sight.js';
import { EYE, FRONT, P, ROUND, airedAt, lowAt, lowsOf, nozzlesOf, pushedAt, ringAt, ringsOf, smokeAt } from './street-wind-air.js';
import { HALF_WIDTH, Strip, makePen, stroke, wipe, type Pen } from './street-wind-ink.js';

// ---- the camera: level, one vanishing point. Its place in each photograph, and the wide of it that 1 m takes 1 m away. The
// tall photograph is the same street seen from the same window, through another lens.
type Eye = { x: number; y: number; k: number };
const EYES: Record<FrameId, Eye> = { L: { x: 1165.17 / 2336, y: 1222.1 / 1752, k: (70.8 * FRONT) / 2336 }, V: { x: 539.2 / 1080, y: 959.03 / 1351, k: (52.82 * FRONT) / 1080 } };

// ---- the threads -------------------------------------------------------------------------------------------------------------
const MOST = 1600;
const [X, Y, A, T, S] = Array.from({ length: 5 }, () => new Float32Array(MOST));

/** the last of those shown are paler, over so much of the ranks, so that none goes at once */
const FADES = 0.05;
/** px between the places a thread is drawn through; and the longest step, s of its age */
const [GAP, LONGEST] = [11, 0.08];
/** px outside the box where a thread may begin and end */
const EDGE_OUT = 32;
/** the parts of a ring */
const PARTS = 64;
/** no smoke is older than this, s */
const OLDEST = 15;

const OVER = nozzlesOf();
const LOW = lowsOf();
const SHUT_IN = ringsOf();

export type Strands = { back: Strip; front: Strip };
/** the smoke at a moment of the round, as ribbons in a box, `share` of its threads: over the roofs, on the canvas between the
 *  sky and the blocks, which cover it; and in the street, between its two walls */
export const strands = (out: Strands, t: number, v: View, share: number) => {
	const eye = EYES[v.frame];
	const [cx, cy, k] = [v.ox + eye.x * v.dw, v.oy + eye.y * v.dh, eye.k * v.dw];
	const size = clamp(v.dw / 1150, 0.72, 1.2);
	out.back.clear();
	out.front.clear();
	const shown = (rank: number) => clamp((share - rank) / FADES);
	const put = (c: number, a: number, warm: number, wide: number) => {
		X[c] = cx + (P.x * k) / P.z;
		Y[c] = cy - ((P.y - EYE) * k) / P.z;
		A[c] = Math.min(1, a);
		T[c] = warm;
		S[c] = size * wide;
	};
	const wind = (to: Strip, at: (age: number) => boolean, last: number, wide: number) => {
		let c = 0;
		for (let age = 0; age < OLDEST && at(age); ) {
			const a = P.much * last;
			if (a <= 0) {
				ribbon(to, c, v);
				c = 0;
				age += LONGEST;
				continue;
			}
			put(c, a, 0, wide * clamp(15 / P.z, 0.12, 1.6) ** 0.36);
			/** how far it is outside the box, px; and px it goes in a second, on the picture */
			const off = Math.max(-X[c], X[c] - v.W, -Y[c], Y[c] - v.H);
			const speed = (Math.hypot(P.across * k - (X[c] - cx) * P.along, (cy - Y[c]) * P.along) || 1) / P.z;
			// (a thread begins and ends where there is none of it, or outside the box, where its steps are long)
			if (a > 0.004 && !(off > EDGE_OUT && c < 2)) {
				if (++c === MOST) break;
			} else if (c) {
				ribbon(to, c + 1, v);
				c = 0;
			}
			age += off > EDGE_OUT ? clamp((0.7 * off) / speed, 0.008, 5 * LONGEST) : clamp(GAP / speed, 0.008, LONGEST);
		}
		ribbon(to, c, v);
	};
	for (const n of OVER) {
		const last = shown(n.rank);
		if (last > 0) wind(out.back, (age) => smokeAt(n, t, age), last, 0.85 + 0.35 * n.dense);
	}
	for (const n of LOW) {
		const last = shown(n.rank);
		if (last > 0) wind(out.front, (age) => lowAt(n, t, age), 1.8 * last, 1.55);
	}
	const { way, left } = pushedAt(t);
	for (const r of SHUT_IN) {
		const last = shown(r.rank) * left;
		if (last <= 0) continue;
		for (let i = 0; i <= PARTS; i++) {
			ringAt(r, t, i / PARTS, way);
			put(i, P.much * last, 0.95 * (1 - P.cool), clamp(15 / P.z, 0.12, 1.6) ** 0.32 * (1 + 0.9 * (i / PARTS)));
		}
		ribbon(out.front, PARTS + 1, v);
	}
};

/** the places as a strip, but for what lies outside the box. Between two threads the strip has no width. */
const ribbon = (strip: Strip, c: number, v: View) => {
	if (c < 2) return;
	const outside = (i: number) => X[i] < -EDGE_OUT || X[i] > v.W + EDGE_OUT || Y[i] < -EDGE_OUT || Y[i] > v.H + EDGE_OUT;
	let on = false;
	for (let i = 0; i < c; i++) {
		const keep = !outside(i) || (i > 0 && !outside(i - 1)) || (i + 1 < c && !outside(i + 1));
		if (!keep && !on) continue;
		const [a, b] = [Math.max(0, i - 1), Math.min(c - 1, i + 1)];
		const [dx, dy] = [X[b] - X[a], Y[b] - Y[a]];
		const w = HALF_WIDTH * S[i];
		const by = w / (Math.hypot(dx, dy) || 1);
		const [x, y] = [dy * by, dx * by];
		const starts = keep && !on;
		if (starts && strip.count) for (let q = 0; q < 2; q++) strip.corner(X[i] - x, Y[i] + y, w, S[i], 0, T[i]);
		if (keep) {
			strip.corner(X[i] - x, Y[i] + y, w, S[i], A[i], T[i]);
			strip.corner(X[i] + x, Y[i] - y, -w, S[i], A[i], T[i]);
		}
		if (!keep || i === c - 1) for (let q = 0; q < 2; q++) strip.again();
		on = keep;
	}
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
/** the smoke is drawn no more often than this, s: a faster screen shows a picture twice */
const OFTEN = 1 / 75;

// ---- words -------------------------------------------------------------------------------------------------------------------
const NAME_OF: Text = { en: 'Street feels', ko: '길 체감' };
/** how warm it feels in the shut street and in the aired one, °C (UTCI: notes/e3-strata-v2.md) */
const FEELS = [29.9, 26.9] as const;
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

/** the moment that stands where less motion is asked for: the whole sky runs to the vanishing point */
const STILL = 17;

export const makeStreetWind: MakePainter = ({ back, front: ctx, frame, lang: first }) => {
	let lang = first;
	const canvas = ctx.canvas;
	const me = claimAI(canvas);
	const active = () => ownsAI(canvas, me);
	const story = storyOf<number>(canvas, 'the wind in the street');
	const eye = watch(canvas);
	const out: Strands = { back: new Strip(), front: new Strip() };
	let pen: Pen | undefined = makePen();
	let view: View | undefined;
	/** the time of the round, s */
	let clock = story.from ?? 0;
	let calm = false;
	/** how many threads are shown, and how many the device is good for */
	let share = 0;
	let good = 1;
	let cost = 0;
	let frames = 0;
	let owed = 0;
	let word: Word | undefined;
	let placed = false;
	let room = Infinity;
	/** the photograph's brightness, small */
	let light: { data: Uint8ClampedArray; w: number; h: number } | undefined;

	const wants = () => sharesOf(view?.W ?? 0) * good;

	// ---- the word -----------------------------------------------------------------------------------------------------------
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
	/** It stands on the street itself, at the foot of the picture; where there is no room for it, it is left out. */
	const place = (v: View): Word | undefined => {
		const { x: ex, y: ey, k } = EYES[v.frame];
		const [cx, cy, m] = [v.ox + ex * v.dw, v.oy + ey * v.dh, k * v.dw];
		const px = Math.round(clamp(v.W * 0.031, 22, 34));
		const small = v.W < 370 ? 12 : v.W < 520 ? 13 : 15;
		const long = (font: string, s: string) => {
			ctx.font = font;
			return ctx.measureText(s).width;
		};
		const wide = Math.max(long(NAME(small), NAME_OF[lang]), long(FIGURE(px), '30°'));
		const over = Math.round(px * 0.98 + 2);
		const base = Math.min(v.H - Math.round(px * 0.55), cy + (EYE * m) / 26);
		const top = base - over - small * CAP;
		room = Infinity;
		if (top < 4 || base > v.H - 4 || wide > v.W - 2 * EDGE) return;
		const x = clamp(cx, EDGE + wide / 2, v.W - EDGE - wide / 2);
		const dark = brightAt(v, x - wide / 2, top, wide, base - top) < 0.2;
		// going up, the stage grows from the middle of its top: the word stays under its edge and off its sides
		const [side, half] = [Math.min(x, v.W - x) - wide / 2, v.W / 2];
		room = Math.max(0, Math.min(top - 3, side < half ? v.H * ((half - 2) / (half - Math.max(2, side)) - 1) : Infinity));
		return { x, name: base - over, base, px, small, wide, ink: dark ? PAPER : INK };
	};
	const speak = (v: View, t: number) => {
		if (!placed) [word, placed] = [place(v), true];
		if (!word) return;
		const w = word;
		const k = canvas.width / v.W;
		ctx.setTransform(k, 0, 0, k, 0, 0);
		const soft = patchOf();
		if (soft) {
			const [top, foot] = [w.name - w.small * CAP, w.base];
			const [ww, hh] = [w.wide * 1.24 + 18, (foot - top) * 1.28 + 14];
			ctx.globalCompositeOperation = 'destination-out';
			ctx.globalAlpha = 0.92;
			ctx.drawImage(soft, w.x - ww / 2, (top + foot - hh) / 2, ww, hh);
			ctx.globalCompositeOperation = 'source-over';
			ctx.globalAlpha = 1;
		}
		ctx.textAlign = 'center';
		ctx.textBaseline = 'alphabetic';
		ctx.fillStyle = w.ink;
		ctx.font = NAME(w.small);
		ctx.fillText(NAME_OF[lang], w.x, w.name);
		ctx.font = FIGURE(w.px);
		// (the sign of the degrees half hangs: the figures' own middle is a little to the left of the name's)
		ctx.fillText(`${Math.round(FEELS[0] + (FEELS[1] - FEELS[0]) * airedAt(t))}°`, w.x + w.px * 0.09, w.base);
	};

	// ---- a frame --------------------------------------------------------------------------------------------------------------
	const draw = () => {
		const v = view;
		if (!v || !active()) return;
		if (!photo()) {
			wipe(back);
			wipe(ctx);
			return;
		}
		const t = calm ? STILL : clock;
		strands(out, t, v, calm ? sharesOf(v.W) : share);
		if (!pen?.draw(back, ctx, out.back, out.front, v.W, v.H, [v.ox, v.oy, v.dw, v.dh])) {
			pen = undefined;
			stroke(back, out.back, v.W);
			stroke(ctx, out.front, v.W);
		}
		speak(v, t);
	};
	const tell = () => {
		const im = canvas.parentElement?.querySelector<HTMLImageElement>(`img.${frame}`);
		if (!im || !photo()) return;
		const small = smallOf(im, im.naturalWidth, im.naturalHeight);
		const read = small?.getContext('2d');
		if (!small || !read) return;
		pen?.photo(small);
		light = { data: read.getImageData(0, 0, small.width, small.height).data, w: small.width, h: small.height };
		placed = false;
		if (calm) draw();
	};
	const photo = stagePhoto(canvas, frame, 'env', active, () => tell());
	tell();
	// a word set before its faces have come in is set again in them (where they do not come, it stands as it is)
	if (typeof document !== 'undefined')
		for (const f of [NAME(15), FIGURE(24), FIGURE(30)])
			document.fonts?.load(f, `0123456789°${NAME_OF.en}${NAME_OF.ko}`).then(
				() => {
					if (!active()) return;
					placed = false;
					if (calm) draw();
				},
				() => {}
			);

	return {
		get room() {
			return room;
		},
		speak(l) {
			lang = l;
			placed = false;
		},
		resize(v) {
			view = v;
			placed = false;
			share = wants();
			draw();
		},
		frame(_, dt) {
			calm = false;
			if (!view) return;
			if (eye.step(dt) === 'away') clock = 0;
			else clock = (clock + dt) % ROUND;
			owed += dt;
			if (owed < OFTEN) return;
			const from = performance.now();
			const to = wants();
			share = share < to ? Math.min(to, share + CHANGES * owed) : Math.max(to, share - CHANGES * owed);
			owed = 0;
			story.keep(clock);
			draw();
			cost += (performance.now() - from - cost) / 20;
			if (++frames > 40 && cost > HEAVY && good > LEAST) {
				good = Math.max(LEAST, good * FEWER);
				frames = 0;
			}
		},
		still() {
			calm = true;
			draw();
		},
		dispose() {
			leaveAI(canvas, me);
			pen?.drop();
			pen = undefined;
		}
	};
};
