// Exergy analysis: a kitchen by what its energy is good for (its photograph: scenes.ts `chosenPhoto`). It stands in the light of
// an overcast day with everything on: a lamp, a toaster, a gas flame under a kettle, a gas boiler that warms the floor. The room
// keeps its own colours. Its wires, pipes, flames and water take one hue as the energy comes to them, by as much of it as that
// energy is useful, as a paint has it: pale to deep. Electricity comes in by its wire, full, and becomes light and a red-hot wire. Gas comes in by its yellow pipe,
// becomes a blue flame, and the flame steam and boiling water; in the boiler, warm water, which runs down and through the floor.
// Whatever their own colours were, they are on one scale now, and each step has less of it than the one before. Then all of it is
// used: it goes out into the room and thins out, until nothing has any, and everything is off. At the end a heat pump outside
// starts to turn and warms the floor again.
//
// Useful is what could still be turned into work, seen from the 0 °C outside: all of electricity; 93% of gas; of heat
// 1 − T₀ ln(T / T₁) / (T − T₁) where it is given off by something that cools, and 1 − T₀ / T where it is not; of light 88%, as
// much as of what a body shines with at the 3,000 K it is the colour of (Petela). A boiler (95%) leaves 7% of its gas's in a
// room at 20 °C, a heat pump that brings in 3.5 times its electricity 24% of that.
//
// The room is mixed for every moment from pictures of it (exergy-room-light.ts). The stage's own photograph is its first
// moment: it stands until those are in, and where they cannot be had a picture of the use comes and goes over it.
import { fit, focus, keep as inView, px, viewOf, type FrameId, type MakePainter, type Pt, type View } from '../scenes.js';
import type { Lang } from '#lib/site/topics.js';
import { claimAI, leaveAI, ownsAI } from './ai-owner.js';
import { makePlate, picture, scaleOf, stagePhoto } from './ai-plate.js';
import { makeRoom, type Moment, type Room } from './exergy-room-light.js';
import { watch } from './sight.js';

const STEM = 'exergy-kitchen-2';

// ---- the story ---------------------------------------------------------------------------------------------------------------
/** It is written in window heights of scrolling, and is so long (scenes.ts `tells`). */
const LONG = 3.7;
/** Told by itself, where it does not go by the scroll: s for each of them, how long its end stands, how long all takes to come
 *  on again. It waits near its beginning for its pictures. */
const [PACE, STANDS, RELIGHTS] = [3.6, 3, 2];
const WAITS = 0.08;

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
/** 0 before a, 1 after b */
const ease = (t: number, a: number, b: number) => {
	const k = clamp((t - a) / (b - a));
	return k * k * (3 - 2 * k);
};
/** the same at one pace, but for its ends */
const runs = (t: number, a: number, b: number) => {
	const k = clamp((t - a) / (b - a));
	return mix(k, k * k * (3 - 2 * k), 0.35);
};

/** how far it is along the wires and the pipes, m, in each of the two pictures (where the light module's `way` ends) */
const WAYS: Record<FrameId, Record<'lamp' | 'wire' | 'outside' | 'hob' | 'burner' | 'floor' | 'back', number>> = {
	L: { lamp: 3.68, wire: 3.88, outside: 2.19, hob: 1.91, burner: 2.87, floor: 3.04, back: 2.27 },
	V: { lamp: 2.89, wire: 3, outside: 1.73, hob: 1.88, burner: 2.7, floor: 2.85, back: 2.26 }
};
/** what is used goes out into the room, wider and thinner as it goes: how much of it is seen at each of the four widths
 *  (exergy-room-light.ts), the near one first, and how long it takes from one to the next */
const GONE = { from: 2.64, each: 0.055, seen: [0.55, 0.7, 0.9, 1] } as const;
/** the heat pump's part begins here */
const PUMP = 3.16;

/** what goes on by itself: `awake`, how far the snow and the steam have come up; `air`, their clock, s, and the flames'; the
 *  fan outside, where it stands (in steps of 6°) and how fast it turns, of 1 */
type Live = { awake: number; air: number; fan: number; turns: number };

/** the room `w` window heights into the story */
const momentAt = (w: number, frame: FrameId, { awake, air, fan, turns }: Live): Moment => {
	const way = WAYS[frame];
	const pump = w > PUMP;
	const flicker = 1 + 0.05 * Math.sin(air * 23) * Math.sin(air * 7.3) + 0.03 * Math.sin(air * 41);
	const power = (way.wire + 0.5) * runs(w, 0.3, 0.74);
	const gas = (way.burner + 0.5) * runs(w, 1.02, 1.38);
	/** how far each has gone over from its own colour to that of its use */
	const boiler = ease(gas, way.burner, way.burner + 0.2);
	const hob = ease(gas, way.hob, way.hob + 0.25);
	const wire = ease(power, way.wire, way.wire + 0.45);
	const globe = ease(power, way.lamp, way.lamp + 0.35);
	/** They burn and shine until all is used: then the light goes, and the colour from what gave it. */
	const on = 1 - ease(w, 2.6, 2.7);
	const has = 1 - ease(w, 2.65, 2.77);
	const gone = Math.max(0, w - GONE.from) / GONE.each;
	const much = 1 - ease(w, 2.77, 2.91);
	return {
		lamp: on,
		flame: (1 - hob) * flicker,
		boiler: (1 - boiler) * flicker,
		toaster: 1 - wire,
		lead: [
			// (the heat pump has a wire of its own, outside)
			pump ? 0 : power,
			(way.outside + 0.2) * runs(w, PUMP, PUMP + 0.1),
			pump ? 0 : gas,
			(way.floor + 0.5) * runs(w, 1.44, 1.84),
			(way.back + 0.5) * runs(w, 2.1, 2.32)
		],
		hot: [boiler * flicker, hob * flicker, wire, globe],
		things: ease(w, 1.4, 1.62),
		run: pump ? mix(-1.5, 36, runs(w, PUMP + 0.12, PUMP + 0.44)) : mix(-1.5, 34, runs(w, 1.78, 2.26)),
		pump: pump ? 1 : 0,
		left: [pump ? 1 : 1 - ease(w, 2.62, 2.71), has, 1 - ease(w, 2.65, 2.83), pump ? 1 : 1 - ease(w, 2.68, 2.86)],
		out: GONE.seen.map((k, i) => (gone ? k * much * clamp(1 - Math.abs(gone - 1 - i)) : 0)) as Moment['out'],
		fan,
		blow: turns,
		steam: on * awake,
		vapour: ease(w, 1.54, 1.68),
		snow: awake,
		t: air
	};
};
/** all coming on again, 0–1, over what a moment has come to: each thing in its own colours */
const relighting = (m: Moment, k: number, awake: number): Moment => ({
	...m,
	lamp: k,
	flame: k,
	boiler: k,
	toaster: k,
	left: m.left.map((v) => v * (1 - k)) as Moment['left'],
	steam: k * awake,
	vapour: 0
});

/** the fan's full turn, steps of 6° in a s; how fast it gets there, and how fast it is slowed, turns a s; the turn it does not
 *  creep below on its way to where it stops; and the steps after which it stands as it stood */
const [FULL, SPINS, SLOWS, CREEPS, WHOLE] = [80, 1.1, 1.3, 0.35, 20];
/** the fan a moment later: it comes to its full turn while the heat pump is on, and stands again, as it stood, when it is not */
const turning = ({ fan, turns }: Live, on: boolean, dt: number): Pick<Live, 'fan' | 'turns'> => {
	const quicker = Math.min(on ? 1 : Math.max(turns, CREEPS), turns + dt * SPINS);
	if (!on && !fan) return { fan: 0, turns: 0 };
	const next = WHOLE - (fan % WHOLE);
	/** the steps it takes to stop from a turn, at its hardest */
	const needs = (turn: number) => (FULL * turn * turn) / (2 * SLOWS);
	let to = quicker;
	if (!on && (turns > CREEPS || needs(quicker) * 1.4 > next)) {
		// (slowed evenly, to the first of those steps that it can stop at)
		const far = next + WHOLE * Math.ceil(Math.max(0, needs(turns) - next) / WHOLE);
		to = Math.max(0.02, turns - ((FULL * turns * turns) / (2 * far)) * dt);
		if (far - FULL * to * dt < 0.25) return { fan: 0, turns: 0 };
	}
	return { fan: (fan + FULL * to * dt) % (WHOLE * 60), turns: to };
};

// ---- the camera --------------------------------------------------------------------------------------------------------------
/** the part of the photograph looked at from near, from the boiler to the kettle: left to right, top to bottom, down to the
 *  pipes' end; where the box is too low for that, down to the kettle's hob (`hob`), but not from nearer than `LOW` */
const NEAR: Record<FrameId, { x: [number, number]; y: [number, number]; hob: number }> = {
	L: { x: [0, 0.47], y: [0.09, 0.76], hob: 0.53 },
	V: { x: [0, 0.5], y: [0.07, 0.68], hob: 0.47 }
};
const [LOW, MOST] = [1.4, 1.9];
/** the photograph seen from `k` as near as that */
const nearer = (v: View, k: number): View => {
	const { x, y, hob } = NEAR[v.frame];
	const wide = v.W / ((x[1] - x[0]) * v.dw);
	const high = v.H / ((y[1] - y[0]) * v.dh);
	const all = clamp(Math.max(Math.min(wide, high), Math.min(LOW, wide, v.H / ((hob - y[0]) * v.dh))), 1, MOST);
	if (k <= 0 || all < 1.02) return v;
	const down = all === Math.min(wide, high) ? y[1] : hob;
	/** where the photograph's corner is from near, its edges out of sight */
	const to = (size: number, d: number, [a, b]: [number, number]) => clamp(size / 2 - ((a + b) / 2) * d * all, size - d * all, 0);
	const [ox, oy] = [to(v.W, v.dw, x), to(v.H, v.dh, [y[0], down])];
	// (one place stays where it is, and all else goes out from it)
	const [px0, py0] = [(ox - all * v.ox) / (1 - all), (oy - all * v.oy) / (1 - all)];
	const z = Math.pow(all, k);
	return { ...v, dw: v.dw * z, dh: v.dh * z, ox: px0 + (v.ox - px0) * z, oy: py0 + (v.oy - py0) * z };
};
/** it is all the way near between these, in window heights of the story */
const CLOSE = [1.2, 1.84] as const;
const nearAt = (w: number) => ease(w, 0.86, CLOSE[0]) * (1 - ease(w, CLOSE[1], 2.22));

// ---- the words ---------------------------------------------------------------------------------------------------------------
type Text = Record<Lang, string>;
/** A share of use, at the thing that has it: a dot on the thing, a line from there, and at its end the name and the figure. */
type Label = {
	says: Text;
	/** on two lines, or in fewer words, in a narrow box; `always`, in any */
	short?: Record<Lang, string[]> & { always?: true };
	figure: string;
	/** where the dot is, in the photograph */
	at: Record<FrameId, Pt>;
	/** which way the line goes from it, and how far, px where the photograph is 1000 wide: up, along the words or to under them
	 *  (`over`); one that has none stands on the thing */
	goes: 'left' | 'right' | 'up' | 'over' | 'on';
	far?: Record<FrameId, number>;
	/** from when to when it is there, in window heights of the story: not before what it names is lit, wherever on it the dot is */
	when: [number, number];
	/** where the photograph is drawn less wide than this, px, there is no room for it */
	least?: number;
	/** how far down along the thing it may stand, of the photograph's height, where the frame would cut its words, others are, or
	 *  what lies behind them is dark */
	slides?: number;
	/** its words end before this, in widths of the photograph: the line is shorter where it has to be */
	until?: Record<FrameId, number>;
	/** the gas pipe runs down the wall here, in widths of the photograph: words that would lie on it begin beyond it, where the
	 *  frame and the others leave them room there, and the line goes over it */
	pipe?: Record<FrameId, number>;
	/** it stands in something round, of this radius in widths of the photograph, and is set no larger than that lets it */
	round?: Record<FrameId, number>;
	/** what it names has a picture of its own, for which the room does not wait: it does, the kettle's steam */
	awaits?: true;
	/** its words are on the sky. Or only its dot is, and its line as far as the window's
	 *  frame: where that is, across the photograph, and how far down the sky goes */
	sky?: true | Record<FrameId, Pt>;
	/** its words lie in this part of the photograph: from, to, and down to */
	within?: Record<FrameId, [number, number, number]>;
	/** the place it has where the frame cuts the one above, or its words do not lie `within`, in this frame */
	or?: Partial<Record<FrameId, Pick<Label, 'at' | 'goes' | 'far' | 'sky' | 'least' | 'beside'>>>;
	/** it is read with the one named before it, and stands on a line with that one, however high its own place is */
	beside?: true;
};
/** the ladder's go here */
const OFF = 2.56;
/** What is dark in the photograph where words may come to stand, in shares of it: the gap under the worktop, and the foot of the
 *  kitchen. From, to, and down from, down to. */
const DARK: Record<FrameId, readonly (readonly [number, number, number, number])[]> = {
	L: [[0.222, 0.566, 0.5303, 0.5388], [0.222, 0.56, 0.7654, 0.7894]],
	V: [[0.234, 0.645, 0.4696, 0.477], [0.234, 0.645, 0.6807, 0.7022]]
};
/** A label comes and goes in its own time, s, once the story has come to its place or it has no room any more: none stands
 *  half-written where a reader stops. */
const [COMES, GOES] = [0.3, 0.25];
const LABELS: Label[] = [
	{
		says: { en: 'Usefulness of electricity', ko: '전기의 쓸모' },
		short: { en: ['Usefulness', 'of electricity'], ko: ['전기의 쓸모'] },
		figure: '100%',
		at: { L: [0.6185, 0.15], V: [0.661, 0.115] },
		goes: 'left',
		far: { L: 30, V: 36 },
		slides: 0.2,
		when: [0.6, OFF]
	},
	{ says: { en: 'Light', ko: '빛' }, figure: '88%', at: { L: [0.751, 0.307], V: [0.778, 0.263] }, goes: 'on', when: [0.68, OFF], round: { L: 0.0418, V: 0.0637 } },
	{
		says: { en: 'Hot wire', ko: '뜨거운 열선' },
		// (on a phone the wire at the wall comes close to it)
		short: { en: ['Hot wire'], ko: ['열선'] },
		figure: '72%',
		at: { L: [0.539, 0.4667], V: [0.586, 0.4124] },
		goes: 'over',
		far: { L: 45, V: 78 },
		when: [0.72, OFF]
	},
	{
		says: { en: 'Gas', ko: '가스' },
		figure: '93%',
		at: { L: [0.25, 0.185], V: [0.268, 0.195] },
		goes: 'right',
		far: { L: 30, V: 36 },
		slides: 0.18,
		when: [1.2, OFF],
		least: 350
	},
	{
		says: { en: 'Flame', ko: '불꽃' },
		figure: '66%',
		at: { L: [0.1328, 0.302], V: [0.1278, 0.265] },
		goes: 'right',
		// (its words begin beside the boiler, on the wall)
		far: { L: 46, V: 57 },
		until: { L: 0.243, V: 0.26 },
		when: [1.34, OFF],
		least: 572
	},
	{
		says: { en: 'Steam', ko: '수증기' },
		figure: '27%',
		at: { L: [0.3286, 0.396], V: [0.3869, 0.349] },
		goes: 'right',
		far: { L: 30, V: 30 },
		when: [1.63, OFF],
		least: 560,
		awaits: true
	},
	{
		says: { en: 'Boiling water', ko: '끓는 물' },
		short: { en: ['Water'], ko: ['끓는 물'] },
		figure: '15%',
		at: { L: [0.2985, 0.4695], V: [0.344, 0.416] },
		goes: 'right',
		far: { L: 66, V: 68 },
		// (short of the tap)
		until: { L: 0.436, V: 0.488 },
		when: [1.52, OFF],
		least: 560
	},
	{
		says: { en: 'Heating water', ko: '난방수' },
		figure: '13%',
		at: { L: [0.161, 0.6065], V: [0.167, 0.538] },
		goes: 'right',
		far: { L: 46, V: 46 },
		slides: 0.05,
		when: [1.77, OFF],
		least: 320
	},
	{
		says: { en: 'Warm floor', ko: '따뜻한 바닥' },
		figure: '10%',
		at: { L: [0.2167, 0.856], V: [0.137, 0.785] },
		goes: 'right',
		far: { L: 22, V: 24 },
		slides: 0.07,
		// (over the dark foot of the kitchen, on its wood)
		or: { L: { at: { L: [0.2223, 0.836], V: [0, 0] }, goes: 'up', far: { L: 70, V: 0 } } },
		when: [2.16, OFF]
	},
	{
		says: { en: 'Room', ko: '실내' },
		figure: '7%',
		// (on the wall, over the shelf and what stands on it; or under the shelf, in a low box, where it would lie over those)
		at: { L: [0.345, 0.17], V: [0.385, 0.155] },
		goes: 'on',
		within: { L: [0.254, 0.6145, 0.24], V: [0.273, 0.656, 0.2] },
		or: { L: { at: { L: [0.345, 0.368], V: [0, 0] }, goes: 'on' } },
		when: [2.8, PUMP]
	},
	{
		says: { en: 'Outside', ko: '바깥' },
		figure: '0%',
		// (on the sky, between the lamp's cord and the window's frame, level with the room's; or on the wall beside that one, and
		// a line goes out to the sky)
		at: { L: [0.7045, 0.17], V: [0.857, 0.155] },
		goes: 'on',
		sky: true,
		within: { L: [0.659, 0.7501, 0.24], V: [0.7798, 0.9344, 0.2] },
		or: {
			L: { at: { L: [0.684, 0.193], V: [0, 0] }, goes: 'left', far: { L: 68, V: 0 }, sky: { L: [0.659, 0.25], V: [0, 0] }, least: 320, beside: true },
			V: { at: { L: [0, 0], V: [0.72, 0.172] }, goes: 'left', far: { L: 0, V: 65 }, sky: { L: [0, 0], V: [0.6946, 0.21] }, least: 320, beside: true }
		},
		when: [2.85, PUMP]
	},
	{
		says: { en: 'Kept by a heat pump', ko: '히트펌프일 때 남는 쓸모' },
		short: { en: ['Kept by a', 'heat pump'], ko: ['히트펌프일 때', '남는 쓸모'], always: true },
		figure: '24%',
		at: { L: [0.698, 0.4073], V: [0.725, 0.359] },
		goes: 'left',
		far: { L: 82, V: 76 },
		when: [3.36, Infinity]
	},
	{
		says: { en: 'Kept by a boiler', ko: '보일러일 때 남는 쓸모' },
		short: { en: ['Kept by a', 'boiler'], ko: ['보일러일 때', '남는 쓸모'], always: true },
		figure: '7%',
		at: { L: [0.153, 0.215], V: [0.161, 0.175] },
		goes: 'right',
		far: { L: 16, V: 130 },
		pipe: { L: 0.25, V: 0.268 },
		slides: 0.16,
		when: [3.47, Infinity]
	}
];
/** the moment that stands where less motion is asked for (`-still`): all that has become of the two, each at its place */
const STILL_AT = 2.5;

const FACE = '"Bricolage Grotesque Variable", "Pretendard Variable", system-ui, sans-serif';
const NAME = (px: number) => `500 ${px}px ${FACE}`;
const FIGURE = (px: number) => `${px < 26 ? 400 : 300} ${px}px ${FACE}`;
/** The ink, and what lies softly round it to part it from the picture: dark in the light room, pale on the lamp. */
type Ink = { ink: string; round: string; much: number };
const INKS: Record<'dark' | 'sky' | 'lamp', Ink> = {
	dark: { ink: '23, 24, 27', round: '226, 232, 235', much: 0.6 },
	sky: { ink: '23, 24, 27', round: '226, 232, 235', much: 0.95 },
	lamp: { ink: '250, 246, 241', round: '110, 14, 6', much: 0.5 }
};
/** the height of a capital or a figure, in sizes of its letter */
const CAP = 0.72;
/** beside words that end lower than this, in heights of the photograph, is the heat pump outside */
const PUMP_HIGH = 0.3;
const EDGE = 12;

/** a label's words as they are set, how wide they are, and how far down along its thing it stands, of the photograph's height
 *  (`named`: its line goes from the name, not from the figure) */
type Set = { it: Label; lines: string[]; wide: number; figure: number; down: number; named?: boolean };

/** The photograph a canvas was last seen with. On a turned screen it stands in the new box until that one's own has come; then
 *  it stays so many s more (a photograph that is only just in may not be on the screen yet), and is gone in so many. In a box
 *  that has grown it stands while the stage fetches a larger file, if the room is not drawn yet. (It is kept here: the stage's
 *  own changes its file with the window, and may have none meanwhile.) */
const LAST = new WeakMap<HTMLCanvasElement, { frame: FrameId; im: HTMLImageElement }>();
const [FAIR, FADES] = [0.15, 0.35];

export const makeExergyRoom: MakePainter = ({ front: ctx, frame, lang: first }) => {
	/** told by itself, one round of it, s */
	const round = LONG * PACE + STANDS + RELIGHTS;
	const canvas = ctx.canvas;
	const me = claimAI(canvas);
	const active = () => ownsAI(canvas, me);
	const eye = watch(canvas);
	let lang = first;
	let view: View | undefined;
	/** where the story is, in window heights; its own clock, s, where it is told by itself, and how far all has come on again */
	let at = 0;
	let clock = 0;
	let relit = 0;
	let calm = false;
	let light: Room | undefined;
	let asked = false;
	/** how often it may still be made anew, where the browser has taken its drawing from it (a page long out of sight); and
	 *  whether with the smaller pictures, since the larger ones may have been too much for it */
	let again = 2;
	let modest = false;
	let live: Live = { awake: 0, air: 0, fan: 0, turns: 0 };
	let words: Set[] | undefined;
	let room = Infinity;
	/** its beginning is drawn, and nobody is looking */
	let idle = false;
	/** the stage's photograph in this shape */
	const stage = canvas.parentElement?.querySelector<HTMLImageElement>(`img.${frame}`);
	let kept = false;
	/** the photograph seen here last, and since when there is the room to be seen in this shape, ms (from then on that one
	 *  goes, whether the stage asks for frames or not) */
	const was = LAST.get(canvas);
	let since = 0;

	// ---- its words
	const sizes = (v: View, k = 1) => {
		const small = (v.W < 370 ? 12 : v.W < 520 ? 13 : v.W < 700 ? 14 : v.W < 1200 ? 15 : 17) * k;
		const big = Math.round(clamp(v.W * 0.029, 21, 36)) * k;
		return { small, big, over: Math.round(big * 0.98 + 2), line: Math.round(small * 1.24) };
	};
	const set = (v: View): Set[] => {
		const { small, big } = sizes(v);
		const long = (font: string, s: string) => {
			ctx.font = font;
			return ctx.measureText(s).width;
		};
		const all: Set[] = LABELS.map((it) => {
			const lines = it.short && (v.W < 700 || it.short.always) ? it.short[lang] : [it.says[lang]];
			const s = { it, lines, wide: Math.max(...lines.map((s) => long(NAME(small), s))), figure: long(FIGURE(big), it.figure), down: 0 };
			const or = it.or?.[frame];
			return or && !(fits(place(s, v), v, sides(v, v)) && inside(place(s, v), v, it)) ? { ...s, it: { ...it, ...or } } : s;
		});
		for (const [i, s] of all.entries()) {
			if (!s.it.beside) continue;
			// (in a low box the two stand at the height of the heat pump outside: a line from the figure would end at that, one
			// from the name ends over it)
			const { base } = place(all[i - 1], v);
			s.named = base > v.oy + PUMP_HIGH * v.dh;
			s.down = (base - place(s, v).base) / v.dh;
		}
		// Where another has its place, or the frame would cut it, one on a pipe stands lower on it. This is settled once for a
		// box, for the whole room in it and for the part seen from near, so that none goes along its pipe while the story is
		// told. (Where no place will do for both, the whole room is the more important.)
		const near = nearer(v, 1);
		const views = near === v ? [v] : [v, near];
		const meets = ({ when: [a, b] }: Label, i: number) => !i || (a < CLOSE[1] && b > CLOSE[0]);
		const stands = (s: Set, i: number) => meets(s.it, i) && (s.it.least ?? 0) <= views[i].dw && fits(place(s, views[i]), views[i], sides(views[i], v));
		const settled = views.map((_, i) => all.filter((s) => !s.it.slides && stands(s, i)));
		for (const s of all) {
			const { slides, when } = s.it;
			if (!slides) continue;
			const free = (it: Set, i: number) =>
				!dark(place(it, views[i]), views[i]) && settled[i].every((o) => o.it.when[0] >= when[1] || when[0] >= o.it.when[1] || clear(place(it, views[i]), place(o, views[i])));
			let best = -1;
			// (off the pipe, or on it where that would bring it too near to another)
			for (const it of s.it.pipe ? [s.it, { ...s.it, pipe: undefined }] : [s.it])
				for (let down = 0; down <= slides; down += 0.004) {
					const as = { ...s, it, down };
					const good = views.reduce((sum, _, i) => sum + (stands(as, i) ? (free(as, i) ? 2 : 1) * (i ? 1 : 3) : 0), 0);
					if (good > best) [best, s.it, s.down] = [good, it, down];
				}
			for (const i of views.keys()) if (stands(s, i)) settled[i].push(s);
		}
		return all;
	};
	/** where a label's words begin, and how high the figure stands and the names' first line begins, in a view */
	const place = (s: Set, v: View) => {
		const { it, lines } = s;
		const k = it.round ? Math.min(1, (1.45 * it.round[frame] * v.dw) / s.figure) : 1;
		const { small, big, over, line } = sizes(v, k);
		const { goes } = it;
		const [ax, ay] = it.at[frame];
		let [x, y] = px(v, [ax, ay + s.down]);
		let far = ((it.far?.[frame] ?? 0) * v.dw) / 1000;
		const wide = Math.max(s.wide, s.figure) * k;
		/** from the figure's foot to the top of the first line */
		const high = over + small * CAP + (lines.length - 1) * line;
		const gap = 8;
		// where the frame would cut the words, or something stands in their way, the line is shorter, or they stand beside its end
		if (goes === 'right') far = Math.max(Math.min(far, 10), Math.min(far, v.W - EDGE - wide - gap - x, v.ox + (it.until?.[frame] ?? 9) * v.dw - wide - gap - x));
		if (it.pipe) {
			const [at, half] = [v.ox + it.pipe[frame] * v.dw, 0.004 * v.dw];
			const beyond = at + half + 10 - gap - x;
			if (x + far + gap + wide > at - half - 4 && x + beyond + gap + wide <= v.W - EDGE) far = Math.max(far, beyond);
		}
		if (goes === 'left') far = Math.max(Math.min(far, 10), Math.min(far, x - gap - wide - EDGE));
		if (goes === 'over') far = Math.max(Math.min(far, 10), Math.min(far, y - gap - high - 9));
		const lies = (from: number, to: number, size: number, much: number) => clamp(from < 0 ? -from : to > size ? size - to : 0, -much, much);
		const free = goes === 'on' && !it.round;
		const aside = free || goes === 'over' ? lies(x - wide / 2 - EDGE, x + wide / 2 + EDGE, v.W, free ? wide : wide / 2 + 10) : 0;
		const foot = goes === 'up' ? -far : goes === 'over' ? -far - gap : goes === 'on' ? high / 2 : s.named ? high - (small * CAP) / 2 : (big * CAP) / 2;
		if (free) y += lies(y + foot - high - 9, y + foot + 9, v.H, 90);
		const left = goes === 'left' ? x - far - gap - wide : goes === 'right' ? x + far + gap : goes === 'up' ? x + gap : x - wide / 2 + aside;
		const base = y + foot;
		return { x, y, far, wide, left, right: left + wide, base, top: base - high, small, big, over, line };
	};
	type Place = ReturnType<typeof place>;
	/** how near to the frame's side a thing may be: seen from near, one that is half cut by it is out of the picture, too */
	const sides = (v: View, far: View) => (v.dw > far.dw * 1.05 ? 20 : 3);
	/** Whether the frame leaves it room: it does not, where it would cut the words, or where the thing itself is nearer to its
	 *  side than that. (`still`: it stood there until now. It goes a little later than it comes, so that none comes and goes
	 *  where the story is all but stopped.) */
	const fits = (p: Place, v: View, side: number, still = false) =>
		Math.min(p.left - EDGE, v.W - EDGE - p.right, p.top - 8, v.H - 8 - p.base, p.x - side, v.W - side - p.x, p.y - 3, v.H - 3 - p.y) > (still ? -6 : -0.5);
	/** whether its words lie in the part of the photograph that is theirs, clear of its sides */
	const inside = (p: Place, v: View, { within }: Label) => {
		if (!within) return true;
		const [from, to, down] = within[frame];
		return p.left - 4 > v.ox + from * v.dw && p.right + 4 < v.ox + to * v.dw && p.base < v.oy + down * v.dh;
	};
	/** whether something dark in the photograph lies behind its name or its figure */
	const dark = (p: Place, v: View) =>
		DARK[frame].some(([x0, x1, y0, y1]) => {
			const [[left, top], [right, foot]] = [px(v, [x0, y0]), px(v, [x1, y1])];
			// (a letter of Korean stands a little higher than a capital, by which the height of a line is reckoned)
			const over = (from: number, to: number) => foot > from - 3 && top < to + 1;
			return p.right > left && p.left < right && (over(p.top, p.base - p.over) || over(p.base - p.big * CAP, p.base));
		});
	/** How much of its words the frame leaves on their way out: they are gone before its side cuts them, however fast the
	 *  picture goes. (All of them where they stand: `fits` keeps those further in.) */
	const out = (p: Place, v: View) => clamp(Math.min(p.left / 6, (v.W - p.right) / 6, p.top / 2, (v.H - p.base) / 2));
	/** whether the words of two are clear of each other: side by side they are read as one line, unless they are well apart */
	const clear = (p: Place, o: Place, still = false) =>
		Math.max(p.left - o.right, o.left - p.right) >= (still ? 11 : 16) || Math.max(p.top - o.base, o.top - p.base) >= (still ? 2 : 5);
	/** Where each of them has its place `w` window heights into the story, as the photograph is seen now, and whether it is
	 *  there: the last to come has its place first, and one that would lie over it is not. `were`: those that stood until now. */
	const placed = (v: View, w: number, were?: boolean[], has: (it: Label) => boolean = () => true) => {
		const far = view ?? v;
		words ??= set(far);
		const side = sides(v, far);
		const at = words.map((s) => place(s, v));
		const yes = words.map(() => false);
		for (let i = words.length - 1; i >= 0; i--) {
			const { it } = words[i];
			if (w < it.when[0] || w >= it.when[1] || v.dw < (it.least ?? 0) || !has(it) || !fits(at[i], v, side, were?.[i])) continue;
			yes[i] = at.every((o, j) => !yes[j] || clear(at[i], o, were?.[i]));
		}
		return { at, yes };
	};

	/** `much`: how much of each is there, 0–1; `v`, as the photograph is seen now */
	const write = (v: View, much: (it: Label, i: number) => number) => {
		if (!view) return;
		words ??= set(view);
		const k = scaleOf(canvas, v);
		ctx.setTransform(k, 0, 0, k, 0, 0);
		ctx.textBaseline = 'alphabetic';
		for (const [i, s] of words.entries()) {
			const { it, lines } = s;
			const p = place(s, v);
			const a = much(it, i) * out(p, v);
			if (a < 0.004) continue;
			const [dot, reach, say] = [clamp(a * 4), ease(a, 0.1, 0.6), ease(a, 0.4, 1)];
			const has = INKS[it.sky === true ? 'sky' : it.round ? 'lamp' : 'dark'];
			const take = ({ ink, round, much: soft }: Ink, much: number) => {
				ctx.fillStyle = ctx.strokeStyle = `rgba(${ink}, ${(0.98 * much).toFixed(3)})`;
				ctx.shadowColor = `rgba(${round}, ${(soft * say).toFixed(3)})`;
			};
			ctx.shadowBlur = 9 * k;
			if (it.goes !== 'on') {
				// (up: along the words, to the top of the name)
				const [x1, y1] = it.goes === 'up' ? [p.x, p.top] : it.goes === 'over' ? [p.x, p.y - p.far] : [p.x + (it.goes === 'left' ? -1 : 1) * p.far, p.y];
				const [x2, y2] = [mix(p.x, x1, reach), mix(p.y, y1, reach)];
				/** the window's frame, and where the sky ends, if its dot may be out there */
				const [sill, roofs] = typeof it.sky === 'object' ? px(v, it.sky[frame]) : [0, -Infinity];
				const sky = p.y < roofs;
				const tip = sky ? INKS.sky : has;
				take(tip, dot);
				ctx.beginPath();
				ctx.arc(p.x, p.y, 2.5, 0, 7);
				ctx.fill();
				ctx.lineWidth = 1;
				take(tip, 0.8 * dot);
				ctx.beginPath();
				ctx.moveTo(p.x, p.y);
				if (sky) {
					const x = Math.max(x2, sill);
					ctx.lineTo(x, p.y);
					ctx.stroke();
					take(has, 0.8 * dot);
					ctx.beginPath();
					ctx.moveTo(x, p.y);
				}
				ctx.lineTo(x2, y2);
				ctx.stroke();
			}
			take(has, say);
			const right = it.goes === 'left';
			const middle = it.goes === 'on' || it.goes === 'over';
			ctx.textAlign = right ? 'right' : middle ? 'center' : 'left';
			const x = right ? p.right : middle ? p.left + p.wide / 2 : p.left;
			ctx.font = NAME(p.small);
			for (const [i, l] of lines.entries()) ctx.fillText(l, x, p.base - p.over - (lines.length - 1 - i) * p.line);
			ctx.font = FIGURE(p.big);
			ctx.fillText(it.figure, middle || right ? x : x - p.big * 0.04, p.base);
		}
		ctx.shadowColor = 'transparent';
		ctx.shadowBlur = 0;
		ctx.textAlign = 'left';
	};
	/** how much of each there is now, which of them stand, and when that was last asked, s */
	let said: number[] | undefined;
	let were: boolean[] | undefined;
	let saidAt = 0;
	/** (all at once, where it has not been drawn for a while; and none stays while all comes on again) */
	const say = (now: number, dt: number) => {
		if (!view) return;
		const last = now - saidAt < 0.3 ? said : undefined;
		const { at: places, yes } = placed(plain() ? view : nearer(view, nearAt(at)), plain() ? Math.min(at, STILL_AT) : at, last && were, (it) => !relit && (!it.awaits || plain() || !!light?.steams()));
		/** one comes when those that go have left its place */
		const waits = (i: number) => !!last && !last[i] && last.some((a, j) => a > 0.1 && !yes[j] && !clear(places[i], places[j], true));
		said = yes.map((there, i) => (last ? clamp(last[i] + (!there ? -dt / GOES : waits(i) ? 0 : dt / COMES)) : Number(there)));
		[were, saidAt] = [yes, now];
	};
	const saying = (_: Label, i: number) => ease(said?.[i] ?? 0, 0, 1);

	// ---- its pictures
	/** what is drawn goes, or has gone: the photograph stands, and the snow and the steam come up in it anew when there is the
	 *  room again */
	const bare = () => {
		mixed = false;
		if (!whole()) live.awake = 0;
	};
	const wipe = () => {
		mixed = false;
		ctx.setTransform(1, 0, 0, 1, 0, 0);
		ctx.globalAlpha = 1;
		ctx.clearRect(0, 0, canvas.width, canvas.height);
	};
	const plate = (v: View, a: number) => {
		const im = use.img();
		if (!im || a <= 0) return;
		const k = scaleOf(canvas, v);
		ctx.setTransform(k, 0, 0, k, 0, 0);
		ctx.globalAlpha = a;
		ctx.drawImage(im, v.ox, v.oy, v.dw, v.dh);
		ctx.globalAlpha = 1;
	};

	const keep = () => {
		if (kept || !stage?.currentSrc) return;
		kept = true;
		picture(stage.currentSrc, (im) => active() && LAST.set(canvas, { frame, im }), () => {});
	};
	/** a photograph that was kept, in the place of the stage's own */
	const stand = (v: View, it: typeof was, a: number) => {
		if (a <= 0 || !it) return;
		const to = viewOf(v.W, v.H, it.frame, fit(v.W, v.H, it.frame, focus.exergy[it.frame], inView.exergy?.[it.frame]));
		const k = scaleOf(canvas, v);
		ctx.setTransform(k, 0, 0, k, 0, 0);
		ctx.globalAlpha = a;
		ctx.drawImage(it.im, to.ox, to.oy, to.dw, to.dh);
		ctx.globalAlpha = 1;
	};
	/** how much of the other shape's photograph is still seen */
	const left = () => {
		if (!was || was.frame === frame) return 0;
		return clamp((FAIR + FADES - (performance.now() - since) / 1000) / FADES);
	};

	/** what was drawn last where its picture has to do: that is not laid over the photograph again while nothing changes */
	let drawn = '';
	/** the room itself is on the canvas */
	let mixed = false;
	const draw = () => {
		const v = view;
		if (!v || !active()) return;
		const here = photo();
		const all = whole();
		const bad = !calm && plain();
		const to = bad && since ? [at, relit, here, all, use.lost(), left(), said].join() : '';
		if (to && to === drawn) return;
		drawn = to;
		if (since && all && !calm && !bad) {
			const from = nearer(v, nearAt(at));
			const m = momentAt(at, frame, live);
			// (it has the whole of the canvas, or leaves that as it is)
			if (light?.draw(ctx, from, relit ? relighting(m, relit, live.awake) : m)) {
				mixed = true;
				if (here) keep();
				write(from, saying);
				return stand(v, was, left());
			}
		}
		// the browser took the drawing away: what was drawn last stands until it can go on, or its picture has come (or will not)
		if (mixed && !calm && !(bad && (all || use.lost()))) return;
		wipe();
		if (here) keep();
		if (!since) return stand(v, was, 1);
		if (!here && !all) stand(v, LAST.get(canvas), 1);
		if (calm) {
			// (what stands still is not drawn again by itself)
			if (!here && !all) stage?.addEventListener('load', draw, { once: true });
			if (!all) return;
			plate(v, 1);
			const { yes } = placed(v, STILL_AT);
			return write(v, (_, i) => Number(yes[i]));
		}
		if (bad && all) {
			// (its picture has everything on: the story is told so far, and stands there)
			plate(v, ease(at, 0.16, 0.42) * (1 - relit));
			write(v, saying);
		}
		stand(v, was, left());
	};
	/** the room cannot be mixed here: its picture has to do */
	const plain = () => asked && (!light || light.lost());
	/** what the story is told with is in: the room itself, or its picture where that has to do */
	const whole = () => (calm || plain() ? !!use.img() : !!light?.ready());
	const shown = stagePhoto(canvas, frame, STEM, active, () => photo() && calm && draw());
	/** the stage shows its photograph (not, while it fetches another file of it) */
	const photo = () => {
		const here = shown();
		if (here || whole()) since ||= performance.now();
		return here;
	};
	const use = makePlate(frame, STEM, 'still', active, () => calm && draw());
	/** its picture is asked for once for a box: one that is not to be had, in the next again */
	let sought: View | undefined;
	const seek = (v: View) => {
		if (v === sought) return;
		sought = v;
		use.want(v, scaleOf(canvas, v));
	};
	const begin = (v: View) => {
		const taken = !!light?.gone();
		if (!asked || (taken && again > 0)) {
			if (taken) {
				again--;
				modest ||= !light?.ready() || !again;
			}
			asked = true;
			if (!mixed) live.awake = 0;
			light?.drop();
			const rest: Live = { awake: 0, air: 0, fan: 0, turns: 0 };
			light = makeRoom(frame, STEM, [0, STILL_AT, GONE.from + 0.1].map((w) => momentAt(w, frame, rest)), modest);
		}
		light?.want(v, scaleOf(canvas, v));
	};

	// words set before their faces have come in are set again in them (where they do not come, they stand as they are)
	if (typeof document !== 'undefined')
		for (const f of [NAME(15), FIGURE(24), FIGURE(30)])
			document.fonts?.load(f, `0123456789%${LABELS.map((l) => l.says.en + l.says.ko).join('')}`).then(
				() => {
					if (!active()) return;
					words = undefined;
					drawn = '';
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
			words = were = undefined;
			drawn = '';
			idle = false;
		},
		resize(v) {
			view = v;
			drawn = '';
			// (a canvas of another size is an empty one)
			bare();
			words = set(v);
			were = undefined;
			// (the highest of its words, seen from far)
			room = Math.max(0, Math.min(Infinity, ...words.map((s) => place(s, v)).filter((p) => p.top > 8).map((p) => p.top - 3)));
			if (calm || plain()) seek(v);
			else if (asked) begin(v);
			draw();
		},
		pace: PACE,
		get waits() {
			return !since || !whole();
		},
		frame(now, dt, tell) {
			const v = view;
			calm = false;
			if (!v) return;
			begin(v);
			const bad = plain();
			if (bad) seek(v);
			const here = photo();
			const all = since > 0 && whole();
			const goes = () => {
				if (!since) return;
				live = {
					awake: all ? Math.min(1, live.awake + dt / 1.2) : live.awake,
					air: (live.air + dt) % 3600,
					...turning(live, at > PUMP + 0.12 && !relit, dt)
				};
			};
			if (tell !== undefined) {
				idle = false;
				[at, relit] = [tell * LONG, 0];
				goes();
				say(now, dt);
				return draw();
			}
			if (eye.step(dt) !== 'on') {
				[at, relit, clock] = [0, 0, 0];
				said = undefined;
				// (it begins again, and the photograph is its beginning: nobody finds it where it was left)
				if (!all) bare();
				if (!idle) draw();
				idle = all && (here || !bad) && !left();
				return;
			}
			idle = false;
			if (since) {
				// (where its pictures are not in, or have been taken from it, it waits: near its beginning, or where it is)
				clock = all ? (clock + dt) % round : Math.max(clock, Math.min(WAITS * PACE, clock + dt));
				[at, relit] = [Math.min(LONG, clock / PACE), ease(clock - LONG * PACE - STANDS, 0, RELIGHTS)];
			}
			goes();
			say(now, dt);
			draw();
		},
		still() {
			calm = true;
			idle = false;
			// (it is made again if there is to be motion after all)
			light?.drop();
			light = undefined;
			asked = false;
			if (view) seek(view);
			draw();
		},
		dispose() {
			leaveAI(canvas, me);
			light?.drop();
			light = undefined;
		}
	};
};

/** for the picture of the still moment, which is made of the room as it is drawn here (notes); or of another */
export const stillMoment = (frame: FrameId, w = STILL_AT) => momentAt(w, frame, { awake: 1, air: w, fan: 0, turns: 0 });
