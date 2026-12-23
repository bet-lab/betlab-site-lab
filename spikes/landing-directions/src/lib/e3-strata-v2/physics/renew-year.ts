// The renewables scene as a year over one building (`?geo=z2`, scenes.ts `trialPhoto`): a small office building and the
// ground under it, both cut by one plane and seen straight on. Winter crosses the picture from the left with its snow, in
// some three seconds, and later summer comes back the same way. The ground never changes. What changes with the season is
// the water in the building's own pipes: in winter it comes up out of the boreholes warm for the building, in summer cool,
// and it goes on through the heat pumps, the tanks and the pipes under the ceilings into the rooms. In the mild days
// between the two nothing is asked of the ground: the colour goes out of the pipes before the new season's comes up.
//
// But for the snow in the air, nothing is drawn but the photograph's own states (`renew-year-*`, MEDIA.md):
// - outdoors, the same picture in winter, let in where the season has come. When it comes to a place is read from a map
//   (`-when-`): the sky first and softly, each tree at once with the lawn under it, the panels one by one;
// - the pipes and the rooms, the same picture with warm water in the pipes (`-warm-`) and with cool (`-cool-`), let in
//   where the water has come. Where and when that is comes from a second map (`-flow-`): for each place on a pipe, how
//   long the water takes to it from the foot of the boreholes, where it lies in the slow swell that runs along with the
//   water, and which way round the building it is going; for a room, when its unit has warmed it out to there.
//
// The water that comes up is the season's and mild (a pale gold in winter, a pale blue in summer); the heat pumps make more
// of it for the building (amber, a clearer blue), and it goes to a fan-coil unit in every room. What goes back down to the
// ground sets out from them at the same time and is the other way about: it leaves its warmth in the building in winter and
// takes the building's down with it in summer. Of three readings the one outdoors, in the sky against the building's wall,
// swings by some forty degrees with the season; the one on the wall of a room by four, as its unit is set; and the one deep
// in the soil not at all.
import type { FrameId, MakePainter, View } from '../scenes.js';
import { claimAI, leaveAI, ownsAI } from './ai-owner.js';
import { makePlate, scaleOf, stagePhoto } from './ai-plate.js';
import { clamp, ease } from './depth-cam.js';
import { lay, layLit, light, rolesOf, type Lit, type Sheet } from './lit-cells.js';

const STEM = 'renew-year';

/** a reading's place in the photograph, its px: the wall it stands against, on which side of it and how far out it may
 *  reach, the baseline of its figure, how far down that may go in a box that has no more sky, what its name has to keep
 *  under, and where it begins and stands instead in a box that shows so much of the ground: far down, below the seasons'
 *  reach, under the building's own wall */
type Place = { wall: number; side: -1 | 1; out: number; y: number; low?: number; under?: number; deep?: readonly [number, number] };
/** the places in the two photographs, their px */
type Geo = {
	w: number;
	h: number;
	/** the outdoors ends here (the `when` map's height, and past the winter picture's last row) */
	low: number;
	/** the top of the highest rooms: no pipe and no room lies above it */
	high: number;
	/** the top of the panels on the roof: over it there is only sky */
	roof: number;
	/** the lawn, from the hedge's foot to its near edge */
	lawn: readonly [number, number];
	/** the middle of the building */
	mid: number;
	/** the readings: the sky beside the top floor, the soil under the building or between the boreholes and the plant room,
	 *  and the free wall of the room at the top right, over its table */
	outside: Place;
	ground: Place;
	wall: { x: readonly [number, number]; y: readonly [number, number] };
	/** the water goes back down from the heat pumps so many of the `flow` map's steps before the map has it: as the
	 *  season's water sets out up the other leg */
	down: number;
};
const GEO: Record<FrameId, Geo> = {
	L: {
		w: 2336,
		h: 1752,
		low: 1079,
		high: 391,
		roof: 322,
		lawn: [978, 1060],
		mid: 1168,
		outside: { wall: 552, side: -1, out: 0, y: 432, low: 610 },
		ground: { wall: 762, side: -1, out: 456, y: 1268, under: 1166, deep: [552, 1642] },
		wall: { x: [1545, 1698], y: [465, 551] },
		down: 60
	},
	V: {
		w: 1817,
		h: 2272,
		low: 1390,
		high: 735,
		roof: 670,
		lawn: [1290, 1372],
		mid: 908,
		outside: { wall: 322, side: -1, out: 0, y: 768, low: 900 },
		ground: { wall: 522, side: -1, out: 244, y: 1640, under: 1474, deep: [322, 1927] },
		wall: { x: [1266, 1413], y: [804, 888] },
		down: 66
	}
};

/** half a year, s: winter's first, then summer's */
const HALF = 7.8;
const CYCLE = 2 * HALF;
/** in each half what was there stands for so long, and then the new season crosses the picture in so long, s */
const WAIT = 0.6;
const CROSS = 3.2;
/** the front goes the slower over either yard, by so much, and makes up for it behind the building; where in its way it is
 *  over the first one, winter's and summer's (over the other half its way later) */
const SLOWER = 0.55;
const YARD = [0.3, 0.2];
/** as it sets out nothing more is asked of the ground: the colour goes out of the pipes in so long, s, and out of the rooms */
const OFF = 0.9;
const OFF_ROOM = 1.5;
/** the season's own water sets out from the foot of the boreholes so long after the season, s */
const LATE = 1.1;
/** winter comes up in so long, s, where the year is under way when its picture comes in */
const DAWN = 0.6;
/** s after a turn of the screen in which its pictures are taken to have been there all along */
const TURNED = 0.35;
/** the still (reduced motion): whole winter, the warmth come to every room */
const STILL_T = 7.2;
/** out of sight for so long, the year begins again when the picture is next seen */
const GAP = 1;
/** the year waits so long for the pictures of the pipes, s, and goes on without them */
const PATIENCE = 2.5;
/** where the picture is looked for (is it this scene that is seen, or another over it?) */
const SIGHT = [[0.5, 0.6], [0.2, 0.4], [0.8, 0.4], [0.2, 0.85], [0.8, 0.85], [0.5, 0.1], [0.5, 0.97]] as const;

// ── the water

/** the seconds the `flow` map's 256 steps span */
const SPAN = 4.4;
/** the roles in the `flow` map: 1 up from the ground, 2 down to it, 3 out to the rooms, 4 back from them, 5 a room */
const DOWN = 2;
const ROOM = 5;
/** how much of its colour each of them has, by role, warm and cool: what goes out to the rooms leads, for the heat pumps
 *  have made more of what came up (their pictures say so too: pale gold on its way up in winter, amber once it is through
 *  them); what comes back is quiet, but for the building's warmth going down in summer */
const SHARE = [
	[0, 0.84, 0.72, 1, 0.34, 1],
	[0, 0.76, 0.6, 1, 0.42, 1]
];
/** new water comes up over so long in a pipe, s */
const COME = 0.5;
/** its front is so much brighter, and settles in so long, s */
const LEAD = 0.4;
const SETTLE = 1.5;
/** a room turns over so long, s */
const COME_ROOM = 1.3;
/** the swell along the water: s for one to pass, how much of the colour stays between two, and how much of its length is the rise */
const SWELL = 2;
const REST = 0.5;
const HEAD = 0.14;

// ── the snow in the air

/** the flakes, far, nearer and near: the outdoors' CSS px² to one, the fewest and the most of them, their radius and how
 *  much more some have, px, how fast they fall and how much faster some do, px/s, how far they sway, px, and how white they are */
const FLAKES = [
	{ per: 620, few: 210, many: 900, r: [0.55, 0.5], fall: [17, 9], sway: 3, white: 0.7 },
	{ per: 3000, few: 50, many: 240, r: [1.1, 0.8], fall: [30, 13], sway: 6, white: 0.85 },
	{ per: 20000, few: 7, many: 34, r: [2.3, 1.9], fall: [54, 22], sway: 10, white: 0.6 }
] as const;
/** the squall the season's front drives before it */
const SQUALL = { per: 260, few: 420, many: 1900, r: [0.6, 1.1], along: [130, 120], fall: [40, 60], white: 0.95 } as const;

// ── the readings

/** a name and under it its figure, in the type of the weather to come (prob-odds.ts) */
const FACE = '"Bricolage Grotesque Variable", "Pretendard Variable", system-ui, sans-serif';
const NAME = (px: number) => `500 ${px}px ${FACE}`;
const FIGURE = (px: number) => `${px < 26 ? 400 : 300} ${px}px ${FACE}`;
const INK = 'rgba(23, 24, 27, 0.98)';
const PAPER = 'rgba(255, 255, 255, 0.98)';
/** the smallest a name and a figure go, px, the smallest they still stand at beside the building, and the smallest a figure
 *  goes alone on the wall of its room */
const LEAST = [10, 15] as const;
const BESIDE = [12, 20] as const;
const ALONE = 12;
/** the soft shade behind the words in the soil, and the light behind those over a tree */
const SHADE = 'rgba(22, 15, 10, 0.8)';
const SHADES = 3;
const HALO = 'rgba(232, 239, 246, 0.9)';
/** the words on the wall: the ink a little of the wall's own */
const ON_WALL = 'rgba(23, 24, 27, 0.88)';
/** px a reading keeps from the frame's edge */
const EDGE = 8;
/** °C: a hot summer day and a cold winter one of a temperate climate; a room as it is kept in summer and in winter; the
 *  ground as deep as the boreholes go, below the seasons' reach, about the year's mean air */
const HOT = 31;
const COLD = -8;
const WITHIN = [26, 22];
const UNDER = 15;
const NAMES = { en: ['Outside', 'Inside', 'Ground'], ko: ['바깥', '실내', '땅속'] } as const;
const degrees = (v: number) => `${v < 0 ? '−' : ''}${Math.abs(v)}°`;

const frac = (x: number) => x - Math.floor(x);

const canvasOf = (w: number, h: number) => {
	const c = document.createElement('canvas');
	c.width = Math.max(1, Math.round(w));
	c.height = Math.max(1, Math.round(h));
	return c;
};
/** a canvas gives its memory back at once when it has no size to speak of */
const drop = (...all: (Sheet | undefined)[]) => {
	for (const s of all) if (s) s.c.width = s.c.height = 1;
};

/** the season's map in this box, at one part to a CSS px, for winter's coming [0] and for summer's [1] */
type Season = {
	w: number;
	h: number;
	/** how much of the outdoors a place is, 0–255: none of it over the building */
	land: Uint8Array;
	/** where the front is when a place begins to turn, and how fast the place turns with it */
	from: Float32Array[];
	per: Float32Array;
	/** of each column, where the front is when its first place begins and when its last is done; and of all of them */
	lo: Float32Array[];
	hi: Float32Array[];
	start: number[];
	end: number[];
	/** how much of the outdoors has turned, in 64 steps of the front's way */
	share: Float32Array[];
	/** how much of winter each place has now (alpha) */
	px: ImageData;
};
const STEPS = 64;

/** A layer made out of the pictures, kept until the box or a picture changes (`key`). It is laid in steps, for each is a
 *  while's work: all at once (`whole`), or no more than `may` lets it, so that a page being scrolled just then keeps moving. */
const makeLayer = (steps: (v: View) => Generator<void, boolean>, clear: () => void, may: () => boolean) => {
	let key = '';
	let under: Generator<void, boolean> | undefined;
	let there = false;
	const drop = () => {
		under?.return(false);
		under = undefined;
		there = false;
		key = '';
		clear();
	};
	return {
		drop,
		get there() {
			return there;
		},
		/** goes on with it; whether it is there now */
		lay(v: View, now: string, whole: boolean) {
			if (now !== key) {
				drop();
				key = now;
				under = steps(v);
			}
			while (under && (whole || may())) {
				const r = under.next();
				if (!r.done) continue;
				under = undefined;
				there = r.value;
				if (!there) clear();
			}
			return there;
		}
	};
};

/** the year goes on where it was when the stage makes a new painter on the same canvas (another language, a turn of the screen) */
const YEARS = new WeakMap<HTMLCanvasElement, { t: number; run: number; last: number; away: number }>();

/** how far the front is on its way, 0–1, when so much of its time is gone */
const pace = (x: number, d: 0 | 1) => {
	const at = 4 * Math.PI * (YARD[d] - 0.25);
	return x + (SLOWER / (4 * Math.PI)) * (Math.sin(4 * Math.PI * x - at) + Math.sin(at));
};

/** a step from 0 to 1 in 256 parts, the ease of a place turning */
const TURN = new Uint8ClampedArray(256).map((_, i) => Math.round(255 * ease(i / 255)));

export const makeRenewYear: MakePainter = ({ front: ctx, back, frame, lang: first }) => {
	let lang = first;
	const g = GEO[frame];
	const canvas = ctx.canvas;
	const me = claimAI(canvas);
	const active = () => ownsAI(canvas, me);
	const year = YEARS.get(canvas) ?? { t: 0, run: 0, last: -1, away: Infinity };
	YEARS.set(canvas, year);
	let view: View | undefined;
	let dpr = 1;
	/** the picture stands still: nothing draws it again by itself */
	let resting = false;
	/** no room for a canvas: the stage's own photograph and the readings stand alone until the box changes */
	let short = false;
	/** how far the buildings may go up before a reading meets the frame's edge */
	let room = Infinity;

	const winter = makePlate(frame, STEM, 'winter', active, () => again());
	const when = makePlate(frame, STEM, 'when', active, () => again());
	const warm = makePlate(frame, STEM, 'warm', active, () => again());
	const cool = makePlate(frame, STEM, 'cool', active, () => again());
	const flow = makePlate(frame, STEM, 'flow', active, () => again());
	const shown = stagePhoto(canvas, frame, STEM, active, () => again());

	// what is laid over the photograph, each kept as it is until it changes
	/** outdoors: the winter picture at the box's size, the season's mask, and the two together */
	let snow: Sheet | undefined;
	let mask: Sheet | undefined;
	let out: Sheet | undefined;
	let map: Season | undefined;
	/** the front the outdoors was last drawn for */
	let drawn: { d: 0 | 1; f: number } | undefined;
	/** winter is on its way over the picture */
	let coming = false;
	/** how far winter's picture has come up, 0–1 */
	let dawn = 0;
	/** the air outside and in the rooms, °C */
	let air = HOT;
	let within = WITHIN[0];
	/** the pipes and the rooms, their px warm and cool, and where they begin, px from the canvas's top */
	let pipes: Lit | undefined;
	let rooms: Lit | undefined;
	let top = 0;
	/** when the first of the rooms' px begins to turn, and the last, in the `flow` map's steps */
	let spell = [0, 255];
	/** how the rooms were last drawn: they change only while the season's water comes to them */
	let settled = '';
	/** the pipes and the rooms come up softly once their pictures are in, however late */
	let glow = 0;
	let waited = 0;
	/** the outdoors has been laid in some box before this one */
	let known = false;
	/** made anew over a picture that is being looked at (the screen turned): for so long, s, what comes in is simply
	 *  there, without coming up again */
	let turned = year.run > 0 && year.away === 0 ? TURNED : 0;
	/** a step has been taken in this frame, towards a layer that has yet to be seen */
	let stepped = false;
	const mayStep = () => !stepped && (stepped = true);
	/** a canvas to draw on; where the browser has none to give, all are given up */
	const sheetOf = (w: number, h: number, read = false): Sheet | undefined => {
		if (short) return;
		const c = canvasOf(w, h);
		const x = c.getContext('2d', { willReadFrequently: read });
		if (x) {
			x.imageSmoothingQuality = 'high';
			return { c, x };
		}
		c.width = c.height = 1;
		short = true;
	};

	/** what a layer was made for: the box, and the pictures as large as they have come in */
	const made = (v: View, ...ims: HTMLImageElement[]) => [canvas.width, canvas.height, v.ox, v.oy, v.dw, ...ims.map((im) => im.src)].join();

	/** the outdoors, as the box and the pictures now are */
	function* outdoorSteps(v: View): Generator<void, boolean> {
		const [wi, wh] = [winter.img()!, when.img()!];
		const [W, H] = [canvas.width, canvas.height];
		const low = clamp(Math.ceil((v.oy + (g.low / g.h) * v.dh) * dpr), 1, H);
		const [w, h] = [Math.ceil(v.W), Math.ceil(low / dpr)];
		snow = sheetOf(W, low);
		out = sheetOf(W, low);
		mask = sheetOf(w, h, true);
		const read = sheetOf(w, h, true);
		try {
			if (!snow || !out || !mask || !read) return false;
			const n = w * h;
			const look = (paint: (x: CanvasRenderingContext2D) => void) => {
				read.x.clearRect(0, 0, w, h);
				paint(read.x);
				return read.x.getImageData(0, 0, w, h).data;
			};
			snow.x.drawImage(wi, v.ox * dpr, v.oy * dpr, v.dw * dpr, v.dh * dpr);
			const { c } = snow;
			const seen = look((x) => x.drawImage(c, 0, 0, W / dpr, low / dpr));
			const land = new Uint8Array(n);
			for (let p = 0; p < n; p++) land[p] = seen[4 * p + 3];
			yield;
			const th = wh.naturalHeight / 3;
			const tall = ((th / wh.naturalWidth) * g.w) / g.h;
			const layer = (j: number) => look((x) => x.drawImage(wh, 0, j * th, wh.naturalWidth, th, v.ox, v.oy, v.dw, v.dh * tall));
			const wide = layer(2);
			const per = new Float32Array(n);
			for (let p = 0; p < n; p++) per[p] = 1 / Math.max(0.01, (wide[4 * p] / 255) * 0.4);
			const s: Season = { w, h, land, per, from: [], lo: [], hi: [], start: [], end: [], share: [], px: mask.x.createImageData(w, h) };
			for (const d of [0, 1]) {
				yield;
				const k = layer(d);
				const from = new Float32Array(n);
				const lo = new Float32Array(w).fill(9);
				const hi = new Float32Array(w).fill(-9);
				for (let j = 0, p = 0; j < h; j++)
					for (let i = 0; i < w; i++, p++) {
						const turns = 1 / per[p];
						const a = (i + 0.5 - v.ox) / v.dw + (k[4 * p] / 255) * 0.6 - 0.3 - turns / 2;
						from[p] = a;
						if (!land[p]) continue;
						if (a < lo[i]) lo[i] = a;
						if (a + turns > hi[i]) hi[i] = a + turns;
					}
				const start = lo.reduce((a, b) => Math.min(a, b));
				const end = Math.max(start + 0.01, hi.reduce((a, b) => Math.max(a, b)));
				// each place counts as turned when it is half-way
				const share = new Float32Array(STEPS + 1);
				for (let p = 0; p < n; p++) if (land[p] > 127) share[Math.ceil(clamp((from[p] + 0.5 / per[p] - start) / (end - start)) * STEPS)]++;
				for (let i = 1; i <= STEPS; i++) share[i] += share[i - 1];
				for (let i = 0; i <= STEPS; i++) share[i] /= share[STEPS] || 1;
				s.from.push(from);
				s.lo.push(lo);
				s.hi.push(hi);
				s.start.push(start);
				s.end.push(end);
				s.share.push(share);
			}
			map = s;
			drawn = undefined;
			return (known = true);
		} finally {
			drop(read);
		}
	}
	const outdoors = makeLayer(
		outdoorSteps,
		() => {
			drop(snow, mask, out);
			snow = mask = out = map = undefined;
		},
		mayStep
	);
	const layOutdoors = (v: View) => {
		const [wi, wh] = [winter.img(), when.img()];
		return !short && !!wi && !!wh && outdoors.lay(v, made(v, wi, wh), resting || known || turned > 0);
	};

	/** the pipes and the rooms, as the box and the pictures now are */
	function* pipeSteps(v: View): Generator<void, boolean> {
		top = clamp(Math.floor((v.oy + (g.high / g.h) * v.dh) * dpr) - 1, 0, canvas.height - 1);
		const [w, h] = [canvas.width, canvas.height - top];
		const read = sheetOf(w, h, true);
		if (!read) return false;
		/** a picture's px as they lie on the canvas; of the map, a place's own numbers, never a mixture of two places' */
		const look = (im: HTMLImageElement, own = false) => {
			read.x.imageSmoothingEnabled = !own;
			read.x.clearRect(0, 0, w, h);
			read.x.drawImage(im, v.ox * dpr, v.oy * dpr - top, v.dw * dpr, v.dh * dpr);
			return read.x.getImageData(0, 0, w, h).data;
		};
		try {
			const fl = look(flow.img()!, true);
			yield;
			const wa = look(warm.img()!);
			yield;
			const co = look(cool.img()!);
			yield;
			const role = rolesOf(fl, wa, co);
			const part = (least: number, most: number) => layLit(w, h, role, least, most, fl, wa, co, (a, b) => sheetOf(a, b, true));
			pipes = part(1, ROOM - 1);
			yield;
			rooms = part(ROOM, ROOM);
			if (!pipes || !rooms) return false;
			spell = [255, 0];
			for (const n of rooms.way) {
				const late = n % 256;
				if (late < spell[0]) spell[0] = late;
				if (late > spell[1]) spell[1] = late;
			}
			settled = '';
			return true;
		} finally {
			drop(read);
		}
	}
	const plumbing = makeLayer(
		pipeSteps,
		() => {
			drop(pipes?.sheet, rooms?.sheet);
			pipes = rooms = undefined;
		},
		mayStep
	);
	const layPipes = (v: View) => {
		const [wa, co, fl] = [warm.img(), cool.img(), flow.img()];
		return !short && !!wa && !!co && !!fl && plumbing.lay(v, made(v, wa, co, fl), resting || glow > 0 || turned > 0);
	};

	/** the outdoors with the season's front where it is now, only where it has moved since it was last drawn */
	const weather = (t: number) => {
		if (!map || !mask || !out || !snow) return;
		const d = t >= HALF ? 1 : 0;
		const go = pace(clamp((t - d * HALF - WAIT) / CROSS), d);
		const { from, per, px, w, h, lo, hi } = map;
		const f = map.start[d] + (map.end[d] - map.start[d]) * go;
		coming = !d && go > 0 && go < 1;
		// the air turns a little ahead of what is seen of it, and is there when the last of it is
		const i = Math.min(STEPS - 1, Math.floor(go * STEPS));
		const turned = map.share[d][i] + (map.share[d][i + 1] - map.share[d][i]) * (go * STEPS - i);
		air = (d ? COLD : HOT) + (d ? HOT - COLD : COLD - HOT) * (1 - (1 - turned) ** 1.6);
		if (drawn && drawn.d === d && drawn.f === f) return;
		// the columns still turning, or done turning since
		let [a, b] = [0, w];
		if (drawn && drawn.d === d) {
			const [f0, f1] = [Math.min(f, drawn.f), Math.max(f, drawn.f)];
			while (a < b && (hi[d][a] < f0 || lo[d][a] > f1)) a++;
			while (b > a && (hi[d][b - 1] < f0 || lo[d][b - 1] > f1)) b--;
		}
		drawn = { d, f };
		if (b <= a) return;
		const begins = from[d];
		const data = px.data;
		for (let j = 0; j < h; j++)
			for (let i = a, p = j * w + a; i < b; i++, p++) {
				const k = (f - begins[p]) * per[p];
				const on = k <= 0 ? 0 : k >= 1 ? 255 : TURN[(k * 255) | 0];
				data[4 * p + 3] = d ? 255 - on : on;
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
		// the mask is soft: made larger it needs no better than the plainest smoothing, and the best costs many times as much
		o.imageSmoothingQuality = 'low';
		o.drawImage(mask.c, 0, 0, w * dpr, h * dpr);
		o.globalCompositeOperation = 'source-in';
		o.drawImage(snow.c, 0, 0);
		o.restore();
	};

	/** where along the top each flake sets out, where in its way it is, and how near it is among its own; the squall's last */
	const flakes: { x: number; y: number; z: number }[][] = [[], [], [], []];
	const scatter = (v: View) => {
		const area = v.W * clamp(v.oy + (g.low / g.h) * v.dh, 0, v.H);
		[...FLAKES, SQUALL].forEach(({ per, few, many }, k) => {
			const n = Math.round(clamp(area / per, few, many));
			while (flakes[k].length < n) flakes[k].push({ x: Math.random(), y: Math.random(), z: Math.random() });
			flakes[k].length = n;
		});
	};
	let flake: HTMLCanvasElement | undefined;
	const stamp = () => {
		if (flake) return flake;
		const c = canvasOf(48, 48);
		const x = c.getContext('2d');
		if (!x) return;
		const r = x.createRadialGradient(24, 24, 0, 24, 24, 24);
		for (const [at, a] of [[0, 1], [0.35, 0.92], [0.65, 0.42], [0.85, 0.1], [1, 0]]) r.addColorStop(at, `rgba(255, 255, 255, ${a})`);
		x.fillStyle = r;
		x.fillRect(0, 0, 48, 48);
		return (flake = c);
	};

	/** the snow in the air, where winter is: it falls outdoors only, and each flake as far as the lawn at its distance */
	const snowfall = (v: View) => {
		const dot = map && stamp();
		if (!map || !dot) return;
		const { w, h, land, px } = map;
		const cold = px.data;
		const inside = (x: number, n: number) => Math.min(n - 1, Math.max(0, Math.floor(x)));
		/** how much of winter there is at a place, 0–1; none where the flake would lie over the building */
		const winterAt = (x: number, y: number, r: number) => {
			const row = inside(y, h) * w;
			return land[row + inside(x - r, w)] < 240 || land[row + inside(x + r, w)] < 240 ? 0 : cold[4 * (row + inside(x, w)) + 3] / 255;
		};
		const put = (x: number, y: number, r: number, a: number) => {
			if (a * dawn < 0.01) return;
			ctx.globalAlpha = a * dawn;
			ctx.drawImage(dot, x - r * 1.6, y - r * 1.6, r * 3.2, r * 3.2);
		};
		const y = (row: number) => v.oy + (row / g.h) * v.dh;
		const run = year.run;
		ctx.save();
		ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
		FLAKES.forEach((k, i) => {
			for (const p of flakes[i]) {
				const r = k.r[0] + k.r[1] * p.z;
				const end = y(g.lawn[0] + ((g.lawn[1] - g.lawn[0]) * (i + p.z)) / 3);
				const way = end + 12;
				const turns = p.y + (run * (k.fall[0] + k.fall[1] * p.z)) / way;
				const down = frac(turns) * way;
				const x = frac(p.x + Math.floor(turns) * 0.618034) * (v.W + 90) - 75 + down * 0.12 + Math.sin(run * (0.45 + 0.8 * p.x) + p.y * 40) * k.sway;
				// the first of them fall once winter is well under way there: none out of a summer sky
				put(x, down - 12, r, k.white * ease((winterAt(x, down - 12, r) - 0.3) / 0.6) * clamp((way - down) / 5));
			}
		});
		if (coming) {
			const [wide, tall] = [v.W + 40, y(g.lawn[1]) + 12];
			for (const p of flakes[3]) {
				const r = SQUALL.r[0] + SQUALL.r[1] * p.z;
				const x = frac(p.x + (run * (SQUALL.along[0] + SQUALL.along[1] * p.z)) / wide) * wide - 20;
				const down = frac(p.y + (run * (SQUALL.fall[0] + SQUALL.fall[1] * p.z)) / tall) * tall - 12 + Math.sin(run * 3 + p.x * 40) * 4;
				const m = winterAt(x, down, r);
				put(x, down, r, SQUALL.white * 6.75 * m * m * (1 - m));
			}
		}
		ctx.restore();
	};

	/** what the rooms are kept at, °C: one season's until it is over, the next one's once its water is in the last of them */
	const kept = (t: number) => {
		const d = t >= HALF ? 1 : 0;
		const done = LATE + (spell[1] / 255) * SPAN + COME_ROOM;
		return WITHIN[d] + (WITHIN[1 - d] - WITHIN[d]) * ease((t - d * HALF - WAIT) / done);
	};

	// this frame's tables: how much of the warm picture a px has, and how much of the cool one, by its role and how late the
	// water comes (256 × the role + the `flow` map's steps); and how strong the swell is so far along. A room has no swell
	const strong = [new Float32Array(256 * (ROOM + 1)), new Float32Array(256 * (ROOM + 1))];
	const swellAt = new Float32Array(256);
	const LEVEL = new Float32Array(256).fill(1);

	/** the pipes and the rooms with the water where it is now */
	const water = (t: number) => {
		if (!pipes || !rooms) return;
		// into winter 0, into summer 1; the season that goes and the one that comes have each their own water in the pipes
		const d = t >= HALF ? 1 : 0;
		const since = t - d * HALF - WAIT;
		const old = glow * (1 - ease(since / OFF));
		const mild = glow * (1 - ease(since / OFF_ROOM));
		/** how long the new water has been at so many steps from the foot of the boreholes, s */
		const at = (steps: number) => since - LATE - (steps / 255) * SPAN;
		const come = (u: number) => glow * ease(u / COME) * (1 + LEAD * (1 - ease((u - COME) / SETTLE)));
		for (let i = 0; i < 256; i++) {
			const [on, down] = [come(at(i)), come(at(i - g.down))];
			for (let role = 1; role < ROOM; role++)
				for (const k of [0, 1]) {
					// winter's own is the warm and summer's the cool, but on the way down to the ground the other's
					const own = role === DOWN ? 1 - k : k;
					strong[k][256 * role + i] = SHARE[k][role] * (own !== d ? old : role === DOWN ? down : on);
				}
			strong[d][256 * ROOM + i] = glow * ease(at(i) / COME_ROOM);
			strong[1 - d][256 * ROOM + i] = mild;
			const x = frac(year.run / SWELL - i / 256);
			swellAt[i] = REST + (1 - REST) * (x < HEAD ? ease(x / HEAD) : 1 - ease((x - HEAD) / (1 - HEAD)));
		}
		light(pipes, strong[0], strong[1], swellAt);
		// all rooms as they were last lit: the first to turn and the last are alike, and as they were
		const [a, b] = spell.map((i) => `${strong[0][256 * ROOM + i]} ${strong[1][256 * ROOM + i]}`);
		if (a !== b || a !== settled) light(rooms, strong[0], strong[1], LEVEL);
		settled = a === b ? a : '';
	};

	/** The readings: a name, and under it its figure. The one outdoors and the one in the soil are alike, each as large as
	 *  the narrower place lets it be; the one indoors is on the wall of its room. One that finds too little sky beside the
	 *  building stands over the end of its roof (a folded phone), one with too little sky over it stands lower, the one in
	 *  the soil far down where the box shows so much of it, and one the frame would cut is left out rather than cut. */
	const readings = (v: View) => {
		const gap = clamp(v.W * 0.014, 8, 14);
		const [X, Y] = [(px: number) => v.ox + (px / g.w) * v.dw, (px: number) => v.oy + (px / g.h) * v.dh];
		ctx.save();
		ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
		ctx.textBaseline = 'alphabetic';
		const longest = (font: string, words: readonly string[]) => {
			ctx.font = font;
			return Math.max(...words.map((s) => ctx.measureText(s).width));
		};
		const [outside, inside, ground] = NAMES[lang];
		const stand = (x: number, side: -1 | 1, base: number, out: number) => ({ x, side, base, wide: side * (clamp(X(out), EDGE, v.W - EDGE) - x) });
		const all = [
			{ at: g.outside, name: outside, figure: degrees(Math.round(air)), widest: [COLD, HOT, 28].map(degrees), ink: INK },
			{ at: g.ground, name: ground, figure: degrees(UNDER), widest: [degrees(UNDER)], ink: PAPER }
		].map(({ at, ...r }) => {
			const [from, down] = at.deep ?? [0, Infinity];
			const far = Y(down) < v.H - EDGE;
			const beside = far ? stand(X(from), 1, Y(down), g.mid) : stand(X(at.wall) + at.side * gap, at.side, Y(at.y), at.out);
			const need = Math.max(longest(NAME(BESIDE[0]), [r.name]), longest(FIGURE(BESIDE[1]), r.widest));
			const over = !at.under && need > beside.wide;
			return { ...r, under: at.under, low: over ? undefined : at.low, ...(over ? stand(Math.max(EDGE, X(at.wall)), 1, Y(g.roof) - gap, g.mid) : beside) };
		});
		/** the largest size at which the words fit where they stand */
		const fit = (font: (px: number) => string, from: number, least: number, words: (r: (typeof all)[number]) => readonly string[]) => {
			let px = from;
			while (px > least && all.some((r) => longest(font(px), words(r)) > r.wide)) px--;
			return px;
		};
		const small = fit(NAME, v.W < 370 ? 12 : v.W < 520 ? 13 : 15, LEAST[0], (r) => [r.name]);
		const large = fit(FIGURE, Math.round(clamp(v.W * 0.031, 22, 34)), LEAST[1], (r) => r.widest);
		const pitch = Math.round(large * 0.98 + 2);
		const tall = pitch + small * 0.76;
		let high = Infinity;
		let side = Infinity;
		for (const r of all) {
			const base = Math.max(r.base, r.under ? Y(r.under) + 3 + tall : r.low ? 3 + tall : r.base);
			const long = Math.max(longest(NAME(small), [r.name]), longest(FIGURE(large), r.widest));
			if (base - tall < 2 || base > (r.low ? Y(r.low) : v.H - 4) || long > r.wide) continue;
			ctx.fillStyle = r.ink;
			ctx.textAlign = r.side < 0 ? 'right' : 'left';
			ctx.shadowColor = r.under ? SHADE : base > r.base ? HALO : 'transparent';
			ctx.shadowBlur = r.under || base > r.base ? large * 0.5 * dpr : 0;
			const write = (aside = 0) => {
				ctx.shadowOffsetX = aside * dpr;
				ctx.font = NAME(small);
				ctx.fillText(r.name, r.x - aside, base - pitch);
				ctx.font = FIGURE(large);
				ctx.fillText(r.figure, r.x - aside, base);
			};
			// thin letters throw a thin shade: over the pebbles it takes more than one, the words themselves out of the picture
			if (r.under) for (let i = 1; i < SHADES; i++) write(2 * v.W);
			write();
			high = Math.min(high, base - tall);
			side = Math.min(side, r.side < 0 ? r.x - long : r.x, v.W - (r.side < 0 ? r.x : r.x + long));
		}
		ctx.shadowColor = 'transparent';
		ctx.shadowBlur = 0;
		// indoors: as large as the wall has room for, in the others' proportion; on a wall too small for both the figure alone
		const [x0, x1, y0, y1] = [...g.wall.x.map(X), ...g.wall.y.map(Y)];
		const [w, h] = [x1 - x0, y1 - y0];
		if (x0 > EDGE && x1 < v.W - EDGE && y0 > 2) {
			const figures = WITHIN.map(degrees);
			const own = (px: number) => Math.max(LEAST[0], Math.round(px * 0.46));
			const high = (px: number) => px * 0.98 + own(px) * 0.76;
			let px = large;
			while (px >= LEAST[1] && (high(px) > h * 0.84 || Math.max(longest(NAME(own(px)), [inside]), longest(FIGURE(px), figures)) > w * 0.86)) px--;
			const both = px >= LEAST[1];
			if (!both) for (px = large; px >= ALONE && (px * 0.72 > h * 0.72 || longest(FIGURE(px), figures) > w * 0.86); ) px--;
			if (px >= ALONE) {
				const base = (y0 + y1) / 2 + (both ? high(px) / 2 : px * 0.36);
				ctx.fillStyle = ON_WALL;
				ctx.textAlign = 'center';
				ctx.font = FIGURE(px);
				// the sign hangs a little over: the two figures are what is seen in the middle
				ctx.fillText(degrees(Math.round(within)), (x0 + x1) / 2 + px * 0.09, base);
				if (both) {
					ctx.font = NAME(own(px));
					ctx.fillText(inside, (x0 + x1) / 2, base - px * 0.98);
				}
			}
		}
		ctx.restore();
		// going up, the stage grows from the middle of its top: the words stay under its edge, and off its sides
		const half = v.W / 2;
		room = Math.max(0, Math.min(high - 4, side < half ? v.H * ((half - 2) / (half - Math.max(2, side)) - 1) : Infinity));
	};

	const draw = () => {
		if (!active()) return;
		stepped = false;
		ctx.save();
		ctx.setTransform(1, 0, 0, 1, 0, 0);
		ctx.clearRect(0, 0, canvas.width, canvas.height);
		if (view && view.W >= 2 && view.H >= 2 && shown()) {
			// without its winter the photograph stays in summer, and the air and the water with it
			const turns = layOutdoors(view);
			if (turns) {
				if (turned > 0) dawn = 1;
				weather(year.t);
				air = HOT + (air - HOT) * dawn;
				ctx.globalAlpha = dawn;
				ctx.drawImage(out!.c, 0, 0);
				ctx.globalAlpha = 1;
				snowfall(view);
			} else air = HOT;
			const t = turns ? year.t : 0;
			within = kept(t);
			if (layPipes(view)) {
				if (turned > 0) glow = 1;
				water(t);
				for (const part of [rooms!, pipes!]) lay(ctx, part, top);
			}
			// what one of them had room for is of no use without the other
			if (short) {
				outdoors.drop();
				plumbing.drop();
			}
			readings(view);
		}
		ctx.restore();
	};
	const again = () => {
		if (resting) glow = dawn = 1;
		draw();
	};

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

	/** a still drawn before the readings' face has come in is drawn again in it */
	const faces = () => {
		if (typeof document === 'undefined') return;
		for (const f of [NAME(15), FIGURE(22), FIGURE(30)])
			document.fonts?.load(f, `−0123456789° ${NAMES[lang].join('')}`).then(
				() => resting && again(),
				() => {}
			);
	};
	faces();

	return {
		get room() {
			return room;
		},
		resize(v) {
			view = v;
			dpr = scaleOf(canvas, v);
			short = false;
			scatter(v);
			// the photograph in front is whole: nothing is seen of what lies behind it
			back.save();
			back.setTransform(1, 0, 0, 1, 0, 0);
			back.clearRect(0, 0, back.canvas.width, back.canvas.height);
			back.restore();
			for (const p of [winter, warm, cool]) p.want(v, dpr);
			for (const p of [when, flow]) p.want(v, 0);
			// out of sight (another scene over it, or scrolled past) it waits: it is laid again, a step to a frame, when it
			// is next on its way
			if (!resting && !inView()) {
				outdoors.drop();
				plumbing.drop();
				known = false;
				dawn = glow = waited = 0;
				return;
			}
			draw();
		},
		frame(now, dt) {
			if (!view) return;
			resting = false;
			// the scene runs a little before it shows, and another can lie over it: the year begins when the picture is
			// seen, and begins again when it has been out of sight for a while
			if (year.last >= 0 && now - year.last > GAP) year.away = Infinity;
			year.last = now;
			if (inView()) {
				if (year.away > GAP) year.t = 0;
				year.away = 0;
			} else year.away += dt;
			if (outdoors.there) dawn = Math.min(1, dawn + dt / DAWN);
			if (plumbing.there) glow = Math.min(1, glow + dt / 0.6);
			else if (outdoors.there) waited += dt;
			turned = Math.max(0, turned - dt);
			if (year.away > GAP) year.t = 0;
			// and it waits for its pictures
			else if (outdoors.there && (plumbing.there || waited > PATIENCE)) year.t = (year.t + dt) % CYCLE;
			year.run += dt;
			draw();
		},
		still() {
			year.t = year.run = STILL_T;
			resting = true;
			again();
		},
		speak(now) {
			lang = now;
			faces();
		},
		dispose() {
			leaveAI(canvas, me);
			outdoors.drop();
			plumbing.drop();
			if (flake) flake.width = flake.height = 1;
		}
	};
};
