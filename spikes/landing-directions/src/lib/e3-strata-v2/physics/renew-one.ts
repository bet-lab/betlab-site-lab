// The landing's ground as one building cut open (`?geo=z1`, scenes.ts `trialPhoto`): a plain office block on its
// lawn, and then a vertical cut passes through it from the right and takes its front away, and the lawn before it.
// What it leaves is the same building in section: rooms with their desks, a plant room in the basement, and beside
// it boreholes going down into the ground. Then it runs, a winter and a summer in turn. In winter the ground's water,
// barely warm, comes up the boreholes; the heat pump sends warm water up to the rooms, floor by floor from the lowest,
// and what it has taken from the ground's water goes back down cold, so that the ground round the boreholes cools. In
// summer it is the other way round: cool water goes up to the rooms, in the same order, and the heat taken from it goes
// down into the ground from the same moment on, so that the ground warms. Between the two the pipes rest: the old season's colour goes out
// of all of them, and out of the rooms, before the new one's sets out; and the rooms, left to the day outside, grow cold
// or hot until the new water has come to them.
//
// Nothing here is drawn over the photograph but the readings. The stage's own picture is the closed building; the
// plates hold the same picture cut open, plain, warm and cool (each equal to the others, px for px, where nothing
// changes), and, clear elsewhere, its pipes with warm water in them and with cool, and its lawn, trees and roof in
// winter. One more, `flow`, tells of each px of a pipe what it carries and when the water comes to it. This file
// decides where and when each of them shows: the cut's edge from the camera the pictures were made to, the rooms from
// their places in the building, the water by that map (lit-cells.ts), and the ground's temperature from the heat its
// boreholes give and take (a line source each, summed). The year begins only when all of its plates are in: one
// missing would leave the others telling another season.
import type { FrameId, MakePainter, View } from '../scenes.js';
import { claimAI, leaveAI, ownsAI } from './ai-owner.js';
import { makePlate, scaleOf, stagePhoto } from './ai-plate.js';
import { lay, layLit, light, rolesOf, type Lit, type Sheet } from './lit-cells.js';
import { turnSteps, turnTo, type Turn } from './season-turn.js';
import { storyOf, watch } from './sight.js';

type Pair = readonly [number, number];
type Vec = readonly [number, number, number];

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (v: number) => {
	const t = clamp(v);
	return t * t * (3 - 2 * t);
};
const span = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const frac = (x: number) => x - Math.floor(x);

// ---- the camera: level, its lens shifted, so that every upright stands straight. Metres: x along the section, z
// toward the viewer (the section is z = 0), y up. It gives px of the wide picture; the tall one is another window
// of the same picture plane, at the same scale.
const PHI = (25 * Math.PI) / 180;
const [C, S] = [Math.cos(PHI), Math.sin(PHI)];
const F = 2920;
const EYE: Vec = [-12.2, 9, 38.4];
const [PX, PY] = [1168, 505];
const WIN: Record<FrameId, readonly [x: number, y: number, w: number, h: number]> = { L: [0, 0, 2336, 1752], V: [310, -250, 1817, 2272] };

const seen = (x: number, y: number, z: number): Pair => {
	const [dx, dy, dz] = [x - EYE[0], y - EYE[1], z - EYE[2]];
	const d = dx * S - dz * C;
	return [PX + (F * (dx * C + dz * S)) / d, PY - (F * dy) / d];
};
/** the place along the section (z = 0) that stands at a column of the picture */
const along = (px: number) => {
	const q = (px - PX) / F;
	return EYE[0] + (EYE[2] * (S + q * C)) / (C - q * S);
};

// ---- the building
const FLOOR = 3.6;
const FLOORS = [0, 1, 2] as const;
const BASE = -4.3;
/** the front that is taken away stands this far before the section, and so high */
const FRONT = 4.5;
const HIGH = 11.3;
/** the boreholes, 5 m from each other: as near as two may stand without taking each other's heat */
const HOLES = [-2.9, -7.9] as const;

const quad = (x0: number, x1: number, y0: number, y1: number): Pair[] => [seen(x0, y0, 0), seen(x1, y0, 0), seen(x1, y1, 0), seen(x0, y1, 0)];
/** each floor: the rooms on the left, with the side windows, and the stair; and the rooms on the right */
const ROOMS = FLOORS.map((k) => {
	const [a, b] = [FLOOR * k, FLOOR * k + 3.26];
	return [
		[quad(0.34, 7.1, a, b), [seen(0, a + 0.76, -12.05), seen(0, a + 0.76, -0.62), seen(0, a + 3.04, -0.62), seen(0, a + 3.04, -12.05)], quad(7.3, 11.3, a, b)],
		[quad(11.5, 18.66, a, b)]
	];
});
const PLANT = quad(0.34, 11.28, BASE, -0.34);
const STORE = quad(11.52, 18.66, BASE, -0.34);
const INDOORS = [...ROOMS.flat(2), PLANT, STORE];
/** the ground's cut face, round the basement in its insulation and on under it */
const SOIL: readonly Pair[] = [seen(-34, -0.12, 0), seen(-0.03, -0.12, 0), seen(-0.03, BASE - 0.55, 0), seen(11.6, BASE - 0.55, 0), seen(11.6, -26, 0), seen(-34, -26, 0)];
/** what is seen of the section: the building and the ground beside it (the shade of what stands falls on nothing else) */
const SECTION: readonly (readonly Pair[])[] = [quad(0, 19, -0.1, 10.9), [seen(-34, -0.1, 0), seen(80, -0.1, 0), seen(80, -30, 0), seen(-34, -30, 0)]];

// ---- the cut
/** after the picture has come in whole, a moment of the plain building; then the cut passes; then a moment again */
const WAIT = 0.8;
const OPEN = 3.6;
const REST = 0.4;
const OPENED = WAIT + OPEN + REST;
/** the cut is not quite square to the section, so that it leaves the building's side a strip at a time */
const SKEW = 0.3;
const LEAN = SKEW * FRONT;
/** the plates and the photograph are the same picture above this row */
const TOP = 256;
/** the row the highest thing on the building's roof reaches */
const ROOF = 296;

/** 0–1: how the turf tears along the cut (z), slowly another way as the cut moves on (x) */
const hash = (i: number, j: number) => {
	const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
	return v - Math.floor(v);
};
const grain = (x: number, z: number) => {
	const [i, j] = [Math.floor(x), Math.floor(z)];
	const [a, b] = [ease(x - i), ease(z - j)];
	const at = (n: number) => hash(i, j + n) + (hash(i + 1, j + n) - hash(i, j + n)) * a;
	return at(0) + (at(1) - at(0)) * b;
};
/** A way across the lawn (x, z), torn by a few cm; and the broken edge of the turf and the soil under it, which stands
 *  out before it by 10 to 20 cm, and by nothing where the way starts at the building if `thin`. */
type Torn = { edge: Pair[]; lip: Pair[] };
const turf = (way: readonly Pair[], thin = false): Torn => {
	const out: Torn = { edge: [], lip: [] };
	let gone = 0;
	for (let k = 1; k < way.length; k++) {
		const [[x0, z0], [x1, z1]] = [way[k - 1], way[k]];
		const [p, q] = [seen(x0, 0, z0), seen(x1, 0, z1)];
		const n = clamp(Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 6), 1, 240);
		for (let i = k > 1 ? 1 : 0; i <= n; i++) {
			const z = z0 + ((z1 - z0) * i) / n;
			const x = x0 + ((x1 - x0) * i) / n;
			const at = x + (0.62 * grain(x * 0.45, z * 6) + 0.38 * grain(40 + x * 0.6, z * 17) - 0.5) * 0.085;
			const full = thin ? ease((gone + (Math.hypot(x1 - x0, z1 - z0) * i) / n) / 1.1) : 1;
			out.edge.push(seen(at, 0, z));
			out.lip.push(seen(at + (0.09 + 0.09 * grain(80 + x * 0.5, z * 3.1) + 0.05 * grain(120 + x * 0.7, z * 13)) * full, -0.07 * full, z));
		}
		gone += Math.hypot(x1 - x0, z1 - z0);
	}
	return out;
};

/** the column of the building's far front corner */
const SIDE = seen(19, 0, FRONT)[0];
/** the cut across the lawn from the building's front to the viewer, down to well below the picture */
const below = (x: number) => EYE[2] - ((F * EYE[1]) / 2400 - (x - EYE[0]) * S) / C;
const toViewer = (x: number) => turf([[x, FRONT], [x, below(x)]]);
/** the same from the side of the building: across to the front's line, and there round in a bow, as turf is cut, to the viewer */
const round = (x0: number, z0: number, x1: number) => {
	const r = Math.min(1.7, 0.6 * Math.hypot(x1 - x0, FRONT - z0));
	const u = r / Math.max(1e-6, Math.hypot(x1 - x0, FRONT - z0));
	const [a, b]: Pair[] = [[x1 + (x0 - x1) * u, FRONT + (z0 - FRONT) * u], [x1, FRONT + r]];
	const bow = Array.from({ length: 9 }, (_, i): Pair => {
		const t = i / 8;
		const [p, q, w] = [(1 - t) ** 2, 2 * t * (1 - t), t * t];
		return [p * a[0] + q * x1 + w * b[0], p * a[1] + q * FRONT + w * b[1]];
	});
	return turf([[x0, z0], ...bow, [x1, below(x1)]], true);
};
const joined = (...parts: Torn[]): Torn => ({ edge: parts.flatMap((p) => p.edge), lip: parts.flatMap((p) => p.lip) });

/** What still stands, in the picture, when the cut has come to `u` along the section: its edge down the front of the
 *  building (then down its side) and out along the lawn to the viewer, right of which the section shows; and the
 *  thickness seen at it, the wall's (none before the cut has come to the building) and the turf's. */
const edgeAt = (u: number): { edge: Pair[]; wall?: Pair[]; lawn: Torn } => {
	const near = u - LEAN;
	if (near > 19) {
		// before it reaches the building: only the lawn is cut, where the building does not hide it
		const cut = turf([[u, 0], [near, FRONT]]);
		const i = cut.edge.findIndex(([x]) => x >= SIDE);
		const from = i < 0 ? cut.edge.length : i;
		const top: Pair = i === 0 ? seen(u, 0.16, 0) : [SIDE, i < 0 ? seen(near, 0, FRONT)[1] : cut.edge[i][1]];
		const lawn = joined({ edge: cut.edge.slice(from), lip: cut.lip.slice(from) }, toViewer(near));
		return { edge: [[top[0], TOP], top, ...lawn.edge], lawn };
	}
	const [x, z] = near >= 0 ? [near, FRONT] : [0, clamp(u / SKEW, -1.6, FRONT)];
	const foot = seen(x, 0, z);
	const lawn = near < 0 ? round(Math.min(u, 0), Math.max(z, 0), near) : toViewer(near);
	// the front wall is seen from its outer side, and only its broken edge shows; the side wall's own end faces the viewer
	const thick = near >= 0 ? 0.11 : 0.3;
	const wall = u < 0 ? undefined : [seen(x, HIGH, z), seen(x + thick, HIGH, z), seen(x + thick, -0.02, z), seen(x, -0.02, z)];
	return { edge: [[foot[0], TOP], foot, ...(u < 0 ? [seen(u, 0.16, 0)] : []), ...lawn.edge], wall, lawn };
};

// ---- a year: its winter and its summer, HALF s each. Seconds into each.
const HALF = 8;
/** as a season ends its colour goes out of all the pipes in so long, and out of all the rooms */
const OFF = 0.9;
const OFF_ROOM = 1.4;
/** the season's own water sets out from the foot of the boreholes at this time, and the `flow` map counts from there */
const LATE = 0.95;
/** the seconds the map's 256 steps span; on its way the water is at the heat pump */
const SPAN = 3.8;
const AT_PUMP = 1.55;
/** the heat pump runs from when the ground's water is at it, and sends both its waters off at once: one up to the rooms,
 *  the other down to the ground, with what it has taken from the first (summer) or without what it has given it (winter) */
const DOWNWARD = LATE + AT_PUMP;
/** each floor's rooms begin to change when the water has come to them, the lowest first; it takes so long, the air near
 *  the ceiling first */
const FILL = [2.5, 2.95, 3.4] as const;
const ON = 1.15;
/** the still (reduced motion): late in the first winter, every room warm */
const STILL_T = 7.4;
/** Heat is drawn from the ground (winter) and put into it (summer) from when the water sent down has come to it. For the
 *  same load it takes more than it gives, as the heat pump's own work goes in with it: (1 + 1/4) to (1 − 1/4) at a COP of 4 */
const GIVES = [2.9, 7.95] as const;
/** °C outside: the mild day it begins on, the winter's, the summer's */
const MILD = 18;
const COLD = -8;
const HOT = 31;
/** what the rooms are kept at, winter and summer; and what they come to in the turn of the season, with no water in their pipes */
const WITHIN = [22, 26] as const;
const ALONE = [18, 28] as const;
/** they begin to when the day outside has passed what they are at, colder or hotter, and are there before the water comes, s */
const ADRIFT = [
	[0.5, 2.7],
	[1.65, 2.8]
] as const;
/** and the ground's before it is asked for anything */
const UNDER = 13.8;
/** °C by a borehole to a unit of the field below: some 11° there as a winter ends and 19° as a summer does, in every year */
const PER_Q = 0.83;

/** a summer's sky is a clearer one than the grey of the photograph: a little more blue in it from the top of the picture
 *  down to where the roof begins, none by there */
const CLEAR = [0.3, 0.16, 0] as const;
const BLUE = '74, 138, 204';

type State = {
	/** 0 winter, 1 summer */
	d: 0 | 1;
	/** 0–1: what is left of the season before, in the rooms */
	old: number;
	/** 0–1: how far each floor's rooms have come into this one (left with the stair, right), the plant room, the store */
	rooms: Pair[];
	plant: number;
	store: number;
	/** the winter outside: frost on the lawn and the roof, the trees bare */
	frost: number;
	/** °C outside; and in the top floor's rooms, left and right */
	air: number;
	within: Pair;
};
/** the year at t s after the building has opened */
const yearAt = (t: number): State => {
	const n = Math.floor(t / HALF);
	const a = t - n * HALF;
	const d = (n % 2) as 0 | 1;
	const on = (k: number, late: number) => span(a, LATE + FILL[k] + late, LATE + FILL[k] + late + ON);
	const plant = LATE + AT_PUMP - 0.2;
	const rooms = FLOORS.map((k): Pair => [on(k, 0), on(k, 0.12)]);
	const outside = ease(span(a, 0, d ? 2.4 : 2.2));
	const [from, to] = [n ? (d ? COLD : HOT) : MILD, d ? HOT : COLD];
	const before = WITHIN[n ? 1 - d : 0];
	const alone = before + (ALONE[d] - before) * ease(span(a, ADRIFT[d][0], ADRIFT[d][1]));
	/** and with the season's colour in it a room is at what it is kept at again */
	const kept = (s: number) => alone + (WITHIN[d] - alone) * ease(s);
	return {
		d,
		old: n ? 1 - ease(a / OFF_ROOM) : 0,
		rooms,
		plant: ease(span(a, plant, plant + 1)),
		store: ease(span(a, plant + 0.4, plant + 1.4)),
		frost: d ? 1 - outside : outside,
		air: from + (to - from) * outside,
		within: [kept(rooms[2][0]), kept(rooms[2][1])]
	};
};

// ---- the water (`flow`: red how late it comes, green where in the swell, blue in fifties what it is)
/** up from the ground, down to it, out to the rooms, back from them */
const [UP, DOWN, OUT] = [1, 2, 3];
const ROLES = 5;
/** new water comes up over so long in a pipe, s; its front is so much brighter, and settles in so long */
const COME = 0.5;
const LEAD = 0.2;
const SETTLE = 1.4;
/** The slow swell that goes along with the water, for as long as it runs: s for one to pass, how much of the colour stays
 *  between two, and the part of it that is its front. The colour is so much brighter and darker with it, more in the pipes
 *  that carry the heat (winter: up from the ground and out to the rooms; summer: back from them and down to it) */
const SWELL = 3.4;
const STAYS = 0.9;
const HEAD = 0.36;
const GLEAM = { heat: 0.15, other: 0.08 } as const;

// ---- the ground: the temperature round a line that gives or takes heat, q/4πk · E1(r²/4αt), for each borehole and
// each time the heat was switched, summed. α in m² a second of the scene (a season is some eight of them).
const ALPHA = 0.55;
const e1 = (z: number) =>
	z < 1
		? -Math.log(z) - 0.57721566 + z * (0.99999193 + z * (-0.24991055 + z * (0.05519968 + z * (-0.00976004 + z * 0.00107857))))
		: (Math.exp(-z) / z) * ((z * (z + 2.334733) + 0.250621) / (z * (z + 3.330657) + 1.681534));
/** the switchings so far: when, and by how much the heat into the ground changed. The last six seasons; what the
 *  oldest of them left has spread out, and is let go little by little, so that nothing jumps when it drops out */
const switched = (t: number) => {
	const n = Math.floor(t / HALF);
	const out: Pair[] = [];
	for (let k = Math.max(0, n - 5); k <= n; k++) {
		const full = k % 2 ? 1.25 / 0.75 : -1;
		const q = n - k === 5 ? full * (1 - (t / HALF - n)) : full;
		for (const [at, dq] of [[GIVES[0], q], [GIVES[1], -q]]) if (t > k * HALF + at) out.push([k * HALF + at, dq]);
	}
	return out;
};
/** the field at a place along the section, no nearer to a borehole than `least` */
const fieldAt = (x: number, t: number, past: readonly Pair[], least: number) => {
	let q = 0;
	for (const h of HOLES) {
		const r2 = Math.max(least, Math.abs(x - h)) ** 2;
		for (const [at, dq] of past) q += dq * e1(r2 / (4 * ALPHA * Math.max(1e-3, t - at)));
	}
	return q;
};
const groundAt = (t: number) => UNDER + PER_Q * fieldAt(HOLES[0] + 0.35, t, switched(t), 0.14);
const GX = 150;
const GY = 40;
/** the part of the wide picture the ground's field is worked out over */
const FIELD = { x: 0, y: 1190, w: 1560, h: 860 };
const COLS = Array.from({ length: GX }, (_, i) => along(FIELD.x + ((i + 0.5) / GX) * FIELD.w));
/** how much of it a place takes: none at the lawn, all from some 3 m down; and it is let go under the basement */
const DEPTH = Array.from({ length: GY }, (_, j) =>
	COLS.map((x) => {
		const d = (x - EYE[0]) * S + EYE[2] * C;
		const y = EYE[1] - ((FIELD.y + ((j + 0.5) / GY) * FIELD.h - PY) * d) / F;
		return ease((-0.5 - y) / 2.6) * ease((9.5 - x) / 8);
	})
);
/** The field → how much of the season's plate shows. It begins where the soil is a little under 1° off what it was, some 2 m
 *  from a borehole as a season ends, and is whole by the pipe; between two boreholes the soil keeps its own colour. */
const SHOWS = { cool: [0.8, 3.9, 0.92], warm: [0.95, 6.5, 0.88] } as const;
const shade = (q: number, sign: 1 | -1) => {
	const [from, to, most] = sign > 0 ? SHOWS.warm : SHOWS.cool;
	return most * clamp((q - from) / (to - from)) ** 1.15;
};
/** m from a borehole within which what is seen of the field is even: its grout and the first of the soil */
const BORE = 0.32;

// ---- the readings: a name and under it its figure, in the type of the weather to come (prob-odds.ts)
const FACE = '"Bricolage Grotesque Variable", "Pretendard Variable", system-ui, sans-serif';
const NAME = (px: number) => `500 ${px}px ${FACE}`;
const FIGURE = (px: number) => `${px < 26 ? 400 : 300} ${px}px ${FACE}`;
const INK = 'rgba(23, 24, 27, 0.98)';
const ON_WALL = 'rgba(23, 24, 27, 0.88)';
const PAPER = 'rgba(255, 255, 255, 0.98)';
/** the soft shade behind the words in the soil */
const SHADE = 'rgba(22, 15, 10, 0.8)';
const DIM = '22, 15, 10';
/** the smallest a name and a figure under it go, px, and the smallest and the largest they go side by side in one line */
const LEAST = [12, 15] as const;
const LINE = [12, 14] as const;
/** px a reading keeps from the frame's edge */
const EDGE = 8;
const NAMES = { en: ['Outside', 'Inside', 'By the pipe'], ko: ['바깥', '실내', '관 옆 땅'] } as const;
/** and how far down the boreholes go, where there is room for it: smaller and fainter than any of the three */
const DEEP = { en: '150 m deep', ko: '깊이 150m' } as const;
const FAINT = 'rgba(255, 255, 255, 0.8)';
const degrees = (v: number) => `${v < 0 ? '−' : ''}${Math.abs(v)}°`;
/** Where they are, px of the wide picture: beside the top floor, over the neighbours' roofs; on the side wall of one of the top
 *  floor's rooms, right of what stands before it (in the right one that is less for the figure, `low`, than for the name over
 *  it) or, for one line, over it; by the first borehole, in the soil that turns first, under the basement's foot or beside it;
 *  or on the borehole's other side, before the second, in the even soil under the pipes that lead to them */
const SKY = { right: 552, y: 432, low: 492 };
const OVER_ROOF = { left: 566, right: 1100 };
const WALLS = [
	{ x: [1122, 1246], y: [458, 564], low: 1122, line: [1082, 1246, 462, 540] },
	{ x: [1660, 1877], y: [463, 601], low: 1762, line: [1660, 1880, 466, 538] }
] as const;
const [UNDER_FOOT, BESIDE] = [
	{ x: [608, 1200], y: [1532, 1690] },
	{ x: [608, 772], y: [1346, 1492] }
] as const;
const BETWEEN = { x: [222, 540], y: [1385, 1500] } as const;

/** The scene's last picture, in the middle of a year, for the painter that goes on from there (on a turned screen, on the page
 *  its link leads to, or back from it): it stands until that one's own plates are all in. One that none has taken for so
 *  long, s, is given back. */
const HELD_FOR = 5;
let left: { kit: Kit; off: ReturnType<typeof setTimeout> } | undefined;
const takeLeft = () => {
	const it = left;
	left = undefined;
	if (it) clearTimeout(it.off);
	return it?.kit;
};
/** in the middle of a year whose plates do not come for the box that is there now, the building is left open and dry after so long, s */
const PATIENCE = 6;
/** the box has kept its size for so long, s, before the plates are cut to it again */
const SETTLED = 0.18;

/** a canvas to work on, with its context; none, where the browser has no more to give */
const sheetOf = (w: number, h: number, read = false): Sheet | undefined => {
	if (typeof document === 'undefined') return;
	const c = document.createElement('canvas');
	[c.width, c.height] = [Math.max(1, w), Math.max(1, h)];
	const x = c.getContext('2d', { willReadFrequently: read });
	if (x) return { c, x };
	c.width = c.height = 1;
};
/** their memory given back, at once rather than when they are collected */
const drop = (...all: (Sheet | undefined)[]) => {
	for (const s of all) if (s) s.c.width = s.c.height = 1;
};

type Box = { x: number; y: number; w: number; h: number };
/** All that is made for one size of the box: each plate at the size it is drawn at, so that a frame only copies it; the
 *  pipes' px; and the picture without them as it was last put together. */
type Kit = {
	/** canvas px to a px of the wide picture, and where its corner lies; and the box it was made for */
	k: number;
	ox: number;
	oy: number;
	of: string;
	/** the part of the canvas each is needed in: under TOP (open), the building and the ground beside it (the seasons),
	 *  the lawn with what stands on it and the roof (frost) */
	whole: Box;
	part: Box;
	lawn: Box;
	/** open, warm, cool, frost; and which file each was cut from */
	cuts: (Sheet | undefined)[];
	from: string[];
	lit?: Lit;
	litFrom: string;
	/** when each place out of doors turns from one season to the other */
	turn?: Turn;
	/** where the pipes' px begin, px from the canvas's top */
	top: number;
	held?: Sheet;
	mask?: Sheet;
};
/** px of the figure, and of the name over it; or of both in one line, and no name over it; and which room's wall it is on.
 *  `wide`: of the one in the soil, how much of it is dimmed for it. The fourth is no reading: how deep it goes, in one line */
type Word = { i: 0 | 1 | 2 | 3; room?: 0 | 1; wide?: number; x: number; base: number; align: 'left' | 'right' | 'center'; px: number; name: number; ink: string };

export const makeRenewOne: MakePainter = ({ front: ctx, frame, lang: first }) => {
	let lang = first;
	const canvas = ctx.canvas;
	const me = claimAI(canvas);
	const active = () => ownsAI(canvas, me);
	const [wx, wy, ww] = WIN[frame];
	/** it goes on where it was: on a turned screen, and on the page its link leads to */
	const story = storyOf<number>(canvas, 'the open house');
	let view: View | undefined;
	/** s since the scene came in whole, and s the water has run */
	let clock = story.from ?? 0;
	let run = clock;
	let calm = false;
	let drawn = '';
	/** what the picture without its water was last put together for */
	let composed = '';
	/** 0–1: a painter that takes the scene over on its way lets its pictures in over a moment, if it has to wait for them: a
	 *  year's all at once, when all of them are there */
	let glow = clock > WAIT ? 0 : 1;
	/** s it has stood in the middle of a year without that year's plates; and, still, whether it has given up on them */
	let waited = 0;
	let bare = false;
	let late: ReturnType<typeof setTimeout> | undefined;

	const again = () => {
		drawn = '';
		if (calm) pump();
		else draw();
	};
	const plate = (part: string) => makePlate(frame, 'renew-one', part, active, again);
	/** open, warm, cool, frost */
	const plates = ['open', 'warm', 'cool', 'frost'].map(plate);
	const waters = ['pipe', 'chill'].map(plate);
	const flow = plate('flow');
	const photo = stagePhoto(canvas, frame, 'renew-one', active, again);

	let kit: Kit | undefined;
	/** what was made for the box before this one, or by the painter before: its picture, stretched, stands until this one's is there */
	let was = clock > OPENED ? takeLeft() : undefined;
	let settle = 0;
	/** the browser had no canvas to give: the photograph stands alone, and they are asked for again when the box changes */
	let short = false;
	const ground = sheetOf(GX, GY);
	const field = ground?.x.createImageData(GX, GY);
	let words: Word[] | undefined;
	/** how far the building may go up before a reading or the roof meets the frame's edge */
	let room = Infinity;

	const free = (t: Kit | undefined) => {
		if (!t) return;
		drop(...t.cuts, t.lit?.sheet, t.turn?.sheet, t.held, t.mask);
		t.cuts = [];
	};
	const letGo = () => {
		free(was);
		was = undefined;
	};
	const place = (v: View) => {
		const dpr = scaleOf(canvas, v);
		const [W, H] = [canvas.width, canvas.height];
		const of = [W, H, v.ox, v.oy, v.dw].join();
		if (kit?.of === of) return;
		if (kit?.held && kit.lit) {
			free(was);
			drop(...kit.cuts, kit.turn?.sheet, kit.mask);
			kit.cuts = [];
			kit.turn = undefined;
			was = kit;
		} else free(kit);
		const k = (v.dw / ww) * dpr;
		const [ox, oy] = [v.ox * dpr - wx * k, v.oy * dpr - wy * k];
		const box = (y0: number, x1: number, y1: number): Box => {
			const [y, w] = [clamp(Math.floor(oy + y0 * k), 0, H), clamp(Math.ceil(ox + x1 * k), 0, W)];
			return { x: 0, y, w, h: Math.max(0, clamp(Math.ceil(oy + y1 * k), 0, H) - y) };
		};
		kit = { k, ox, oy, of, whole: box(TOP, 9999, 9999), part: box(380, 1920, 9999), lawn: box(ROOF, 9999, 1300), cuts: [], from: [], litFrom: '', top: 0 };
		settle = was ? SETTLED : 0;
		short = false;
	};

	/** the pipes' px as the box and their pictures now are, a step at a time */
	function* litSteps(t: Kit, v: View, from: string): Generator<void, void> {
		const { y: top, w, h } = t.part;
		const read = sheetOf(w, h, true);
		if (!read) {
			short = true;
			return;
		}
		const dpr = scaleOf(canvas, v);
		/** a picture's px as they lie on the canvas; of the map, a place's own numbers, never a mixture of two places' */
		const look = (im: HTMLImageElement, own = false) => {
			read.x.imageSmoothingEnabled = !own;
			read.x.imageSmoothingQuality = 'high';
			read.x.clearRect(0, 0, w, h);
			read.x.drawImage(im, v.ox * dpr, v.oy * dpr - top, v.dw * dpr, v.dh * dpr);
			return read.x.getImageData(0, 0, w, h).data;
		};
		try {
			const map = look(flow.img()!, true);
			yield;
			const warm = look(waters[0].img()!);
			yield;
			const cool = look(waters[1].img()!);
			yield;
			const lit = layLit(w, h, rolesOf(map, warm, cool), 1, ROLES - 1, map, warm, cool, (a, b) => sheetOf(a, b, true));
			if (!lit) {
				short = true;
				return;
			}
			drop(t.lit?.sheet);
			t.lit = lit;
			t.litFrom = from;
			t.top = top;
		} finally {
			drop(read);
		}
	}
	/** when each place out of doors turns, a step at a time */
	function* turning(t: Kit): Generator<void, void> {
		const { lawn, whole, k, oy } = t;
		const [open, , , frost] = t.cuts;
		const turn = yield* turnSteps(
			lawn.w,
			lawn.h,
			k,
			(lawn.y - oy) / k,
			(x, w, h) => x.drawImage(open!.c, lawn.x - whole.x, lawn.y - whole.y, lawn.w, lawn.h, 0, 0, w, h),
			(x, w, h) => x.drawImage(frost!.c, 0, 0, w, h),
			sheetOf
		);
		if (turn) t.turn = turn;
		else short = true;
	}
	let making: { from: string; on: Generator<void, void> } | undefined;
	/** the next step of it; whether that was the last */
	const made = (from: string, on: () => Generator<void, void>) => {
		if (making?.from !== from) {
			making?.on.return();
			making = { from, on: on() };
		}
		if (!making.on.next().done) return;
		making = undefined;
		drawn = '';
	};

	/** The next piece that is still to be made for this box, or to be made again from a larger file; whether there was one.
	 *  Each takes about as long as a frame has: no more than one is made in a frame. */
	const step = (): boolean => {
		const [t, v] = [kit, view];
		if (!t || !v || short || t.whole.w < 1 || t.part.h < 1) return false;
		for (const [i, p] of plates.entries()) {
			const img = p.img();
			if (!img || t.from[i] === img.src) continue;
			const b = i === 0 ? t.whole : i === 3 ? t.lawn : t.part;
			const s = (t.cuts[i] ??= sheetOf(b.w, b.h));
			if (!s) {
				short = true;
				return false;
			}
			const dpr = scaleOf(canvas, v);
			s.x.imageSmoothingQuality = 'high';
			s.x.clearRect(0, 0, b.w, b.h);
			s.x.drawImage(img, v.ox * dpr - b.x, v.oy * dpr - b.y, v.dw * dpr, v.dh * dpr);
			t.from[i] = img.src;
			drawn = composed = '';
			return true;
		}
		if (!t.turn && t.from[0] && t.from[3]) {
			made(`turn ${t.of}`, () => turning(t));
			return true;
		}
		const imgs = [...waters, flow].map((p) => p.img());
		if (imgs.some((im) => !im)) return false;
		const from = [t.of, ...imgs.map((im) => im!.src)].join();
		if (t.litFrom === from) return false;
		made(from, () => litSteps(t, v, from));
		return true;
	};
	/** what the building opens on is there; and all that its year is made of, for this box */
	const opens = () => !!plates[0].img() && photo() && !short;
	const turns = () => !!kit && !short && [0, 1, 2, 3].every((i) => kit!.from[i]) && !!kit.turn && !!kit.lit;

	const trace = (to: CanvasRenderingContext2D, p: readonly Pair[]) => p.forEach(([x, y], i) => to[i ? 'lineTo' : 'moveTo'](x, y));
	const fill = (to: CanvasRenderingContext2D, shapes: readonly (readonly Pair[])[]) => {
		to.beginPath();
		for (const p of shapes) {
			trace(to, p);
			to.closePath();
		}
		to.fill();
	};
	/** rooms so far into their season, 0–1: from the ceiling down */
	const come = (to: CanvasRenderingContext2D, shapes: readonly (readonly Pair[])[], s: number) => {
		if (s <= 0) return;
		if (s >= 1) to.fillStyle = '#000';
		else {
			const ys = shapes[0].map(([, y]) => y);
			const g = to.createLinearGradient(0, Math.min(...ys), 0, Math.max(...ys));
			for (let i = 0; i <= 6; i++) g.addColorStop(i / 6, `rgba(0, 0, 0, ${ease(s * 1.9 - (0.9 * i) / 6).toFixed(3)})`);
			to.fillStyle = g;
		}
		fill(to, shapes);
	};

	/** the ground's field at t, as the warm plate's share or the cool one's; whether any of it shows */
	const heat = (t: number, past: readonly Pair[], sign: 1 | -1) => {
		if (!ground || !field || !past.length) return false;
		let most = 0;
		const line = COLS.map((x) => {
			const s = shade(sign * fieldAt(x, t, past, BORE), sign);
			most = Math.max(most, s);
			return s;
		});
		if (most < 0.004) return false;
		for (let j = 0; j < GY; j++) for (let i = 0; i < GX; i++) field.data[(j * GX + i) * 4 + 3] = 255 * line[i] * DEPTH[j][i];
		ground.x.putImageData(field, 0, 0);
		return true;
	};

	/** the building as it is at t, without the water in its pipes: the winter outside, the cooled rooms and ground, the
	 *  warmed ones */
	const compose = (n: Kit, y: State, t: number) => {
		const [{ whole, part, lawn, k, ox, oy }, [open, , , frost]] = [n, n.cuts];
		const held = (n.held ??= sheetOf(whole.w, whole.h));
		const mask = (n.mask ??= sheetOf(part.w, part.h));
		if (!held || !mask || !open) return (short = true);
		const on = held.x;
		on.globalAlpha = 1;
		on.drawImage(open.c, 0, 0);
		if (y.frost > 0.996 && frost) on.drawImage(frost.c, lawn.x - whole.x, lawn.y - whole.y);
		else if (y.frost > 0.004 && frost && n.turn) {
			turnTo(n.turn, y.frost);
			const { c } = n.turn.sheet;
			const [u, v] = [c.width / lawn.w, c.height / lawn.h];
			const to = mask.x;
			to.setTransform(1, 0, 0, 1, 0, 0);
			to.globalAlpha = 1;
			// as much of it at a time as the working sheet holds
			for (let j = 0; j < lawn.h; j += part.h)
				for (let i = 0; i < lawn.w; i += part.w) {
					const [w, h] = [Math.min(part.w, lawn.w - i), Math.min(part.h, lawn.h - j)];
					to.globalCompositeOperation = 'copy';
					to.imageSmoothingQuality = 'low';
					to.drawImage(c, i * u, j * v, w * u, h * v, 0, 0, w, h);
					to.globalCompositeOperation = 'source-in';
					to.drawImage(frost.c, i, j, w, h, 0, 0, w, h);
					on.drawImage(mask.c, 0, 0, w, h, lawn.x - whole.x + i, lawn.y - whole.y + j, w, h);
				}
		}
		const past = switched(t);
		// the cool first: where both show, in the ground, the warmer lies nearer to the boreholes
		for (const p of [1, 0] as const) {
			const soil = heat(t, past, p ? -1 : 1);
			const now = p === y.d;
			if (!soil && !(now ? y.plant || y.rooms[0][0] : y.old > 0.004)) continue;
			const to = mask.x;
			to.setTransform(1, 0, 0, 1, 0, 0);
			to.globalCompositeOperation = 'source-over';
			to.globalAlpha = 1;
			to.clearRect(0, 0, part.w, part.h);
			to.setTransform(k, 0, 0, k, ox - part.x, oy - part.y);
			if (soil) {
				to.save();
				to.beginPath();
				trace(to, SOIL);
				to.closePath();
				to.clip();
				// soft as it is, it needs no better than the plainest smoothing, and the best costs many times as much
				to.imageSmoothingQuality = 'low';
				to.drawImage(ground!.c, FIELD.x, FIELD.y, FIELD.w, FIELD.h);
				to.restore();
			}
			to.fillStyle = '#000';
			if (now) {
				ROOMS.forEach((r, i) => r.forEach((side, j) => come(to, side, y.rooms[i][j])));
				to.fillStyle = '#000';
				for (const [q, a] of [[PLANT, y.plant], [STORE, y.store]] as const) {
					to.globalAlpha = a;
					fill(to, [q]);
				}
			} else {
				to.globalAlpha = y.old;
				fill(to, INDOORS);
			}
			to.globalAlpha = 1;
			to.globalCompositeOperation = 'source-in';
			to.setTransform(1, 0, 0, 1, 0, 0);
			to.drawImage(n.cuts[p ? 2 : 1]!.c, 0, 0);
			on.drawImage(mask.c, part.x - whole.x, part.y - whole.y);
		}
	};

	// this frame's tables: how much of the warm picture a px of a pipe has, and how much of the cool one, by what it
	// carries and how late the water comes to it (256 × the one + the map's steps); how strong the swell is so far along; and
	// how bright, by what the pipe carries
	const strong = [new Float32Array(256 * ROLES), new Float32Array(256 * ROLES)];
	const swellAt = new Float32Array(256);
	const gleams = new Float32Array(256 * ROLES);
	const water = (lit: Lit, t: number) => {
		const n = Math.floor(t / HALF);
		const a = t - n * HALF;
		const d = n % 2;
		const old = n ? glow * (1 - ease(a / OFF)) : 0;
		/** whether the heat goes with it: the other way as the season's own water sets out */
		const carries = (role: number, s: number) => ((role === UP || role === OUT) === !s ? 1 : 0);
		const turned = n ? ease(span(a, LATE - 0.3, LATE + 0.3)) : 1;
		const heavy = (role: number) => carries(role, 1 - d) + (carries(role, d) - carries(role, 1 - d)) * turned;
		const rise = (u: number) => glow * ease(u / COME) * (1 + LEAD * (1 - ease((u - COME) / SETTLE)));
		for (let i = 0; i < 256; i++) {
			const late = (i / 255) * SPAN;
			for (let role = 1; role < ROLES; role++) {
				// winter's own water is the warm one and summer's the cool, but on the way down to the ground the other's
				const own = role === DOWN ? 1 - d : d;
				const u = a - (role === DOWN ? DOWNWARD : LATE) - late;
				strong[own][256 * role + i] = rise(u);
				strong[1 - own][256 * role + i] = old;
			}
			const x = frac(run / SWELL - i / 256);
			const s = x < HEAD ? ease(x / HEAD) : 1 - ease((x - HEAD) / (1 - HEAD));
			swellAt[i] = STAYS + (1 - STAYS) * s;
			for (let role = 1; role < ROLES; role++) gleams[256 * role + i] = 1 + (2 * s - 1) * (GLEAM.other + (GLEAM.heat - GLEAM.other) * heavy(role));
		}
		light(lit, strong[0], strong[1], swellAt, gleams);
	};

	/** where each reading stands in this box, and how large; one that finds no room is left out rather than cut */
	const readings = (v: View): Word[] => {
		const gap = clamp(v.W * 0.014, 8, 14);
		const [X, Y] = [(px: number) => v.ox + ((px - wx) / ww) * v.dw, (px: number) => v.oy + ((px - wy) / ww) * v.dw];
		const [most, small] = [Math.round(clamp(v.W * 0.031, 22, 34)), v.W < 370 ? 12 : v.W < 520 ? 13 : 15];
		const long = (font: string, all: readonly string[]) => {
			ctx.font = font;
			return Math.max(...all.map((s) => ctx.measureText(s).width));
		};
		const tall = (px: number, name: number) => (name ? Math.round(px * 0.98 + 2) + name * 0.76 : px * 0.74);
		/** the largest that goes into so much room: the figure (in `wf` of the width) under its name; or after it in one small line */
		const two = (i: 0 | 1 | 2, figures: readonly number[], w: number, h: number, from = most, wf = w) => {
			const f = figures.map(degrees);
			for (let px = from; px >= LEAST[1]; px--)
				for (let name = Math.min(small, Math.max(LEAST[0], Math.round(px * 0.6))); name >= LEAST[0]; name--)
					if (tall(px, name) <= h && long(FIGURE(px), f) <= wf && long(NAME(name), [NAMES[lang][i]]) <= w) return { px, name };
		};
		const one = (i: 0 | 1 | 2, figures: readonly number[], w: number, h: number) => {
			const f = figures.map((v) => `${NAMES[lang][i]} ${degrees(v)}`);
			for (let px = LINE[1]; px >= LINE[0]; px--) if (tall(px, 0) <= h && long(NAME(px), f) <= w) return { px, name: 0 };
		};
		const fit = (i: 0 | 1 | 2, figures: readonly number[], w: number, h: number, from = most) => two(i, figures, w, h, from) ?? one(i, figures, w, h);
		const out: Word[] = [];
		const air = [COLD, HOT, 28];
		let high = Y(ROOF) - 4;
		let side = Infinity;
		// outside: beside the building; where the sky there is too narrow, over the end of its roof
		const beside = X(SKY.right) - gap;
		const top = Math.max(2, Y(TOP - 60));
		let o = fit(0, air, beside - EDGE, Y(SKY.low) - top);
		if (o?.name && o.px >= 22) {
			const base = clamp(Y(SKY.y), top + tall(o.px, o.name), Y(SKY.low));
			out.push({ i: 0, x: beside, base, align: 'right', ...o, ink: INK });
			high = Math.min(high, base - tall(o.px, o.name) - 4);
			side = beside - Math.max(long(NAME(o.name), [NAMES[lang][0]]), long(FIGURE(o.px), air.map(degrees)));
		} else {
			const [x, base] = [Math.max(EDGE, X(OVER_ROOF.left)), Y(ROOF) - gap];
			o = fit(0, air, X(OVER_ROOF.right) - x, base - 3);
			if (o) {
				out.push({ i: 0, x, base, align: 'left', ...o, ink: INK });
				high = base - tall(o.px, o.name) - 4;
				side = x;
			}
		}
		const like = o?.px ?? most;
		// Inside: on the wall of a room that is in the picture with all of it. Both are measured: the figure under its name goes
		// before the two in one line, and the larger before the smaller. It is a little less than the day's, as the room is, and
		// ends on the right as that does.
		const inside: Word[] = [];
		for (const n of [0, 1] as const) {
			const { x, y, low, line } = WALLS[n];
			const [x0, x1, y0, y1] = [...x.map(X), ...y.map(Y)];
			if (x0 > EDGE && x1 < v.W - EDGE / 2 && y0 > 2) {
				const r = two(1, WITHIN, x1 - x0, (y1 - y0) * 0.98, Math.max(LEAST[1], Math.round(like * 0.85)), x1 - X(low));
				const base = r && y0 + (y1 - y0 - tall(r.px, r.name)) * 0.42 + tall(r.px, r.name);
				if (r) inside.push({ i: 1, room: n, x: x1, base: base!, align: 'right', ...r, ink: ON_WALL });
			}
			const [l0, l1, m0, m1] = [X(line[0]), X(line[1]), Y(line[2]), Y(line[3])];
			const r = l0 > EDGE && l1 < v.W - EDGE / 2 && m0 > 2 ? one(1, WITHIN, l1 - l0, m1 - m0) : undefined;
			if (r) inside.push({ i: 1, room: n, x: (l0 + l1) / 2, base: (m0 + m1) / 2 + tall(r.px, 0) / 2, align: 'center', ...r, ink: ON_WALL });
		}
		const [best] = inside.sort((a, b) => (b.name ? 1 : 0) - (a.name ? 1 : 0) || b.px - a.px);
		if (best) out.push(best);
		// By the pipe: under the basement's foot; or beside it, where there is room for how deep it goes at the foot of the picture
		const foot = Math.min(v.H, v.oy + v.dh) - Math.max(EDGE, gap);
		const at = ({ x, y }: typeof UNDER_FOOT | typeof BESIDE | typeof BETWEEN, share: number): Word | undefined => {
			const [left, right, a, b] = [Math.max(EDGE, X(x[0])), Math.min(v.W - EDGE, X(x[1])), Y(y[0]), Math.min(v.H - EDGE, Y(y[1]))];
			const g = fit(2, [Math.round(UNDER), 28], right - left, b - a, like);
			if (!g) return;
			const base = Math.min(b, a + tall(g.px, g.name) + (b - a - tall(g.px, g.name)) * share);
			// before the pipe it ends on the right, under the one in the sky; past it, it begins on the left
			const before = x[1] < SKY.right;
			const wide = g.name ? Math.max(long(NAME(g.name), [NAMES[lang][2]]), long(FIGURE(g.px), ['28°'])) : long(NAME(g.px), [`${NAMES[lang][2]} 28°`]);
			return { i: 2, x: before ? Math.min(right, beside) : left, base, align: before ? 'right' : 'left', ...g, wide, ink: PAPER };
		};
		const by = v.dw / ww > 0.42 ? at(BESIDE, 0.3) : undefined;
		const [mid, under] = [at(BETWEEN, 0), at(UNDER_FOOT, 0.35)];
		const deep = (g: Word): Word => ({ i: 3, x: g.x, base: foot, align: g.align, px: Math.max(LEAST[0], g.name - 2), name: 0, ink: FAINT });
		if (by?.name && foot - by.base > 6 * small) out.push(by, deep(by));
		else if (mid?.name && mid.px === like && foot - mid.base > 3 * small) out.push(mid, deep(mid));
		else {
			const g = under ?? at(BESIDE, 0.35);
			if (g) out.push(g);
		}
		// going up, the stage grows from the middle of its top: the words and the roof stay under its edge, the words off its sides
		const half = v.W / 2;
		room = Math.max(0, Math.min(high, side < half ? v.H * ((half - 2) / (half - Math.max(2, side)) - 1) : Infinity));
		return out;
	};
	/** the soil behind its reading, a little darker, and by nothing at the edge of the round it is darkest in the middle of */
	const dim = (x: number, y: number, rx: number, ry: number) => {
		ctx.save();
		ctx.translate(x, y);
		ctx.scale(rx, ry);
		const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
		for (let i = 0; i <= 5; i++) g.addColorStop(i / 5, `rgba(${DIM}, ${(0.4 * (1 - ease(i / 5))).toFixed(3)})`);
		ctx.shadowColor = 'transparent';
		ctx.fillStyle = g;
		ctx.fillRect(-1, -1, 2, 2);
		ctx.restore();
	};
	const speak = (air: number, within: Pair, soil: number, sure: number, indoors: number) => {
		if (!view) return;
		words ??= readings(view);
		const dpr = scaleOf(canvas, view);
		ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
		ctx.textBaseline = 'alphabetic';
		for (const { i, room: at = 0, x, base, align, px, name, ink, wide } of words) {
			const a = i ? indoors : sure;
			if (a < 0.01) continue;
			ctx.globalAlpha = a;
			if (wide) dim(align === 'right' ? x - wide / 2 : x + wide / 2, base - (name ? px * 0.72 : px * 0.36), wide / 2 + 2.2 * px, 1.9 * px);
			ctx.fillStyle = ink;
			ctx.textAlign = align;
			ctx.shadowColor = i > 1 ? SHADE : 'transparent';
			ctx.shadowBlur = i > 1 ? Math.max(6, px * 0.5) * dpr : 0;
			if (i === 3) {
				ctx.font = NAME(px);
				ctx.fillText(DEEP[lang], x, base);
				continue;
			}
			const figure = degrees(Math.round([air, within[at], soil][i]));
			if (!name) {
				ctx.font = NAME(px);
				ctx.fillText(`${NAMES[lang][i]} ${figure}`, x, base);
				continue;
			}
			ctx.font = FIGURE(px);
			// in the middle of a wall the sign hangs a little over: the two figures are what is seen there
			ctx.fillText(figure, x + (align === 'center' ? px * 0.09 : 0), base);
			ctx.font = NAME(name);
			ctx.fillText(NAMES[lang][i], x, base - Math.round(px * 0.98 + 2));
		}
		ctx.shadowColor = 'transparent';
		ctx.shadowBlur = 0;
	};

	/** The soil the turf's edge is made of, and the concrete of the walls and their insulation: pieces of the open picture,
	 *  of the height they are drawn at, laid side by side and mirrored so that they join. */
	const stuffs: { of?: string; soil?: CanvasPattern | null; wall?: CanvasPattern | null; pad?: CanvasPattern | null } = {};
	const stuff = (img: HTMLImageElement) => {
		if (stuffs.of === img.src) return stuffs;
		const scale = img.naturalWidth / ww;
		const piece = (x: number, y: number, w: number, h: number) => {
			const s = sheetOf(2 * w, 2 * h);
			if (!s) return null;
			for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
				s.x.setTransform(i ? -1 : 1, 0, 0, j ? -1 : 1, i ? 2 * w : 0, j ? 2 * h : 0);
				s.x.drawImage(img, (x - wx) * scale, (y - wy) * scale, w * scale, h * scale, 0, 0, w, h);
			}
			return ctx.createPattern(s.c, 'repeat');
		};
		return Object.assign(stuffs, { of: img.src, soil: piece(1940, 1050, 170, 26), wall: piece(1242, 700, 20, 150), pad: piece(793, 700, 7, 150) });
	};

	/** the cut on its way, p of 1: right of its edge the section, and at the edge what the wall and the turf are made of */
	const opening = (t: Kit, img: HTMLImageElement, p: number, base: () => void) => {
		const { k, ox, oy } = t;
		// from past the box's right side to past the foot of its left one
		const [xr, xl, yb] = [(canvas.width - ox) / k, -ox / k, (canvas.height - oy) / k];
		const far = PX - (F * S) / C;
		const end = Math.min(700, far + ((xl - far) * 735) / Math.max(735, yb - PY)) - 110;
		// nearly even, so that the building itself takes its time
		const go = p < 0.5 ? 0.5 * (2 * p) ** 1.25 : 1 - 0.5 * (2 - 2 * p) ** 1.25;
		const { edge, wall, lawn } = edgeAt(along(xr + 40 + (end - xr - 40) * go));
		ctx.save();
		ctx.setTransform(k, 0, 0, k, ox, oy);
		ctx.beginPath();
		trace(ctx, [...edge, [9999, 9999], [9999, TOP]]);
		ctx.closePath();
		ctx.clip();
		ctx.setTransform(1, 0, 0, 1, 0, 0);
		base();
		// what still stands keeps the daylight off the section close behind it
		ctx.setTransform(k, 0, 0, k, ox, oy);
		ctx.save();
		ctx.beginPath();
		for (const q of SECTION) {
			trace(ctx, q);
			ctx.closePath();
		}
		ctx.clip();
		ctx.lineJoin = 'round';
		// black alone: of any other colour, so faint, only the rounding would be left
		ctx.strokeStyle = '#000';
		const fade = 1 - ease(span(p, 0.86, 1));
		ctx.beginPath();
		trace(ctx, edge.filter((_, i) => i < 4 || i === edge.length - 1 || i % 5 === 0));
		ctx.globalAlpha = 0.027 * fade * glow;
		for (let i = 0; i < 28; i++) {
			ctx.lineWidth = 3 + 0.24 * i * i;
			ctx.stroke();
		}
		ctx.restore();
		// the thickness of it: the turf's roots and the soil they hold, then the wall's own concrete
		const { soil, wall: concrete, pad } = stuff(img);
		const band = (shape: readonly Pair[], made: CanvasPattern | null | undefined, plain: string, at: Pair) => {
			ctx.save();
			ctx.beginPath();
			trace(ctx, shape);
			ctx.closePath();
			ctx.clip();
			// it moves with the edge
			ctx.translate(...at);
			ctx.fillStyle = made ?? plain;
			ctx.fillRect(-4000, -4000, 8000, 8000);
			ctx.translate(-at[0], -at[1]);
			return () => ctx.restore();
		};
		const line = (p: readonly Pair[], wide: number, ink: string) => {
			ctx.beginPath();
			trace(ctx, p);
			ctx.lineWidth = wide;
			ctx.strokeStyle = ink;
			ctx.stroke();
		};
		ctx.lineJoin = 'round';
		ctx.globalAlpha = glow;
		if (lawn.edge.length > 1) {
			const done = band([...lawn.edge, ...[...lawn.lip].reverse()], soil, '#4a3f35', lawn.edge[0]);
			// the grass's own shade on its roots, and a little of the soil's where it breaks off
			line(lawn.edge, 5.5, 'rgba(52, 44, 28, 0.2)');
			line(lawn.edge, 2.6, 'rgba(48, 42, 26, 0.26)');
			line(lawn.lip, 2.4, 'rgba(44, 34, 24, 0.16)');
			done();
		}
		if (wall) {
			const done = band(wall, concrete, '#c4c3bd', wall[0]);
			// its insulation, on its outer side
			const at = (i: 0 | 3, u: number): Pair => [wall[i][0] + (wall[i ? 2 : 1][0] - wall[i][0]) * u, wall[i][1] + (wall[i ? 2 : 1][1] - wall[i][1]) * u];
			const inner: Pair[] = [at(0, 0.5), at(3, 0.5)];
			band([at(0, 0.07), inner[0], inner[1], at(3, 0.07)], pad, '#dcd3c1', wall[0])();
			line(inner, 1, 'rgba(60, 58, 52, 0.34)');
			line([wall[0], wall[3]], 1.4, 'rgba(255, 255, 252, 0.4)');
			line([wall[1], wall[2]], 2.6, 'rgba(30, 32, 34, 0.34)');
			done();
		}
		ctx.restore();
	};

	/** `s` of a summer's sky over the photograph's own */
	const clear = ({ k, ox, oy }: Kit, s: number) => {
		const [top, end] = [Math.max(0, oy + wy * k), oy + (ROOF - 4) * k];
		if (s < 0.004 || end - top < 60 * k) return;
		const g = ctx.createLinearGradient(0, top, 0, end);
		for (const [i, a] of CLEAR.entries()) g.addColorStop(i / (CLEAR.length - 1), `rgba(${BLUE}, ${(a * s).toFixed(4)})`);
		ctx.fillStyle = g;
		ctx.fillRect(Math.max(0, ox + wx * k), top, canvas.width, end - top);
	};

	/** What stood in another box, where it belongs in this one, below the row all the pictures share. Past its own edges the lawn
	 *  beside the building and the soil under it go on, mirrored, so that no other season shows there for the moment it stands. */
	const lend = (n: Kit, old: Kit) => {
		if (!old.held) return;
		const s = n.k / old.k;
		const [x, y] = [n.ox + (old.whole.x - old.ox) * s, n.oy + (old.whole.y - old.oy) * s];
		const [w, h] = [old.whole.w * s, old.whole.h * s];
		ctx.save();
		ctx.beginPath();
		ctx.rect(0, n.whole.y, canvas.width, canvas.height);
		ctx.clip();
		ctx.setTransform(s, 0, 0, s, x, y);
		ctx.drawImage(old.held.c, 0, 0);
		if (old.lit) {
			ctx.setTransform(s, 0, 0, s, n.ox - old.ox * s, n.oy - old.oy * s);
			lay(ctx, old.lit, old.top);
		}
		const [W, H] = [canvas.width, canvas.height];
		let [x0, x1, y0, y1] = [Math.ceil(x) + 1, Math.floor(x + w) - 1, Math.ceil(y) + 1, Math.floor(y + h) - 1];
		/** the strips that go on: what there is of the lawn on either side, of the soil under the building, of the sky over its roof */
		const strip = (px: number, most: number) => Math.round(clamp(px, 14 * n.k, most * n.k)) + 1;
		const [left, right] = [strip(n.ox + 556 * n.k - x0, 220), strip(x1 - n.ox - 1912 * n.k, 220)];
		const [low, high] = [strip(y1 - n.oy - 1590 * n.k, 90), strip(20 * n.k, 20)];
		/** so much of the canvas once more, the other way round, at the far side of its own edge */
		const fold = (px: number, py: number, pw: number, ph: number, edge: number, up = false) => {
			ctx.setTransform(up ? 1 : -1, 0, 0, up ? -1 : 1, up ? 0 : 2 * edge, up ? 2 * edge : 0);
			ctx.drawImage(canvas, px, py, pw, ph, px, py, pw, ph);
		};
		for (; x0 > 0; x0 -= left) fold(x0, 0, left, H, x0);
		for (; x1 < W; x1 += right) fold(x1 - right, 0, right, H, x1);
		for (; y1 < H; y1 += low) fold(0, y1 - low, W, low, y1, true);
		for (; y0 > n.whole.y; y0 -= high) fold(0, y0, W, high, y0, true);
		ctx.restore();
	};

	const draw = () => {
		if (!active() || !view) return;
		const at = calm ? OPENED + STILL_T : clock;
		const p = span(at, WAIT, WAIT + OPEN);
		const t = at - OPENED;
		const img = opens() ? plates[0].img() : undefined;
		const n = kit;
		const ready = turns();
		const y = t > 0 && n && (ready || was) ? yearAt(t) : undefined;
		// In the middle of a year, with nothing of it to show yet: no other day's building and no other day's readings.
		const waits = t > 0 && !y && !bare;
		// the same picture as the one that is up: nothing to do
		const now = !photo() ? 'none' : waits ? 'waits' : y ? '' : p <= 0 || !img || !n ? 'closed' : p < 1 ? `cut ${p}` : `open ${glow} ${span(at, WAIT + OPEN, OPENED)}`;
		if (now && now === drawn) return;
		drawn = now;
		ctx.save();
		ctx.setTransform(1, 0, 0, 1, 0, 0);
		ctx.globalAlpha = 1;
		ctx.clearRect(0, 0, canvas.width, canvas.height);
		const base = () => {
			const cut = n?.from[0] ? n.cuts[0] : undefined;
			ctx.globalAlpha = glow;
			if (cut) ctx.drawImage(cut.c, n!.whole.x, n!.whole.y);
			else if (img && n) {
				// the box has just changed: straight from the file, until it is cut to it again
				const dpr = scaleOf(canvas, view!);
				ctx.save();
				ctx.beginPath();
				ctx.rect(0, n.whole.y, canvas.width, canvas.height);
				ctx.clip();
				ctx.imageSmoothingQuality = 'low';
				ctx.drawImage(img, view!.ox * dpr, view!.oy * dpr, view!.dw * dpr, view!.dh * dpr);
				ctx.restore();
			}
			ctx.globalAlpha = 1;
		};
		const lent = !!was;
		if (now !== 'none' && now !== 'closed' && now !== 'waits' && n) {
			const summer = y ? ease(span(y.air, MILD, HOT)) : 0;
			if (y && !ready) {
				lend(n, was!);
				clear(n, summer);
			} else if (y) {
				if (was && glow < 1) {
					lend(n, was);
					clear(n, summer * (1 - glow));
				}
				// The rooms and the frost as often as they change; the ground, slow, a dozen times a second.
				const state = [Math.round(t * 12), y.old, ...y.rooms.flat(), y.plant, y.store, y.frost].map((q) => q.toFixed(3)).join();
				if (state !== composed || !n.held) {
					compose(n, y, t);
					composed = state;
				}
				if (glow >= 1) letGo();
				if (short) base();
				else {
					ctx.globalAlpha = glow;
					ctx.drawImage(n.held!.c, n.whole.x, n.whole.y);
					clear(n, summer);
					ctx.globalAlpha = 1;
					water(n.lit!, t);
					lay(ctx, n.lit!, n.top);
				}
			} else if (p < 1 && img) opening(n, img, p, base);
			else base();
		}
		if (now !== 'none' && now !== 'waits') {
			// the readings go on where the picture has; where it comes in, they come with it
			const sure = lent ? 1 : glow;
			speak(y ? y.air : MILD, y ? y.within : [WITHIN[0], WITHIN[0]], y ? groundAt(t) : UNDER, y ? sure : 1, now === 'closed' ? 0 : (calm ? 1 : ease(span(at, WAIT + OPEN, OPENED))) * sure);
		}
		ctx.restore();
	};

	/** the still: all it is made of, a piece a frame, and then the picture */
	let pumping = 0;
	const pump = () => {
		if (pumping || !calm || !active()) return;
		const more = step();
		draw();
		if (!bare && !turns())
			late ??= setTimeout(() => {
				if (!calm || turns() || !active()) return;
				bare = true;
				letGo();
				again();
			}, PATIENCE * 1000);
		if (more)
			pumping = requestAnimationFrame(() => {
				pumping = 0;
				pump();
			});
	};

	/** on the landing the picture comes in band by band (Landing.svelte): 1 it is in whole, 0 none of it is, −1 on its
	 *  way; on an area's own page it is there from the start */
	const holder = canvas.closest?.('.frame') as HTMLElement | null;
	const shown = () => {
		const clip = holder?.style.clipPath;
		if (!clip || clip === 'none') return 1;
		return [...clip.matchAll(/(-?[\d.]+)% [\d.]+%/g)].some((m) => +m[1] < 99.9) ? -1 : 0;
	};
	/** left for a while, the building stands closed again, and opens when it is next seen */
	const eye = watch(canvas);

	/** a reading drawn before its face has come in is drawn again in it */
	const faces = () => {
		if (typeof document === 'undefined') return;
		for (const f of [NAME(15), FIGURE(22), FIGURE(30)])
			document.fonts?.load(f, `−0123456789° ${NAMES[lang].join('')}`).then(
				() => {
					if (!active()) return;
					words = undefined;
					again();
				},
				() => {}
			);
	};
	faces();

	return {
		get room() {
			return view && words ? room : Infinity;
		},
		resize(v) {
			view = v;
			words = undefined;
			place(v);
			for (const p of [...plates, ...waters]) p.want(v, scaleOf(canvas, v));
			flow.want(v, 0);
			if (clock <= OPENED && opens()) glow = 1;
			again();
		},
		frame(_, dt) {
			if (!view) return;
			calm = false;
			const s = shown();
			const at = eye.step(dt);
			if (at !== 'on') {
				[clock, glow] = [0, 1];
				letGo();
			}
			// it waits closed until it is in whole and the picture it opens on has come, and open until its year's have
			if (clock > OPENED ? turns() : opens()) glow = Math.min(1, glow + dt / 0.5);
			waited = clock > OPENED && !turns() && settle <= 0 ? waited + dt : 0;
			if (waited > PATIENCE) {
				[clock, glow, waited] = [OPENED, 0, 0];
				letGo();
			}
			if (at !== 'away' && (clock > 0 || s === 1)) {
				const next = clock + dt;
				if (next <= WAIT || (opens() && (next > OPENED ? turns() : clock > WAIT || !!kit?.from[0]))) clock = next;
			}
			run += dt;
			story.keep(clock);
			// Nothing is made while the cut is passing, nor while the box is still changing.
			settle -= dt;
			if (settle <= 0 && !(clock > WAIT && clock < WAIT + OPEN)) step();
			draw();
		},
		still() {
			calm = true;
			clock = Math.max(clock, OPENED + STILL_T);
			run = STILL_T;
			glow = 1;
			story.keep(clock);
			pump();
		},
		speak(now) {
			lang = now;
			words = undefined;
			faces();
			again();
		},
		dispose() {
			leaveAI(canvas, me);
			cancelAnimationFrame(pumping);
			clearTimeout(late);
			making?.on.return();
			const last = clock <= OPENED ? undefined : turns() && kit?.held ? kit : was;
			for (const t of [kit, was]) if (t !== last) free(t);
			if (last) {
				drop(...last.cuts, last.turn?.sheet, last.mask);
				last.cuts = [];
				last.turn = undefined;
				last.mask = undefined;
				free(takeLeft());
				left = { kit: last, off: setTimeout(() => free(takeLeft()), HELD_FOR * 1000) };
			}
			drop(ground);
			kit = was = undefined;
		}
	};
};
