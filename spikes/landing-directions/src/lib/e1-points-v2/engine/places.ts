// The five places of the site, one for each research area: which plate each stands on, how the
// camera looks at it, and which dots work there.
import type { TopicId } from '#lib/site/topics.js';
import { EYE, mulberry32, type Cloud, type Win } from './cloud.js';
import type { FlowData } from './gl.js';
import { facade, facadeTall, hall, plaza, type Lattice } from './windows.js';
import { FILL, ground, heat, none, samples, signals, WAVE, wire, type Look, type Net } from './work.js';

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
	/** what the windows do (see shaders.ts) */
	mode: 0 | 1 | 2;
	/** the clock starts again after this many seconds (0: it runs on) */
	cycle: number;
	/** the clock reaches this by the end of the place's stretch of the landing */
	fill: number;
	/** the clock at which the place's stills were taken; a page that opens on the place starts here */
	moment: number;
	/** how far the regions 1–3 dim while the dots work */
	dim: [number, number, number];
	zone?: (u: number, v: number, tall: boolean) => number;
	/** busy plates: dots darker than the first brightness fade toward the third number, full from the second up */
	cut?: [number, number, number];
	/** [distance, brightness]: dots farther and darker than this thin out as the sky does */
	far?: [number, number];
	/** the view on arriving: the plate as photographed */
	arrive: Pose;
	work: Record<Kind, Pose>;
	/** phone views: the plate's share of the view's height, and where its middle sits */
	band: [number, number];
	windows?: (tall: boolean) => { wins: Win[]; net?: Net };
	build: (cloud: Cloud, kind: Kind, w: { wins: Win[]; net?: Net }, look: Look) => FlowData;
	/** the place has air that moves as computed (a field beside its plate, see air.ts): the distance of its
	 *  near building and of its far one, and the u between which one gives way to the other */
	air?: [number, number, number, number];
};

const still: Pose = { cam: [0, 0, 0], shift: [0, 0], focus: 5.7, aperture: 0.018 };

const lattice = (l: Lattice, seed: number): Win[] => {
	const rand = mulberry32(seed);
	const out: Win[] = [];
	for (let r = 0; r < l.rows; r++) {
		for (let c = 0; c < l.cols; c++) {
			const u = l.x0 + c * l.dx, v = l.y0 + r * l.dy;
			out.push({ u0: u - l.ww / 2, v0: v - l.wh / 2, u1: u + l.ww / 2, v1: v + l.wh / 2, lit: l.lit[r * l.cols + c] === '1', a: rand() * 3.6, b: 2.4 + rand() * 2 });
		}
	}
	return out;
};

export const places: Place[] = [
	{
		id: 'probabilistic',
		plate: { file: 's1', aspect: 16 / 9, horizon: 0.645, rows: 540 },
		tall: { file: 's1p', aspect: 9 / 16, horizon: 0.552, rows: 960 },
		mode: 1,
		cycle: FILL + 9,
		fill: FILL + 3,
		moment: 13.5,
		dim: [0.82, 0, 0],
		zone: (_u, v, tall) => (v > (tall ? 0.578 : 0.682) ? 1 : 0),
		arrive: still,
		work: {
			wide: { cam: [0, 0, 0.9], shift: [0.145, -0.05], focus: 4.8, aperture: 0.018 },
			phone: { cam: [0, 0, 0.55], shift: [0, -0.02], focus: 5.2, aperture: 0.018 },
			door: { cam: [0, 0, 0.25], shift: [0, -0.01], focus: 5.4, aperture: 0.018, zoom: 1.3 }
		},
		band: [0.56, 0.36],
		windows: (tall) => ({ wins: lattice(tall ? facadeTall : facade, 11) }),
		build: (cloud, _kind, w, look) =>
			samples(cloud, w.wins, 21, cloud.aspect < 1 ? { waterV: 0.574, cols: 96, peak: 0.3 } : { waterV: 0.676, cols: 168, peak: 0.25 }, look)
	},
	{
		id: 'ai',
		plate: { file: 's2', aspect: 16 / 9, horizon: 0.685, rows: 540 },
		mode: 2,
		cycle: 0,
		fill: 4 * WAVE,
		moment: 3.2,
		dim: [0, 0.45, 0],
		arrive: { ...still, focus: 6.6 },
		work: {
			wide: { cam: [0.06, 0, 1.5], shift: [0.03, 0.035], focus: 5.5, aperture: 0.006 },
			phone: { cam: [0, 0, 0.3], shift: [0, 0], focus: 6.4, aperture: 0.018 },
			door: { cam: [0, 0, 0.1], shift: [0.03, -0.05], focus: 6.4, aperture: 0.012, zoom: 1.3 }
		},
		band: [0.44, 0.33],
		zone: (u) => (u < 0.335 ? 1 : u < 0.665 ? 2 : 3),
		windows: () => {
			const wins: Win[] = [...lattice(hall, 3), ...plaza.map(([u0, v0, u1, v1]) => ({ u0, v0, u1, v1, lit: true, a: 0, b: 0 }))];
			return { wins, net: wire(wins, hall, 5) };
		},
		build: (cloud, kind, w, look) => signals(cloud, w.wins, w.net ?? { lines: [] }, hall.cols * hall.rows, look, kind === 'phone' ? 2.3 : 1)
	},
	{
		id: 'exergy',
		plate: { file: 's3', aspect: 16 / 9, horizon: 0.585, rows: 540 },
		mode: 0,
		cycle: 0,
		fill: 0,
		moment: 6,
		dim: [0, 0, 0],
		far: [5.5, 0.34],
		arrive: { ...still, focus: 1.9, aperture: 0.007 },
		work: {
			wide: { cam: [0.04, 0.01, 0.1], shift: [0.08, 0.1], focus: 1.8, aperture: 0.007 },
			phone: { cam: [0, 0, 0.05], shift: [0.16, 0.06], focus: 1.85, aperture: 0.007 },
			door: { cam: [0, 0, 0.05], shift: [0.11, 0.05], focus: 1.85, aperture: 0.007, zoom: 0.9 }
		},
		band: [0.5, 0.35],
		build: (cloud, _kind, _w, look) => heat(cloud, 41, look)
	},
	{
		id: 'renewable',
		plate: { file: 's4', aspect: 16 / 9, horizon: 0.64, rows: 540 },
		mode: 0,
		cycle: 0,
		fill: 0,
		moment: 6,
		dim: [0.8, 0, 0],
		zone: (_u, v) => (v > 0.69 ? 1 : 0),
		arrive: { ...still, focus: 6 },
		work: {
			// the line of the ground lies a little below the middle of the view: buildings and sky above
			// it, the ground in section below
			wide: { cam: [0, -(EYE - 0.024), 0.25], shift: [0, -0.098], focus: 3.4, aperture: 0.006 },
			phone: { cam: [0, -(EYE - 0.024), 0.25], shift: [0, -0.14], focus: 3.4, aperture: 0.006 },
			door: { cam: [0, -(EYE - 0.024), 0.25], shift: [0.2, -0.17], focus: 3.4, aperture: 0.006, zoom: 1.35 }
		},
		band: [0.5, 0.53],
		build: (cloud, kind, _w, look) => ground(cloud, 51, kind === 'phone' ? 0.6 : 1, look)
	},
	{
		id: 'environment',
		// seen from the front: a low pavilion with one lit room, an alley, a taller building
		plate: { file: 's6', aspect: 16 / 9, horizon: 0.725, rows: 540 },
		mode: 0,
		cycle: 0,
		fill: 0,
		moment: 9,
		// the wet ground and the room's own light step back so that the air can be read; the person and
		// the desk stay
		dim: [0.55, 0.86, 0],
		zone: (u, v) => {
			if (v > 0.785) return 1;
			if (u < 0.095 || u > 0.472 || v < 0.518 || v > 0.768) return 0;
			const body = u > 0.376 && u < 0.404 && v > 0.692, desk = u > 0.318 && u < 0.38 && v > 0.716;
			return body || desk ? 0 : 2;
		},
		arrive: { ...still, focus: 3.5, aperture: 0.004 },
		// the camera stays where the photograph was taken: the air is computed for this view
		work: {
			wide: { cam: [0, 0, 0], shift: [0.035, -0.03], focus: 3.5, aperture: 0.003 },
			phone: { cam: [0, 0, 0], shift: [0.29, -0.04], focus: 3.5, aperture: 0.003 },
			door: { cam: [0, 0, 0], shift: [0.06, -0.1], focus: 3.5, aperture: 0.003, zoom: 1.4 }
		},
		band: [0.56, 0.36],
		build: () => none(),
		air: [3.4, 7.6, 0.47, 0.56]
	}
];

export const placeOf = (id: TopicId) => places.find((p) => p.id === id)!;
