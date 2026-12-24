// The five places of the site, one for each research area: which plate each stands on, how the
// camera looks at it, and what happens there.
import type { TopicId } from '#lib/site/topics.js';
import type { Win } from './cloud.js';
import { facade, facadeTall, type Lattice } from './windows.js';
import type { Air } from './air.js';
import { avenue, avenueTall, type Avenue } from './avenue.js';
import { panes, zoneOf } from './city.js';
import type { Earth } from './earth.js';
import type { Mind } from './mind.js';
import type { Skies } from './skies.js';

/** wide: the stage and the opening of an area's page on a wide window · phone: the same on a
 *  phone · door: the small view of a place (the row of doors, the tiles) */
export type Kind = 'wide' | 'phone' | 'door';

export type Pose = {
	cam: [number, number, number];
	/** lens shift, in plate heights */
	shift: [number, number];
	/** focus distance from the camera */
	focus: number;
	aperture: number;
	/** plate height ÷ the height the view would give it */
	zoom?: number;
};

export type Plate = { file: string; aspect: number; horizon: number; rows: number };

export type Place = {
	id: TopicId;
	plate: Plate;
	/** a portrait plate for phone views, where there is one */
	tall?: Plate;
	/** the clock reaches this by the end of the place's stretch of the landing */
	fill: number;
	/** the clock at which the place's stills were taken; the head of its page and its door start here */
	moment: number;
	/** how far the regions 1–3 dim while the place is at work */
	dim: [number, number, number];
	zone?: (u: number, v: number, tall: boolean) => number;
	/** [distance, brightness]: dots farther and darker than this thin out as the sky does (cloud.ts) */
	far?: [number, number, number?];
	/** the view on arriving: the plate as photographed */
	arrive: Pose;
	work: Record<Kind, Pose>;
	/** the head of the area's page is lower than the landing's stage: a view of its own where the landing's would put
	 *  the words over what happens there (else it is the landing's) */
	head?: Partial<Record<'wide' | 'phone', Pose>>;
	/** phone views: the plate's share of the view's height, and where its middle sits */
	band: [number, number];
	/** where a view has room below the plate, its ground goes on there, under the words, down to this v */
	foot?: Partial<Record<'wide' | 'phone', number>>;
	/** the windows of its building, lit or not */
	windows?: (tall: boolean) => Win[];
	/** its air moves as computed (air.ts) */
	air?: Air;
	/** the distance of a point of the plate, put right where its depth map leans (cloud.ts) */
	level?: (u: number, v: number, z: number) => number;
	/** the place opens into a street of its own building (avenue.ts); the picture its facade is made of */
	avenue?: (tall: boolean) => Avenue & { pond: [number, number, number, number] };
	face?: string;
	/** its building has a window for every way the night may go (mornings.ts): the photographed windows on the plate, and
	 *  how far off they stand */
	mornings?: (tall: boolean) => { lattice: Lattice; z: number };
	/** the place comes apart into slats, each under another sky (skies.ts) */
	skies?: (tall: boolean) => Skies;
	/** the windows of the place give their light to a network, and what comes out of it is a day to come (skyline.ts) */
	skyline?: true;
	/** its buildings teach a new one, which practises ten thousand days before its first morning (suns.ts) */
	suns?: true;
	/** its buildings teach one another, each faster than the one before (city.ts) */
	city?: true;
	/** a building of the place comes loose and opens into a network of layers (mind.ts) */
	mind?: Mind;
	/** the ground under the place opens, with the pipes that keep its buildings warm (earth.ts) */
	earth?: Earth;
	/** fire falls as water where its roof was, down to a pool at the foot of a building (falls.ts) */
	falls?: boolean;
	/** heat stands over its city in layers, and is stirred until it is all one ash: the computed sky it is read from
	 *  (layers.ts) */
	layers?: string;
};

const still: Pose = { cam: [0, 0, 0], shift: [0, 0], focus: 5.7, aperture: 0.018 };

const lattice = (l: Lattice): Win[] =>
	Array.from({ length: l.rows * l.cols }, (_, i) => {
		const u = l.x0 + (i % l.cols) * l.dx, v = l.y0 + Math.floor(i / l.cols) * l.dy;
		return { u0: u - l.ww / 2, v0: v - l.wh / 2, u1: u + l.ww / 2, v1: v + l.wh / 2, lit: l.lit[i] === '1' };
	});

/** which telling of a place stands: the one the address asks for, or the first; the pages opened from it keep to it */
function telling<T extends string>(name: string, all: readonly [T, ...T[]]): T {
	if (typeof location === 'undefined') return all[0];
	const said = new URLSearchParams(location.search).get(name), asked = all.find((x) => x === said), key = `e1v4-${name}`;
	try {
		if (asked) sessionStorage.setItem(key, asked);
		return asked ?? all.find((x) => x === sessionStorage.getItem(key)) ?? all[0];
	} catch {
		return asked ?? all[0];
	}
}
/** of the first place: the hundred mornings, the skies of tomorrow or the street of futures (`?scene=…`) */
export const SCENE = telling('scene', ['mornings', 'skies', 'street']);
/** of the second place: the skyline of tomorrow, the ten thousand suns or the city that teaches itself (`?ai=…`) */
export const MIND = telling('ai', ['skyline', 'suns', 'city']);
/** of the third place: the falls of fire, or the layers of heat that are stirred (`?exergy=…`) */
export const LOSS = telling('exergy', ['falls', 'layers']);
const SKIES = SCENE === 'skies';

/** the person in the lit room of the last place: where on its plate, and how far the light around them reaches (u, v) */
const SEAT: [number, number, number, number] = [0.392, 0.728, 0.034, 0.05];

export const places: Place[] = [
	{
		id: 'probabilistic',
		plate: { file: 's1', aspect: 16 / 9, horizon: 0.645, rows: 540 },
		tall: { file: 's1p', aspect: 9 / 16, horizon: 0.552, rows: 960 },
		fill: SCENE === 'mornings' ? 10.4 : 8.4,
		moment: SCENE === 'mornings' ? 11.4 : 9,
		dim: [0, 0, 0],
		// 1 the building and its mirror image (whose edges on the water are ragged), 2 what stands around it, 3 the sky
		zone: (u, v, tall) => {
			const wet = v > (tall ? 0.64 : 0.69), r = wet ? (Math.abs(Math.sin(u * 9127.1 + v * 4391.7) * 43758.5) % 1) - 0.4 : 0;
			const e = r * 0.05;
			const own = tall ? u > 0.06 + e && u < 0.94 - e && v > 0.245 && v < 0.798 + u * 0.064 : u > 0.286 + e && u < 0.712 - e && v > 0.166 && v < 0.846 + (u - 0.25) * 0.178;
			return own ? 1 : v < (tall ? 0.24 : 0.385) ? 3 : 2;
		},
		skies: SKIES
			? (tall) => ({
					body: tall ? [0.0636, 0.942, 0.2733] : [0.29, 0.709, 0.1985],
					pent: tall ? [0.243, 0.765, 0.2512] : [0.3755, 0.6245, 0.1725],
					z: 5.73,
					inset: tall ? 0.014 : 0.007,
					pond: tall ? { far: [0.642, 0.642], from: 0, to: 1, quay: [0.8, 0.8657], off: [1.5, 1.19], deep: 1.02, things: [[0.885, 0.965, 0.76], [-1, 0.055, 0.7]] } : { far: [0.692, 0.748], from: 0.28, to: 0.72, quay: [0.802, 0.9813], off: [2.11, 1.02], deep: 1, things: [[0.826, 0.878, 0.795], [0.915, 0.968, 0.765]] },

					file: tall ? 'v4/s1p-skies' : 'v4/s1-skies',
					across: tall,
					mirror: tall ? 0.637 : 0.6865,
					wet: tall ? 0.642 : 0.692,
					low: tall ? [0.606, 0.02] : [0.6467, 0.026],
					lattice: tall ? facadeTall : facade,
					first: [6, 2],
					above: tall ? 0.46 : 0
				})
			: undefined,
		mornings: SCENE === 'mornings' ? (tall) => ({ lattice: tall ? facadeTall : facade, z: 5.73 }) : undefined,
		avenue: SCENE !== 'street' ? undefined : (tall) => ({ ...(tall ? avenueTall : avenue), pond: tall ? [-0.293, 1.756, 5.5, -0.682] : [-0.15, 1.03, 5.5, -0.685] }),
		face: 'v4/s1-face',
		arrive: still,
		work: {
			wide: { cam: [0, 0, 0], shift: [0.0, 0.02], focus: 5.3, aperture: 0.006, zoom: 1 },
			phone: { cam: [0, 0, 0.3], shift: [0, -0.048], focus: 4.9, aperture: 0.008 },
			door: SCENE !== 'street' ? { cam: [0, 0, 0], shift: [0.235, 0.012], focus: 5.3, aperture: 0.004, zoom: 1.02 } : { cam: [0, 0, 0], shift: [0, 0.1], focus: 5.3, aperture: 0.004, zoom: 0.4 }
		},
		// (the head of the area's page is lower than the stage: the building stands higher in it, clear of the words)
		head: { wide: { cam: [0, 0, 0], shift: [0, -0.012], focus: 5.3, aperture: 0.005, zoom: 0.96 } },
		band: [0.56, 0.36],
		windows: (tall) => lattice(tall ? facadeTall : facade)
	},
	{
		id: 'ai',
		plate: { file: 's2', aspect: 16 / 9, horizon: 0.685, rows: 540 },
		fill: 12.4,
		moment: MIND === 'city' ? 4 : 11.6,
		dim: [0, 0, 0],
		skyline: MIND === 'skyline' ? true : undefined,
		suns: MIND === 'suns' ? true : undefined,
		city: MIND === 'city' ? true : undefined,
		zone: MIND === 'city' ? (u, v) => zoneOf(u, v) : undefined,
		windows: MIND === 'city' ? () => panes() : undefined,
		face: 'v4/s1-face',
		arrive: { ...still, focus: 6.6 },
		// (the camera stays where the photograph was taken; the foot of its building stands on the water's edge of the skyline)
		work: {
			wide: { cam: [0, 0, 0], shift: [0, -0.039], focus: 6.6, aperture: 0.006, zoom: 1.02 },
			phone: { cam: [0, 0, 0], shift: [0, 0.203], focus: 6.4, aperture: 0.008 },
			door: { cam: [0, 0, 0], shift: [0, 0], focus: 6.4, aperture: 0.006 }
		},
		band: [0.56, 0.36]
	},
	{
		id: 'exergy',
		plate: { file: 's3', aspect: 16 / 9, horizon: 0.585, rows: 540 },
		fill: LOSS === 'layers' ? 8.4 : 8.3,
		moment: LOSS === 'layers' ? 3.5 : 10,
		dim: [0, 0, 0],
		far: [5.5, 0.34, 0.13],
		// 1 the roof and all that stands on it, 2 the city beyond, 3 what the building of the falls stands before
		zone: (u, v) => (v > 0.612 || (u > 0.465 && u < 0.535) || (u > 0.12 && u < 0.352 && v > 0.48) ? 1 : u > 0.6 ? 3 : 2),
		falls: LOSS === 'falls' ? true : undefined,
		layers: LOSS === 'layers' ? 'v4/s3-stir.bin' : undefined,
		face: 'v4/s1-face',
		arrive: { ...still, focus: 1.9, aperture: 0.007 },
		work: {
			wide: { cam: [0, 0, 0], shift: [0.02, 0.06], focus: 5, aperture: 0.004 },
			phone: { cam: [0, 0, 0], shift: [0.1, 0.06], focus: 5, aperture: 0.004 },
			door: { cam: [0, 0, 0], shift: [0.02, 0.1], focus: 5, aperture: 0.004 }
		},
		band: [0.5, 0.35],
		foot: { phone: 1.86 }
	},
	{
		id: 'renewable',
		plate: { file: 's4', aspect: 16 / 9, horizon: 0.64, rows: 540 },
		fill: 12,
		earth: {
			fronts: [
				{ line: [-1.96, 4.09, -1.96, 5.6], bays: 3, ends: [0.8, 0.1], levels: [-0.118, 0.151, 0.392, 0.64], half: 0.05 },
				{ line: [-1.317, 6.1, -0.264, 6.1], bays: 4, ends: [0.15, 0.15], levels: [-0.106, 0.136, 0.373, 0.616], half: 0.0305 },
				{ line: [0.261, 6.1, 1.335, 6.1], bays: 4, ends: [0.15, 0.15], levels: [-0.106, 0.136, 0.373, 0.616], half: 0.0305 },
				{ line: [2.09, 4.338, 2.09, 5.934], bays: 3, ends: [0.8, 0.1], levels: [-0.12, 0.16, 0.419, 0.68], half: 0.05 }
			],
			roofs: [
				[[0.322, 0.402], [0.464, 0.402], [0.466, 0.458], [0.298, 0.458]],
				[[0.536, 0.402], [0.678, 0.402], [0.702, 0.458], [0.534, 0.458]],
				[[0, 0.268], [0.108, 0.338], [0.17, 0.432], [0, 0.335]],
				[[1, 0.262], [0.892, 0.338], [0.83, 0.434], [1, 0.33]]
			]
		},
		moment: 11.4,
		dim: [0.8, 0, 0],
		// 1 the lawn, 2 the houses and the lamps before them, 3 what stands behind
		zone: (u, v) => {
			const off = Math.abs(u - 0.5);
			return v > 0.672 ? 1 : (off > 0.026 && off < 0.206 && v > 0.462) || (off > 0.335 && v > 0.36) || (off - 0.3) ** 2 + ((v - 0.61) * 0.6) ** 2 < 0.0032 ? 2 : v > 0.36 ? 3 : 0;
		},
		arrive: { ...still, focus: 6 },
		// (the view goes down to the ground by the place's own clock: earth.ts)
		work: {
			wide: { cam: [0, 0, 0.25], shift: [0, 0], focus: 4.8, aperture: 0.005 },
			phone: { cam: [0, 0, 0.25], shift: [0, 0], focus: 4.8, aperture: 0.005 },
			door: { cam: [0, 0, 0.25], shift: [0, 0], focus: 4.8, aperture: 0.004 }
		},
		band: [0.56, 0.53]
	},
	{
		id: 'environment',
		// seen from the front: a low pavilion with one lit room, an alley, a taller building, at night. The room's light comes
		// loose and is its air; then the wind over the city arrives, with what a flow solver found for this section (air.ts)
		plate: { file: 's6', aspect: 16 / 9, horizon: 0.725, rows: 540 },
		fill: 8.2,
		moment: 11,
		// the wet ground and the light on the room's walls step back, so that the air reads; it stays on around the person
		dim: [0.5, 0.84, 0],
		zone: (u, v) => {
			const chance = Math.abs(Math.sin(u * 9127.3 + v * 5311.7) * 43758.5) % 1;
			// (what the lamps at the two edges throw on the wet ground would light up empty corners)
			if (v > 0.785) return Math.abs(u - 0.48) + 0.05 * chance > 0.41 && v + 0.04 * chance > 0.89 ? 2 : 1;
			// (the wall at the end of the room stands open, low and high)
			if (Math.abs(u - 0.4815) < 0.0115 && ((v > 0.522 && v < 0.568) || (v > 0.713 && v < 0.767))) return 3;
			if (u < 0.095 || u > 0.472 || v < 0.518 || v > 0.768) return 0;
			const [a, b, c, d] = SEAT;
			return chance < Math.exp(-(((u - a) / c) ** 2) - ((v - b) / d) ** 2) ? 0 : 2;
		},
		// the pavilion's front is one plane
		level: (_u, v, z) => (v < 0.775 && z < 4.2 ? 3.55 : z),
		arrive: { ...still, focus: 3.5, aperture: 0.004 },
		// the camera where the photograph was taken (the air is computed for this view); the phone looks further right,
		// over the alley, where the wind comes down
		work: {
			wide: { cam: [0, 0, 0], shift: [0.035, -0.085], focus: 3.5, aperture: 0.003 },
			phone: { cam: [0, 0, 0], shift: [0.29, -0.04], focus: 3.5, aperture: 0.003 },
			// (the great eddy over the roofs, the room, and what leaves it)
			door: { cam: [0, 0, 0], shift: [0.12, 0.035], focus: 3.5, aperture: 0.003 }
		},
		// (the head of the area's page is lower than the stage, and its words stand on the wet ground)
		head: { wide: { cam: [0, 0, 0], shift: [0.035, -0.105], focus: 3.5, aperture: 0.003 } },
		band: [0.56, 0.41],
		foot: { wide: 1.16, phone: 1.8 },
		air: { ways: 'v4/s6-air.bin', read: 'v4/s6-read.bin', open: { low: [0.715, 0.765], high: [0.524, 0.566], wide: 1.2, deep: 7 }, near: [3.5, 7.6, 0.47, 0.56], room: [0.095, 0.488, 0.518, 0.765], seat: SEAT, first: { at: [0.392, 0.722, 3.55], file: 'v4/s6-near', part: [0.0997, 0.5603, 0.4206, 0.8399], within: 4.2 }, hides: [-0.036, -0.2, 0.55, 3.55], wet: [-0.124, { wide: 0.46, phone: 0.42 }] }
	}
];

export const placeOf = (id: TopicId): Place => places.find((q) => q.id === id)!;
