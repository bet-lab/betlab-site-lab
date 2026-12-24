// Exergy analysis: a room seen by its heat (`?ex=room`, scenes.ts `Trial`). A kitchen on an overcast day with everything on:
// gas under a kettle and in a boiler, electricity in a toaster and a lamp. Evening falls, and one after another they go out;
// in the dark the room shows what has become of it. Whatever was used is there still, as heat, and glows as strongly as it is
// useful: the kettle brightest, the pipes, the lamp's globe, the loops of water under the floor, the print of a hand on the
// wall. It spreads and thins out until the whole room is one dim red, all of the energy in it and next to none of its use.
// Then a heat pump outside starts to turn, and warm water runs through the floor again.
//
// Useful is what could still be turned into work, seen from the 0 °C outside: 1 − 273.15 / T of heat, 93% of gas, all of
// electricity. A boiler (95%) leaves 7% of its gas's in a room at 20 °C, a heat pump that brings in 3.5 times its electricity
// 24% of that. The red is one hue, and its strength goes by that share, from the dim red of 20 °C to full at 100.
//
// The room is mixed for every moment from pictures of it (exergy-room-light.ts). The stage's own photograph is its first
// moment: it stands until those are in, and where they cannot be had a picture of the heat comes and goes over it.
import type { FrameId, MakePainter, View } from '../scenes.js';
import type { Lang } from '#lib/site/topics.js';
import { claimAI, leaveAI, ownsAI } from './ai-owner.js';
import { makePlate, scaleOf, stagePhoto } from './ai-plate.js';
import { makeRoom, type Moment, type Room } from './exergy-room-light.js';
import { watch } from './sight.js';

export const STEM = 'exergy-room';

// ---- the story ---------------------------------------------------------------------------------------------------------------
/** one round, s */
const ROUND = 23;
/** it waits here for its pictures */
const WAITS = 1.5;
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
/** 0 before a, 1 after b */
const ease = (t: number, a: number, b: number) => {
	const k = clamp((t - a) / (b - a));
	return k * k * (3 - 2 * k);
};
/** 0, up from a to b, 1, down from c to d, 0 */
const span = (t: number, a: number, b: number, c: number, d: number) => ease(t, a, b) * (1 - ease(t, c, d));
/** what is on at the start, off at `off` (gone within `takes`), on again at `on` */
const lit = (t: number, off: number, takes: number, on: number, comes: number) => 1 - ease(t, off, off + takes) + ease(t, on, on + comes);
/** what cools from `at` on, to its `e`th part in `slow` s */
const cools = (t: number, at: number, slow: number) => (t < at ? 1 : Math.exp(-(t - at) / slow));

/** the fan: from rest at `on` to its full turn, and to rest again, in steps of 6°; it comes to rest as it began */
const FAN = { on: 14.1, full: 15.8, off: 20, rest: 22.4 };
const TURNS = 20 * 26;
const PACE = TURNS / ((FAN.full - FAN.on) / 2 + (FAN.off - FAN.full) + (FAN.rest - FAN.off) / 2);
const turned = (t: number) => {
	const up = clamp(t, FAN.on, FAN.full) - FAN.on;
	const down = clamp(t, FAN.off, FAN.rest) - FAN.off;
	const [r, f] = [FAN.full - FAN.on, FAN.rest - FAN.off];
	return PACE * ((up * up) / (2 * r) + clamp(t, FAN.full, FAN.off) - FAN.full + down - (down * down) / (2 * f));
};

/** The warmth that has left the things goes out into the room, wider and thinner as it goes: how much of it is seen in each
 *  of the four glows (exergy-room-light.ts), the near one first; it takes `each` s from one to the next, wider one. */
const GONE = { from: 7.7, each: 1.3, seen: [1, 1.25, 1.9, 3] } as const;
const outward = (t: number, much: number) => {
	const at = Math.max(0, t - GONE.from) / GONE.each;
	return GONE.seen.map((k, i) => k * much * clamp(1 - Math.abs(at - i))) as Moment['out'];
};

const momentAt = (t: number, awake: number): Moment => {
	// the lamp comes on again: the heat is not seen any more, which is not to say that it is not there
	const seen = 1 - ease(t, 20.2, 21.1);
	const flicker = 1 + 0.05 * Math.sin(t * 23) * Math.sin(t * 7.3) + 0.03 * Math.sin(t * 41);
	/** the day going, and the next one coming */
	const day = lit(t, 1.6, 2, 20.8, 2);
	/** how far the room has evened out */
	const even = ease(t, 8, 12.2);
	const night = mix(mix(1, 0.2, ease(t, 3.8, 5.8)), 0.12, ease(t, 6.8, 12.2));
	const back = ease(t, 19.6, 21.8);
	return {
		day,
		dusk: mix(night, 1, back),
		noon: day,
		shade: 0.92 * ease(t, 4.15, 5.7) * (1 - ease(t, 20, 21.2)),
		lamp: lit(t, 3.8, 0.16, 20.2, 0.22),
		flame: lit(t, 2.85, 0.12, 20.7, 0.3) * flicker,
		boiler: lit(t, 3.25, 0.1, 20.45, 0.15) * flicker,
		toaster: Math.pow(lit(t, 2.4, 1.5, 20.5, 1.6), 1.6),
		taken: 0.42 * ease(t, 3.8, 3.94) * (t < 3.94 ? 1 : Math.exp(-(t - 3.94) / 0.75)) * seen,
		things: [cools(t, 7.4, 0.9) * seen, cools(t, 7.8, 1.4) * seen, cools(t, 7.9, 1.5) * seen, cools(t, 8, 1.7) * seen],
		out: outward(t, (1 - ease(t, 10.8, 12.8)) * seen),
		floor: [
			(1 - ease(t, 8, 10.4) + ease(t, 14.8, 15.2)) * seen,
			(span(t, 8, 9.6, 10, 12.4) + 0.35 * ease(t, 15.2, 18.2)) * seen,
			// (the floor's own warmth is gone before the water starts to run, and comes back behind it)
			(mix(1, 0.3, even) * (1 - ease(t, 12.8, 14.2)) + 0.7 * ease(t, 14.8, 15.2)) * seen
		],
		glow: seen,
		even: 0.12 * even * seen,
		least: 9 * Math.pow(0.0002, ease(t, 3.8, 5.9)),
		run: t < 14.5 ? 60 : mix(-1.5, 40, clamp((t - 14.9) / 3.4)),
		fan: t > FAN.on && t < FAN.rest ? Math.max(1e-3, turned(t)) : 0,
		blow: ease(t, FAN.on, FAN.full) * (1 - ease(t, FAN.off, FAN.rest)),
		steam: lit(t, 3, 0.9, 21.1, 1.4) * awake,
		t
	};
};

// ---- the words ---------------------------------------------------------------------------------------------------------------
type Text = Record<Lang, string>;
/** where a word stands: on the wall over the shelf, in pairs, at the left or the right of it; between the shelf and the
 *  kettle; over the floor */
type Spot = 'left' | 'right' | 'kettle' | 'floor';
type Word = {
	says: Text;
	/** where it follows its pair in one place, not beside it */
	alone?: Text;
	figure: string;
	spot: Spot;
	when: [number, number, number, number];
	dark?: true;
};
const WORDS: Word[] = [
	{ says: { en: 'Usefulness of gas', ko: '가스의 쓸모' }, figure: '93%', spot: 'left', when: [0.2, 0.7, 3.15, 3.45], dark: true },
	{ says: { en: 'Usefulness of electricity', ko: '전기의 쓸모' }, figure: '100%', spot: 'right', when: [0.5, 1, 3.7, 3.95], dark: true },
	{ says: { en: 'Usefulness at 100 °C', ko: '100 °C 열의 쓸모' }, figure: '27%', spot: 'kettle', when: [4.8, 5.4, 8.1, 8.9] },
	{ says: { en: 'Usefulness at 29 °C', ko: '29 °C 열의 쓸모' }, figure: '10%', spot: 'floor', when: [6, 6.6, 8.5, 9.3] },
	{ says: { en: 'Usefulness at 20 °C', ko: '20 °C 열의 쓸모' }, figure: '7%', spot: 'left', when: [11.2, 11.9, 14.1, 14.7] },
	{ says: { en: 'Outside, 0 °C', ko: '바깥, 0 °C' }, figure: '0%', spot: 'right', when: [11.9, 12.6, 14.3, 14.9] },
	{ says: { en: 'Usefulness kept by a boiler', ko: '보일러가 남기는 쓸모' }, figure: '7%', spot: 'left', when: [16.3, 16.9, 19.8, 20.2] },
	{ says: { en: 'By a heat pump', ko: '히트펌프가 남기는 쓸모' }, alone: { en: 'Kept by a heat pump', ko: '히트펌프가 남기는 쓸모' }, figure: '24%', spot: 'right', when: [17.1, 17.7, 19.9, 20.3] }
];
/** the moment that stands where less motion is asked for (`-still`), and what is then said */
const STILL = ['27%', '10%', '0%'];
const STILL_AT = 7.2;
/** where a picture of the heat has to do for all of it: when it comes, and goes */
const PLAIN = { round: 13.2, comes: [3.8, 5.2], goes: [10, 11.6] } as const;

const FACE = '"Bricolage Grotesque Variable", "Pretendard Variable", system-ui, sans-serif';
const NAME = (px: number) => `500 ${px}px ${FACE}`;
const FIGURE = (px: number) => `${px < 26 ? 400 : 300} ${px}px ${FACE}`;
const DARK = '23, 24, 27';
const PALE = '246, 241, 234';
/** the height of a capital or a figure, in sizes of its letter */
const CAP = 0.72;
const EDGE = 12;

/** the places in the photograph, 0–1: the wall over the shelf (left, top, right, foot), the others by where the words begin and
 *  the figure stands */
const SPOTS: Record<FrameId, { wall: [number, number, number, number]; kettle: [number, number]; floor: [number, number] }> = {
	L: { wall: [0.227, 0.02, 0.646, 0.236], kettle: [0.345, 0.385], floor: [0.226, 0.7] },
	V: { wall: [0.215, 0.012, 0.677, 0.205], kettle: [0.355, 0.33], floor: [0.2, 0.62] }
};

/** a word as it is set; `lent`, in the place of the kettle's */
type Set = { word: Word; when: Word['when']; says: string; lent: boolean; x: number; name: number; base: number; small: number; big: number };

export const makeExergyRoom: MakePainter = ({ front: ctx, frame, lang: first }) => {
	const canvas = ctx.canvas;
	const me = claimAI(canvas);
	const active = () => ownsAI(canvas, me);
	const eye = watch(canvas);
	let lang = first;
	let view: View | undefined;
	let clock = 0;
	let calm = false;
	let light: Room | undefined;
	let asked = false;
	/** how often it may still be made anew, where the browser has taken its drawing from it (a page long out of sight) */
	let again = 2;
	/** the snow and the steam come up once the room is drawn */
	let awake = 0;
	let words: Set[] | undefined;
	let room = Infinity;
	/** its beginning is drawn, and nobody is looking */
	let idle = false;

	/** the pairs stand on the wall over the shelf, side by side where it is wide enough and one under the other where it is
	 *  not; where it is too low for two they come one after the other; where the picture is cut below it, under the shelf */
	const place = (v: View): Set[] => {
		const at = SPOTS[frame];
		const long = (font: string, s: string) => {
			ctx.font = font;
			return ctx.measureText(s).width;
		};
		const big = Math.round(clamp(v.W * 0.031, 22, 34));
		const small = v.W < 370 ? 12 : v.W < 520 ? 13 : 15;
		const over = Math.round(big * 0.98 + 2);
		const high = over + small * CAP;
		const wide = (w: Word, s: string) => Math.max(long(NAME(small), s), long(FIGURE(big), w.figure));
		const x0 = Math.max(EDGE, v.ox + at.wall[0] * v.dw);
		const x1 = Math.min(v.W - EDGE, v.ox + at.wall[2] * v.dw);
		const y0 = Math.max(EDGE, v.oy + at.wall[1] * v.dh);
		const y1 = v.oy + at.wall[3] * v.dh;
		// the pairs share one way of standing
		const gap = 34;
		const pairs = WORDS.filter((w) => w.spot === 'left' || w.spot === 'right');
		const most = (spot: Spot) => Math.max(...pairs.filter((w) => w.spot === spot).map((w) => wide(w, w.says[lang])));
		const spare = x1 - x0 - (most('left') + gap + most('right'));
		const beside = spare >= 0;
		const between = Math.min(18, y1 - y0 - 2 * high);
		const low = y1 - y0 < high;
		const after = low || (!beside && between < 6);
		const out: Set[] = [];
		for (const w of WORDS) {
			let says = w.says[lang];
			let when = w.when;
			let x: number;
			let base: number;
			const pair = pairs.indexOf(w);
			if (pair >= 0) {
				if (after) {
					says = (w.alone ?? w.says)[lang];
					const half = (pairs[pair & ~1].when[0] + pairs[pair | 1].when[3]) / 2;
					when = pair & 1 ? [half, half + 0.5, w.when[2], w.when[3]] : [w.when[0], w.when[1], half - 0.4, half - 0.05];
					x = low ? Math.max(EDGE, v.ox + at.kettle[0] * v.dw) : x0;
					base = low ? v.oy + at.kettle[1] * v.dh : Math.min(y1, y0 + high);
				} else if (beside) {
					// (the right one keeps off the window where it can)
					x = w.spot === 'left' ? x0 : x1 - most('right') - Math.min(14, spare / 2);
					base = (y0 + y1) / 2 + high / 2;
				} else {
					x = x0;
					base = w.spot === 'left' ? (y0 + y1 - between) / 2 : (y0 + y1 + between) / 2 + high;
				}
			} else {
				const [px, py] = at[w.spot as 'kettle' | 'floor'];
				x = Math.max(EDGE, v.ox + px * v.dw);
				base = v.oy + py * v.dh;
			}
			const size = wide(w, says);
			if (x + size > v.W - EDGE) x = v.W - EDGE - size;
			if (x < EDGE || base - high < 4 || base > v.H - 6) continue;
			out.push({ word: w, when, says, lent: pair >= 0 && low, x, name: base - over, base, small, big });
		}
		room = Math.max(0, Math.min(Infinity, ...out.map((s) => s.name - s.small * CAP - 3)));
		return out;
	};

	const write = (v: View, much: (w: Set) => number) => {
		words ??= place(v);
		const k = scaleOf(canvas, v);
		ctx.setTransform(k, 0, 0, k, 0, 0);
		ctx.textAlign = 'left';
		ctx.textBaseline = 'alphabetic';
		for (const s of words) {
			const a = much(s);
			if (a < 0.004) continue;
			ctx.fillStyle = `rgba(${s.word.dark ? DARK : PALE}, ${(0.98 * a).toFixed(3)})`;
			ctx.shadowColor = s.word.dark ? 'transparent' : `rgba(8, 2, 2, ${(0.8 * a).toFixed(3)})`;
			ctx.shadowBlur = s.word.dark ? 0 : 9 * k;
			ctx.font = NAME(s.small);
			ctx.fillText(s.says, s.x, s.name);
			ctx.font = FIGURE(s.big);
			ctx.fillText(s.word.figure, s.x - s.big * 0.04, s.base);
		}
		ctx.shadowColor = 'transparent';
		ctx.shadowBlur = 0;
	};

	const wipe = () => {
		ctx.setTransform(1, 0, 0, 1, 0, 0);
		ctx.globalAlpha = 1;
		ctx.clearRect(0, 0, canvas.width, canvas.height);
	};
	const picture = (v: View, a: number) => {
		const im = heat.img();
		if (!im || a <= 0) return;
		const k = scaleOf(canvas, v);
		ctx.setTransform(k, 0, 0, k, 0, 0);
		ctx.globalAlpha = a;
		ctx.drawImage(im, v.ox, v.oy, v.dw, v.dh);
		ctx.globalAlpha = 1;
	};

	const draw = () => {
		const v = view;
		if (!v || !active()) return;
		wipe();
		if (!photo()) return;
		if (calm) {
			if (!heat.img()) return;
			picture(v, 1);
			write(v, (s) => (STILL.includes(s.word.figure) && !s.lent ? 1 : 0));
			return;
		}
		if (plain()) {
			picture(v, span(clock, ...PLAIN.comes, ...PLAIN.goes));
			write(v, (s) => (s.when[3] < 12 ? span(clock, ...s.when) : 0));
			return;
		}
		if (light?.ready()) light.draw(ctx, v, momentAt(clock, awake));
		write(v, (s) => span(clock, ...s.when));
	};
	/** the room cannot be mixed here: its picture has to do */
	const plain = () => asked && (!light || light.lost());
	/** what the story is drawn from is in */
	const there = (bad: boolean) => (bad ? !!heat.img() : !!light?.ready());
	const photo = stagePhoto(canvas, frame, STEM, active, () => calm && draw());
	const heat = makePlate(frame, STEM, 'still', active, () => calm && draw());
	const begin = (v: View) => {
		if (!asked || (light?.gone() && again-- > 0)) {
			asked = true;
			light?.drop();
			light = makeRoom(frame, STEM, momentAt(0, 0));
		}
		light?.want(v, scaleOf(canvas, v));
	};

	// words set before their faces have come in are set again in them (where they do not come, they stand as they are)
	if (typeof document !== 'undefined')
		for (const f of [NAME(15), FIGURE(24), FIGURE(30)])
			document.fonts?.load(f, `0123456789°%,${WORDS.map((w) => w.says.en + w.says.ko + (w.alone?.en ?? '')).join('')}`).then(
				() => {
					if (!active()) return;
					words = undefined;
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
			words = undefined;
			idle = false;
		},
		resize(v) {
			view = v;
			words = undefined;
			if (calm || plain()) heat.want(v, scaleOf(canvas, v));
			else if (asked) begin(v);
			draw();
		},
		frame(_, dt) {
			const v = view;
			calm = false;
			if (!v) return;
			begin(v);
			const bad = plain();
			if (bad) heat.want(v, scaleOf(canvas, v));
			if (eye.step(dt) !== 'on') {
				clock = 0;
				if (!idle) draw();
				idle = there(bad) && !!photo();
				return;
			}
			idle = false;
			if (photo()) {
				const all = there(bad);
				clock = all ? (clock + dt) % (bad ? PLAIN.round : ROUND) : Math.min(WAITS, clock + dt);
				if (all) awake = Math.min(1, awake + dt / 1.2);
			}
			draw();
		},
		still() {
			calm = true;
			if (view) heat.want(view, scaleOf(canvas, view));
			draw();
		},
		dispose() {
			leaveAI(canvas, me);
			light?.drop();
			light = undefined;
		}
	};
};

/** for the picture of the still moment, which is made of the room as it is drawn here (notes) */
export const stillMoment = () => momentAt(STILL_AT, 1);
