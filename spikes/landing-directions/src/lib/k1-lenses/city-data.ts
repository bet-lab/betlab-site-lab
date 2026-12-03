// The illustrative miniature city shared by the WebGL stage (city.ts) and the SVG plinth (MiniCity.svelte).
// World units: the plinth spans x, z in [-14, 14]; y is up; buildings stand on y = 0.
// Nothing here is a real place or a measurement.

export type Kind = 'office' | 'apartment' | 'house' | 'school' | 'hospital' | 'plant' | 'tank';

export type Building = {
	/** 1-based id used by the shaders (0 = ground, trees, roads). */
	id: number;
	kind: Kind;
	x: number;
	z: number;
	w: number;
	d: number;
	h: number;
	/** Flat roof with photovoltaic rows. */
	pv?: boolean;
};

export const PLINTH = 14;

const raw: Omit<Building, 'id'>[] = [
	// NW: school (two blocks) beside its field
	{ kind: 'school', x: -7.5, z: -11, w: 9, d: 3, h: 2.8, pv: true },
	{ kind: 'school', x: -10.5, z: -6.75, w: 3, d: 5.5, h: 2.2 },
	// NE: offices
	{ kind: 'office', x: 4, z: -4, w: 3, d: 3, h: 8 },
	{ kind: 'office', x: 9, z: -5, w: 3, d: 3.5, h: 12 },
	{ kind: 'office', x: 5, z: -10, w: 4, d: 3, h: 6, pv: true },
	{ kind: 'office', x: 10.5, z: -11, w: 3, d: 3, h: 9 },
	// SE: apartments and a row of houses
	{ kind: 'apartment', x: 4, z: 3.5, w: 5, d: 2.5, h: 5, pv: true },
	{ kind: 'apartment', x: 10, z: 3.5, w: 5, d: 2.5, h: 6, pv: true },
	{ kind: 'house', x: 3, z: 10.5, w: 2.6, d: 2.4, h: 1.4 },
	{ kind: 'house', x: 6.5, z: 10.5, w: 2.6, d: 2.4, h: 1.4 },
	{ kind: 'house', x: 10, z: 10.5, w: 2.6, d: 2.4, h: 1.4 },
	{ kind: 'house', x: 12.8, z: 12.4, w: 1.8, d: 2.2, h: 1.3 },
	// SW: hospital (cross plan) and its low wing
	{ kind: 'hospital', x: -3.5, z: 4, w: 5, d: 2.4, h: 4 },
	{ kind: 'hospital', x: -3.5, z: 4, w: 2.2, d: 6, h: 4.8 },
	{ kind: 'hospital', x: -3.5, z: 10.5, w: 4, d: 3, h: 2.6, pv: true },
	// W: plant room, thermal storage tanks
	{ kind: 'plant', x: -10.5, z: 3.5, w: 4.5, d: 3, h: 2.8, pv: true },
	{ kind: 'tank', x: -12.4, z: 7, w: 1.8, d: 1.8, h: 3.2 },
	{ kind: 'tank', x: -10.3, z: 7, w: 1.8, d: 1.8, h: 3.2 }
];

export const buildings: Building[] = raw.map((b, i) => ({ ...b, id: i + 1 }));

export const byKind = (k: Kind) => buildings.filter((b) => b.kind === k);

export const PLANT = buildings.find((b) => b.kind === 'plant')!;

/** Road centre lines (width 1.4). */
export const roads: { from: [number, number]; to: [number, number] }[] = [
	{ from: [-14, 0], to: [14, 0] },
	{ from: [0, -14], to: [0, 14] },
	{ from: [0, 7.5], to: [14, 7.5] },
	{ from: [-7, 0], to: [-7, 14] }
];

export const field = { x0: -8, x1: -2, z0: -8.5, z1: -2 };
export const park = { x0: -13.6, x1: -8.2, z0: 9.2, z1: 13.6 };

/** Borehole heads in the park (ground loop). */
export const boreholes: [number, number][] = [];
for (let i = 0; i < 4; i++)
	for (let j = 0; j < 3; j++) boreholes.push([-12.6 + i * 1.25, 10.3 + j * 1.25]);

export const trees: [number, number, number][] = [
	[-13, -1.8, 0.7],
	[-2.2, -11.5, 0.8],
	[-1.6, -9.6, 0.6],
	[1.6, -1.6, 0.6],
	[1.6, -7, 0.7],
	[7, -1.6, 0.6],
	[12.8, -2, 0.8],
	[12.8, -7.4, 0.6],
	[7.6, -13, 0.6],
	[1.8, -13, 0.7],
	[1.6, 6, 0.5],
	[13, 5.8, 0.6],
	[4.8, 13.2, 0.6],
	[8.4, 13.1, 0.7],
	[1.6, 12.8, 0.5],
	[-1.6, 1.6, 0.5],
	[-1.6, 13, 0.6],
	[-5.8, 13.2, 0.7],
	[-6, 7.6, 0.5],
	[-13.2, 1.6, 0.6],
	[-8.4, 1.6, 0.5],
	[-13.3, -13.2, 0.6]
];

export const turbine = { x: -12.6, z: -2.6, h: 7.5 };

type P = [number, number];
const Y = 0.1;
const at = (p: P): [number, number, number] => [p[0], Y, p[1]];

/**
 * Heat network: every path starts at the plant room door, so the distance along a path is the distance from
 * the source. Overlapping trunk segments therefore stay in step (dashes and exergy colour).
 */
const plantDoor: P = [-8.25, 3.5];
const heatPaths2d: P[][] = [
	[plantDoor, [-6.0, 3.5]],
	[plantDoor, [-7, 3.5], [-7, 0], [0, 0], [0, -4], [2.5, -4]],
	[plantDoor, [-7, 3.5], [-7, 0], [0, 0], [9, 0], [9, -3.25]],
	[plantDoor, [-7, 3.5], [-7, 0], [0, 0], [0, -10], [3, -10]],
	[plantDoor, [-7, 3.5], [-7, 0], [0, 0], [0, -7.8], [10.5, -7.8], [10.5, -9.5]],
	[plantDoor, [-7, 3.5], [-7, 0], [-10.5, 0], [-10.5, -4]],
	[plantDoor, [-7, 3.5], [-7, 0], [0, 0], [0, 3.5], [1.5, 3.5]],
	[plantDoor, [-7, 3.5], [-7, 0], [0, 0], [10, 0], [10, 2.25]],
	[plantDoor, [-7, 3.5], [-7, 0], [0, 0], [0, 7.5], [3, 7.5], [3, 9.3]],
	[plantDoor, [-7, 3.5], [-7, 0], [0, 0], [0, 7.5], [6.5, 7.5], [6.5, 9.3]],
	[plantDoor, [-7, 3.5], [-7, 0], [0, 0], [0, 7.5], [10, 7.5], [10, 9.3]],
	[plantDoor, [-7, 3.5], [-7, 9], [-5.5, 9]],
	// ground loop from the park into the plant room
	[[-11, 11.5], [-11, 9.2], [-8.8, 9.2], [-8.8, 5]]
];
export const heatPaths = heatPaths2d.map((p) => p.map(at));

const roofTop = (b: Building): [number, number, number] => [b.x, b.h + 0.25, b.z];

/** Substation node beside the plant room that collects rooftop power. */
export const substation: [number, number, number] = [-8.2, 0.9, 7.4];
export const pvRoofs = buildings.filter((b) => b.pv);
export const powerArcs = pvRoofs.map((b) => ({ from: roofTop(b), to: substation }));

/** Transfer learning: what the school building learned travels to four other buildings. */
export const learnSource = buildings[0];
export const learnTargets = [buildings[3], buildings[13], buildings[7], buildings[9]];
export const learnArcs = learnTargets.map((b) => ({ from: roofTop(learnSource), to: roofTop(b) }));

/** Buildings that carry an uncertainty cloud above their roofs. */
export const cloudBuildings = [2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 13].map((i) => buildings[i]);

/** Project parcels (placeholders) drawn when the city flattens into a plan. */
export const parcels = [
	{ id: 'p1', x0: 1.6, x1: 13.4, z0: -13.4, z1: -1.8, label: 'Project A' },
	{ id: 'p2', x0: -13.6, x1: -7.9, z0: 1.4, z1: 13.6, label: 'Project B' },
	{ id: 'p3', x0: 1.4, x1: 13.6, z0: 8.7, z1: 13.6, label: 'Project C' }
];

/** Software pins (names from content.ts), anchored to where each tool is used in the story. */
export const softwarePins = [
	{ name: 'TMHP', at: [PLANT.x, PLANT.h, PLANT.z] as [number, number, number] },
	{ name: 'DeepTimeSeries', at: [9, 12, -5] as [number, number, number] },
	{ name: 'enex-analysis-engine', at: [-11, 0.1, 11.4] as [number, number, number] },
	{ name: 'reference-validator', at: [-7.5, 2.8, -11] as [number, number, number] }
] as const;

/** Small place names shown on the opening model. */
export const placeLabels: { text: string; at: [number, number, number] }[] = [
	{ text: 'Offices', at: [9, 12.2, -5] },
	{ text: 'School', at: [-7.5, 3, -11] },
	{ text: 'Homes', at: [6.5, 2.6, 10.5] },
	{ text: 'Hospital', at: [-3.5, 5, 4] },
	{ text: 'Plant room', at: [-10.5, 3, 3.5] },
	{ text: 'Rooftop PV', at: [10, 6.3, 3.5] },
	{ text: 'Ground loop', at: [-10.9, 0.2, 11.4] }
];
