// The landing's AI scene as a building and its digital twin (`?ai=t2` and `?ai=t3`, scenes.ts `trialPhoto`): the long
// limestone building of `?ai=t` at the far edge of its still pool, whose reflection is the twin. In `t2` the twin shows its
// rooms lit, as here; in `t3` it shows how warm they are (below, and ai-twin-heat.ts).
//
// Nothing is drawn over the photograph but the photograph itself with its rooms lit (`ai-twin-2-*`, MEDIA.md): the
// building's windows, and the same windows as the ripples show them; and two readings, the forecast under the twin's
// roof and what was measured over the building's, as far from the water line as each other. A reading's name ends in where
// the rooms are that it is for, and that changes with the figure.
//
// A day needs so many of the rooms, and which ones they are makes a difference to the heating: a room among rooms that are
// left cold loses heat to them. The twin goes first:
//
// 1. try: the rooms scattered over the building, then whole floors of it, in a pale light, each with the heating it would
//    take, and each let go again;
// 2. keep: one end of the building takes the least. Its light turns warm, floor after floor up to the water line;
// 3. follow: and on from there, at the same pace, in the same rooms of the building above, whose reading counts up as they
//    come on and ends close to the forecast; the water has their reflection now, a little dimmer than they are. Then both
//    let it go, and the twin tries for another day, with fewer people.
//
// Where the story goes with the reader's scroll (`Painter.frame`'s `tell`), it is the first of its days, told once: each room
// has its place in it and is lit or not by whether the reader has come past that, so that wherever the scroll stands there is
// a whole picture; only the switching goes by time. It ends with the building and the water lit and both readings up.
//
// `t3` has the same building, plans, figures and length of story, and says where the people are rather than where the rooms.
// What the twin shows is not to be seen on the building itself: the heat of its rooms, one plan's going over into the next's
// along the front. With the people spread out the rooms they leave are lukewarm from the ones they are in, over the whole of
// it; at one end the rest is cold, and the photograph's own colour. No light of the twin's is to turn warm, so the building
// follows as soon as the last plan has been read: a lit window there is a room with people in it. The heat stays as it is.
//
// The water moves a little all the while: its part of the photograph is drawn again in thin rows, each a hair to the
// side and up or down, more toward the viewer; the rooms' light moves with it. The facade is square to the camera, so
// a room is a rectangle of the picture and its reflection is that rectangle mirrored about the water line (`A`), a
// little shortened (`K`), as measured (px of the photographs as the stage shows them).
import type { Lang, Text } from '#lib/site/topics.js';
import type { FrameId, MakePainter, View } from '../scenes.js';
import { claimAI, leaveAI, ownsAI } from './ai-owner.js';
import { makePlate, scaleOf, stagePhoto } from './ai-plate.js';
import { EDGE, FIGURE, INK, LOW, NAME, roomFor, sizesIn, tallOf, under } from './ai-reading.js';
import { makeHeat, type Heat } from './ai-twin-heat.js';
import { clamp, ease } from './depth-cam.js';
import { storyOf, watch } from './sight.js';

/** a room: its floor (0 the ground … 3 the roof's) and its window, photograph px (x0, y0, x1, y1) */
type Room = readonly [number, number, number, number, number];
type Geo = {
	w: number;
	h: number;
	/** the water line at the building's foot */
	A: number;
	/** the roof's edge against the sky: from so far across the photograph on, how high it stands (its highest there) */
	roof: readonly (readonly [number, number])[];
	/** how far past its own place the ripples carry a window's reflection, px */
	px: number;
	py: number;
	rooms: readonly Room[];
};
/** the reflection's shortening */
const K = 0.985;

const GEO: Record<FrameId, Geo> = {
	L: {
		w: 2336,
		h: 1752,
		A: 1033.2,
		roof: [[0, 587], [174, 515], [603, 488], [728, 479], [1180, 512]],
		px: 9,
		py: 10,
		rooms: [
			[3, 230, 566, 375, 593], [3, 427, 566, 477, 593], [3, 533, 566, 585, 593], [3, 709, 557, 733, 639], [3, 795, 538, 847, 632], [3, 913, 538, 964, 632],
			[3, 1035, 561, 1148, 594], [3, 1215, 564, 1265, 593], [3, 1352, 564, 1403, 593], [3, 1463, 564, 1512, 593], [3, 1577, 564, 1665, 593], [3, 2009, 564, 2152, 593],
			[2, 237, 660, 287, 754], [2, 355, 660, 406, 754], [2, 473, 660, 524, 754], [2, 112, 677, 169, 719], [2, 621, 673, 654, 741], [2, 710, 673, 733, 741],
			[2, 795, 660, 847, 753], [2, 913, 660, 964, 753], [2, 1036, 676, 1149, 719], [2, 1185, 676, 1298, 719], [2, 1369, 659, 1420, 752], [2, 1485, 659, 1537, 752],
			[2, 1809, 659, 1859, 752], [2, 1927, 659, 1978, 752], [2, 2045, 659, 2096, 752], [2, 1601, 673, 1624, 743], [2, 1679, 673, 1712, 743], [2, 2164, 677, 2219, 719],
			[1, 237, 784, 287, 878], [1, 355, 784, 406, 878], [1, 473, 784, 524, 878], [1, 112, 795, 169, 844], [1, 621, 793, 654, 861], [1, 710, 793, 733, 861],
			[1, 795, 784, 847, 877], [1, 913, 784, 964, 877], [1, 1036, 793, 1149, 844], [1, 1185, 793, 1298, 844], [1, 1369, 783, 1420, 876], [1, 1485, 783, 1537, 876],
			[1, 1809, 783, 1859, 876], [1, 1927, 783, 1978, 876], [1, 2045, 783, 2096, 876], [1, 1601, 793, 1624, 863], [1, 1679, 793, 1712, 863], [1, 2164, 795, 2219, 844],
			[0, 237, 909, 287, 989], [0, 355, 909, 406, 989], [0, 112, 914, 169, 988], [0, 621, 912, 654, 983], [0, 710, 912, 733, 983], [0, 795, 909, 847, 989],
			[0, 913, 909, 964, 989], [0, 1036, 913, 1149, 988], [0, 1185, 913, 1298, 988], [0, 1369, 907, 1420, 987], [0, 1485, 907, 1537, 987], [0, 1927, 907, 1978, 987],
			[0, 2045, 907, 2096, 987], [0, 1601, 912, 1624, 984], [0, 1679, 912, 1712, 984], [0, 2164, 914, 2219, 988], [0, 497, 910, 547, 1017], [0, 1787, 908, 1835, 1017]
		]
	},
	V: {
		w: 1817,
		h: 2272,
		A: 1328.8,
		roof: [[0, 648], [184, 616], [347, 604], [928, 646]],
		px: 11,
		py: 12,
		rooms: [
			[3, 0, 716, 24, 749], [3, 96, 716, 161, 749], [3, 324, 703, 354, 809], [3, 433, 678, 498, 800], [3, 584, 678, 649, 800], [3, 742, 707, 890, 751],
			[3, 974, 715, 1039, 749], [3, 1150, 715, 1215, 749], [3, 1292, 715, 1356, 749], [3, 1439, 715, 1553, 749], [2, 20, 838, 85, 960], [2, 433, 838, 498, 960],
			[2, 584, 838, 649, 960], [2, 1173, 838, 1238, 960], [2, 1323, 838, 1388, 960], [2, 1740, 838, 1803, 960], [2, 211, 855, 251, 944], [2, 324, 855, 354, 944],
			[2, 1472, 855, 1501, 944], [2, 1573, 855, 1614, 944], [2, 740, 862, 889, 915], [2, 933, 862, 1082, 915], [1, 20, 1000, 85, 1120], [1, 433, 1000, 498, 1120],
			[1, 584, 1000, 649, 1120], [1, 1173, 1000, 1238, 1120], [1, 1323, 1000, 1388, 1120], [1, 1740, 1000, 1803, 1120], [1, 211, 1012, 251, 1102], [1, 324, 1012, 354, 1102],
			[1, 1472, 1012, 1501, 1102], [1, 1573, 1012, 1614, 1102], [1, 740, 1014, 889, 1078], [1, 933, 1014, 1082, 1078], [0, 433, 1160, 498, 1265], [0, 584, 1160, 649, 1265],
			[0, 1173, 1160, 1238, 1265], [0, 1323, 1160, 1388, 1265], [0, 211, 1168, 251, 1262], [0, 324, 1168, 354, 1262], [0, 1472, 1168, 1501, 1262], [0, 1573, 1168, 1614, 1262],
			[0, 740, 1168, 889, 1267], [0, 933, 1168, 1082, 1267], [0, 48, 1166, 114, 1305], [0, 1710, 1166, 1774, 1305]
		]
	}
};

/** a plan: the order in which it takes the rooms, by floor, by how far across the front (0–1), and by a room's own number */
type Plan = (r: { f: number; x: number; own: number }) => number;
/** over the whole building, evenly */
const SCATTERED: Plan = (r) => r.own;
const FLOOR_BY_FLOOR: Plan = (r) => r.f + r.x / 10;
/** from one end on: a column of windows after another, each from the ground up */
const COLUMNS = 40;
const FROM_LEFT: Plan = (r) => Math.round(r.x * COLUMNS) * 10 + r.f;
const FROM_RIGHT: Plan = (r) => -Math.round(r.x * COLUMNS) * 10 + r.f;
/** where a plan has its rooms: what the readings call it goes by this */
type Where = 'spread' | 'two' | 'one' | 'end';
type Day = {
	/** it needs as many rooms as there are on so many floors from the ground: every plan lights that many windows */
	floors: number;
	/** the plans tried, the heating each takes and where its rooms are, the last of them kept */
	plans: readonly (readonly [Plan, number, Where])[];
	/** what was measured */
	read: number;
};
/** The days the twin goes through. The heating is the heat given to the rooms over the day, kWh, by the steady heat balance
 *  of sixteen zones, four floors by four bays (notes/e3-strata-v2.md): half the rooms on a day of 0 °C, a quarter on one of
 *  2 °C. Every plan has rooms on the ground floor: a low box leaves out what lies farther from the water. */
const DAYS: readonly Day[] = [
	{ floors: 2, plans: [[SCATTERED, 263, 'spread'], [FLOOR_BY_FLOOR, 205, 'two'], [FROM_LEFT, 188, 'end']], read: 193 },
	{ floors: 1, plans: [[SCATTERED, 186, 'spread'], [FLOOR_BY_FLOOR, 155, 'one'], [FROM_RIGHT, 128, 'end']], read: 125 }
];
/** the most figures a reading has */
const PLACES = `${Math.max(...DAYS.flatMap(({ plans, read }) => [read, ...plans.map(([, kWh]) => kWh)]))}`.length;

/** one day, s, and its steps */
const CYCLE = 12.4;
/** the plans come on, one as the last goes out; the last of them stays */
const COMES = [0.2, 1.65, 3.1] as const;
/** the light turns warm in the twin from the floor farthest from the water, and goes on up the building, a floor every RISE */
const TURN = 4.3;
const RISE = 0.36;
const FLOORS = 4;
const FOLLOW = TURN + FLOORS * RISE;
/** both let it go */
const OUT = 11.4;
/** how long a plan takes to cross the front, and a room to light, to turn warm and to go out: a plan let go, and the day's end */
const SWEEP = 0.4;
const LIGHT = 0.35;
const WARM = 0.5;
const GO = 0.22;
const FADE = 0.6;
/** a room of the building is over-bright as the light reaches it, and settles */
const CREST = 0.42;
/** no two rooms are alike: how much later than its floor one may be, s, and how much less bright */
const LATE = 0.2;
const DIMMER = 0.2;
/** how much of the twin's light goes as the room itself comes on: from there it is that room's reflection, dimmer than it */
const HANDED = 0.24;
/** `t3`: s a plan's heat takes to come over the front, and to go at the day's end; and when the building follows */
const PASS = 1.05;
const COOL = 0.9;
const FOLLOW_HEAT = 4.9;
/** the still (reduced motion): the plan kept and warm in the twin, the building with it, and both readings */
const STILL_T = 9.2;

// ---- by the scroll, in shares of the story -------------------------------------------------------------------------------
/** a plan takes the place of the one before it along the front, from the left end to the right: a room is in the one or in
 *  the other, never in both */
const SWEEPS = [[0.02, 0.11], [0.18, 0.27], [0.34, 0.43]] as const;
/** the light turns warm from the floor farthest from the water, and goes on up the building, so much to a floor; a room is
 *  later than its floor by no more than this share of that */
const TURNS = 0.49;
const CLIMB = 0.042;
const SPREAD = 0.8;
/** `t3`: the same way, the heat going over into the next plan's; and the building's ground floor, and so much to a floor */
const PASSES = [[0.01, 0.1], [0.18, 0.28], [0.34, 0.44]] as const;
const FOLLOWS_HEAT = 0.54;
const CLIMB_HEAT = 0.055;
/** s the heat is behind the scroll, so that a turn of the wheel is not a jump of it */
const BEHIND = 0.09;
/** s a room takes to light, to turn warm and to go out, however far the scroll has gone */
const SWITCH = { on: 0.12, warm: 0.15, off: 0.1 } as const;
/** a room of the building is over-bright so long after it has begun to light, and for so long about that, s */
const PEAK = [0.09, 0.06] as const;
/** s a reading takes to come and go, and a figure to come to the next plan's */
const TELLS = 0.14;
/** s the unit of what is measured takes to draw up to a narrower figure, so that it does not shake with every one counted */
const DRAWS_UP = 0.05;
/** not asked for a frame for longer than this, s, the picture stands at once where the story is */
const STALE = 1;

// ---- readings ----------------------------------------------------------------------------------------------------------
/** what a reading is of, in full, and for a box that has no room for that; and the plan it is for, which comes after it */
type Name = { readonly forecast: Text; readonly measured: Text; readonly plan: Readonly<Record<Where, Text>> };
const LONG = { forecast: { en: 'Heating forecast', ko: '난방 예측' }, measured: { en: 'Heating measured', ko: '난방 실측' } };
const BRIEF = { forecast: { en: 'Forecast', ko: '예측' }, measured: { en: 'Measured', ko: '실측' } };
/** by the rooms (`t2`) */
const ROOMS: Name['plan'] = { spread: { en: 'rooms scattered', ko: '흩어진 방' }, two: { en: 'two floors', ko: '두 층' }, one: { en: 'one floor', ko: '한 층' }, end: { en: 'one end', ko: '한쪽 끝' } };
/** by the people in them (`t3`) */
const PEOPLE: Name['plan'] = {
	spread: { en: 'people spread out', ko: '사람이 흩어질 때' },
	two: { en: 'people on two floors', ko: '두 층에 모일 때' },
	one: { en: 'people on one floor', ko: '한 층에 모일 때' },
	end: { en: 'people at one end', ko: '한쪽 끝에 모일 때' }
};
const PLACES_OF_THEM: Name['plan'] = { spread: { en: 'spread out', ko: '흩어질 때' }, two: { en: 'on two floors', ko: '두 층일 때' }, one: { en: 'on one floor', ko: '한 층일 때' }, end: { en: 'at one end', ko: '한쪽 끝일 때' } };
const NAMES = {
	t2: [{ ...LONG, plan: ROOMS }, { ...BRIEF, plan: ROOMS }],
	t3: [{ ...LONG, plan: PEOPLE }, { ...BRIEF, plan: PLACES_OF_THEM }]
} as const satisfies Record<string, readonly [Name, Name]>;
const PLANS = [...new Set(DAYS.flatMap(({ plans }) => plans.map(([, , where]) => where)))];
/** the plans that are kept, and followed */
const KEPT = [...new Set(DAYS.map(({ plans }) => plans[plans.length - 1][2]))];
const UNIT = 'kWh';
/** the water is as grey as the letters allow: a little light on it, about them */
const LIFT = 'rgba(226, 232, 235, 0.6)';
/** how long a figure takes to go from one plan's to the next, and a reading to come and go, s */
const COUNT = 0.45;
const SAYS = 0.35;
/** px a reading keeps, where it can, from the frame's foot (closer up to the reflection for it) */
const FOOT = 11;

const frac = (x: number) => x - Math.floor(x);

export const makeAITwin2: MakePainter = ({ front: ctx, back, frame, lang: first, trial }) => {
	const g = GEO[frame];
	const warms = trial === 't3';
	const [FULL, SHORT]: readonly [Name, Name] = NAMES[warms ? 't3' : 't2'];
	const me = claimAI(ctx.canvas);
	const active = () => ownsAI(ctx.canvas, me);
	let lang: Lang = first;
	let view: View | undefined;
	/** the loop goes on where it was: on a turned screen, and on the page its link leads to */
	const story = storyOf<{ clock: number; air: number; told?: number }>(ctx.canvas, 'the digital twin');
	let clock = story.from?.clock ?? 0;
	/** what the water goes by where the story goes with the scroll, s; how far that is told, and when it was last asked for */
	let air = story.from?.air ?? 0;
	let told = story.from?.told;
	let asked = -Infinity;
	const keep = () => story.keep({ clock, air, told });
	const eye = watch(ctx.canvas);
	/** the water's stir: none in the still, let in over a second when it moves */
	let stir = 0;
	const again = () => draw(stir);
	const lit = makePlate(frame, 'ai-twin-2', 'lit', active, again);
	/** the rooms in the light of a plan tried: `t3` has none of that */
	const pale = warms ? undefined : makePlate(frame, 'ai-twin-2', 'try', active, again);
	const photo = makePlate(frame, 'ai-twin', 'fg', active, again);
	const shown = stagePhoto(ctx.canvas, frame, 'ai-twin', active, again);
	/** the pool with its light, before the ripples move it */
	const pond = typeof document === 'undefined' ? null : document.createElement('canvas');

	// (a room's own numbers go by the golden ratio along its floor: whatever share of them is asked for lies scattered over
	// it, and evenly)
	const along = [0, 0, 0, 0];
	const rooms = g.rooms.map(([f, x0, y0, x1, y1]) => {
		const own = frac(along[f]++ * 0.618034 + f * 0.37);
		return {
			f,
			x: (x0 + x1) / 2 / g.w,
			own,
			late: LATE * frac(own * 7.13),
			bright: 1 - DIMMER * frac(own * 11.7),
			up: [x0, y0, x1, y1] as const,
			down: [Math.max(0, x0 - g.px), Math.max(g.A + 2, g.A + K * (g.A - y1) - g.py), Math.min(g.w, x1 + g.px), Math.min(g.h, g.A + K * (g.A - y0) + g.py)] as const
		};
	});
	type R = (typeof rooms)[number];
	/** the rooms each plan of each day lights */
	const lights = DAYS.map(({ floors, plans }) => {
		const many = rooms.filter((r) => r.f < floors).length;
		return plans.map(([order]) => new Set<R>([...rooms].sort((a, b) => order(a) - order(b)).slice(0, many)));
	});

	/** what the pool was last painted from */
	let pooled = '';
	/** (it is painted anew where the browser took what it was painted on) */
	const emptied = () => (pooled = '');
	const heat = warms ? makeHeat(frame, g, K, rooms, lights, emptied) : undefined;
	if (heat) pond?.addEventListener('contextrestored', emptied);
	/** the pictures there is nothing to show without */
	const ready = () => !!lit.img() && (heat ? !!photo.img() : !!pale?.img()) && shown();

	/** a part of a plate (photograph px) at its own place in the box */
	const part = (c: CanvasRenderingContext2D, im: HTMLImageElement, r: readonly [number, number, number, number], a: number) => {
		if (a < 0.004 || r[3] <= r[1]) return;
		const v = view!;
		const kx = im.naturalWidth / g.w;
		const ky = im.naturalHeight / g.h;
		c.globalAlpha = clamp(a);
		c.drawImage(im, r[0] * kx, r[1] * ky, (r[2] - r[0]) * kx, (r[3] - r[1]) * ky, v.ox + (r[0] / g.w) * v.dw, v.oy + (r[1] / g.h) * v.dh, ((r[2] - r[0]) / g.w) * v.dw, ((r[3] - r[1]) / g.h) * v.dh);
		c.globalAlpha = 1;
	};

	/** a room's light: on at `t0`, off at `t1`, all at once but for a breath */
	const span = (r: R, t: number, t0: number, t1: number) => r.bright * ease((t - t0) / LIGHT) * (1 - ease((t - t1 - 0.12 * r.x) / (t1 === OUT ? FADE : GO)));

	/** a reading: its value, how far from the value's beginning its unit stands, how plain it is (0–1), and where the plan its
	 *  name says has its rooms, with how plain that is in it */
	type Reading = readonly [number, number, number, Where, number];
	/** what there is to see at a moment, whatever the story goes by */
	type Moment = {
		/** a room's light in the water: how much of it, how warm it is, and how far the room itself has come on */
		twin(r: R): readonly [number, number, number];
		/** the heat of its rooms there, where that is what it shows */
		readonly heat: Heat;
		/** the building's rooms that take part, and one's light: how much, and how far it is at its brightest */
		rooms: Iterable<R>;
		own(r: R): readonly [number, number];
		/** the forecast and what is measured; `width`, a whole number's in the readings' face */
		readings(width: (n: number) => number): readonly [Reading, Reading];
		/** what the water moves by, s */
		readonly air: number;
	};
	/** the widest number of so many figures */
	const widest = (places: number, width: (n: number) => number) => places * Math.max(...[0, 2, 3, 4, 5, 6, 7, 8, 9].map(width));

	/** the loop at its clock */
	const byTime = (): Moment => {
		const n = Math.floor(clock / CYCLE);
		const t = clock - n * CYCLE;
		const { plans, read } = DAYS[n % DAYS.length];
		const sets = lights[n % DAYS.length];
		const last = sets[sets.length - 1];
		const follow = heat ? FOLLOW_HEAT : FOLLOW;
		return {
			air: clock,
			rooms: last,
			heat: [n % DAYS.length, COMES.map((at) => clamp((t - at) / PASS)), 1 - ease((t - OUT) / COOL)],
			twin(r) {
				let a = 0;
				sets.forEach((plan, i) => {
					// each plan crosses the front as it comes on
					if (plan.has(r)) a = Math.max(a, span(r, t, COMES[i] + SWEEP * r.x, COMES[i + 1] ?? OUT));
				});
				const warm = last.has(r) ? ease((t - TURN - (FLOORS - 1 - r.f) * RISE - r.late) / WARM) : 0;
				return [a, warm, ease((t - follow - r.f * RISE - r.late) / LIGHT)];
			},
			own(r) {
				const on = follow + r.f * RISE + r.late;
				const u = (t - on - LIGHT) / 0.26;
				return [span(r, t, on, OUT), Math.exp(-u * u) * ease((t - on) / LIGHT)];
			},
			readings(width) {
				const gone = 1 - ease((t - OUT) / FADE);
				// the forecast goes from one plan's to the next as they come on, and the unit with it
				const along = (of: (kWh: number) => number) => plans.reduce((v, [, kWh], i) => (i ? v + (of(kWh) - v) * ease((t - COMES[i]) / COUNT) : of(kWh)), 0);
				// what is measured counts up as the building's floors come on; its unit keeps clear of the widest figure on the way
				// there, and draws up to the one it comes to rest at
				const counted = (t - follow) / (FLOORS * RISE + LIGHT);
				const most = widest(`${read}`.length, width);
				// the name goes from one plan's to the next while the figure does: the one is gone before the other comes
				const next = plans.findIndex((_, i) => i > 0 && t > COMES[i] && t < COMES[i] + COUNT);
				const way = next < 0 ? 1 : 2 * ease((t - COMES[next]) / COUNT) - 1;
				const plan = next < 0 ? plans.filter((_, i) => t >= COMES[i]).length - 1 : way < 0 ? next - 1 : next;
				return [
					[along((n) => n), along(width), ease((t - COMES[0]) / SAYS) * gone, plans[Math.max(0, plan)][2], Math.abs(way)],
					[read * ease(counted), most + (width(read) - most) * ease((counted - 0.86) / 0.34), ease((t - follow) / SAYS) * gone, plans[plans.length - 1][2], 1]
				];
			}
		};
	};

	// --- by the scroll ----------------------------------------------------------------------------------------------------

	const [{ plans, read }] = DAYS;
	const [sets] = lights;
	const kept = sets[sets.length - 1];
	const sweeps = heat ? PASSES : SWEEPS;
	/** each room's places in the story, and how far its lights have come (0–1, evenly in time): in a plan, warm, and on in the
	 *  building; and since when it has been on there, s */
	const [begins, climb] = heat ? [FOLLOWS_HEAT, CLIMB_HEAT] : [TURNS + FLOORS * CLIMB, CLIMB];
	type Lamp = { readonly comes: readonly number[]; readonly turns: number; readonly follows: number; lit: number; warm: number; on: number; since: number };
	const lamps = new Map(
		rooms.map((r): [R, Lamp] => {
			const late = SPREAD * frac(r.own * 7.13);
			const comes = sweeps.map(([a, b]) => a + (b - a) * r.x);
			return [r, { comes, turns: TURNS + (FLOORS - 1 - r.f + late) * CLIMB, follows: begins + (r.f + late) * climb, lit: 0, warm: 0, on: 0, since: 0 }];
		})
	);
	/** the building begins to follow */
	const follows = Math.min(...[...kept].map((r) => lamps.get(r)!.follows));
	/** the readings: the plan whose forecast stands, the value it comes from and how far it has come; how plain each is; and
	 *  where the unit of what is measured stands, and how much of its way to the figure it goes at the next drawing; and the
	 *  plan the forecast's name says, which goes before that of the figure comes, with how plain it is */
	const says = { plan: 0, from: plans[0][1], way: 1, forecast: 0, measured: 0, unit: 0, go: 1, named: 0, plain: 1 };
	const forecast = (of: (kWh: number) => number) => of(says.from) + (of(plans[says.plan][1]) - of(says.from)) * ease(says.way);
	/** where in the story the heat is, close behind the scroll */
	let heated = 0;
	/** the lights and the readings go on toward where the story stands, for `dt` s; for good, if that has no end */
	const settle = (tell: number, dt: number) => {
		// (there, once there is no more to see of the way)
		heated += (tell - heated) * (1 - Math.exp(-dt / BEHIND));
		if (Math.abs(tell - heated) < 2e-4) heated = tell;
		const toward = (x: number, on: boolean, up: number, down: number) => (on ? Math.min(1, x + dt / up) : Math.max(0, x - dt / down));
		for (const [r, l] of lamps) {
			const plan = l.comes.filter((x) => tell > x).length - 1;
			l.lit = toward(l.lit, plan >= 0 && sets[plan].has(r), SWITCH.on, SWITCH.off);
			if (!kept.has(r)) continue;
			l.warm = toward(l.warm, tell > l.turns, SWITCH.warm, SWITCH.warm);
			const on = tell > l.follows;
			l.since = on ? l.since + dt : 0;
			l.on = toward(l.on, on, SWITCH.on, SWITCH.off);
		}
		// a plan's forecast stands from when it has half the front
		const half = sweeps.filter(([a, b]) => tell > (a + b) / 2).length;
		const plan = Math.max(0, half - 1);
		if (plan !== says.plan) {
			says.from = Math.round(forecast((n) => n));
			says.plan = plan;
			says.way = 0;
		}
		says.way = Math.min(1, says.way + dt / TELLS);
		if (says.named !== plan) {
			const gone = Math.min(dt, (says.plain * TELLS) / 2);
			says.plain = Math.max(0, says.plain - (2 * gone) / TELLS);
			if (says.plain < 1e-6) {
				says.named = plan;
				says.plain = Math.min(1, (2 * (dt - gone)) / TELLS);
			}
		} else says.plain = Math.min(1, says.plain + (2 * dt) / TELLS);
		says.go = 1 - (1 - says.go) * Math.exp(-dt / DRAWS_UP);
		says.forecast = toward(says.forecast, half > 0, TELLS, TELLS);
		says.measured = toward(says.measured, tell > follows, TELLS, TELLS);
	};
	const byScroll: Moment = {
		get air() {
			return air;
		},
		rooms: kept,
		get heat(): Heat {
			return [0, PASSES.map(([a, b]) => clamp((heated - a) / (b - a))), 1];
		},
		twin(r) {
			const l = lamps.get(r)!;
			return [r.bright * ease(l.lit), ease(l.warm), ease(l.on)];
		},
		own(r) {
			const l = lamps.get(r)!;
			const u = (l.since - PEAK[0]) / PEAK[1];
			return [r.bright * ease(l.on), l.since > 0 ? Math.exp(-u * u) * ease(l.on) : 0];
		},
		readings(width) {
			// what is measured is as much of the day's as there are rooms on
			let share = 0;
			for (const r of kept) share += ease(lamps.get(r)!.on) / kept.size;
			const value = Math.round(read * share);
			says.unit = Math.max(width(value), says.unit + (width(value) - says.unit) * says.go);
			says.go = 0;
			return [
				[forecast((n) => n), forecast(width), ease(says.forecast), plans[says.named][2], ease(says.plain)],
				[value, says.unit, ease(says.measured), plans[plans.length - 1][2], 1]
			];
		}
	};

	// ----------------------------------------------------------------------------------------------------------------------

	/** the twin's light at a moment */
	const twin = (c: CanvasRenderingContext2D, now: Moment, warmth: HTMLImageElement, cool: HTMLImageElement) => {
		for (const r of rooms) {
			const [a, warm, on] = now.twin(r);
			// pale under, warm over it as it is kept
			part(c, cool, r.down, a * (1 - warm * warm));
			part(c, warmth, r.down, a * warm * (1 - HANDED * on));
		}
	};

	/** the pool's rows as the ripples carry them */
	const water = (still: HTMLCanvasElement, y0: number, amp: number, clock: number) => {
		const v = view!;
		const d = scaleOf(ctx.canvas, v);
		const step = 2;
		const deep = Math.max(1, v.oy + v.dh - y0);
		const k = v.dw / 1100;
		// at rest first, for the hair's width a row leaves open at the box's side
		ctx.drawImage(still, 0, 0, still.width, still.height, 0, y0, v.W, v.H - y0);
		for (let y = 0; y < v.H - y0; y += step) {
			const z = y / deep;
			// longer and slower toward the viewer; nothing at the water line itself
			const p = 26 * Math.log(1 + z * 9);
			const a = amp * k * ease(y / 26) * (0.35 + 2.1 * z);
			const dx = a * (0.62 * Math.sin(p - clock * 1.25) + 0.38 * Math.sin(p * 2.3 + clock * 0.9 + 1.7));
			const dy = a * 0.75 * Math.sin(p * 1.37 + clock * 1.05 + 0.6);
			const sy = clamp(y + dy, 0, v.H - y0 - step);
			ctx.drawImage(still, 0, sy * d, still.width, step * d, dx, y0 + y, v.W, step);
		}
	};

	// --- the readings -----------------------------------------------------------------------------------------------------

	/** what they are called and where they stand in this box, and how large; nowhere, if it has no room for the one over the roof
	 *  and the other as far under its reflection. `after`: in a low box a reading is one line, its value so far on from its
	 *  name's beginning, and the plan comes last, so that the value stays where it is. `bare`: there is no room for the plan */
	type Words = { of: Name; bare: boolean; x: number; up: number; down: number; name: number; figure: number; after: number };
	let words: Words | undefined;
	let room = Infinity;
	/** the roof's highest edge between two places across the photograph */
	const over = (a: number, b: number) => Math.min(...g.roof.filter(([from], i) => from < b && (g.roof[i + 1]?.[0] ?? Infinity) > a).map(([, y]) => y));
	const place = (v: View): Words | undefined => {
		const { name, figure, x, gap: most } = sizesIn(v.W);
		const X = (px: number) => ((px - v.ox) / v.dw) * g.w;
		const Y = (y: number) => v.oy + (y / g.h) * v.dh;
		/** a value under its name, or on one line with it */
		const set = (of: Name, bare: boolean, figure: number, line: boolean): Words | undefined => {
			// how wide the readings are, whatever they come to: they stand clear of the roof all along it
			ctx.save();
			ctx.font = NAME(name);
			const all = (what: Text, whose: Where[]) => (bare ? [what[lang]] : whose.map((where) => `${what[lang]}, ${of.plan[where][lang]}`));
			const widthOf = (what: string[]) => Math.max(...what.map((one) => ctx.measureText(one).width));
			const names = widthOf(line ? [of.forecast[lang], of.measured[lang]] : [...all(of.forecast, PLANS), ...all(of.measured, KEPT)]);
			const unit = widthOf(line && !bare ? PLANS.map((where) => `${UNIT}, ${of.plan[where][lang]}`) : [UNIT]);
			ctx.font = FIGURE(figure);
			const value = widest(PLACES, (n) => ctx.measureText(`${n}`).width) + figure * 0.2 + unit;
			ctx.restore();
			const after = line ? Math.round(names + name * 0.6) : 0;
			const wide = line ? after + value : Math.max(names, value);
			const top = over(X(x), X(x + wide));
			const [roof, low] = [Y(top), Y(g.A + K * (g.A - top))];
			/** from a reading's foot to its top */
			const tall = tallOf(figure, name, line);
			const gap = Math.min(most, roof - tall - EDGE, v.H - EDGE - tall - low);
			if (gap < 2 || x + wide > v.W - EDGE) return;
			const up = roof - gap;
			// going up, the stage grows from the middle of its top: the words stay under its edge, and off its side
			room = roomFor(v.W, v.H, up - tall, x, x + wide);
			return { of, bare, x, up, down: Math.min(low + gap + tall, Math.max(low + 3 + tall, v.H - FOOT)), name, figure, after };
		};
		room = Infinity;
		for (const [of, bare] of [[FULL, false], [SHORT, false], [FULL, true]] as const) {
			const there = set(of, bare, figure, false) ?? set(of, bare, LOW, true);
			if (there) return there;
		}
	};
	const speak = (now: Moment) => {
		if (!words) return;
		const { of, bare, x, up, down, name, figure, after } = words;
		/** a reading: its name, and under it (or after it) its value and the unit, which stands `wide` from the value's beginning */
		const say = (what: string, [value, wide, a, where, plain]: Reading, base: number, on?: string) => {
			if (a < 0.02) return;
			const plan = of.plan[where];
			const foot = after ? base : base - under(figure);
			ctx.globalAlpha = a;
			ctx.fillStyle = INK;
			ctx.shadowColor = on ?? 'transparent';
			ctx.shadowBlur = on ? 10 * scaleOf(ctx.canvas, view!) : 0;
			ctx.font = NAME(name);
			/** a word with the plan after it, whole where it stands, the plan by itself as it comes and goes */
			const planned = (word: string, x: number, y: number) => {
				ctx.fillText(plain > 0.99 ? `${word}, ${plan[lang]}` : `${word},`, x, y);
				if (plain > 0.99 || plain < 0.02) return;
				ctx.globalAlpha = a * plain;
				ctx.fillText(plan[lang], x + ctx.measureText(`${word}, `).width, y);
				ctx.globalAlpha = a;
			};
			const plainly = (word: string, x: number, y: number) => ctx.fillText(word, x, y);
			(bare || after ? plainly : planned)(what, x, foot);
			(bare || !after ? plainly : planned)(UNIT, x + after + wide + figure * 0.2, base);
			ctx.font = FIGURE(figure);
			ctx.fillText(`${Math.round(value)}`, x + after, base);
		};
		ctx.save();
		ctx.textAlign = 'left';
		ctx.textBaseline = 'alphabetic';
		ctx.font = FIGURE(figure);
		const [forecast, measured] = now.readings((n) => ctx.measureText(`${n}`).width);
		say(of.forecast[lang], forecast, down, LIFT);
		say(of.measured[lang], measured, up);
		ctx.restore();
	};

	const draw = (amp: number) => {
		if (!active()) return;
		ctx.save();
		ctx.setTransform(1, 0, 0, 1, 0, 0);
		ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
		ctx.restore();
		const [warm, cool, own] = [lit.img(), pale?.img(), photo.img()];
		if (!view || view.W < 2 || view.H < 2 || !warm || !ready()) return;
		const now = told === undefined ? byTime() : byScroll;
		ctx.save();
		ctx.beginPath();
		ctx.rect(0, 0, view.W, view.H);
		ctx.clip();

		// the building, after the twin: from the ground up
		for (const r of now.rooms) {
			const [a, over] = now.own(r);
			part(ctx, warm, r.up, a);
			ctx.globalCompositeOperation = 'lighter';
			part(ctx, warm, r.up, CREST * over);
			ctx.globalCompositeOperation = 'source-over';
		}

		// the pool
		const y0 = Math.max(0, Math.round(view.oy + ((g.A + 2) / g.h) * view.dh));
		const c = pond?.getContext('2d');
		const moved = heat?.set(now.heat) ?? true;
		/** what the twin shows, laid over the pool */
		const lay = (c: CanvasRenderingContext2D, d: number) => {
			if (heat && own) heat.paint(c, view!, y0, d, own, warm, moved);
			else if (cool) twin(c, now, warm, cool);
		};
		if (amp > 0 && pond && c && own && view.H - y0 > 4) {
			const d = scaleOf(ctx.canvas, view);
			const [W, H] = [Math.round(view.W * d), Math.round((view.H - y0) * d)];
			// (the heat stands still for most of the story: the pool with it is as it was, and only the ripples move it)
			const from = [W, H, y0, view.ox, view.oy, view.dw, view.dh, own.currentSrc, warm.currentSrc].join();
			if (!heat || moved || from !== pooled) {
				if (pond.width !== W || pond.height !== H) {
					pond.width = W;
					pond.height = H;
				}
				c.setTransform(d, 0, 0, d, 0, -y0 * d);
				c.imageSmoothingQuality = 'high';
				part(c, own, [0, g.A - 8, g.w, g.h], 1);
				lay(c, d);
				pooled = from;
			}
			water(pond, y0, amp, now.air);
		} else {
			lay(ctx, scaleOf(ctx.canvas, view));
			pooled = '';
		}
		speak(now);
		ctx.restore();
	};

	// words set before their faces have come in are set again in them (where they do not come, they stand as they are)
	if (typeof document !== 'undefined')
		for (const f of [NAME(15), FIGURE(22), FIGURE(30)])
			document.fonts?.load(f, `0123456789 ${UNIT}${[FULL, SHORT].flatMap(({ forecast, measured, plan }) => [forecast, measured, ...PLANS.map((where) => plan[where])]).map((x) => x.en + x.ko).join('')},`).then(
				() => {
					if (!active() || !view) return;
					words = place(view);
					says.go = 1;
					again();
				},
				() => {}
			);

	if (told !== undefined) settle(told, Infinity);

	return {
		get room() {
			return room;
		},
		get waits() {
			return !ready();
		},
		speak(l) {
			lang = l;
		},
		resize(v) {
			const first = !view;
			view = v;
			words = place(v);
			says.go = 1;
			back.save();
			back.setTransform(1, 0, 0, 1, 0, 0);
			back.clearRect(0, 0, back.canvas.width, back.canvas.height);
			back.restore();
			for (const p of [lit, pale, photo]) p?.want(v, scaleOf(ctx.canvas, v));
			// where its picture is at hand the water goes on as it was
			if (first && story.from !== undefined && photo.img()) stir = 1;
			draw(stir);
		},
		frame(now, dt, tell) {
			if (!view) return;
			if (tell !== undefined) {
				settle(tell, told === undefined || now - asked > STALE ? Infinity : dt);
				told = tell;
				asked = now;
				air += dt;
				keep();
				if (photo.img()) stir = Math.min(1, stir + dt);
				draw(stir);
				return;
			}
			told = undefined;
			// a round begins when the picture is seen, not behind another scene
			const at = eye.step(dt);
			if (at !== 'on') clock = Math.ceil(clock / CYCLE - 1e-9) * CYCLE;
			// (nor before its pictures are in: what they show would have begun without them)
			if (at !== 'away' && ready()) clock += dt;
			keep();
			if (photo.img()) stir = Math.min(1, stir + dt);
			draw(stir);
		},
		still() {
			// the next such moment, never an earlier one
			const mark = Math.floor(clock / CYCLE) * CYCLE + STILL_T;
			clock = clock <= mark + 1e-6 ? mark : mark + CYCLE;
			told = undefined;
			keep();
			stir = 0;
			draw(0);
		},
		dispose() {
			leaveAI(ctx.canvas, me);
			// (its memory given back, at once rather than when it is collected)
			if (pond) pond.width = pond.height = 1;
			heat?.dispose();
		}
	};
};
