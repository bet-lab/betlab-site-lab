// Renewable energy systems: one building cut open (its photograph: scenes.ts `chosenPhoto`). A plain office block on its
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
//
// It is told by a clock, year after year; or by the reader's scroll (scenes.ts `tells`), and then once: opened, a winter, a
// summer, forward and back. Every moment is the clock's own either way (`momentOf`); only the swell in the pipes, which
// goes on while the reader stands still, has a time of its own there.
import type { FrameId, MakePainter, View } from '../scenes.js';
import { claimAI, leaveAI, ownsAI } from './ai-owner.js';
import { makePlate, scaleOf, stagePhoto } from './ai-plate.js';
import { lay, layLit, light, rolesOf, TALL, type Lit, type Sheet } from './lit-cells.js';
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
/** the windows on the building's side */
const SIDES = new Set<Pair[]>(ROOMS.map(([[, q]]) => q));
/** which floor's rooms, and which of the floor's, each of the first of them is */
const ROOM_OF = ROOMS.flatMap((r, i) => r.flatMap((side, j) => side.map((): Pair => [i, j])));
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
/** °C by a borehole to a unit of the field below: some 11 °C there as a winter ends and 19 °C as a summer does, in every year */
const PER_Q = 0.83;

/** a summer's sky is a clearer one than the grey of the photograph: a little more blue in it from the top of the picture
 *  down to where the roof begins, none by there */
const CLEAR = [0.3, 0.16, 0] as const;
const BLUE = '74, 138, 204';

// ---- told by the scroll: the clock's moment for each share of the story. The cut follows the reader's hand, as far across the
// picture for every px of theirs. Then the two seasons: outdoors, and the water on its way up; from the heat pump to the
// lowest rooms; floor by floor; and the ground, which the clock takes its time over, in less. All of it stays in the clock's
// own order. It ends just before the summer does, while the water still runs.
/** s into a season, and how far through its share of the story that is */
const SEASON: readonly Pair[] = [[0, 0], [2.5, 0.3], [3.45, 0.41], [5.6, 0.7], [HALF, 1]];
const ENDS = 2 * HALF - 0.1;
/** the shares at which the cut sets out and has passed, the readings are up, the summer begins and it is all there */
const [SETS_OUT, PASSED, READ, TURNS, DONE] = [0.03, 0.33, 0.35, 0.68, 0.98];
/** the cut at `p` of its time is so far across, nearly even, so that the building itself takes its time; and the other way round */
const across = (p: number) => (p < 0.5 ? 0.5 * (2 * p) ** 1.25 : 1 - 0.5 * (2 - 2 * p) ** 1.25);
const timeOf = (go: number) => (go < 0.5 ? 0.5 * (2 * go) ** 0.8 : 1 - 0.5 * (2 - 2 * go) ** 0.8);
const season = (share: number) => {
	const i = Math.max(1, SEASON.findIndex(([, b]) => share <= b));
	const [[t0, a], [t1, b]] = [SEASON[i - 1], SEASON[i]];
	return t0 + (t1 - t0) * span(share, a, b);
};
const momentOf = (tell: number) => {
	if (tell <= PASSED) return WAIT + OPEN * timeOf(span(tell, SETS_OUT, PASSED));
	if (tell <= READ) return WAIT + OPEN + REST * span(tell, PASSED, READ);
	return OPENED + (tell < TURNS ? season(span(tell, READ, TURNS)) : Math.min(ENDS, HALF + season(span(tell, TURNS, DONE))));
};
/** what was waited for is caught up with at so many stories a second */
const CATCHES = 1.6;
/** of the picture's three parts so many are brought up to date in a frame */
const PARTS = 2;
/** s the water has run in the pipes, whichever painter has them */
let ran = 0;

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
/** and the two parts of that the cut face takes: beside the basement, and under it */
const EARTH = [
	[FIELD.x, FIELD.y - 4, 792, 1410],
	[FIELD.x, 1396, 1520, FIELD.y + FIELD.h]
] as const;
const COLS = Array.from({ length: GX }, (_, i) => along(FIELD.x + ((i + 0.5) / GX) * FIELD.w));
/** how much of it a place takes: none at the lawn, all from some 3 m down; and it is let go under the basement */
const DEPTH = Array.from({ length: GY }, (_, j) =>
	COLS.map((x) => {
		const d = (x - EYE[0]) * S + EYE[2] * C;
		const y = EYE[1] - ((FIELD.y + ((j + 0.5) / GY) * FIELD.h - PY) * d) / F;
		return ease((-0.5 - y) / 2.6) * ease((9.5 - x) / 8);
	})
);
/** The field → how much of the season's plate shows. It begins where the soil is a little under 1 °C off what it was, some 2 m
 *  from a borehole as a season ends, and is whole by the pipe; half way between two boreholes some 4 % of it show at the most in winter, and 10 % in summer from the third
 *  year on. */
const SHOWS = { cool: [0.8, 3.9, 0.92], warm: [0.95, 6.5, 0.88] } as const;
const shade = (q: number, sign: 1 | -1) => {
	const [from, to, most] = sign > 0 ? SHOWS.warm : SHOWS.cool;
	return most * clamp((q - from) / (to - from)) ** 1.15;
};
/** m from a borehole within which what is seen of the field is even: its grout and the first of the soil */
const BORE = 0.32;

// ---- the readings: a name and under it its figure
const FACE = '"Bricolage Grotesque Variable", "Pretendard Variable", system-ui, sans-serif';
const NAME = (px: number) => `500 ${px}px ${FACE}`;
const FIGURE = (px: number) => `${px < 26 ? 400 : 300} ${px}px ${FACE}`;
const INK = 'rgba(23, 24, 27, 0.98)';
const ON_WALL = 'rgba(23, 24, 27, 0.92)';
const PAPER = 'rgba(255, 255, 255, 0.98)';
/** the soft shade behind the words in the soil */
const SHADE = 'rgba(22, 15, 10, 0.8)';
const DIM = '22, 15, 10';
/** and the light one behind those on the wall, which gets darker toward the room's far end: how wide, px */
const LIT = 'rgba(244, 243, 239, 0.9)';
const GLOWS = 9;
/** the smallest a name and a figure under it go, px, and the smallest and the largest they go side by side in one line */
const LEAST = [12, 15] as const;
/** the day's figure stands beside the building at this and more, px; down to the other, only where it has no room under its name
 *  over the roof */
const [SMALL, SMALLEST] = [22, 17];
/** and a figure on a wall, which is a narrow place on a phone */
const LEAST_IN = 12;
const LINE = [12, 14] as const;
/** and one line goes a little under that before there is none: in a picture as narrow as a phone's, and in any for as long as other
 *  letters, which may be wider, stand in for the faces */
const LAST_LINE = [11.5, 11] as const;
/** a name's ink over its foot, in sizes of its letter, at the most (Hangul's) */
const NAME_TOP = 0.8;
/** a room's figure so many px under what it is meant to be stays in the room it is meant for; any less, and the other is tried */
const GIVES_WAY = 3;
/** px a reading keeps from the frame's edge; and the day's, where it would have to leave its place for the rest of them */
const EDGE = 8;
const LESS = 3;
/** px from the foot of the name to the foot of the figure under it; and the least it can be */
const stepOf = (px: number) => Math.round(px * 0.98 + 2);
const [CLOSE, CLOSEST, TOUCHING] = [0.95, 0.9, 0.82];
const NAMES = { en: ['Outside', 'Inside', 'By the pipe'], ko: ['바깥', '실내', '관 옆 땅'] } as const;
/** and how far down the boreholes go, where there is room for it: smaller and fainter than any of the three */
const DEEP = { en: '150 m deep', ko: '깊이 150 m' } as const;
const FAINT = 'rgba(255, 255, 255, 0.8)';
const degrees = (v: number) => `${v < 0 ? '−' : ''}${Math.abs(v)}\u00a0°C`;
/** all that each of the three says in a year, °C: the widest of it is what its place has to hold */
const through = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
const SAYS = [through(COLD, HOT), through(ALONE[0], ALONE[1]), through(11, 19)] as const;
/** Where they are, px of the wide picture: beside the top floor, over the neighbours' roofs; on the side wall of one of the top
 *  floor's rooms, right of what stands before it (in the right one that is less for the figure, `low`, than for the name over
 *  it) or over it (`over`: between the lamp and the chair, or, further left, the screen: a low place, where the two lines may
 *  stand close; `tight`: for the smallest, in a picture that has no more room, up to the lamp's end if it must; `line`: for the
 *  two in one line); by the first borehole, in the soil that turns first, under the basement's foot or beside it;
 *  or on the borehole's other side, before the second, in the even soil under the pipes that lead to them. In the right room the
 *  figure stands clear of the chair before the wall */
const SKY = { right: 552, y: 432, low: 492 };
const OVER_ROOF = { left: 566, right: 1250 };
const WALLS = [
	{ x: [1122, 1246], y: [458, 564], low: 1122, over: [], tight: undefined, line: [1082, 1246, 462, 540] },
	{ x: [1660, 1877], y: [463, 601], low: 1780, over: [
		{ low: 1732, y: [462, 550] },
		{ low: 1660, y: [462, 534] }
	], tight: { low: 1725, y: [450, 554], lamp: 462 }, line: [1660, 1880, 466, 538] }
] as const;
/** where one line may begin if it has no room on the side wall: on the wall at the back, from the bookcase on */
const ON_BACK = [1082, 1612] as const;
const [UNDER_FOOT, BESIDE] = [
	{ x: [608, 1320], y: [1532, 1690] },
	{ x: [608, 772], y: [1346, 1492] }
] as const;
/** beside it the figure may come closer to the basement's wall than the name; and where it would still be much smaller than it is
 *  meant to be, it has all of the soil from the pipe to the wall */
const TO_WALL = 782;
const ALL_SOIL = [602, 788] as const;
const BETWEEN = { x: [209, 540], y: [1385, 1500] } as const;
/** and one line there may go on to the pipe; it keeps so many px from the other borehole's, where it can */
const TO_PIPE = 560;
const APART = 4;
/** the first borehole's nearer pipe: with it out of the picture nothing there is by a pipe */
const NEAR_PIPE = 586;

/** a picture that stands in one of the two windows, and which */
type Shot = { im: HTMLImageElement; win: (typeof WIN)[FrameId] };
/** What a painter leaves for the one that goes on from there (on a turned screen, on the page its link leads to, or back from
 *  it), to stand until that one's own is in: the scene's last picture, if it was in the middle of a year; and, from when the
 *  cut set out, the building cut open and the closed one, in the window they were seen in. Left by one and taken by none for
 *  so long, s, it is given back. `told`: how far the story was, told by the scroll. */
type Left = { kit?: Kit; open?: Shot; shut?: Shot; told?: number };
const HELD_FOR = 5;
let left: (Left & { off: ReturnType<typeof setTimeout> }) | undefined;
const takeLeft = (): Left | undefined => {
	const it = left;
	left = undefined;
	if (it) clearTimeout(it.off);
	return it;
};
/** in the middle of a year whose plates do not come for the box that is there now, the building is left open and dry after so long, s */
const PATIENCE = 6;
/** the box has kept its size for so long, s, before the plates are cut to it again */
const SETTLED = 0.18;
/** a photograph that has only just come in may not be on the screen yet: what stood for it does so for so much longer, s */
const FAIR = 0.15;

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
const meets = (a: Box, b: Box) => a.w > 0 && b.w > 0 && a.h > 0 && b.h > 0 && a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
/** the pipes' px, a band of the view after another, and where each band begins, px from the canvas's top */
type Water = { lit: Lit; top: number }[];
const dry = (all: Water = []) => drop(...all.map(({ lit }) => lit.sheet));
/** px of the view a band has at most, about; it is made of whole runs' heights (lit-cells.ts) */
const BAND = 900_000;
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
	lit?: Water;
	litFrom: string;
	/** when each place out of doors turns from one season to the other */
	turn?: Turn;
	/** where each of INDOORS is on the canvas, and the ground's field */
	rooms: Box[];
	/** those of them seen from the side, behind trees */
	sides: Box[];
	earth: Box[];
	/** the picture, a sheet to put it together on (both of the size of `whole`), and what of the year it shows */
	held?: Sheet;
	mask?: Sheet;
	shows?: Shows;
};
/** What the picture stands at. Its parts are brought up to date in turn, each by itself: the outdoors, the rooms, the ground. */
type Shows = {
	/** the day the rooms are at, and how each of them is told from its last */
	rooms: State;
	each: string[];
	/** s of the year the ground is at, and the step of it */
	soil: number;
	step: number;
	/** 0–1: how much of the winter is out of doors, and how much of the summer in the sky */
	frost: number;
	sky: number;
	/** s of the year now */
	at: number;
	/** frames each part has waited for its turn */
	wait: number[];
};
/** px of the figure, and of the name so far (`step`) over it; or of both in one line, and no name over it; and which room's wall it is on.
 *  `wide`: of what stands in the soil, how much of that is dimmed for it. The fourth is no
 *  reading: how deep it goes, in one line */
type Word = { i: 0 | 1 | 2 | 3; room?: 0 | 1; wide?: number; x: number; base: number; align: 'left' | 'right'; px: number; name: number; step?: number; ink: string };

export const makeRenewOne: MakePainter = ({ front: ctx, frame, lang: first }) => {
	let lang = first;
	const canvas = ctx.canvas;
	const me = claimAI(canvas);
	const active = () => ownsAI(canvas, me);
	const [wx, wy, ww] = WIN[frame];
	/** it goes on where it was: on a turned screen, and on the page its link leads to */
	const story = storyOf<number>(canvas, 'the open house');
	let view: View | undefined;
	/** s since the scene came in whole */
	let clock = story.from ?? 0;
	let calm = false;
	/** told by the scroll: how far, 0–1; whether the reader is ahead of it, something having been waited for; and the frames
	 *  since a piece was last made while the cut was moving */
	let told: number | undefined;
	let behind = false;
	let since = 0;
	/** what the canvas shows; and, of a year on its way, the box it was last painted for as a whole (since then only where it changed) */
	let drawn = '';
	let kept = '';
	/** 0–1: how far a year's picture has come in over what stood there while it was waited for: all at once, when all it is
	 *  made of is there. The building opens at once. */
	let glow = clock > OPENED ? 0 : 1;
	/** s it has stood in the middle of a year without that year's plates; and, still or told by the scroll, whether it has given up on them */
	let waited = 0;
	let bare = false;
	let late: ReturnType<typeof setTimeout> | undefined;

	const again = () => {
		drawn = kept = '';
		if (calm) pump();
		else draw();
	};
	const plate = (part: string) => makePlate(frame, 'renew-one', part, active, again);
	/** open, warm, cool, frost */
	const plates = ['open', 'warm', 'cool', 'frost'].map(plate);
	const waters = ['pipe', 'chill'].map(plate);
	const flow = plate('flow');
	const shut = canvas.parentElement?.querySelector<HTMLImageElement>(`img.${frame}`) ?? undefined;
	const photo = stagePhoto(canvas, frame, 'renew-one', active, again);

	let kit: Kit | undefined;
	/** what the painter before left: its building stands, open and closed, until the files for this window are in */
	let before = clock > WAIT ? takeLeft() : undefined;
	/** what was made for the box before this one, or by the painter before: its picture, stretched, stands until this one's is there */
	let was = before?.kit;
	/** the closed building of the painter before, laid out for this box; and s this window's own has been in */
	let plain: (Sheet & { of: string }) | undefined;
	let fair = photo() ? FAIR : 0;
	let settle = 0;
	/** the browser had no canvas to give: the photograph stands alone, and they are asked for again when the box changes */
	let short = false;
	const ground = sheetOf(GX, GY);
	const field = ground?.x.createImageData(GX, GY);
	let words: Word[] | undefined;
	/** the faces they are set in have come */
	let faced = false;
	/** and what of the canvas each of them takes, with its shade */
	let spots: Box[] = [];
	/** how far the building may go up before a reading or the roof meets the frame's edge */
	let room = Infinity;

	const free = (t: Kit | undefined) => {
		if (!t) return;
		drop(...t.cuts, t.turn?.sheet, t.held, t.mask);
		dry(t.lit);
		t.cuts = [];
	};
	const letGo = () => {
		free(was);
		was = undefined;
	};
	/** the still waits for its plates no longer, or again */
	const patient = () => {
		clearTimeout(late);
		late = undefined;
		bare = false;
	};
	const place = (v: View) => {
		const dpr = scaleOf(canvas, v);
		const [W, H] = [canvas.width, canvas.height];
		const of = [W, H, v.ox, v.oy, v.dw].join();
		if (kit?.of === of) return;
		// what was on its way for the box before is of no use to this one
		making?.on.return();
		making = undefined;
		patient();
		if (clock > OPENED && kit?.held && kit.lit) {
			free(was);
			drop(...kit.cuts, kit.turn?.sheet, kit.mask);
			kit.cuts = [];
			kit.turn = undefined;
			was = kit;
		} else free(kit);
		const k = (v.dw / ww) * dpr;
		const [ox, oy] = [v.ox * dpr - wx * k, v.oy * dpr - wy * k];
		const box = (x0: number, y0: number, x1: number, y1: number, more = 0): Box => {
			const [x, y] = [clamp(Math.floor(ox + x0 * k) - more, 0, W), clamp(Math.floor(oy + y0 * k) - more, 0, H)];
			return { x, y, w: Math.max(0, clamp(Math.ceil(ox + x1 * k) + more, 0, W) - x), h: Math.max(0, clamp(Math.ceil(oy + y1 * k) + more, 0, H) - y) };
		};
		const rooms = INDOORS.map((q) => {
			const [xs, ys] = [q.map(([x]) => x), q.map(([, y]) => y)];
			return box(Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys), 1);
		});
		kit = {
			k,
			ox,
			oy,
			of,
			whole: box(-9999, TOP, 9999, 9999),
			part: box(-9999, 380, 1920, 9999),
			lawn: box(-9999, ROOF, 9999, 1300),
			cuts: [],
			from: [],
			litFrom: '',
			rooms,
			sides: rooms.filter((_, i) => SIDES.has(INDOORS[i])),
			earth: EARTH.map(([x0, y0, x1, y1]) => box(x0, y0, x1, y1))
		};
		settle = was ? SETTLED : 0;
		short = false;
	};

	/** What a picture does not reach of its sheet, whose corner lies at `o` on the canvas, from its own edges (left, right, top,
	 *  bottom) on: the lawn beside the building and the soil under it go on, mirrored, and over it, up to `top`, the sky. */
	const goOn = (to: CanvasRenderingContext2D, n: Kit, o: Pair, [x0, x1, y0, y1]: number[], top: number, sky: number) => {
		const { width: W, height: H } = to.canvas;
		const [ox, oy] = [n.ox - o[0], n.oy - o[1]];
		// (of a picture that reaches past the canvas, only what lies on it can be taken)
		[x0, x1] = [Math.max(x0, 0), Math.min(x1, W)];
		/** the strips that go on: what there is of the lawn on either side, of the soil under the building, of the sky over its roof */
		const strip = (px: number, most: number) => Math.round(clamp(px, 14 * n.k, most * n.k)) + 1;
		const [west, east] = [ox + 430 * n.k - x0, x1 - ox - 1912 * n.k];
		let [left, right] = [strip(west, 220), strip(east, 220)];
		const [low, high] = [strip(y1 - oy - 1590 * n.k, 90), strip(sky * n.k, sky)];
		/** so much of the canvas once more, the other way round, at the far side of its own edge */
		const fold = (px: number, py: number, pw: number, ph: number, edge: number, up = false) => {
			to.setTransform(up ? 1 : -1, 0, 0, up ? -1 : 1, up ? 0 : 2 * edge, up ? 2 * edge : 0);
			to.drawImage(to.canvas, px, py, pw, ph, px, py, pw, ph);
		};
		// a folded phone's picture, for the moment in which the phone is unfolded, ends in the building's wall, which would come
		// back striped, or a little beside it: a side with so little lawn takes the other's, where there is more of it
		const thin = 80 * n.k;
		if (x0 > 0 && west < thin && east > west) {
			fold(x1 - right, 0, right, H, (x0 + x1 - right) / 2);
			x0 -= left = right;
		} else if (x1 < W && east < thin && west > east) {
			fold(x0, 0, left, H, (x0 + left + x1) / 2);
			x1 += right = left;
		}
		for (; x0 > 0; x0 -= left) fold(x0, 0, left, H, x0);
		for (; x1 < W; x1 += right) fold(x1 - right, 0, right, H, x1);
		for (; y1 < H; y1 += low) fold(0, y1 - low, W, low, y1, true);
		for (; y0 > top; y0 -= high) fold(0, y0, W, high, y0, true);
		to.setTransform(1, 0, 0, 1, 0, 0);
	};
	/** a picture of either window where it belongs in this box, on a sheet whose corner lies at `o`; and where its edges are */
	const spread = (to: CanvasRenderingContext2D, n: Kit, { im, win: [x, y, w] }: Shot, o: Pair) => {
		const [x0, y0, wide] = [n.ox + x * n.k - o[0], n.oy + y * n.k - o[1], w * n.k];
		const tall = (wide * im.naturalHeight) / im.naturalWidth;
		to.imageSmoothingQuality = 'high';
		to.drawImage(im, x0, y0, wide, tall);
		return [Math.ceil(x0) + 1, Math.floor(x0 + wide) - 1, Math.ceil(y0) + 1, Math.floor(y0 + tall) - 1];
	};
	/** the building cut open, as a file: this window's own, or the one the painter before left */
	const openOne = (): Shot | undefined => {
		const im = plates[0].img();
		return im ? { im, win: WIN[frame] } : before?.open;
	};
	/** the closed building of the painter before, for as long as this window's own photograph is not on the screen; nothing, if it is */
	const closed = (): Sheet | undefined => {
		if (!kit || !before?.open || !before.shut || (photo() && (calm || fair >= FAIR))) return;
		if (plain?.of === kit.of) return plain;
		drop(plain);
		const s = sheetOf(canvas.width, canvas.height);
		plain = s && { ...s, of: kit.of };
		if (!s) return;
		// (the closed one has no sky of its own: that is the stage's; the open one has the same)
		const edges = spread(s.x, kit, before.open, [0, 0]);
		spread(s.x, kit, before.shut, [0, 0]);
		goOn(s.x, kit, [0, 0], edges, 0, 200);
		return plain;
	};

	/** the pipes' px as the box and their pictures now are, a step at a time: a band of the view after another, each of whole
	 *  runs' heights and of no more px than a step can take */
	function* litSteps(t: Kit, v: View, from: string): Generator<void, void> {
		const { y: top, w, h } = t.part;
		const tall = Math.max(1, Math.round(BAND / Math.max(1, w) / TALL)) * TALL;
		const read = sheetOf(w, Math.min(tall, h), true);
		if (!read) {
			short = true;
			return;
		}
		const dpr = scaleOf(canvas, v);
		const lit: Water = [];
		try {
			for (let y = 0; y < h; y += tall) {
				const high = Math.min(tall, h - y);
				/** a picture's px as they lie on the canvas; of the map, a place's own numbers, never a mixture of two places' */
				const look = (im: HTMLImageElement, own = false) => {
					read.x.imageSmoothingEnabled = !own;
					read.x.imageSmoothingQuality = 'high';
					read.x.clearRect(0, 0, w, high);
					read.x.drawImage(im, v.ox * dpr, v.oy * dpr - top - y, v.dw * dpr, v.dh * dpr);
					return read.x.getImageData(0, 0, w, high).data;
				};
				const map = look(flow.img()!, true);
				yield;
				const warm = look(waters[0].img()!);
				yield;
				const cool = look(waters[1].img()!);
				yield;
				const some = layLit(w, high, rolesOf(map, warm, cool), 1, ROLES - 1, map, warm, cool, (a, b) => sheetOf(a, b, true));
				if (!some) {
					short = true;
					return;
				}
				lit.push({ lit: some, top: top + y });
				if (y + tall < h) yield;
			}
			dry(t.lit);
			t.lit = lit;
			t.litFrom = from;
		} finally {
			drop(read);
			if (t.lit !== lit) dry(lit);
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
		drawn = kept = '';
	};
	/** a plate at the size it is drawn at, if there is another file for it than the one it was cut from; whether there was */
	const cut = (t: Kit, v: View, i: number): boolean => {
		const own = plates[i].img();
		const img = own ?? (i ? undefined : before?.open?.im);
		if (!img || t.from[i] === img.src) return false;
		const b = i === 0 ? t.whole : i === 3 ? t.lawn : t.part;
		const s = (t.cuts[i] ??= sheetOf(b.w, b.h));
		if (!s) {
			short = true;
			return false;
		}
		s.x.imageSmoothingQuality = 'high';
		s.x.clearRect(0, 0, b.w, b.h);
		if (own) {
			const dpr = scaleOf(canvas, v);
			s.x.drawImage(img, v.ox * dpr - b.x, v.oy * dpr - b.y, v.dw * dpr, v.dh * dpr);
		} else goOn(s.x, t, [b.x, b.y], spread(s.x, t, before!.open!, [b.x, b.y]), 0, 20);
		t.from[i] = img.src;
		t.shows = undefined;
		drawn = kept = '';
		return true;
	};

	/** The next piece that is still to be made for this box, or to be made again from a larger file; whether there was one.
	 *  Each takes about as long as a frame has: no more than one is made in a frame. While the cut is `passing`, nothing but
	 *  the building it opens. */
	const step = (passing = false): boolean => {
		const [t, v] = [kit, view];
		if (!t || !v || short || t.whole.w < 1 || t.part.h < 1) return false;
		for (const i of passing ? [0] : [0, 1, 2, 3]) if (cut(t, v, i)) return true;
		if (passing || short) return false;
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
	const opens = () => !!openOne() && (photo() || !!before?.shut) && !short;
	const turns = () => !!kit && !short && !!plates[0].img() && [0, 1, 2, 3].every((i) => kit!.from[i]) && !!kit.turn && !!kit.lit;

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

	/** drawn on one of the sheets, and nowhere but in these places of the canvas */
	const only = ({ x }: Sheet, { whole }: Kit, places: readonly Box[], what: (x: CanvasRenderingContext2D) => void) => {
		x.save();
		x.setTransform(1, 0, 0, 1, 0, 0);
		x.beginPath();
		for (const b of places) x.rect(b.x - whole.x, b.y - whole.y, b.w, b.h);
		x.clip();
		what(x);
		x.restore();
	};
	/** The picture in these places, as it now stands: the building cut open, the winter outside (in those of them
	 *  that are `green`), the cooled rooms and ground, the warmed ones. */
	const paint = (n: Kit, held: Sheet, mask: Sheet, shows: Shows, places: readonly Box[], green = places.filter((b) => meets(b, n.lawn))) => {
		const { whole, part, lawn, k, ox, oy, turn } = n;
		const [open, , , frost] = n.cuts;
		const winter = green.length && turn ? turn.s : 0;
		const [lx, ly] = [lawn.x - whole.x, lawn.y - whole.y];
		only(held, n, places, (on) => {
			on.clearRect(0, 0, whole.w, whole.h);
			on.drawImage(open!.c, 0, 0);
			if (winter >= 1) on.drawImage(frost!.c, lx, ly);
		});
		if (winter > 0 && winter < 1) {
			only(mask, n, green, (to) => {
				to.clearRect(0, 0, whole.w, whole.h);
				to.imageSmoothingQuality = 'low';
				to.drawImage(turn!.sheet.c, lx, ly, lawn.w, lawn.h);
				to.globalCompositeOperation = 'source-in';
				to.drawImage(frost!.c, lx, ly);
			});
			only(held, n, green, (on) => on.drawImage(mask.c, 0, 0));
		}
		const { rooms: y, soil: t } = shows;
		const past = switched(t);
		const [inside, below] = [places.filter((b) => n.rooms.some((q) => meets(b, q))), places.filter((b) => n.earth.some((q) => meets(b, q)))];
		// the cool first: where both show, in the ground, the warmer lies nearer to the boreholes
		for (const p of [1, 0] as const) {
			const now = p === y.d;
			const lit = inside.length && (now ? y.plant || y.rooms[0][0] : y.old > 0.004);
			const soil = below.length > 0 && heat(t, past, p ? -1 : 1);
			if (!soil && !lit) continue;
			const these = soil && lit ? places : soil ? below : inside;
			only(mask, n, these, (to) => {
				to.clearRect(0, 0, whole.w, whole.h);
				to.setTransform(k, 0, 0, k, ox - whole.x, oy - whole.y);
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
				to.drawImage(n.cuts[p ? 2 : 1]!.c, part.x - whole.x, part.y - whole.y);
			});
			only(held, n, these, (on) => on.drawImage(mask.c, 0, 0));
		}
	};
	/** The picture without the water in the pipes brought up to t: the first time all of it; then, a frame, one of its parts at
	 *  most (`PARTS`, told by the scroll), the one that has waited longest, and of that only the places where it is another.
	 *  Where on the canvas that was; nothing, where the browser has no canvas for it. */
	const compose = (n: Kit, y: State, t: number): Box[] | undefined => {
		const { whole, lawn, turn } = n;
		const held = (n.held ??= sheetOf(whole.w, whole.h));
		const mask = (n.mask ??= sheetOf(whole.w, whole.h));
		if (!held || !mask || !n.cuts[0] || !turn) {
			short = true;
			return;
		}
		const frost = y.frost < 0.004 ? 0 : y.frost > 0.996 ? 1 : y.frost;
		const sky = ease(span(y.air, MILD, HOT));
		const step = Math.round(t * 12);
		// (by the scroll a moment is come to from either side, and is the same)
		const soil = told === undefined ? t : step / 12;
		const each = INDOORS.map((_, i) => {
			const [k, j] = ROOM_OF[i] ?? [];
			const s = k === undefined ? (i === ROOM_OF.length ? y.plant : y.store) : y.rooms[k][j!];
			return `${y.d} ${s.toFixed(3)} ${y.old.toFixed(3)}`;
		});
		const was = n.shows;
		if (!was || calm) {
			turnTo(turn, frost);
			n.shows = { rooms: y, each, soil, step, frost, sky, at: t, wait: [0, 0, 0] };
			paint(n, held, mask, n.shows, [whole]);
			return [{ x: 0, y: 0, w: canvas.width, h: canvas.height }];
		}
		was.at = t;
		// (back to before the ground was asked for anything, what it shows of that goes too)
		const asked = switched(t).length > 0 || (told !== undefined && switched(was.soil).length > 0);
		const due = [frost !== was.frost || sky !== was.sky, each.some((s, i) => s !== was.each[i]), step !== was.step && asked];
		due.forEach((d, i) => (was.wait[i] = d ? was.wait[i] + 1 : 0));
		const bring = (next: number): Box[] => {
			was.wait[next] = 0;
			if (next === 0) {
				// out of doors: the pieces in which something has turned (a px of the order's sheet is laid half over the next)
				const [u, v] = [lawn.w / turn.sheet.c.width, lawn.h / turn.sheet.c.height];
				const places = turnTo(turn, frost).map((q): Box => {
					const [x0, y0] = [Math.max(0, Math.floor((q.x - 1) * u)), Math.max(0, Math.floor((q.y - 1) * v))];
					const [x1, y1] = [Math.min(lawn.w, Math.ceil((q.x + q.w + 1) * u)), Math.min(lawn.h, Math.ceil((q.y + q.h + 1) * v))];
					return { x: lawn.x + x0, y: lawn.y + y0, w: x1 - x0, h: y1 - y0 };
				});
				was.frost = frost;
				if (places.length) paint(n, held, mask, was, places);
				if (sky !== was.sky) places.push({ x: 0, y: 0, w: canvas.width, h: Math.max(0, Math.ceil(n.oy + ROOF * n.k)) });
				was.sky = sky;
				return places;
			}
			if (next === 1) {
				const places = n.rooms.filter((b, i) => each[i] !== was.each[i] && b.w > 0 && b.h > 0);
				[was.rooms, was.each] = [y, each];
				if (places.length) paint(n, held, mask, was, places, places.filter((b) => n.sides.includes(b)));
				return places;
			}
			const places = n.earth.filter((b) => b.w > 0 && b.h > 0);
			[was.soil, was.step] = [soil, step];
			if (places.length) paint(n, held, mask, was, places);
			return places;
		};
		const out: Box[] = [];
		for (let k = told === undefined ? 1 : PARTS; k > 0; k--) {
			const next = was.wait.indexOf(Math.max(...was.wait));
			if (!was.wait[next]) break;
			out.push(...bring(next));
		}
		return out;
	};

	// this frame's tables: how much of the warm picture a px of a pipe has, and how much of the cool one, by what it
	// carries and how late the water comes to it (256 × the one + the map's steps); how strong the swell is so far along; and
	// how bright, by what the pipe carries
	const strong = [new Float32Array(256 * ROLES), new Float32Array(256 * ROLES)];
	const swellAt = new Float32Array(256);
	const gleams = new Float32Array(256 * ROLES);
	/** at t s of the year, the swell `run` s on its way */
	const water = (all: Water, t: number, run: number) => {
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
		for (const { lit } of all) light(lit, strong[0], strong[1], swellAt, gleams);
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
		const tall = (px: number, name: number, step = stepOf(px)) => (name ? step + name * 0.76 : px * 0.74);
		/** how wide the widest thing is that each of them says, in the letters it is set in: the figure, and the two in one line */
		const known = new Map<string, number>();
		const widest = (i: 0 | 1 | 2, px: number, line = false) => {
			const key = `${i} ${px} ${line}`;
			let w = known.get(key);
			if (w === undefined) known.set(key, (w = long(line ? NAME(px) : FIGURE(px), SAYS[i].map((q) => (line ? `${NAMES[lang][i]} ` : '') + degrees(q)))));
			return w;
		};
		/** the largest that goes into so much room: the figure (in `wf` of the width) under its name, the two lines as close as
		 *  `close` if they have to be to stay in `air` of the height; or after it in one small line */
		const two = (i: 0 | 1 | 2, w: number, h: number, from = most, wf = w, least: number = LEAST[1], close?: number, air = h) => {
			for (let px = from; px >= least; px--)
				for (let name = Math.min(small, Math.max(LEAST[0], Math.round(px * 0.6))); name >= LEAST[0]; name--) {
					const step = close ? Math.min(stepOf(px), Math.max(px * close, air - name * 0.76)) : stepOf(px);
					if (tall(px, name, step) <= h && widest(i, px) <= wf && long(NAME(name), [NAMES[lang][i]]) <= w) return { px, name, step };
				}
		};
		const one = (i: 0 | 1 | 2, w: number, h: number, sizes: readonly number[] = [LINE[1], 13, LINE[0]]) => {
			const px = sizes.find((px) => tall(px, 0) <= h && widest(i, px, true) <= w);
			return px ? { px, name: 0 } : undefined;
		};
		const fit = (i: 0 | 1 | 2, w: number, h: number, from = most) => two(i, w, h, from) ?? one(i, w, h);
		const out: Word[] = [];
		let high = Y(ROOF) - 4;
		let side = Infinity;
		// outside: beside the building; where the sky there is too narrow, over the end of its roof
		const beside = X(SKY.right) - gap;
		const top = Math.max(2, Y(TOP - 60));
		let o: ReturnType<typeof fit> = fit(0, beside - EDGE, Y(SKY.low) - top);
		const [x, roof] = [Math.max(EDGE, X(OVER_ROOF.left)), Y(ROOF) - gap];
		let over = o?.name && o.px >= Math.max(SMALL, most - GIVES_WAY) ? undefined : fit(0, X(OVER_ROOF.right) - x, roof - 3);
		if (o?.name && o.px >= SMALL && over?.name && over.px >= most - GIVES_WAY) o = undefined;
		const closer = (o?.name && o.px >= SMALL) || (over?.name && over.px >= SMALL) ? undefined : two(0, beside - LESS, Y(SKY.low) - top, SMALL, undefined, SMALL - GIVES_WAY);
		if (closer && !(over?.name && over.px >= closer.px)) [o, over] = [closer, undefined];
		if (o?.name && (o === closer || o.px >= SMALL || (o.px >= SMALLEST && !over?.name))) {
			const base = clamp(Y(SKY.y), top + tall(o.px, o.name), Y(SKY.low));
			out.push({ i: 0, x: beside, base, align: 'right', ...o, ink: INK });
			high = Math.min(high, base - tall(o.px, o.name) - 4);
			side = beside - Math.max(long(NAME(o.name), [NAMES[lang][0]]), widest(0, o.px));
		} else {
			o = over;
			if (o) {
				out.push({ i: 0, x, base: roof, align: 'left', ...o, ink: INK });
				high = roof - tall(o.px, o.name) - 4;
				side = x;
			}
		}
		/** px the others go by */
		const like = o && (o === over || o.px >= SMALL) ? o.px : most;
		// Inside: on the wall of a room that is in the picture with all of it, a little less than the day's, as the room is, and
		// ending on the right as that does. The figure under its name goes before the two in one line; the first place where it is
		// about as large as it is meant to be before the others, and where it is so in none, the one where it is largest.
		const inside: Word[] = [];
		const meant = Math.max(LEAST[1], Math.round(like * 0.85));
		const cropped = Y(WALLS[1].y[0]) < 6;
		const indoors = (n: 0 | 1, last = false) => {
			const { x, y, low, over, tight, line } = WALLS[n];
			// (of a wall that goes out of the picture at the top, what is in it)
			const inY = (py: number) => Math.max(2, Y(py));
			const [x0, x1, y0, y1] = [...x.map(X), inY(y[0]), Y(y[1])];
			if (x0 > EDGE && x1 < v.W - EDGE / 2) {
				const r = two(1, x1 - x0, (y1 - y0) * 0.98, meant, x1 - X(low), LEAST_IN);
				if (r) inside.push({ i: 1, room: n, x: x1, base: y0 + (y1 - y0 - tall(r.px, r.name)) * 0.42 + tall(r.px, r.name), align: 'right', ...r, ink: ON_WALL });
				// (over the chair there is a little more of the wall on the right)
				const end = X(1880);
				const put = (g: ReturnType<typeof two>, foot: number, high: number, free = 1) => {
					const base = g && foot - Math.max(0, high - tall(g.px, g.name, g.step)) * 0.42;
					if (g && base! - g.step - g.name * NAME_TOP >= free) inside.push({ i: 1, room: n, x: end, base: base!, align: 'right', ...g, ink: ON_WALL });
				};
				for (const { low, y } of last ? [] : over) {
					const high = Y(y[1]) - inY(y[0]);
					put(two(1, end - x0, high, meant, end - X(low), LEAST_IN, CLOSE), Y(y[1]), high);
				}
				if (tight && !inside.some((g) => g.name)) {
					const [foot, high] = [Y(tight.y[1]), Y(tight.y[1]) - Y(tight.lamp)];
					if (!last) put(two(1, end - x0, foot - inY(tight.y[0]), LEAST_IN, end - X(tight.low), LEAST_IN, CLOSEST, high), foot, high);
					else if (cropped) put(two(1, end - x0, foot, LEAST_IN, end - X(tight.low), LEAST_IN, TOUCHING, Math.min(high, foot - 1)), foot, Math.min(high, foot - 1), 0.3);
				}
			}
			for (const from of [line[0], ON_BACK[n]]) {
				const [l0, l1, m0, m1] = [X(from), X(line[1]), Y(line[2]), Y(line[3])];
				const r = l0 > EDGE && l1 < v.W - EDGE / 2 && m0 > 2 ? one(1, l1 - l0, m1 - m0, last ? LAST_LINE : undefined) : undefined;
				if (r) inside.push({ i: 1, room: n, x: (l0 + l1 - widest(1, r.px, true)) / 2, base: (m0 + m1) / 2 + tall(r.px, 0) / 2, align: 'left', ...r, ink: ON_WALL });
				if (inside.length) break;
			}
		};
		for (const n of [0, 1] as const) indoors(n);
		// (in none of them: in a low picture that ends right over them the two lines stand as close as they can; or one is a little smaller)
		if (cropped || !faced) for (const n of [0, 1] as const) if (!inside.length) indoors(n, true);
		const lines = inside.filter((g) => g.name);
		const best = lines.find((g) => g.px >= meant - GIVES_WAY) ?? (lines.length ? lines : inside).sort((a, b) => b.px - a.px)[0];
		if (best) out.push(best);
		// By the pipe: under the basement's foot; or beside it, where there is room for how deep it goes at the foot of the picture
		const foot = Math.min(v.H, v.oy + v.dh) - Math.max(EDGE, gap);
		const at = ({ x, y }: typeof UNDER_FOOT | typeof BESIDE | typeof BETWEEN, share: number, sizes?: readonly number[]): Word | undefined => {
			let [left, right, a, b] = [Math.max(EDGE, X(x[0])), Math.min(v.W - EDGE, X(x[1])), Math.max(EDGE, Y(y[0])), Math.min(v.H - EDGE, Y(y[1]))];
			// before the pipe it ends on the right, under the one in the sky; past it, it begins on the left. (One line always begins
			// at one place, so that its name stands still.)
			const before = x[1] < SKY.right;
			const end = before ? Math.min(right, beside) : right;
			const last = before ? X(TO_PIPE) : right;
			const lined = (to: number) => two(2, to - left, b - a, like, (x === BESIDE.x ? X(TO_WALL) : to) - left);
			let g = X(NEAR_PIPE) > 2 ? (sizes ? one(2, last - left, b - a, sizes) : (lined(end) ?? lined(right) ?? one(2, last - left - APART, b - a) ?? one(2, last - left, b - a))) : undefined;
			if (x === BESIDE.x && g?.name && g.px < like - GIVES_WAY && X(ALL_SOIL[0]) > EDGE) {
				const [from, to] = ALL_SOIL.map(X);
				const wider = two(2, right - from, b - a, like, to - from);
				if (wider && wider.px > g.px) [g, left] = [wider, from];
			}
			if (!g) return;
			const base = Math.min(b, a + tall(g.px, g.name) + (b - a - tall(g.px, g.name)) * share);
			const wide = g.name ? Math.max(long(NAME(g.name), [NAMES[lang][2]]), widest(2, g.px)) : widest(2, g.px, true);
			const align = before && g.name ? 'right' : 'left';
			return { i: 2, x: before ? (g.name ? Math.max(end, left + wide) : Math.max(left + Math.min(APART, last - left - wide), end - wide)) : left, base, align, ...g, wide, ink: PAPER };
		};
		/** it, and how deep it goes, if there is so much between the two and the line is not cut at either side */
		const withDeep = (g: Word, much: number): Word[] => {
			const px = Math.max(LEAST[0], g.name - 2);
			const w = long(NAME(px), [DEEP[lang]]);
			const ok = g.name > 0 && foot - g.base > much * small && (g.align === 'right' ? g.x - w >= EDGE : g.x + w <= v.W - EDGE);
			return ok ? [g, { i: 3, x: g.x, base: foot, align: g.align, px, name: 0, wide: w, ink: FAINT }] : [g];
		};
		const by = v.dw / ww > 0.42 ? at(BESIDE, 0.3) : undefined;
		const [mid, under] = [at(BETWEEN, 0), at(UNDER_FOOT, 0.35)];
		const deep = [by && withDeep(by, 6), mid && mid.px === like ? withDeep(mid, 3) : undefined].find((g) => g && g.length > 1);
		const alone = under ?? at(BESIDE, 0.35);
		const last = alone ?? mid ?? (v.W < 450 || !faced ? at(BETWEEN, 0, LAST_LINE.slice(0, faced ? 1 : 2)) : undefined);
		out.push(...(deep ?? (last ? (last === mid ? withDeep(last, 3) : [last]) : [])));
		// what each of them takes of the canvas
		const dpr = scaleOf(canvas, v);
		spots = out.map((g) => {
			const w = g.i === 3 ? long(NAME(g.px), [DEEP[lang]]) : g.name ? Math.max(widest(g.i, g.px), long(NAME(g.name), [NAMES[lang][g.i]])) : widest(g.i, g.px, true);
			const left = g.x - (g.align === 'right' ? w : 0);
			const [mx, my, more] = [left + w / 2, g.base - (g.name ? g.px * 0.72 : g.px * 0.36), g.i > 1 ? 14 + g.px : (g.i ? 4 + GLOWS : 4) + 0.1 * g.px];
			const [rx, ry] = [Math.max(w / 2 + more, g.wide ? g.wide / 2 + 2.2 * g.px : 0), Math.max(more + tall(g.px, g.name), g.wide ? 1.9 * g.px : 0)];
			const [x0, y0] = [clamp(Math.floor((mx - rx) * dpr) - 1, 0, canvas.width), clamp(Math.floor((my - ry) * dpr) - 1, 0, canvas.height)];
			return { x: x0, y: y0, w: clamp(Math.ceil((mx + rx) * dpr) + 1, 0, canvas.width) - x0, h: clamp(Math.ceil((my + ry) * dpr) + 1, 0, canvas.height) - y0 };
		});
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
		if (!view || !words) return;
		const dpr = scaleOf(canvas, view);
		ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
		ctx.textBaseline = 'alphabetic';
		for (const { i, room: at = 0, x, base, align, px, name, step = stepOf(px), ink, wide } of words) {
			const a = i ? indoors : sure;
			if (a < 0.01) continue;
			ctx.globalAlpha = a;
			if (wide) dim(align === 'right' ? x - wide / 2 : x + wide / 2, base - (name ? px * 0.72 : px * 0.36), wide / 2 + 2.2 * px, 1.9 * px);
			ctx.fillStyle = ink;
			ctx.textAlign = align;
			ctx.shadowColor = i > 1 ? SHADE : i ? LIT : 'transparent';
			ctx.shadowBlur = (i > 1 ? Math.max(6, px * 0.5) : i ? GLOWS : 0) * dpr;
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
			ctx.fillText(figure, x, base);
			ctx.font = NAME(name);
			ctx.fillText(NAMES[lang][i], x, base - step);
		}
		ctx.shadowColor = 'transparent';
		ctx.shadowBlur = 0;
	};

	/** The soil the turf's edge is made of, and the concrete of the walls and their insulation: pieces of the open picture,
	 *  of the height they are drawn at, laid side by side and mirrored so that they join. */
	const stuffs: { of?: string; soil?: CanvasPattern | null; wall?: CanvasPattern | null; pad?: CanvasPattern | null } = {};
	const stuff = ({ im, win: [x0, y0, wide] }: Shot) => {
		if (stuffs.of === im.src) return stuffs;
		const scale = im.naturalWidth / wide;
		const piece = (x: number, y: number, w: number, h: number) => {
			const s = sheetOf(2 * w, 2 * h);
			if (!s) return null;
			for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
				s.x.setTransform(i ? -1 : 1, 0, 0, j ? -1 : 1, i ? 2 * w : 0, j ? 2 * h : 0);
				s.x.drawImage(im, (x - x0) * scale, (y - y0) * scale, w * scale, h * scale, 0, 0, w, h);
			}
			return ctx.createPattern(s.c, 'repeat');
		};
		return Object.assign(stuffs, { of: im.src, soil: piece(1940, 1050, 170, 26), wall: piece(1242, 700, 20, 150), pad: piece(793, 700, 7, 150) });
	};

	/** the building cut open, all of it, below the row the pictures share */
	const base = (n: Kit) => {
		const own = plates[0].img();
		if (!n.from[0] && !own) cut(n, view!, 0);
		const { whole, cuts, from } = n;
		if (from[0] && cuts[0]) ctx.drawImage(cuts[0].c, whole.x, whole.y);
		else if (own) {
			// the box has just changed: straight from the file, until it is cut to it again
			const dpr = scaleOf(canvas, view!);
			ctx.save();
			ctx.beginPath();
			ctx.rect(0, whole.y, canvas.width, canvas.height);
			ctx.clip();
			ctx.imageSmoothingQuality = 'low';
			ctx.drawImage(own, view!.ox * dpr, view!.oy * dpr, view!.dw * dpr, view!.dh * dpr);
			ctx.restore();
		}
	};

	/** the cut on its way, p of 1: right of its edge the section, and at the edge what the wall and the turf are made of */
	const opening = (t: Kit, of: Shot, p: number) => {
		const { k, ox, oy } = t;
		// from past the box's right side to past the foot of its left one
		const [xr, xl, yb] = [(canvas.width - ox) / k, -ox / k, (canvas.height - oy) / k];
		const far = PX - (F * S) / C;
		const end = Math.min(700, far + ((xl - far) * 735) / Math.max(735, yb - PY)) - 110;
		const { edge, wall, lawn } = edgeAt(along(xr + 40 + (end - xr - 40) * across(p)));
		ctx.save();
		ctx.setTransform(k, 0, 0, k, ox, oy);
		ctx.beginPath();
		trace(ctx, [...edge, [9999, 9999], [9999, TOP]]);
		ctx.closePath();
		ctx.clip();
		ctx.setTransform(1, 0, 0, 1, 0, 0);
		base(t);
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
		ctx.globalAlpha = 0.027 * fade;
		for (let i = 0; i < 28; i++) {
			ctx.lineWidth = 3 + 0.24 * i * i;
			ctx.stroke();
		}
		ctx.restore();
		// the thickness of it: the turf's roots and the soil they hold, then the wall's own concrete
		const { soil, wall: concrete, pad } = stuff(of);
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

	/** What stood in another box, where it belongs in this one, below the row all the pictures share. Past its own edges it goes
	 *  on, mirrored, so that no other season shows there for the moment it stands. */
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
			for (const { lit, top } of old.lit) lay(ctx, lit, top);
		}
		goOn(ctx, n, [0, 0], [Math.ceil(x) + 1, Math.floor(x + w) - 1, Math.ceil(y) + 1, Math.floor(y + h) - 1], n.whole.y, 20);
		ctx.restore();
	};

	/** what is under the water and the words, again, in this place of the canvas */
	const patch = (n: Kit, sky: number, { x, y, w, h }: Box) => {
		if (w <= 0 || h <= 0) return;
		ctx.clearRect(x, y, w, h);
		const { whole } = n;
		const top = Math.max(y, whole.y);
		if (y + h > top) ctx.drawImage(n.held!.c, x, top - whole.y, w, y + h - top, x, top, w, y + h - top);
		if (sky < 0.004 || y >= n.oy + ROOF * n.k) return;
		ctx.save();
		ctx.beginPath();
		ctx.rect(x, y, w, h);
		ctx.clip();
		clear(n, sky);
		ctx.restore();
	};
	/** A year at t: the picture as it stands, the water over it. Once it has come in, the canvas is painted again only where
	 *  the picture has changed, and where the water and the words are. */
	const year = (n: Kit, y: State, t: number, under: Sheet | undefined) => {
		const changed = compose(n, y, t);
		if (!changed) return base(n);
		const { sky } = n.shows!;
		const lit = n.lit!;
		water(lit, t, told === undefined ? t : ran);
		if (kept === n.of && glow >= 1 && !under) {
			for (const b of changed) patch(n, sky, b);
			for (const { lit: { runs }, top } of lit) for (const [, , w, h, x, at] of runs) patch(n, sky, { x, y: top + at, w, h });
			for (const b of spots) patch(n, sky, b);
		} else {
			ctx.clearRect(0, 0, canvas.width, canvas.height);
			if (under) ctx.drawImage(under.c, 0, 0);
			if (glow < 1) {
				if (was) {
					lend(n, was);
					clear(n, sky * (1 - glow));
				} else if (opens()) base(n);
			}
			ctx.globalAlpha = glow;
			ctx.drawImage(n.held!.c, n.whole.x, n.whole.y);
			clear(n, sky);
			ctx.globalAlpha = 1;
			kept = glow < 1 || under ? '' : n.of;
		}
		for (const w of lit) lay(ctx, w.lit, w.top);
		if (glow >= 1) letGo();
	};

	const draw = () => {
		if (!active() || !view) return;
		const p = span(clock, WAIT, WAIT + OPEN);
		const t = clock - OPENED;
		const n = kit;
		const ready = turns();
		// (one that stands in for it is of its own moment)
		const at = ready ? t : (was?.shows?.at ?? t);
		const y = t > 0 && n && (ready || (was && !bare)) ? yearAt(at) : undefined;
		// In the middle of a year, with nothing of it to show yet: the open building, and no other day's readings.
		const waits = t > 0 && !y && !bare;
		const under = closed();
		const open = n && opens() ? openOne() : undefined;
		// the same picture as the one that is up: nothing to do
		const now =
			(!photo() && !under ? 'none' : y ? (ready ? '' : 'lent') : !open || p <= 0 ? 'closed' : waits ? 'waits' : p < 1 ? `cut ${p}` : `open ${glow} ${span(clock, WAIT + OPEN, OPENED)}`) + (under ? ' +' : '');
		if (now && now === drawn) return;
		drawn = now;
		words ??= readings(view);
		const lent = !!was;
		ctx.save();
		ctx.setTransform(1, 0, 0, 1, 0, 0);
		ctx.globalAlpha = 1;
		if (n && y && ready && now !== 'none') year(n, y, t, under);
		else {
			kept = '';
			ctx.clearRect(0, 0, canvas.width, canvas.height);
			if (under) ctx.drawImage(under.c, 0, 0);
			if (n && y && was) {
				lend(n, was);
				clear(n, ease(span(y.air, MILD, HOT)));
			} else if (n && open && p > 0) {
				if (p < 1) opening(n, open, p);
				else {
					// (a year that has been given up goes out as it comes in)
					if (was && glow < 1) lend(n, was);
					ctx.globalAlpha = was ? glow : 1;
					base(n);
					ctx.globalAlpha = 1;
					if (glow >= 1) letGo();
				}
			}
		}
		if (now !== 'none' && !waits) {
			// the readings go on where the picture has; where it comes in, they come with it
			const sure = y && lent ? 1 : glow;
			const inside = !open && !y ? 0 : calm ? 1 : ease(span(clock, WAIT + OPEN, OPENED));
			speak(y ? y.air : MILD, y ? y.within : [WITHIN[0], WITHIN[0]], y ? groundAt(at) : UNDER, sure, inside * sure);
		}
		ctx.restore();
	};

	/** once this window's own is there, what the painter before had left is of no more use */
	const spare = () => {
		if (!before || !plates[0].img() || !photo()) return;
		before = undefined;
		drop(plain);
		plain = undefined;
	};
	/** the still: all it is made of, a piece a frame, and then the picture */
	let pumping = 0;
	const pump = () => {
		if (pumping || !calm || !active()) return;
		const more = step();
		if (turns()) patient();
		draw();
		if (!bare && !turns())
			late ??= setTimeout(() => {
				late = undefined;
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
		else if (turns()) spare();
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
		faced = false;
		const its = lang;
		for (const f of [NAME(15), FIGURE(22), FIGURE(30)])
			document.fonts?.load(f, `−0123456789\u00a0°C ${NAMES[lang].join('')}${DEEP[lang]}`).then(
				(got) => {
					if (f === NAME(15) && its === lang) faced = got.length > 0;
					if (!active()) return;
					words = undefined;
					again();
				},
				() => {}
			);
	};
	faces();

	/** A frame told by the scroll. The cut passes as soon as there is something to open on; what the year is made of is waited
	 *  for in the open building, or, where another box's picture stands in for it, in that; and then the reader is caught up
	 *  with. */
	const follow = (tell: number, dt: number) => {
		const ready = turns();
		const stood = told;
		if (ready || bare) {
			const way = tell - (told ?? tell);
			behind &&= Math.abs(way) > CATCHES * dt;
			told = behind ? told! + Math.sign(way) * CATCHES * dt : tell;
		} else {
			behind = true;
			if (tell <= READ) told = tell;
			else if (was) told ??= before?.told ?? tell;
			else told = READ;
		}
		clock = momentOf(told);
		// (what stood in for the year stood at this very moment of it)
		if (ready && was && !bare) glow = 1;
		if (ready && bare) [bare, glow] = [false, 0];
		if (clock > OPENED ? ready || bare : opens()) glow = Math.min(1, glow + dt / 0.5);
		waited = !ready && !bare && tell > READ && settle <= 0 ? waited + dt : 0;
		if (waited > PATIENCE) {
			[bare, glow, waited] = [true, was ? 0 : 1, 0];
			drawn = kept = '';
		}
		ran = (ran + dt) % (1000 * SWELL);
		settle -= dt;
		// while the cut is moving a piece is made now and then, so that the year is there when it has passed
		const cutting = told !== stood && clock > WAIT && clock < WAIT + OPEN && !!kit?.from[0];
		since = cutting && since < 2 ? since + 1 : 0;
		if (settle <= 0 && !since) step();
		// and the year's first picture stands ready behind it, coming and going
		if (kit && ready && clock <= OPENED) compose(kit, yearAt(0), 0);
	};

	return {
		get room() {
			return view && words ? room : Infinity;
		},
		get waits() {
			return !opens();
		},
		get stays() {
			return told !== undefined && told >= READ && !turns();
		},
		resize(v) {
			view = v;
			words = undefined;
			place(v);
			for (const p of [...plates, ...waters]) p.want(v, scaleOf(canvas, v));
			flow.want(v, 0);
			again();
		},
		frame(_, dt, tell) {
			if (!view) return;
			if (tell !== undefined) {
				if (calm) patient();
				calm = false;
				fair = photo() ? fair + dt : 0;
				follow(tell, dt);
				story.keep(clock);
				draw();
				if (fair >= FAIR) spare();
				return;
			}
			told = undefined;
			calm = false;
			patient();
			const s = shown();
			const at = eye.step(dt);
			if (at !== 'on') {
				[clock, glow] = [0, 1];
				letGo();
			}
			fair = photo() ? fair + dt : 0;
			// on its way, and nothing there to go on with: it opens again
			if (clock > WAIT && !was && !opens()) [clock, glow] = [WAIT, 1];
			// it waits closed until it is in whole and the picture it opens on has come, and open until its year's have
			if (clock > OPENED ? turns() : opens()) glow = Math.min(1, glow + dt / 0.5);
			waited = clock > OPENED && !turns() && settle <= 0 ? waited + dt : 0;
			if (waited > PATIENCE) [clock, glow, waited] = [OPENED, was ? 0 : 1, 0];
			if (at !== 'away' && (clock > 0 || s === 1)) {
				const next = clock + dt;
				if (next <= WAIT || (opens() && (next > OPENED ? turns() : clock > WAIT || !!kit?.from[0]))) clock = next;
			}
			story.keep(clock);
			// While the cut is passing only what it opens on is made, and nothing while the box is still changing.
			settle -= dt;
			if (settle <= 0) step(clock > WAIT && clock < WAIT + OPEN);
			draw();
			if (fair >= FAIR) spare();
		},
		still() {
			calm = true;
			told = undefined;
			clock = OPENED + STILL_T;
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
			// (the still has no moments of its own to keep: it is as it was left, however long it has stood)
			if (calm) story.keep(clock);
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
			}
			if (clock > WAIT) {
				const open = openOne();
				const own = photo() && shut ? { im: shut, win: WIN[frame] } : before?.shut;
				free(takeLeft()?.kit);
				left = { kit: last, open, shut: own, told, off: setTimeout(() => free(takeLeft()?.kit), HELD_FOR * 1000) };
			}
			before = undefined;
			drop(plain);
			drop(ground);
			kit = was = undefined;
		}
	};
};
