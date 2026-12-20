// The landing's AI scene as a building and its digital twin (`?ai=t`, scenes.ts `trialPhoto`): a long, low
// limestone building at the far edge of a still reflecting pool, seen square on from just above the water. Its
// reflection is the twin. Over the reflection, the building's model is traced in fine points (its windows and
// its roofline, each where the water shows it), so the picture in the water reads as a model of the building
// above it. What is computed happens in the twin first:
//
// 1. the twin tries settings for the building, one after another: blinds come down over a few of its rooms to
//    various depths, hold, and go up again;
// 2. the third arrangement is kept: its blinds turn the one accent colour;
// 3. the kept rooms fold up out of the water about the water line, the way a reflection turns into what it
//    reflects, and land on the same rooms of the real building, whose blinds then stay down;
// 4. the building holds the setting a while; then its blinds go up, the twin lets the setting go, and the twin
//    tries again for another part of the building.
//
// Everything is drawn in the photograph's own space. The facade is square to the camera, so the windows are
// rectangles; the reflection is the facade mirrored about the water line at its foot (`A`), a little shortened
// (`k`, as measured); the fold is drawn with the photograph's camera: its horizon (`yh`, where
// the pool's two side edges meet), its centre of view (`vx`) and its distance (`D`, px). The measurements are
// of the two photographs (static/…/e3-strata-v2/MEDIA.md), in their own pixels.
import type { FrameId, MakePainter, View } from '../scenes.js';
import { clamp, ease } from './depth-cam.js';

type Bay = readonly [number, number];
type Geo = {
	/** the photograph's size, px */
	w: number;
	h: number;
	/** the water line at the facade's foot (the mirror's axis), the reflection's shortening */
	A: number;
	k: number;
	/** the horizon, the centre of view, and the camera's distance, px (for the fold and the rings) */
	yh: number;
	vx: number;
	D: number;
	/** the windows' head and sill on each floor, from the ground floor up */
	rows: readonly Bay[];
	/** how far across the twin is traced (the trees at the ends are left alone) */
	span: Bay;
	/** the roofline, as steps [x, y] */
	roof: readonly (readonly [number, number])[];
	/** each bay's glazing across */
	bays: Readonly<Record<BayId, Bay>>;
	/** glazing lower than the floor's on some bays (the loggias' balustrades), by `${bay}${floor}` */
	short: Readonly<Record<string, Bay>>;
	/** rooms that are not windows (the entrances), by `${bay}${floor}` */
	skip: readonly string[];
};
type BayId = 'w1' | 'w2' | 'w3' | 't1' | 't2' | 'l1' | 'l2' | 'e1' | 'e2' | 'eL' | 'e3' | 'e4' | 'e5';

const GEO: Record<FrameId, Geo> = {
	L: {
		w: 2336,
		h: 1752,
		A: 1153,
		k: 0.985,
		yh: 1102,
		vx: 1186,
		D: 2920,
		rows: [
			[1047, 1114],
			[944, 1021],
			[841, 918]
		],
		// the young trees at both ends stand before the end bays: the twin stops short of them
		span: [345, 1990],
		roof: [
			[345, 722],
			[698, 722],
			[698, 702],
			[805, 702],
			[805, 692],
			[1180, 692],
			[1180, 722],
			[1642, 722],
			[1642, 737],
			[1803, 737],
			[1803, 722],
			[1990, 722]
		],
		bays: {
			w1: [391, 434],
			w2: [490, 533],
			w3: [588, 631],
			t1: [857, 899],
			t2: [955, 997],
			l1: [1050, 1160],
			l2: [1172, 1282],
			e1: [1336, 1376],
			e2: [1434, 1474],
			eL: [1530, 1645],
			e3: [1703, 1743],
			e4: [1803, 1842],
			e5: [1901, 1940]
		},
		short: { l12: [841, 896], l22: [841, 896], l11: [944, 1000], l21: [944, 1000] },
		skip: ['w30', 'e30']
	},
	V: {
		w: 1817,
		h: 2272,
		A: 1486,
		k: 0.985,
		// the portrait shows no edge of the pool: its horizon is the landscape's, as far below the floors
		yh: 1419,
		vx: 908,
		D: 3700,
		rows: [
			[1345, 1430],
			[1210, 1311],
			[1075, 1177]
		],
		span: [0, 1817],
		roof: [
			[0, 924],
			[309, 924],
			[309, 894],
			[445, 894],
			[445, 882],
			[926, 882],
			[926, 920],
			[1524, 920],
			[1524, 943],
			[1702, 943],
			[1702, 920],
			[1817, 920]
		],
		bays: {
			w1: [-200, -150],
			w2: [40, 94],
			w3: [166, 221],
			t1: [513, 566],
			t2: [638, 691],
			l1: [767, 902],
			l2: [917, 1052],
			e1: [1128, 1178],
			e2: [1253, 1306],
			eL: [1377, 1521],
			e3: [1601, 1648],
			e4: [1728, 1777],
			e5: [2000, 2050]
		},
		short: { l12: [1075, 1147], l22: [1075, 1147], l11: [1210, 1283], l21: [1210, 1283] },
		skip: ['w30', 'e30']
	}
};

/**
 * The photographs as drawn: the lower part of each, 1/Z of it centred across, enlarged back to the frame's size
 * (less sky; the building and the pool fill more of the box). The measurements above are of the whole
 * photographs, so they go through the same crop here.
 */
const Z = 1.2;
const cropped = (g: Geo): Geo => {
	const x0 = (g.w - g.w / Z) / 2;
	const y0 = g.h - g.h / Z;
	const X = (x: number) => (x - x0) * Z;
	const Y = (y: number) => (y - y0) * Z;
	const pair = (f: (v: number) => number) => ([a, b]: Bay): Bay => [f(a), f(b)];
	return {
		...g,
		A: Y(g.A),
		yh: Y(g.yh),
		vx: X(g.vx),
		D: g.D * Z,
		rows: g.rows.map(pair(Y)),
		span: pair(X)(g.span),
		roof: g.roof.map(([x, y]) => [X(x), Y(y)] as const),
		bays: Object.fromEntries(Object.entries(g.bays).map(([id, b]) => [id, pair(X)(b)])) as Record<BayId, Bay>,
		short: Object.fromEntries(Object.entries(g.short).map(([id, b]) => [id, pair(Y)(b)]))
	};
};

/** a setting: rooms ([bay, floor]) and how far down each one's blinds come (a share of the glazing) */
type Setting = readonly (readonly [BayId, number, number])[];
/** what the twin tries for one part of the building: two settings let go, then the one kept */
type Round = readonly [Setting, Setting, Setting];
// (all in the middle of the building: the rooms stay in view in a tablet's box and on a phone)
const ROUNDS: readonly Round[] = [
	[
		[
			['e1', 1, 0.55],
			['e2', 1, 0.55],
			['eL', 1, 0.55],
			['e3', 1, 0.55]
		],
		[
			['e2', 2, 0.85],
			['eL', 2, 0.85],
			['e2', 1, 0.35],
			['eL', 1, 0.35]
		],
		[
			['e1', 2, 0.7],
			['e2', 2, 0.7],
			['eL', 2, 0.6],
			['e3', 2, 0.7]
		]
	],
	[
		[
			['l1', 2, 0.85],
			['l2', 2, 0.85]
		],
		[
			['t1', 1, 0.5],
			['t2', 1, 0.5],
			['l1', 1, 0.5],
			['l2', 1, 0.5]
		],
		[
			['l1', 1, 0.6],
			['l2', 1, 0.6],
			['l1', 2, 0.6],
			['l2', 2, 0.6]
		]
	],
	[
		[
			['w3', 1, 0.5],
			['t1', 1, 0.5],
			['t2', 1, 0.5]
		],
		[
			['w3', 2, 0.85],
			['t1', 2, 0.85]
		],
		[
			['w3', 2, 0.65],
			['t1', 2, 0.65],
			['t2', 2, 0.65],
			['t2', 1, 0.4]
		]
	]
];

/** one round, s, and its steps */
const CYCLE = 13;
/** the twin is traced in, from the water line down, the first time the scene is drawn */
const T_TRACE = 1.4;
/** the two settings let go: their blinds come down, hold and go up */
const T_TRY = [
	[1.0, 2.7],
	[2.9, 4.6]
] as const;
/** the kept setting: its blinds come down, then turn the accent */
const T_KEEP = [4.8, 5.4] as const;
const T_TURN = [5.5, 6.1] as const;
/** the fold: each kept room in turn, FOLD s each, the next STAGGER s later */
const T_FOLD = 6.4;
const FOLD = 2.0;
const STAGGER = 0.18;
/** the room's dotted edges fade once it has landed; the building holds the setting; then lets it go */
const T_SETTLE = 0.6;
const T_LIFT = [11.0, 12.2] as const;
/** the still (reduced motion): the first round, the setting kept in the twin and held by the building */
const STILL_TAU = 9.5;

const ACC = (a: number) => `hsla(26, 76%, 54%, ${a})`;
const PALE = (a: number) => `hsla(208, 40%, 97%, ${a})`;
const VEIL = (a: number) => `hsla(212, 30%, 18%, ${a})`;
/** a chosen room's dotted edge: its points this much larger than the twin's, to hold on the light stone */
const EDGE_DOT = 1.2;

/** a room's window on the facade (photograph px), and the gaps to the next windows left, right, above and below */
type Room = { x0: number; x1: number; y0: number; y1: number; gl: number; gr: number; gu: number; gd: number };
type Placed = { r: Room; d: number };

export const makeAITwin: MakePainter = (setup) => {
	const { front, back, frame } = setup;
	const G = cropped(GEO[frame]);
	let view: View | undefined;
	let clock = 0;
	/** box px per photograph px */
	let s = 1;
	/** the twin's points, in the box: [x, y, how far below the water line (0–1, for the trace), alpha] */
	let lattice = new Float32Array(0);
	let nLattice = 0;
	/** the dots' spacing and size, CSS px */
	let step = 3;
	let dot = 1.1;
	/** the twin once traced, kept as a picture: it does not change until the box does */
	const cache = typeof document === 'undefined' ? null : document.createElement('canvas');
	let cached = false;

	const roomOf = (bay: BayId, floor: number): Room | undefined => {
		const key = `${bay}${floor}`;
		if (G.skip.includes(key)) return undefined;
		const [x0, x1] = G.bays[bay];
		const [y0, y1] = G.short[key] ?? G.rows[floor];
		let gl = Infinity;
		let gr = Infinity;
		for (const [a, b] of Object.values(G.bays)) {
			if (b <= x0) gl = Math.min(gl, x0 - b);
			if (a >= x1) gr = Math.min(gr, a - x1);
		}
		const up = G.rows[floor + 1] && (G.short[`${bay}${floor + 1}`] ?? G.rows[floor + 1]);
		const down = G.rows[floor - 1] && (G.short[`${bay}${floor - 1}`] ?? G.rows[floor - 1]);
		const gu = up ? y0 - up[1] : Infinity;
		const gd = down ? down[0] - y1 : Infinity;
		return { x0, x1, y0, y1, gl, gr, gu, gd };
	};
	/** the rounds as this box can show them (`place`) */
	let placed: Placed[][][] = [];
	const ROOMS: Room[] = [];
	for (const bay of Object.keys(G.bays) as BayId[])
		for (let f = 0; f < G.rows.length; f++) {
			const r = roomOf(bay, f);
			if (r && r.x0 >= G.span[0] && r.x1 <= G.span[1]) ROOMS.push(r);
		}

	/** a place on the facade (photograph px), folded by `th` about the water line (0: its reflection, π: itself) → the box */
	const fold = (x: number, y: number, th: number, out: number[] = [0, 0]) => {
		const Y = G.A - y;
		const Yr = Y * (G.k + ((1 - G.k) * (1 - Math.cos(th))) / 2);
		const Y3 = -Yr * Math.cos(th);
		const Z3 = Yr * Math.sin(th);
		const p = G.D / (G.D - Z3);
		const px = G.vx + (x - G.vx) * p;
		const py = G.yh + (G.A - G.yh - Y3) * p;
		out[0] = view!.ox + px * s;
		out[1] = view!.oy + py * s;
		return out;
	};

	/** the twin, traced: dotted window edges and the roofline, all in the water */
	const trace = () => {
		const pts: number[] = [];
		const depth = (G.A - Math.min(...G.roof.map((r) => r[1]))) * G.k;
		const put = (x: number, y: number, a: number) => {
			const [bx, by] = fold(x, y, 0);
			if (bx < -4 || bx > view!.W + 4 || by < -4 || by > view!.H + 4) return;
			pts.push(bx, by, clamp((G.A + (G.A - y) * G.k - G.A) / depth), a);
		};
		/** dots along a straight run on the facade, `step` CSS px apart in the box */
		const run = (x0: number, y0: number, x1: number, y1: number, a: number) => {
			const len = Math.hypot(x1 - x0, y1 - y0) * s;
			const n = Math.max(1, Math.round(len / step));
			for (let i = 0; i <= n; i++) put(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, a);
		};
		for (const r of ROOMS) {
			run(r.x0, r.y0, r.x1, r.y0, 0.64);
			run(r.x0, r.y1, r.x1, r.y1, 0.64);
			run(r.x0, r.y0, r.x0, r.y1, 0.64);
			run(r.x1, r.y0, r.x1, r.y1, 0.64);
		}
		for (let i = 0; i < G.roof.length - 1; i++) run(G.roof[i][0], G.roof[i][1], G.roof[i + 1][0], G.roof[i + 1][1], 0.6);
		lattice = new Float32Array(pts);
		nLattice = pts.length / 4;
	};

	/**
	 * Blinds over a room, as fine slats from the head down to `depth` of the glazing (0–1), the whole room
	 * folded by `th`; `a` the slats' strength, `edge` the room's own dotted edges (0 for none), in `col`.
	 */
	const blinds = (ctx: CanvasRenderingContext2D, r: Room, depth: number, th: number, a: number, col: (a: number) => string, edge = 0, wash = 0, lw = 1) => {
		if (a <= 0.003 || (depth <= 0.004 && edge <= 0.003)) return;
		const P = [0, 0];
		const Q = [0, 0];
		const hgt = r.y1 - r.y0;
		const slat = Math.max(2.3, Math.min(4, (hgt * s) / 10));
		const n = Math.max(1, Math.floor((hgt * depth * s) / slat));
		const inset = (r.x1 - r.x0) * 0.04;
		if (wash > 0 && depth > 0.02) {
			ctx.fillStyle = col(wash * a);
			ctx.beginPath();
			fold(r.x0, r.y0, th, P);
			ctx.moveTo(P[0], P[1]);
			fold(r.x1, r.y0, th, P);
			ctx.lineTo(P[0], P[1]);
			fold(r.x1, r.y0 + hgt * depth, th, P);
			ctx.lineTo(P[0], P[1]);
			fold(r.x0, r.y0 + hgt * depth, th, P);
			ctx.lineTo(P[0], P[1]);
			ctx.closePath();
			ctx.fill();
		}
		ctx.strokeStyle = col(a);
		ctx.lineWidth = lw;
		ctx.beginPath();
		for (let i = 0; i <= n; i++) {
			const y = r.y0 + Math.min(hgt * depth, (i * slat) / s);
			fold(r.x0 + inset, y, th, P);
			fold(r.x1 - inset, y, th, Q);
			ctx.moveTo(P[0], P[1]);
			ctx.lineTo(Q[0], Q[1]);
		}
		ctx.stroke();
		if (edge > 0.003) {
			ctx.fillStyle = col(edge);
			// just outside the window's frame, where the stone or the water shows it
			const [oL, oR, oU, oD] = pads(r);
			const [x0, y0, w, eh] = [r.x0 - oL, r.y0 - oU, r.x1 - r.x0 + oL + oR, hgt + oU + oD];
			const m = Math.max(8, Math.round(((w + eh) * 2 * s) / step));
			for (let i = 0; i < m; i++) {
				const u = (i / m) * 2 * (w + eh);
				// round the room: top, right side, bottom, left side
				const x = u < w ? x0 + u : u < w + eh ? x0 + w : u < 2 * w + eh ? x0 + w - (u - w - eh) : x0;
				const y = u < w ? y0 : u < w + eh ? y0 + u - w : u < 2 * w + eh ? y0 + eh : y0 + eh - (u - 2 * w - eh);
				fold(x, y, th, P);
				const ed = dot * EDGE_DOT;
				ctx.fillRect(P[0] - ed / 2, P[1] - ed / 2, ed, ed);
			}
		}
	};

	/**
	 * A room's dotted edge, how far outside its frame (left, right, above and below): 3 CSS px, less where the next
	 * window is close, so that two neighbours' dots stay a dot apart.
	 */
	const pads = (r: Room): [number, number, number, number] => {
		const o = 3 / s;
		const side = (g: number) => Math.min(o, Math.max(0, (g - (1.5 * dot) / s) / 2));
		return [side(r.gl), side(r.gr), side(r.gu), side(r.gd)];
	};
	/**
	 * Whether a room with its edge fits the box: in the water and on the building 2 CSS px inside; on its way between
	 * (θ π/8 … 7π/8, the fold's perspective widens it) no more than 4 px past the box's edge, a moment's sliver.
	 * Looser, for a box too low for that (`loose` 1): the window alone, without its edge, in the box at rest and no
	 * more than 6 px past it on the way; (2) its middle in the box, in the water and on the building; (3) its middle
	 * in the water in the box, the building above the box; (4) 3 px or more of the window's upper half, where the
	 * blinds come down, in the box, in the water or on the building; (5) any of it; (6) any room.
	 */
	const fits = (r: Room, loose = 0) => {
		const P = [0, 0];
		if (loose >= 6) return true;
		if (loose >= 4) {
			const least = loose === 4 ? 3 : 0;
			for (const th of [0, Math.PI]) {
				const [a, b] = [fold(r.x0, r.y0, th, [0, 0]), fold(r.x1, (r.y0 + r.y1) / 2, th, [0, 0])];
				const w = Math.min(Math.max(a[0], b[0]), view!.W) - Math.max(Math.min(a[0], b[0]), 0);
				const h = Math.min(Math.max(a[1], b[1]), view!.H) - Math.max(Math.min(a[1], b[1]), 0);
				if (w > 0 && h > 0 && w >= least && h >= least) return true;
			}
			return false;
		}
		if (loose >= 2) {
			for (const th of loose === 2 ? [0, Math.PI] : [0]) {
				fold((r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2, th, P);
				if (P[0] < 0 || P[0] > view!.W || P[1] < 0 || P[1] > view!.H) return false;
			}
			return true;
		}
		const [oL, oR, oU, oD] = loose ? [0, 0, 0, 0] : pads(r);
		for (let i = 0; i <= 8; i++) {
			const m = (i === 0 || i === 8 ? (loose ? 0 : 2) : loose ? -6 : -4) + (loose ? 0 : (dot * EDGE_DOT) / 2);
			for (const [x, y] of [[r.x0 - oL, r.y0 - oU], [r.x1 + oR, r.y0 - oU], [r.x0 - oL, r.y1 + oD], [r.x1 + oR, r.y1 + oD]]) {
				fold(x, y, (i / 8) * Math.PI, P);
				if (P[0] < m || P[0] > view!.W - m || P[1] < m || P[1] > view!.H - m) return false;
			}
		}
		return true;
	};
	/**
	 * The rounds for this box: each room of a setting on its own floor if it, its reflection and its fold fit the
	 * box, else on the nearest floor below that does; left out where none does (a low box shows the lower floors).
	 * A round with nothing to keep is skipped; a try with nothing left tries the kept rooms more lightly; and a box
	 * in which no round's rooms fit plays one round over the rooms that do, those nearest its middle (in a very low
	 * box, those that fit more loosely, cut by the box).
	 */
	const place = () => {
		const ok = new Map<string, Room | undefined>();
		const at = (bay: BayId, f: number, loose = 0) => {
			const key = `${bay}${f}~${loose}`;
			if (!ok.has(key)) {
				const r = roomOf(bay, f);
				ok.set(key, r && r.x0 >= G.span[0] && r.x1 <= G.span[1] && fits(r, loose) ? r : undefined);
			}
			return ok.get(key);
		};
		placed = ROUNDS.map((round) =>
			round.map((setting) => {
				const out: Placed[] = [];
				const used = new Set<Room>();
				for (const [bay, f, d] of setting)
					for (let g = f; g >= 0; g--) {
						const r = at(bay, g);
						if (!r) continue;
						if (!used.has(r)) {
							used.add(r);
							out.push({ r, d });
						}
						break;
					}
				return out;
			})
		);
		placed = placed.filter((round) => round[2].length > 0);
		const near: Room[] = [];
		for (const loose of [0, 1, 2, 3, 4, 5, 6]) {
			if (placed.length || near.length) break;
			for (const bay of Object.keys(G.bays) as BayId[])
				for (let f = 0; f < G.rows.length; f++) {
					const r = at(bay, f, loose);
					if (r) {
						near.push(r);
						break;
					}
				}
		}
		if (!placed.length) {
			const mid = (r: Room) => Math.abs(fold((r.x0 + r.x1) / 2, r.y0, 0)[0] - view!.W / 2);
			near.sort((a, b) => mid(a) - mid(b));
			const few = near.slice(0, 3);
			if (few.length) placed = [[few.map((r) => ({ r, d: 0.5 })), few.slice(0, 2).map((r) => ({ r, d: 0.85 })), few.map((r) => ({ r, d: 0.7 }))]];
		}
		for (const round of placed)
			for (let j = 0; j < 2; j++) if (!round[j].length) round[j] = round[2].map(({ r, d }) => ({ r, d: d * (j ? 0.75 : 0.45) }));
	};

	/**
	 * The water the twin lies on, pressed a tone darker so that its points stand out: down from the water line over
	 * the reflection, fading out below it and at both ends of the traced span.
	 */
	/** the veil's span in the box: from the water line down past the twin, faded at both sides */
	const veilBox = () => {
		const top = fold(G.span[0], G.A, 0)[1];
		const depth = (G.A - Math.min(...G.roof.map((r) => r[1]))) * G.k * s;
		const [x0] = fold(G.span[0], G.A, 0);
		const [x1] = fold(G.span[1], G.A, 0);
		const fade = (x1 - x0) * 0.06;
		return { top, bottom: top + depth * 1.18, left: x0 - fade, right: x1 + fade, fade };
	};
	/** paint the veil once at full strength: one fill, then (on its own canvas) the side fade cut into it */
	const paintVeil = (c: CanvasRenderingContext2D, cut: boolean) => {
		const { top, bottom, left, right, fade } = veilBox();
		const g = c.createLinearGradient(0, top, 0, bottom);
		g.addColorStop(0, VEIL(0.2));
		g.addColorStop(0.8, VEIL(0.16));
		g.addColorStop(1, VEIL(0));
		c.fillStyle = g;
		c.fillRect(left, top, right - left, bottom - top);
		const w = right - left;
		if (!cut || w <= 0) return;
		const h = c.createLinearGradient(left, 0, right, 0);
		const f = clamp((2 * fade) / w, 0, 0.5);
		h.addColorStop(0, 'rgba(0,0,0,0)');
		h.addColorStop(f, 'rgba(0,0,0,1)');
		h.addColorStop(1 - f, 'rgba(0,0,0,1)');
		h.addColorStop(1, 'rgba(0,0,0,0)');
		c.globalCompositeOperation = 'destination-in';
		c.fillStyle = h;
		c.fillRect(left, top, w, bottom - top);
		c.globalCompositeOperation = 'source-over';
	};
	/** the veil as a picture, made once per box; during the trace only its strength changes */
	const veilCache = typeof document === 'undefined' ? null : document.createElement('canvas');
	let veiled = false;
	const veil = (ctx: CanvasRenderingContext2D, a: number) => {
		if (a <= 0.003) return;
		const cv = ctx.canvas;
		if (veilCache && (!veiled || veilCache.width !== cv.width || veilCache.height !== cv.height)) {
			veilCache.width = cv.width;
			veilCache.height = cv.height;
			const c = veilCache.getContext('2d');
			if (c) {
				c.setTransform(ctx.getTransform());
				paintVeil(c, true);
				veiled = true;
			}
		}
		if (veilCache && veiled) {
			ctx.save();
			ctx.setTransform(1, 0, 0, 1, 0, 0);
			ctx.globalAlpha = a;
			ctx.drawImage(veilCache, 0, 0);
			ctx.restore();
			return;
		}
		// no offscreen canvas (server): one plain fill in place; the cut would clear the rest of the canvas
		ctx.save();
		ctx.globalAlpha = a;
		paintVeil(ctx, false);
		ctx.restore();
	};

	/** the twin's points, `first` (0–1) of the way through the trace */
	const twin = (ctx: CanvasRenderingContext2D, first: number) => {
		veil(ctx, ease(first));
		ctx.fillStyle = PALE(1);
		for (let i = 0; i < nLattice; i++) {
			const o = i * 4;
			const a = lattice[o + 3] * clamp((first * 1.25 - lattice[o + 2]) / 0.25);
			if (a <= 0.01) continue;
			ctx.globalAlpha = a;
			ctx.fillRect(lattice[o] - dot / 2, lattice[o + 1] - dot / 2, dot, dot);
		}
		ctx.globalAlpha = 1;
	};

	const draw = (k: number, tau: number, still: boolean) => {
		const ctx = front;
		ctx.save();
		ctx.setTransform(1, 0, 0, 1, 0, 0);
		ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
		ctx.restore();
		if (!view) return;
		const round = placed.length ? placed[k % placed.length] : undefined;
		const first = still ? 1 : clamp(clock / T_TRACE);

		// the twin: traced in from the water line down, then kept as a picture
		if (first >= 1 && cache) {
			const cv = ctx.canvas;
			if (!cached || cache.width !== cv.width || cache.height !== cv.height) {
				cache.width = cv.width;
				cache.height = cv.height;
				const c = cache.getContext('2d');
				if (c) {
					c.setTransform(ctx.getTransform());
					twin(c, 1);
					cached = true;
				}
			}
			if (cached) {
				ctx.save();
				ctx.setTransform(1, 0, 0, 1, 0, 0);
				ctx.drawImage(cache, 0, 0);
				ctx.restore();
			} else twin(ctx, 1);
		} else twin(ctx, first);

		if (!round) return;

		// the settings it lets go (the still shows only the one kept)
		for (let j = 0; j < (still ? 0 : 2); j++) {
			const [t0, t1] = T_TRY[j];
			const down = ease((tau - t0) / 0.55) * (1 - ease((tau - (t1 - 0.45)) / 0.45));
			const a = 0.9 * clamp((tau - t0) / 0.2) * (1 - ease((tau - (t1 - 0.2)) / 0.2));
			if (a <= 0) continue;
			for (const { r, d } of round[j]) blinds(ctx, r, d * down, 0, a, PALE, 0);
		}

		// the setting kept: in the twin, then folded up onto the building
		const kept = round[2];
		const down = still ? 1 : ease((tau - T_KEEP[0]) / (T_KEEP[1] - T_KEEP[0]));
		const turn = still ? 1 : ease((tau - T_TURN[0]) / (T_TURN[1] - T_TURN[0]));
		const lift = still ? 0 : ease((tau - T_LIFT[0]) / (T_LIFT[1] - T_LIFT[0]));
		if (down > 0) {
			kept.forEach(({ r, d }, i) => {
				// the fold: from the reflection (0) to the building (π)
				const f0 = T_FOLD + i * STAGGER;
				const u = still ? 1 : clamp((tau - f0) / FOLD);
				const landed = still ? 1 : clamp((tau - f0 - FOLD) / T_SETTLE);
				// the twin keeps the setting until the building lets it go, quieter once the building has it (the
				// building is the one that acts)
				const twinA = (1 - lift) * 0.9 * (1 - 0.4 * landed);
				if (turn < 1) blinds(ctx, r, d * down, 0, twinA * (1 - turn), PALE, 0);
				// once kept, its dotted edge too: the same room as the one on the building
				blinds(ctx, r, d * down, 0, twinA * turn, ACC, twinA * turn * 0.85, 0.12, 1);
				if (u <= 0) return;
				const th = Math.PI * ease(u);
				// its dotted edge goes with it and stays while the building holds the setting, as the twin's room keeps
				// its own: these rooms were set by the twin (the photograph's own timber louvres are of the same warm
				// colour, but have no dotted edge); it dims as it crosses the water's surface, where it is seen edge on
				const cross = 1 - 0.7 * Math.sin(th) ** 4;
				const edge = (still ? 0.75 : 0.85 - 0.1 * landed) * (1 - lift) * cross;
				// the building's blinds, as the twin's; up again when it lets the setting go
				const a = (still ? 0.95 : 0.85 + 0.1 * landed) * (1 - lift) * cross;
				blinds(ctx, r, d * (1 - lift), th, a, ACC, edge, u >= 1 ? 0.12 : 0, 1);
			});
		}
	};

	const at = (t: number): [number, number] => {
		const k = Math.floor(t / CYCLE);
		return [k, t - k * CYCLE];
	};

	return {
		resize(v) {
			view = v;
			s = v.dw / G.w;
			step = Math.max(3, Math.min(4.6, 4 * Math.sqrt(s / 0.47)));
			dot = Math.max(1.25, Math.min(2.1, 1.75 * Math.sqrt(s / 0.47)));
			back.save();
			back.setTransform(1, 0, 0, 1, 0, 0);
			back.clearRect(0, 0, back.canvas.width, back.canvas.height);
			back.restore();
			trace();
			place();
			cached = false;
			veiled = false;
		},
		frame(_t, dt) {
			if (!view) return;
			clock += dt;
			const [k, tau] = at(clock);
			draw(k, tau, false);
		},
		still() {
			draw(0, STILL_TAU, true);
		}
	};
};
