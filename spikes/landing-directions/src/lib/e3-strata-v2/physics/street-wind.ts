// The indoor and urban environment as the wind over a street (`?env=a`, scenes.ts `Trial`). Smoke is let go over the
// photograph's own roofs, in fine threads, as in a wind tunnel. The wind blows across the street: the threads pass over it
// side by side, and the air down there stays where it is and is warm. Then the wind turns to blow along the street. The
// threads that lie over the roofs are carried off into the distance, new ones come in over the viewer's head in long bends,
// and soon the whole sky runs to the street's vanishing point and down into the street, and the warm air is pushed out of it.
// How it feels to be in the street is the one figure; and the wind turns back.
//
// Where the story goes with the reader's scroll, they turn the wind, and it stays as they leave it: the smoke goes on by time.
//
// The threads live in the street, in metres (street-wind-air.ts), and are seen through the photograph's camera: a box of
// another size or shape shows the same smoke. They are drawn between the sky and the blocks, which cover them. The warm air is
// a colour on the street itself (street-wind-heat.ts), before the blocks.
import type { Text } from '#lib/site/topics.js';
import type { FrameId, MakePainter, View } from '../scenes.js';
import { claimAI, leaveAI, ownsAI } from './ai-owner.js';
import { stagePhoto } from './ai-plate.js';
import { clamp, ease } from './depth-cam.js';
import { storyOf, watch } from './sight.js';
import { BEGINS, EYE, FRONT, HALF, P, ROUND, ROUNDS, airedAt, blown, nozzlesOf, roundAt, smokeAt, warmthAt, type Blown, type Wind } from './street-wind-air.js';
import { makeHeat } from './street-wind-heat.js';
import { HALF_WIDTH, Strip, makePen, stroke, wipe, type Pen } from './street-wind-ink.js';

// ---- the camera: level, one vanishing point. Its place in each photograph, and the wide of it that 1 m takes 1 m away. The
// tall photograph is the same street seen from the same window, through another lens.
type Eye = { x: number; y: number; k: number };
const EYES: Record<FrameId, Eye> = { L: { x: 1165.17 / 2336, y: 1222.1 / 1752, k: (70.8 * FRONT) / 2336 }, V: { x: 539.2 / 1080, y: 959.03 / 1351, k: (52.82 * FRONT) / 1080 } };

// ---- the threads -------------------------------------------------------------------------------------------------------------
const MOST = 1600;
const [X, Y, A, S] = Array.from({ length: 4 }, () => new Float32Array(MOST));

/** the last of those shown are paler, over so much of the ranks, so that none goes at once */
const FADES = 0.05;
/** px between the places a thread is drawn through; and the longest step, s of its age */
const [GAP, LONGEST] = [11, 0.08];
/** px outside the box where a thread may begin and end */
const EDGE_OUT = 32;
/** no smoke is older than this, s */
const OLDEST = 15;

const NOZZLES = nozzlesOf();

/** the smoke at a moment of a wind's time, as ribbons in a box, `share` of its threads */
export const strands = (out: Strip, t: number, v: View, share: number, wind: Wind = ROUNDS) => {
	const eye = EYES[v.frame];
	const [cx, cy, k] = [v.ox + eye.x * v.dw, v.oy + eye.y * v.dh, eye.k * v.dw];
	const size = clamp(v.dw / 1150, 0.72, 1.2);
	out.clear();
	const shown = (rank: number) => clamp((share - rank) / FADES);
	const put = (c: number, a: number, wide: number) => {
		X[c] = cx + (P.x * k) / P.z;
		Y[c] = cy - ((P.y - EYE) * k) / P.z;
		A[c] = Math.min(1, a);
		S[c] = size * wide;
	};
	for (const n of NOZZLES) {
		const last = shown(n.rank);
		if (last <= 0) continue;
		const wide = 0.85 + 0.35 * n.dense;
		let c = 0;
		for (let age = 0; age < OLDEST && smokeAt(n, t, age, wind); ) {
			const a = P.much * last;
			if (a <= 0) {
				ribbon(out, c, v);
				c = 0;
				age += LONGEST;
				continue;
			}
			put(c, a, wide * clamp(15 / P.z, 0.12, 1.6) ** 0.36);
			/** how far it is outside the box, px; and px it goes in a second, on the picture */
			const off = Math.max(-X[c], X[c] - v.W, -Y[c], Y[c] - v.H);
			const speed = (Math.hypot(P.across * k - (X[c] - cx) * P.along, (cy - Y[c]) * P.along) || 1) / P.z;
			// (a thread begins and ends where there is none of it, or outside the box, where its steps are long)
			if (a > 0.004 && !(off > EDGE_OUT && c < 2)) {
				if (++c === MOST) break;
			} else if (c) {
				ribbon(out, c + 1, v);
				c = 0;
			}
			age += off > EDGE_OUT ? clamp((0.7 * off) / speed, 0.008, 5 * LONGEST) : clamp(GAP / speed, 0.008, LONGEST);
		}
		ribbon(out, c, v);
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
		if (starts && strip.count) for (let q = 0; q < 2; q++) strip.corner(X[i] - x, Y[i] + y, w, S[i], 0);
		if (keep) {
			strip.corner(X[i] - x, Y[i] + y, w, S[i], A[i]);
			strip.corner(X[i] + x, Y[i] - y, -w, S[i], A[i]);
		}
		if (!keep || i === c - 1) for (let q = 0; q < 2; q++) strip.again();
		on = keep;
	}
};

// ---- how many ------------------------------------------------------------------------------------------------------------------
/** all of them (their ranks end below 1) */
const ALL = 1 + FADES;
/** about half in a frame as narrow as a phone's, all from here on, px */
const NARROW = [390, 1000] as const;
const FEWEST = 0.5;
const sharesOf = (W: number) => FEWEST + (ALL - FEWEST) * clamp((W - NARROW[0]) / (NARROW[1] - NARROW[0]));
/** a frame that takes the painter longer than this, ms, is too much for the device; so many more of those than of lighter ones,
 *  and there are fewer threads, by steps (one long wait of the page is one such frame) */
const [HEAVY, TIMES, FEWER, LEAST] = [9, 40, 0.72, 0.36];
/** and they go, or come, at this rate, 1/s */
const CHANGES = 0.35;
/** the smoke is drawn no more often than this, s: a screen of 120 pictures a second shows each twice, one of 90 or 100 does not */
const OFTEN = 1 / 110;

// ---- words -------------------------------------------------------------------------------------------------------------------
/** the name, and what it is where the street is too narrow for it */
const NAMES: Text[] = [
	{ en: 'Street feels', ko: '길 체감' },
	{ en: 'Feels', ko: '체감' }
];
/** how warm it feels in the shut street and in the aired one, °C (UTCI: notes/e3-strata-v2.md) */
const FEELS = [29.9, 26.9] as const;
const FACE = '"Bricolage Grotesque Variable", "Pretendard Variable", system-ui, sans-serif';
const NAME = (px: number) => `500 ${px}px ${FACE}`;
const FIGURE = (px: number) => `${px < 26 ? 400 : 300} ${px}px ${FACE}`;
const INK = 'rgba(23, 24, 27, 0.98)';
/** the height of a capital or a figure, in sizes of its letter */
const CAP = 0.72;
/** px at the frame's edge */
const EDGE = 8;
/** two lines about one middle: the name, and the figure under it */
type Word = { x: number; says: string; name: number; base: number; px: number; small: number; hang: number };
/** the name goes no smaller than this, px, and the figure no smaller than that */
const FINEST = 12;
const SMALLEST = 22;
/** the sign of the degrees half hangs: with it the figure stands so much to the right of the middle, in sizes of its letter */
const HANGS = 0.09;

/** the cover of a drain in the upright photograph's road: on a phone it lies against the end of the name like a mark of it, so
 *  the road is painted over it, in its own colour (shares of the photograph) */
const DRAIN = { x: 0.5333, y: 0.909, w: 0.0102, h: 0.0059, road: 'rgb(141, 140, 138)' };

/** the moment that stands where less motion is asked for: the whole sky runs to the vanishing point, and the last of the warm
 *  air lies at the street's far end */
const STILL = 10.3;

export const makeStreetWind: MakePainter = ({ back, front: ctx, frame, lang: first }) => {
	let lang = first;
	const canvas = ctx.canvas;
	const me = claimAI(canvas);
	const active = () => ownsAI(canvas, me);
	const story = storyOf<number>(canvas, 'the wind in the street');
	const eye = watch(canvas);
	const out = new Strip();
	let pen: Pen | undefined = makePen();
	let again = !!pen;
	const heat = makeHeat();
	let view: View | undefined;
	/** the time of the round, s */
	let clock = story.from ?? BEGINS;
	let calm = false;
	/** where the story goes with the scroll: the wind, how far the story is told, and the time the warm air turns by, s. It is kept
	 *  as the clock is, so that the same smoke goes on */
	const turning = storyOf<{ wind: Blown; told: number; air: number }>(canvas, 'the wind in the street, as it is turned');
	let by = turning.from;
	/** how many threads are shown, and how many the device is good for */
	let share = 0;
	let good = 1;
	let heavy = 0;
	let owed = 0;
	let word: Word | undefined;
	let placed = false;
	let room = Infinity;

	const wants = () => sharesOf(view?.W ?? 0) * good;

	// ---- the word -----------------------------------------------------------------------------------------------------------
	/** It stands in the middle of the street, at the foot of the picture, between the walls: neither the name nor the figure is
	 *  wider than the street is at its own height. In a low picture, which ends far down the street, the figure is set smaller
	 *  until both go in (they come lower with it); where they do not at its smallest either, there is no word. */
	const place = (v: View): Word | undefined => {
		room = Infinity;
		for (let px = Math.round(clamp(v.W * 0.031, SMALLEST, 34)); px >= SMALLEST; px--) {
			const w = placeAt(v, px);
			if (w) return w;
		}
	};
	const placeAt = (v: View, px: number): Word | undefined => {
		const { x: ex, y: ey, k } = EYES[v.frame];
		const [cx, cy, m] = [v.ox + ex * v.dw, v.oy + ey * v.dh, k * v.dw];
		const most = v.W < 370 ? FINEST : v.W < 520 ? 13 : 15;
		const long = (font: string, s: string) => {
			ctx.font = font;
			return ctx.measureText(s).width;
		};
		const over = Math.round(px * 0.98 + 2);
		const base = Math.min(v.H - Math.round(px * 0.55), cy + (EYE * m) / 26);
		/** the street's width at a height of the picture, px */
		const street = (y: number) => (2 * HALF * (y - cy)) / EYE;
		const figure = long(FIGURE(px), '30°');
		let [says, small] = ['', most];
		for (const name of NAMES)
			for (let q = most; !says && q >= FINEST; q--) if (long(NAME(q), name[lang]) + 4 <= street(base - over - 5)) [says, small] = [name[lang], q];
		const wide = Math.max(long(NAME(small), says), figure);
		const top = base - over - small * CAP;
		const spare = street(base - px * CAP) - figure;
		if (!says || spare < 0 || top < 4 || base > v.H - 4 || wide > v.W - 2 * EDGE) return;
		const x = clamp(cx, EDGE + wide / 2, v.W - EDGE - wide / 2);
		// going up, the stage grows from the middle of its top: the word stays under its edge and off its sides
		const [side, half] = [Math.min(x, v.W - x) - wide / 2, v.W / 2];
		room = Math.max(0, Math.min(top - 3, side < half ? v.H * ((half - 2) / (half - Math.max(2, side)) - 1) : Infinity));
		return { x, says, name: base - over, base, px, small, hang: Math.min(px * HANGS, spare / 2) };
	};
	const speak = (v: View, t: number) => {
		if (!placed) [word, placed] = [place(v), true];
		if (!word) return;
		const w = word;
		const k = canvas.width / v.W;
		ctx.setTransform(k, 0, 0, k, 0, 0);
		ctx.textAlign = 'center';
		ctx.textBaseline = 'alphabetic';
		ctx.fillStyle = INK;
		ctx.font = NAME(w.small);
		ctx.fillText(w.says, w.x, w.name);
		ctx.font = FIGURE(w.px);
		ctx.fillText(`${Math.round(FEELS[0] + (FEELS[1] - FEELS[0]) * airedAt(t))}°`, w.x + w.hang, w.base);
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
		const t = calm ? STILL : by ? roundAt(by.told) : clock;
		if (by && !calm) strands(out, by.wind.now, v, share, by.wind);
		else strands(out, t, v, calm ? sharesOf(v.W) : share);
		if (!pen?.draw(back, out, v.W, v.H)) {
			// (a phone may take the pen's context away while the page is out of sight: it gets another, once)
			pen = again ? makePen() : undefined;
			again = false;
			if (!pen?.draw(back, out, v.W, v.H)) stroke(back, out, v.W);
		}
		wipe(ctx);
		if (v.frame === 'V') {
			const k = canvas.width / v.W;
			ctx.setTransform(k, 0, 0, k, 0, 0);
			ctx.fillStyle = DRAIN.road;
			ctx.fillRect(v.ox + DRAIN.x * v.dw, v.oy + DRAIN.y * v.dh, DRAIN.w * v.dw, DRAIN.h * v.dh);
		}
		const at = EYES[v.frame];
		const { way, much } = warmthAt(t);
		heat.draw(ctx, v.W, v.ox + at.x * v.dw, v.oy + at.y * v.dh, at.k * v.dw, by && !calm ? by.air : t, way, much);
		speak(v, t);
	};
	const photo = stagePhoto(canvas, frame, 'env', active, () => calm && draw());
	// a word set before its faces have come in is set again in them (where they do not come, it stands as it is)
	if (typeof document !== 'undefined')
		for (const f of [NAME(15), FIGURE(24), FIGURE(30)])
			document.fonts?.load(f, `0123456789°${NAMES.map((n) => n.en + n.ko).join('')}`).then(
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
		get waits() {
			return !photo();
		},
		frame(_, dt, tell) {
			calm = false;
			if (!view) return;
			if (tell === undefined) by = undefined;
			else by ??= { wind: blown(), told: 0, air: BEGINS };
			if (by) by.told = tell!;
			else if (eye.step(dt) !== 'on') clock = BEGINS;
			// (and it waits for the photograph)
			else if (photo()) clock = (clock + dt) % ROUND;
			owed += dt;
			if (owed < OFTEN) return;
			const from = performance.now();
			const to = wants();
			share = share < to ? Math.min(to, share + CHANGES * owed) : Math.max(to, share - CHANGES * owed);
			if (by) {
				by.wind.blow(owed, by.told);
				by.air += owed;
				turning.keep(by);
			} else story.keep(clock);
			owed = 0;
			draw();
			heavy = Math.max(0, heavy + (performance.now() - from > HEAVY ? 1 : -1));
			if (heavy >= TIMES && good > LEAST) {
				good = Math.max(LEAST, good * FEWER);
				heavy = 0;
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
