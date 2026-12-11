// The five places of the site, one for each research area: which plate each stands on, how the
// camera looks at it, and which dots work there.
import type { TopicId } from '#lib/site/topics.js';
import { readingOf } from '../readings.svelte.js';
import { EYE, mulberry32, type Cloud, type Win } from './cloud.js';
import type { FlowData } from './gl.js';
import { facade, facadeTall, hall, plaza, type Lattice } from './windows.js';
import { GATHER, ground, heat, none, piles, SEND, signals, WAVE, wire, type Look, type Net, type PileSpec } from './work.js';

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
	/** the head of the area's page, where its words stand otherwise than on the landing (at the top of a
	 *  phone's screen, wider on a wide one): a view of its own where the landing's would put them over the
	 *  dots at work (else it is the landing's) */
	head?: Partial<Record<'wide' | 'phone', Pose>>;
	/** phone views: the plate's share of the view's height, and where its middle sits */
	band: [number, number];
	windows?: (tall: boolean) => { wins: Win[]; net?: Net };
	build: (cloud: Cloud, kind: Kind, w: { wins: Win[]; net?: Net }, look: Look) => FlowData;
	/** the place has air that moves as computed (see air.ts): the distance of its near building and of its
	 *  far one, and the u between which one gives way to the other */
	air?: [number, number, number, number];
	/** the file of the ways its air takes */
	ways?: string;
	/** dots drawn for each way, a head and what trails it (air.ts TRAIL when not given): the trail of a
	 *  fast dot reaches further back, so a longer one shows the speed */
	trail?: number;
	/** what the colour of the air's dots tells: 0 the area's one colour (more of the quantity, deeper),
	 *  1 the wind's speed (still air dim and blue, fast air bright), 2 the air's temperature (cool to warm) */
	tone?: 0 | 1 | 2;
	/** a film whose moving light the place's dots carry (its name without the ending) */
	video?: string;
	/** the share of the dark sky's dots kept (a film needs more of them to carry its light) */
	night?: number;
	/** a place that can be seen in more than one way: the address names one (`?key=letter`), the first
	 *  is shown without one; each way changes some of the place's numbers */
	/** what each of the other ways of showing the place changes (readings.svelte.ts names them) */
	readings?: { each: Record<string, Partial<Place>> };
};

const still: Pose = { cam: [0, 0, 0], shift: [0, 0], focus: 5.7, aperture: 0.018 };

/** where the piles of the first place stand: the water line under the facade, how many columns across
 *  it, and how much nearer than the facade (a share of its distance) */
const pileSpec = (tall: boolean): PileSpec => (tall ? { waterV: 0.574, cols: 160, near: 0.42 } : { waterV: 0.676, cols: 240, near: 0.38 });

/** The same piles set clear of the building, by the plate (wide or tall): `high` stands them in the sky
 *  just in front of the facade, over its roof (the eye looks down so that the building goes lower and
 *  leaves sky above it); `low` stands them near, on the water close to the bottom of the view, under the
 *  facade (on a phone the eye looks up so that the building goes higher and leaves room under it). */
const clearOf: Record<'high' | 'low', { wide: PileSpec; tall: PileSpec }> = {
	high: { wide: { base: 0.15, cols: 240, near: 0.9, scale: 0.85, dx: 0.06 }, tall: { base: 0.22, cols: 160, near: 0.9, scale: 0.85 } },
	low: { wide: { base: 0.845, cols: 240, near: 0.38, scale: 0.62 }, tall: { base: 0.78, cols: 160, near: 0.42, scale: 0.8 } }
};
const clear = (way: 'high' | 'low', tall: boolean) => clearOf[way][tall ? 'tall' : 'wide'];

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
		cycle: GATHER + 11,
		fill: GATHER + 3.4,
		moment: GATHER + 3.4,
		dim: [0.82, 0, 0],
		zone: (_u, v, tall) => (v > (tall ? 0.578 : 0.682) ? 1 : 0),
		arrive: still,
		// the eye comes forward over the water and the piles are in focus; the facade behind softens
		work: {
			wide: { cam: [0, 0, 0.9], shift: [0.145, -0.05], focus: 2.4, aperture: 0.008 },
			phone: { cam: [0, 0, 0.55], shift: [0, -0.02], focus: 4.5, aperture: 0.01 },
			door: { cam: [0, 0, 0.25], shift: [0, -0.01], focus: 3.0, aperture: 0.008, zoom: 1.3 }
		},
		band: [0.56, 0.36],
		windows: (tall) => ({ wins: lattice(tall ? facadeTall : facade, 11) }),
		build: (cloud, _kind, w, look) => piles(cloud, w.wins, 21, pileSpec(cloud.aspect < 1), look, 'narrow'),
		readings: {
			each: {
				// two options side by side, the narrow one to take
				a: {
					cycle: SEND + 10,
					fill: SEND + 3,
					moment: SEND + 3,
					build: (cloud, _kind, w, look) => piles(cloud, w.wins, 21, pileSpec(cloud.aspect < 1), look, 'two')
				},
				// one distribution across a limit gathers into a narrow one clear of it
				b: {},
				// the same, the distribution standing in the sky over the building's roof
				high: {
					work: {
						wide: { cam: [0, 0, 0.9], shift: [0.145, 0.44], focus: 4.3, aperture: 0.008 },
						phone: { cam: [0, 0, 0.55], shift: [0, -0.02], focus: 4.7, aperture: 0.01 },
						door: { cam: [0, 0, 0.25], shift: [0.02, 0.396], focus: 4.9, aperture: 0.008, zoom: 1.3 }
					},
					// the head's words: further right of them on a wide screen; on a phone, where they stand at the
					// top, the building goes lower still (its foot leaves the head) and the distribution stands
					// between them and its roof, clear of the words down to the shortest head (620 px)
					head: {
						wide: { cam: [0, 0, 0.9], shift: [0.23, 0.44], focus: 4.3, aperture: 0.008 },
						phone: { cam: [0, 0, 0.55], shift: [0, 0.48], focus: 4.7, aperture: 0.01 }
					},
					build: (cloud, _kind, w, look) => piles(cloud, w.wins, 21, clear('high', cloud.aspect < 1), look, 'narrow')
				},
				// the same, the distribution standing on the water near the bottom of the view, under the facade
				low: {
					work: {
						wide: { cam: [0, 0, 0.9], shift: [0.145, -0.05], focus: 1.35, aperture: 0.008 },
						phone: { cam: [0, 0, 0.55], shift: [0, -0.27], focus: 1.9, aperture: 0.01 },
						door: { cam: [0, 0, 0.25], shift: [0, -0.01], focus: 2.0, aperture: 0.008, zoom: 1.3 }
					},
					// the head is shorter than the window, so the view rises in it to keep the distribution's base line
					// inside it (the top of the building leaves it on a wide screen), and stands further right of the
					// words; on a phone, where the words stand at the top, the building stands under them and the
					// distribution at the foot of the head, inside it down to the shortest head (620 px)
					head: {
						wide: { cam: [0, 0, 0.9], shift: [0.27, -0.1], focus: 1.35, aperture: 0.008 },
						phone: { cam: [0, 0, 0.55], shift: [0, 0.04], focus: 1.9, aperture: 0.01 }
					},
					build: (cloud, _kind, w, look) => piles(cloud, w.wins, 21, clear('low', cloud.aspect < 1), look, 'narrow')
				}
			}
		}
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
			return { wins, net: wire(wins, hall.cols, hall.rows, 5) };
		},
		build: (cloud, _kind, w, look) => signals(cloud, w.wins, w.net ?? { links: [], wires: [] }, 31, look)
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
			// the line of the ground lies at about five eighths of the view: buildings and sky above it,
			// the ground in section below
			wide: { cam: [0, -(EYE - 0.024), 0.25], shift: [0, -0.02], focus: 3.4, aperture: 0.006 },
			phone: { cam: [0, -(EYE - 0.024), 0.25], shift: [0, 0.02], focus: 3.4, aperture: 0.006 },
			door: { cam: [0, -(EYE - 0.024), 0.25], shift: [0.13, -0.065], focus: 3.4, aperture: 0.006, zoom: 1.45 }
		},
		band: [0.56, 0.53],
		build: (cloud, kind, _w, look) => ground(cloud, 51, kind === 'phone' ? 0.54 : 1, look)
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
		air: [3.4, 7.6, 0.47, 0.56],
		ways: 's6-tracers.bin',
		readings: {
			each: {
				// dots spread evenly through the air
				a: {},
				// a film of the place in a storm, its moving light carried by the dots: the small views
				// look further right, where the steam is blown across the taller building
				b: {
					air: undefined,
					ways: undefined,
					video: 's6-wind',
					dim: [0.4, 0, 0],
					work: {
						wide: { cam: [0, 0, 0], shift: [0.035, -0.03], focus: 3.5, aperture: 0.003 },
						phone: { cam: [0, 0, 0], shift: [0.12, -0.04], focus: 3.5, aperture: 0.003 },
						door: { cam: [0, 0, 0], shift: [0, -0.1], focus: 3.5, aperture: 0.003, zoom: 1.4 }
					}
				},
				// smoke let go from fixed points
				c: { ways: 's6-smoke.bin' },
				// the wind's speed: dots spread through the air, their colour and the length of their trails
				// telling how fast the air moves there
				d: { ways: 's6-speed.bin', trail: 10, tone: 1 },
				// the air's temperature: a film of the computed temperature colours the place's own dots, which
				// stay where they are while the warmth moves through them, and dots spread through the air move
				// with it, each telling the temperature of the air it is in
				e: { ways: 's6-warmth.bin', trail: 7, tone: 2, video: 's6-heat', night: 0.95, dim: [0.4, 0, 0] },
				// warmth carried by the wind: dots let go where the air is warmed, where cold air comes in and in
				// the warm air the gusts bring, each carrying its warmth and cooling as it mixes
				f: { ways: 's6-heat.bin', trail: 9, tone: 2 }
			}
		}
	}
];

const read = new Map<string, Place>();
export const placeOf = (id: TopicId): Place => {
	const p = places.find((q) => q.id === id)!;
	// the drawing reads the address itself: it may start before the site has read the query
	const v = readingOf(id, typeof location === 'undefined' ? '' : location.search);
	if (!v || !p.readings) return p;
	const key = `${id}:${v}`;
	let made = read.get(key);
	if (!made) read.set(key, (made = { ...p, ...p.readings.each[v] }));
	return made;
};
