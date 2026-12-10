// The building of the section study, as groups of paths in the order they are painted. One old
// three-storey block (brick courses, sliding windows, a stair bay with staggered windows, a roof
// tower with a water tank) and everything a retrofit puts on it, each layer at the place it really
// sits: the drawing is assembled when no group is moved, and opens when the groups are moved along
// the front (+y), the end (+x) and upwards (+z). See pose.ts for the moves.
import { box, disc, drum, face, lay, path, posts, quad, rectOf, rules, seg, type P2, type P3, type R, type Shape } from './kit.js';

export const L = 15;
export const D = 8;
const WT = 0.25;
const PL = 0.45;
const FH = 3.3;
export const fz = (i: number) => PL + i * FH;
export const ROOF = fz(3);
export const PAR = ROOF + 0.9;
/** Where the top storey is cut when the roof lifts: just above the window heads. */
export const CUT = fz(2) + 2.5;
const TX = 3;
export const TZ = ROOF + 2.7;

export type Text = { t: string; m: string };
export type Group = { id: string; mat: string; shapes: Shape[]; texts?: Text[] };

// ── openings ────────────────────────────────────────────────────────────────────────────────
const frontWins: R[] = [];
for (let i = 0; i < 3; i++) for (let b = 1; b < 5; b++) frontWins.push({ u0: 3 * b + 0.6, u1: 3 * b + 2.4, v0: fz(i) + 0.9, v1: fz(i) + 2.4 });
const door: R = { u0: 0.7, u1: 2.3, v0: PL, v1: PL + 2.4 };
const stairWins: R[] = [0, 1].map((i) => ({ u0: 0.9, u1: 2.1, v0: fz(i) + 2.25, v1: fz(i) + 3.45 }));
const towerWin: R = { u0: 0.9, u1: 2.1, v0: PAR + 0.45, v1: PAR + 1.35 };
const endWins: R[] = [0, 1, 2].map((i) => ({ u0: 3.1, u1: 4.9, v0: fz(i) + 0.9, v1: fz(i) + 2.4 }));
const lowerHoles = [...frontWins, door, ...stairWins];
const frontHoles = [...lowerHoles, towerWin];
/** The window that is taken apart: the middle bay of the middle storey. */
export const HERO: R = frontWins[5];

const grow = (r: R, by: number): R => ({ u0: r.u0 - by, u1: r.u1 + by, v0: r.v0 - by, v1: r.v1 + by });
const range = (from: number, to: number, step: number) => {
	const out: number[] = [];
	for (let v = from; v < to - 0.001; v += step) out.push(Math.round(v * 1000) / 1000);
	return out;
};

// ── parts ───────────────────────────────────────────────────────────────────────────────────
/** A hole in a wall whose outer face is at `c`: the dark inside, then the sill and the jamb that show. */
const reveal = (plane: 'x' | 'y', c: number, r: R, depth: number, dark = true): Shape[] => {
	const out: Shape[] = dark ? [{ d: rectOf(plane, c, r), c: 'i x' }] : [];
	if (plane === 'y') out.push({ d: quad('z', r.v0, r.u0, c - depth, r.u1, c), c: 'a h' }, { d: quad('x', r.u0, c - depth, r.v0, c, r.v1), c: 'c h' });
	else out.push({ d: quad('z', r.v0, c - depth, r.u0, c, r.u1), c: 'a h' }, { d: quad('y', r.u0, c - depth, r.v0, c, r.v1), c: 'b h' });
	return out;
};

/** An old aluminium sliding window, flush with the wall. */
const oldUnit = (plane: 'x' | 'y', c: number, r: R, rail = false): Shape[] => {
	const m = (r.u0 + r.u1) / 2;
	const lines = [[m - 0.03, r.v0, r.v1] as [number, number, number], [m + 0.03, r.v0, r.v1] as [number, number, number]];
	return [
		{ d: rectOf(plane, c, r), c: 'g x' },
		{ d: rectOf(plane, c, r) + rectOf(plane, c, grow(r, -0.05)), c: 'b d' },
		{ d: posts(plane, c, lines, []) + (rail ? rules(plane, c, r.u0, r.u1, [r.v0 + 1.0], []) : ''), c: 'n h' }
	];
};

/** A new window: a frame 90 mm deep with its glass. */
const unit = (plane: 'x' | 'y', c0: number, r: R): Shape[] => {
	const c1 = c0 + 0.09;
	const edges: Shape[] =
		plane === 'y'
			? [
					{ d: quad('z', r.v1, r.u0, c0, r.u1, c1), c: 'a h' },
					{ d: quad('x', r.u1, c0, r.v0, c1, r.v1), c: 'c h' }
				]
			: [
					{ d: quad('z', r.v1, c0, r.u0, c1, r.u1), c: 'a h' },
					{ d: quad('y', r.u1, c0, r.v0, c1, r.v1), c: 'b h' }
				];
	const glass = grow(r, -0.075);
	return [...edges, { d: rectOf(plane, c1, glass), c: 'g x' }, { d: rectOf(plane, c1, r) + rectOf(plane, c1, glass), c: 'b d' }];
};

/** A ring standing in the front plane, from y0 to y0 + t: a frame shell, a thermal break, a spacer. */
const ring = (y0: number, t: number, r: R, w: number): Shape[] => {
	const y1 = y0 + t;
	const inner = grow(r, -w);
	return [
		{ d: quad('z', r.v1, r.u0, y0, r.u1, y1), c: 'a d' },
		{ d: quad('x', r.u1, y0, r.v0, y1, r.v1), c: 'c d' },
		{ d: quad('z', inner.v0, inner.u0, y0, inner.u1, y1), c: 'a d' },
		{ d: quad('x', inner.u0, y0, inner.v0, y1, inner.v1), c: 'c d' },
		{ d: rectOf('y', y1, r) + rectOf('y', y1, inner), c: 'b d' }
	];
};

const pane = (y: number, r: R): Shape[] => [
	{ d: rectOf('y', y, r), c: 'g d' },
	{ d: seg([r.u0 + 0.25, y, r.v1 - 0.2], [r.u0 + 0.6, y, r.v1 - 0.75]) + seg([r.u0 + 0.45, y, r.v1 - 0.2], [r.u0 + 0.65, y, r.v1 - 0.5]), c: 'n f' }
];

// ── the two kinds of sheet ──────────────────────────────────────────────────────────────────
const FRONT: P2[] = [[0, PL], [L, PL], [L, PAR], [TX, PAR], [TX, TZ], [0, TZ]];
const inFront = (u: number, v: number) => v < PAR || u < TX;
/** A layer on the front, from y0 to y0 + t. `ret` is how deep its window returns go. */
const sheetY = (y0: number, t: number, ret = 0): Shape[] => {
	const y1 = y0 + t;
	const out: Shape[] = [];
	if (t >= 0.02)
		out.push(
			{ d: quad('z', PAR, TX, y0, L, y1), c: 'a e' },
			{ d: quad('z', TZ, 0, y0, TX, y1), c: 'a e' },
			{ d: quad('x', L, y0, PL, y1, PAR), c: 'c e' },
			{ d: quad('x', TX, y0, PAR, y1, TZ), c: 'c e' }
		);
	out.push({ d: face('y', y1, FRONT, frontHoles), c: 'b e' });
	if (ret) for (const h of frontHoles) out.push(...reveal('y', y1, h, ret, false));
	return out;
};

/** The end layers wrap the front ones, so they run a little past the corner. */
const DE = D + 0.27;
const END: P2[] = [[0, PL], [DE, PL], [DE, PAR], [0, PAR]];
const sheetX = (x0: number, t: number, ret = 0): Shape[] => {
	const x1 = x0 + t;
	const out: Shape[] = [];
	if (t >= 0.02) out.push({ d: quad('z', PAR, x0, 0, x1, DE), c: 'a e' }, { d: quad('y', DE, x0, PL, x1, PAR), c: 'b e' });
	out.push({ d: face('x', x1, END, endWins), c: 'c e' });
	if (ret) for (const h of endWins) out.push(...reveal('x', x1, h, ret, false));
	return out;
};

/** Boards laid in courses with their joints staggered, on a front or an end sheet. */
const boards = (plane: 'x' | 'y', c: number, u1: number, top: number, holes: R[], inside?: (u: number, v: number) => boolean) => {
	const courses = range(PL + 0.6, top, 0.6);
	const joints: [number, number, number][] = [];
	[PL, ...courses].forEach((v, k) => {
		for (const u of range(k % 2 ? 0.6 : 1.2, u1, 1.2)) if (!inside || inside(u, v + 0.3)) joints.push([u, v, Math.min(v + 0.6, top)]);
	});
	return rules(plane, c, 0, u1, courses, holes, inside) + posts(plane, c, joints, holes);
};

// ── the groups ──────────────────────────────────────────────────────────────────────────────
const groups: Group[] = [];
const add = (id: string, mat: string, shapes: Shape[], texts?: Text[]) => groups.push({ id, mat, shapes, texts });

// The ground: the shadow the block throws to its right, and two lengths of the ground line.
add('ground', 'old', [
	{ d: path([[L, D, 0], [L + 4.6, D - 2.7, 0], [L + 4.6, -2.7, 0], [L, 0, 0]]), c: 's x' },
	{ d: seg([-2.2, D, 0], [0, D, 0]) + seg([L, D, 0], [L, D + 2.2, 0]) + seg([L, 0, 0], [L, -2.2, 0]), c: 'n h' }
]);

// The top storey seen from above once the roof has lifted: floor, far walls, partitions, a stair.
{
	const z0 = fz(2);
	const backWins: R[] = [1, 2, 3, 4].map((b) => ({ u0: 3 * b + 0.6, u1: 3 * b + 2.4, v0: z0 + 0.9, v1: z0 + 2.4 }));
	const doors: R[] = [{ u0: 4.6, u1: 5.5, v0: z0, v1: z0 + 2.1 }, { u0: 10.4, u1: 11.3, v0: z0, v1: z0 + 2.1 }];
	const treads = range(3.3, 6.6, 0.3).map((y) => seg([WT + 0.3, y, z0], [TX - 0.25, y, z0])).join('');
	add('int', 'old', [
		{ d: quad('z', z0, WT, WT, L - WT, D - WT), c: 'a h' },
		{ d: quad('y', WT, WT, z0, L - WT, CUT), c: 'b h' },
		...backWins.map((r) => ({ d: rectOf('y', WT, r), c: 'g h' })),
		{ d: quad('x', WT, WT, z0, D - WT, CUT), c: 'c h' },
		{ d: treads + seg([WT + 0.3, 3.3, z0], [WT + 0.3, 6.3, z0]) + seg([TX - 0.25, 3.3, z0], [TX - 0.25, 6.3, z0]), c: 'n f' },
		{ d: face('y', 2.72, [[TX, z0], [L - WT, z0], [L - WT, CUT], [TX, CUT]], doors), c: 'b h' },
		{ d: quad('x', TX + 0.12, 2.72, z0, D - WT, CUT), c: 'c h' },
		{ d: quad('x', 9.12, 2.72, z0, D - WT, CUT), c: 'c h' }
	]);
}

// The old block up to the cut: its end, its front, the holes of its windows, its steps.
{
	const courses = range(PL + 0.3, CUT - 0.05, 0.3);
	const bands = [fz(1) - 0.25, fz(1), fz(2) - 0.25, fz(2)];
	add('shell', 'old', [
		...endWins.flatMap((r) => reveal('x', L, r, WT).slice(0, 1)),
		{ d: face('x', L, [[0, 0], [D, 0], [D, CUT], [0, CUT]], endWins), c: 'c x' },
		...endWins.flatMap((r) => reveal('x', L, r, WT).slice(1)),
		{ d: rules('x', L, 0, D, courses, endWins), c: 'n f' },
		{ d: rules('x', L, 0, D, [PL, ...bands], endWins), c: 'n h' },
		...lowerHoles.flatMap((r) => reveal('y', D, r, WT).slice(0, 1)),
		{ d: face('y', D, [[0, 0], [L, 0], [L, CUT], [0, CUT]], lowerHoles), c: 'b x' },
		...lowerHoles.flatMap((r) => reveal('y', D, r, WT).slice(1)),
		{ d: rules('y', D, 0, L, courses, lowerHoles), c: 'n f' },
		{ d: rules('y', D, 0, L, [PL, ...bands], lowerHoles), c: 'n h' },
		...box(0.4, D, 0, 2.6, D + 0.95, 0.22, 'h'),
		...box(0.4, D, 0.22, 2.6, D + 0.55, PL, 'h'),
		{ d: seg([L, D, 0], [L, D, CUT]), c: 'n e' },
		{ d: seg([0, D, CUT], [0, D, 0]) + seg([0, D, 0], [L, D, 0]) + seg([L, D, 0], [L, 0, 0]) + seg([L, 0, 0], [L, 0, CUT]), c: 'n o' }
	]);
}

// The tops of the cut walls.
add('poche', 'old', [
	{ d: quad('z', CUT, 0, 0, L - WT, WT), c: 'k e' },
	{ d: quad('z', CUT, 0, WT, WT, D - WT), c: 'k e' },
	{ d: quad('z', CUT, TX, 2.6, L - WT, 2.72), c: 'k e' },
	{ d: quad('z', CUT, TX, 2.72, TX + 0.12, D - WT), c: 'k e' },
	{ d: quad('z', CUT, 9, 2.72, 9.12, D - WT), c: 'k e' },
	{ d: quad('z', CUT, L - WT, 0, L, D - WT), c: 'k e' },
	{ d: quad('z', CUT, 0, D - WT, L, D), c: 'k e' }
]);

// What the old block loses first: its windows, and the things hung on its front.
add('old-win', 'old', [
	...endWins.flatMap((r) => oldUnit('x', L, r)),
	...frontWins.flatMap((r) => oldUnit('y', D, r)),
	...stairWins.flatMap((r) => oldUnit('y', D, r)),
	...oldUnit('y', D, door, true)
]);
{
	const out: Shape[] = [];
	// the cantilevered entrance canopy
	out.push(...box(0.3, D, PL + 2.6, 2.7, D + 1.4, PL + 2.82));
	// a downpipe
	out.push({ d: seg([TX - 0.06, D + 0.06, PAR - 0.3], [TX - 0.06, D + 0.06, 0.2]) + seg([TX + 0.06, D + 0.06, PAR - 0.3], [TX + 0.06, D + 0.06, 0.2]), c: 'n d' });
	// wall-hung outdoor units of room air conditioners
	for (const k of [1, 6, 8, 11]) {
		const w = frontWins[k];
		const x0 = w.u0 + 0.15;
		const z0 = w.v0 - 0.82;
		out.push(
			{ d: seg([x0 + 0.1, D, z0], [x0 + 0.1, D + 0.36, z0]) + seg([x0 + 0.72, D, z0], [x0 + 0.72, D + 0.36, z0]), c: 'n d' },
			...box(x0, D + 0.04, z0, x0 + 0.82, D + 0.34, z0 + 0.56, 'd'),
			{ d: disc('y', D + 0.34, x0 + 0.33, z0 + 0.28, 0.2), c: 'n h' },
			{ d: disc('y', D + 0.34, x0 + 0.33, z0 + 0.28, 0.06), c: 'i x' }
		);
	}
	add('old-att', 'old', out);
}

// The ventilation and the indoor units under the top storey's ceiling.
{
	const z0 = 9.62;
	const z1 = 9.86;
	const duct = (x0: number, y0: number, x1: number, y1: number) => box(x0, y0, z0, x1, y1, z1, 'd');
	const cassette = (x: number, y: number): Shape[] => [...box(x, y, 9.58, x + 0.84, y + 0.84, 9.82, 'd'), { d: quad('z', 9.82, x + 0.17, y + 0.17, x + 0.67, y + 0.67), c: 'n h' }];
	add('sys', 'eq', [
		{ d: path([[7.62, 4.4, 9.7], [7.62, 2.3, 9.7], [3.4, 2.3, 9.7]], false) + path([[12.62, 4.4, 9.7], [12.62, 2.3, 9.7], [7.62, 2.3, 9.7]], false), c: 'n d' },
		...duct(4, 0.75, 12.6, 1.1),
		...duct(5.6, 1.1, 5.95, 5.0),
		...box(5.3, 5.0, 9.58, 6.25, 5.95, z1, 'd'),
		...duct(9.5, 1.1, 9.85, 5.0),
		...box(9.2, 5.0, 9.58, 10.15, 5.95, z1, 'd'),
		...duct(10.6, 1.45, 12.6, 1.8),
		...box(10.0, 1.3, 9.58, 10.6, 1.95, z1, 'd'),
		...cassette(7.2, 4.4),
		...cassette(12.2, 4.4),
		...box(12.6, 0.55, 9.58, 13.9, 2.0, 9.98, 'e'),
		{ d: path([[12.85, 1.275, 9.98], [13.25, 0.78, 9.98], [13.65, 1.275, 9.98], [13.25, 1.77, 9.98]]), c: 'y d' },
		...duct(13.9, 0.75, 14.95, 1.1),
		...duct(13.9, 1.45, 14.95, 1.8)
	]);
}

// Above the cut, what stands behind the roof: the roof deck, the far parapets, the tower.
// The tower runs the whole depth of the block, so the roof is one rectangle to its right.
const deck = (z: number) => quad('z', z, TX, 0.2, L - 0.2, D - 0.2);
{
	const hatch: R = { u0: 3.4, u1: 4.3, v0: ROOF, v1: ROOF + 2.0 };
	add('up', 'old', [
		{ d: deck(ROOF), c: 'a h' },
		{ d: quad('y', 0.2, TX, ROOF, L - 0.2, PAR), c: 'b h' },
		{ d: quad('z', PAR, TX, 0, L, 0.2), c: 'a d' },
		{ d: quad('x', TX, 0, ROOF, D, TZ), c: 'c e' },
		{ d: rectOf('x', TX, hatch), c: 'i d' },
		{ d: rules('x', TX, 0, D, range(ROOF + 0.3, TZ, 0.3), [hatch]), c: 'n f' },
		{ d: quad('z', TZ, 0, 0, TX, D), c: 'a e' },
		{ d: seg([TX, 0, PAR], [L, 0, PAR]) + seg([0, D, TZ], [0, 0, TZ]) + seg([0, 0, TZ], [TX, 0, TZ]) + seg([TX, 0, TZ], [TX, 0, PAR]), c: 'n o' }
	]);
}

// The roof's layers and what stands on it.
{
	const z1 = ROOF + 0.2;
	add('r-ins', 'ins', [
		{ d: quad('y', D - 0.2, TX, ROOF, L - 0.2, z1), c: 'b e' },
		{ d: quad('x', L - 0.2, 0.2, ROOF, D - 0.2, z1), c: 'c e' },
		{ d: deck(z1), c: 'a e' },
		{ d: rules('z', z1, TX, L - 0.2, range(1.4, D - 0.2, 1.2), []), c: 'n j' }
	]);
	const zw = ROOF + 0.23;
	const tiles: [number, number, number][] = range(TX + 1.5, L - 0.2, 1.5).map((x) => [x, 0.2, D - 0.2]);
	add('r-wp', 'fin', [{ d: deck(zw), c: 'a e' }, { d: rules('z', zw, TX, L - 0.2, range(1.5, D - 0.2, 1.5), []) + posts('z', zw, tiles, []), c: 'n f' }]);

	// two outdoor units of the heat pump, their fans to the front
	const hp: Shape[] = [];
	for (const y0 of [0.7, 1.75]) {
		const y1 = y0 + 0.5;
		hp.push(
			...box(3.6, y0 - 0.08, zw, 4.95, y1 + 0.08, zw + 0.14, 'h'),
			...box(3.7, y0, zw + 0.14, 4.85, y1, zw + 1.5, 'e'),
			{ d: disc('y', y1, 4.2, zw + 0.82, 0.44), c: 'a d' },
			{ d: disc('y', y1, 4.2, zw + 0.82, 0.3) + disc('y', y1, 4.2, zw + 0.82, 0.17), c: 'n h' },
			{ d: disc('y', y1, 4.2, zw + 0.82, 0.07), c: 'i x' }
		);
	}
	add('r-hp', 'eq', hp);

	// three rows of solar panels tilted to the front
	const pv: Shape[] = [];
	const x0 = 5.5;
	const x1 = 14.2;
	for (const yl of [2.75, 4.85, 6.95]) {
		const zb = zw + 0.3;
		const yh = yl - 1.45;
		const zh = zb + 0.84;
		const legs = [x0 + 0.4, (x0 + x1) / 2, x1 - 0.4].map((x) => seg([x, yh, zw], [x, yh, zh]) + seg([x, yl, zw], [x, yl, zb])).join('');
		const cells = range(x0 + 1.0875, x1, 1.0875).map((x) => seg([x, yl, zb], [x, yh, zh])).join('') + seg([x0, (yl + yh) / 2, (zb + zh) / 2], [x1, (yl + yh) / 2, (zb + zh) / 2]);
		pv.push(
			{ d: legs, c: 'n d' },
			{ d: path([[x1, yl, zb], [x1, yh, zb], [x1, yh, zh]]), c: 'n d' },
			{ d: path([[x0, yl, zb], [x1, yl, zb], [x1, yh, zh], [x0, yh, zh]]), c: 'p d' },
			{ d: cells, c: 'n w' }
		);
	}
	add('r-pv', 'eq', pv);
}

// Above the cut, what stands in front of the roof: the upper front and end with their parapets.
{
	const courses = range(CUT + 0.25, TZ, 0.3);
	const band = [ROOF - 0.25, ROOF];
	add('up-skin', 'old', [
		{ d: quad('z', PAR, L - 0.2, 0, L, D), c: 'a d' },
		{ d: quad('z', PAR, TX, D - 0.2, L - 0.2, D), c: 'a d' },
		{ d: quad('x', L, 0, CUT, D, PAR), c: 'c x' },
		{ d: rules('x', L, 0, D, courses.filter((v) => v < PAR), []), c: 'n f' },
		{ d: rules('x', L, 0, D, band, []), c: 'n h' },
		{ d: rectOf('y', D, towerWin), c: 'i x' },
		{ d: face('y', D, [[0, CUT], [L, CUT], [L, PAR], [TX, PAR], [TX, TZ], [0, TZ]], [towerWin]), c: 'b x' },
		...reveal('y', D, towerWin, WT).slice(1),
		{ d: rules('y', D, 0, L, courses, [towerWin], inFront), c: 'n f' },
		{ d: rules('y', D, 0, L, band, []), c: 'n h' },
		{ d: seg([L, D, CUT], [L, D, PAR]) + seg([TX, D, PAR], [TX, D, TZ]) + seg([TX, D, PAR], [L, D, PAR]) + seg([L, D, PAR], [L, 0, PAR]) + seg([0, D, TZ], [TX, D, TZ]), c: 'n e' },
		{ d: seg([0, D, CUT], [0, D, TZ]) + seg([L, 0, CUT], [L, 0, PAR]), c: 'n o' }
	]);
	add('up-cut', 'old', [{ d: path([[0, D, CUT], [L, D, CUT], [L, 0, CUT]], false), c: 'n e' }]);
	add('old-top', 'old', [
		...oldUnit('y', D, towerWin),
		...box(0.7, 4.5, TZ, 2.3, 6.1, TZ + 0.3, 'd'),
		...drum(1.5, 5.3, 0.82, TZ + 0.3, TZ + 1.75),
		{ d: disc('z', TZ + 1.75, 1.5, 5.3, 0.22), c: 'n h' }
	]);
}

// The front's layers, from the wall outwards.
{
	const levels = [0, 1, 2].flatMap((i) => [fz(i) + 0.9, fz(i) + 2.4]);
	const bays: [number, number, number][] = [3, 6, 9, 12].map((x) => [x, PL, x === TX ? TZ : PAR]);
	add('f-air', 'mem', [
		...sheetY(D, 0.012),
		...frontHoles.map((h) => ({ d: rectOf('y', D + 0.012, grow(h, 0.13)) + rectOf('y', D + 0.012, h), c: 'y h' }))
	]);
	add('f-ins', 'ins', [...sheetY(D, 0.2, 0.2), { d: boards('y', D + 0.2, L, TZ, frontHoles, inFront), c: 'n j' }]);
	add('f-win', 'win', [...frontHoles.flatMap((r) => unit('y', D + 0.03, r)), { d: posts('y', D + 0.12, [[1.5, PL + 0.08, PL + 2.32]], []), c: 'n d' }]);
	add('f-wrb', 'mem', [...sheetY(D + 0.2, 0.012), { d: rules('y', D + 0.212, 0, L, range(PL + 1.5, TZ, 1.5), frontHoles, inFront), c: 'n f' }]);
	add('f-fin', 'fin', [
		...sheetY(D + 0.24, 0.03, 0.15),
		// the tower's corner return, and the copings over the parapet and the tower's front
		{ d: quad('x', TX, D, PAR, DE, TZ), c: 'c e' },
		...box(TX, D - 0.2, PAR, L + 0.3, DE + 0.03, PAR + 0.05, 'd'),
		...box(0, D - 0.2, TZ, TX + 0.03, DE + 0.03, TZ + 0.05, 'd'),
		{ d: rules('y', D + 0.27, 0, L, levels, frontHoles) + posts('y', D + 0.27, bays, frontHoles), c: 'n h' },
		// a light canopy hung from the new skin, in place of the old cantilever
		{ d: seg([0.45, D + 1.5, PL + 2.68], [0.45, D + 0.27, PL + 3.5]) + seg([2.55, D + 1.5, PL + 2.68], [2.55, D + 0.27, PL + 3.5]), c: 'n d' },
		...box(0.35, D + 0.27, PL + 2.62, 2.65, D + 1.55, PL + 2.68, 'd')
	]);
	add(
		'f-bl',
		'win',
		frontWins.flatMap((w) => [...box(w.u0, D + 0.13, w.v1 - 0.14, w.u1, D + 0.27, w.v1, 'h'), { d: rules('y', D + 0.2, w.u0 + 0.05, w.u1 - 0.05, range(w.v1 - 0.5, w.v1 - 0.15, 0.07), []), c: 'n h' }])
	);
}

// The end's layers. They wrap the corner over the front's, so they are painted after them.
{
	const levels = [0, 1, 2].flatMap((i) => [fz(i) + 0.9, fz(i) + 2.4]);
	add('e-ins', 'ins', [...sheetX(L, 0.2, 0.2), { d: boards('x', L + 0.2, DE, PAR, endWins), c: 'n j' }]);
	add('e-win', 'win', endWins.flatMap((r) => unit('x', L + 0.03, r)));
	add('e-fin', 'fin', [
		...sheetX(L + 0.24, 0.03, 0.15),
		// the panel turns the corner over the edges of the front's layers, and a coping caps the parapet
		{ d: quad('y', DE, L, PL, L + 0.27, PAR), c: 'b e' },
		...box(L - 0.2, 0, PAR, L + 0.3, DE + 0.03, PAR + 0.05, 'd'),
		{ d: rules('x', L + 0.27, 0, DE, levels, endWins) + posts('x', L + 0.27, [[2.67, PL, PAR], [5.33, PL, PAR]], endWins), c: 'n h' },
		// the hoods where the ventilation takes in and lets out air
		...[0.72, 1.42].flatMap((y) => [...box(L + 0.27, y, 9.56, L + 0.35, y + 0.42, 9.92, 'h'), { d: rules('x', L + 0.35, y + 0.05, y + 0.37, [9.65, 9.74, 9.83], []), c: 'n h' }])
	]);
}

// The measures of the old block, read in the first group of the course.
{
	const tick = (p: P3, a: P3) => seg([p[0] - a[0], p[1] - a[1], p[2] - a[2]], [p[0] + a[0], p[1] + a[1], p[2] + a[2]]);
	let d = seg([-0.9, D, fz(0)], [-0.9, D, fz(3)]) + seg([0, D, -0.9], [L, D, -0.9]) + seg([L, D, -0.9], [L, 0, -0.9]);
	const texts: Text[] = [];
	for (let i = 0; i < 4; i++) {
		d += tick([-0.9, D, fz(i)], [0.16, 0, 0.16]) + seg([-1.25, D, fz(i)], [-0.2, D, fz(i)]);
		if (i < 3) texts.push({ t: '3,300', m: lay([-1.05, D, fz(i) + FH / 2], [0, 0, 1], [1, 0, 0]) });
	}
	for (let b = 0; b <= 5; b++) {
		d += tick([3 * b, D, -0.9], [0.16, 0, 0.16]) + seg([3 * b, D, -0.2], [3 * b, D, -1.25]);
		if (b < 5) texts.push({ t: '3,000', m: lay([3 * b + 1.5, D, -0.75], [1, 0, 0], [0, 0, -1]) });
	}
	for (const y of [0, D]) d += tick([L, y, -0.9], [0, -0.16, 0.16]) + seg([L, y, -0.2], [L, y, -1.25]);
	texts.push({ t: '8,000', m: lay([L, D / 2, -0.75], [0, -1, 0], [0, 0, -1]) });
	add('dims', 'dim', [{ d, c: 'n m' }], texts);
}

// One window taken apart: two frame shells with the thermal break between them, three panes with
// the spacers between them, and the blind that hangs outside.
{
	const glass = grow(HERO, -0.06);
	add('w-fi', 'win', ring(D + 0.03, 0.035, HERO, 0.075));
	add('w-tb', 'ins', ring(D + 0.065, 0.024, HERO, 0.075));
	add('w-fo', 'win', ring(D + 0.089, 0.035, HERO, 0.075));
	add('w-g1', 'win', pane(D + 0.05, glass));
	add('w-s1', 'ins', ring(D + 0.056, 0.016, glass, 0.03));
	add('w-g2', 'win', pane(D + 0.072, glass));
	add('w-s2', 'ins', ring(D + 0.078, 0.016, glass, 0.03));
	add('w-g3', 'win', pane(D + 0.094, glass));
	add('w-bl', 'win', [
		{ d: posts('y', D + 0.2, [[HERO.u0 + 0.03, HERO.v0, HERO.v1], [HERO.u1 - 0.03, HERO.v0, HERO.v1]], []), c: 'n d' },
		{ d: rules('y', D + 0.2, HERO.u0 + 0.05, HERO.u1 - 0.05, range(HERO.v0 + 0.06, HERO.v1 - 0.15, 0.075), []), c: 'n h' },
		...box(HERO.u0, D + 0.13, HERO.v1 - 0.14, HERO.u1, D + 0.27, HERO.v1, 'd')
	]);
}

export const model: Group[] = groups;
