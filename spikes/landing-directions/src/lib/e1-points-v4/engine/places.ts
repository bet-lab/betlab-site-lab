// The five places of the site, one for each research area: which plate each stands on, how the
// camera looks at it, and which dots work there.
import type { TopicId } from '#lib/site/topics.js';
import type { Chart } from './clear.js';
import { EYE, mulberry32, type Cloud, type Win } from './cloud.js';
import type { FlowData } from './gl.js';
import { facade, facadeTall, hall, plaza, type Lattice } from './windows.js';
import type { Air } from './air.js';
import { avenue, avenueTall, type Avenue } from './avenue.js';
import type { Earth } from './earth.js';
import type { Mind } from './mind.js';
import { roofs, type Fire } from './plume.js';
import { TURNS, type Skies } from './skies.js';
import { chartLeft, ground, heat, none, outlook, signals, SPREAD_CYCLE, SPREAD_STILL, wire, type ChartSpec, type Look, type Net } from './work.js';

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
	/** a part of the plate that must stay whole in a narrower view (u from, u to, and the v of its top), and
	 *  how fully that holds (a pose on its way from one without it) */
	keep?: [number, number, number];
	hold?: number;
	/** how much further the picture draws back about the same corner, and the px the view moves sideways after
	 *  that (right is more), and down, so that a chart keeps clear of the words beside it and its far end stays in
	 *  the window (clear.ts) */
	back?: number;
	nudge?: number;
	drop?: number;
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
	/** [distance, brightness]: dots farther and darker than this thin out as the sky does (cloud.ts) */
	far?: [number, number, number?];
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
	/** `head`: the dots are drawn for the head of the area's page (which has its own drawing) */
	build: (cloud: Cloud, kind: Kind, w: { wins: Win[]; net?: Net }, look: Look, head: boolean) => FlowData;
	/** its air moves as computed (air.ts) */
	air?: Air;
	/** the distance of a point of the plate, put right where its depth map leans (cloud.ts) */
	level?: (u: number, v: number, z: number) => number;
	/** a film whose moving light the place's dots carry (its name without the ending) */
	video?: string;
	/** the place opens into a street of its own building (avenue.ts); the picture its facade is made of */
	avenue?: (tall: boolean) => Avenue & { pond: [number, number, number, number] };
	face?: string;
	/** the place comes apart into slats, each under another sky (skies.ts) */
	skies?: (tall: boolean) => Skies;
	/** a building of the place comes loose and opens into a network of layers (mind.ts) */
	mind?: Mind;
	/** the ground under the place opens, with the pipes that keep its buildings warm (earth.ts) */
	earth?: Earth;
	/** what the roofs of the place let go (plume.ts) */
	fire?: Fire;
	/** where the place has a chart that must keep clear of its words and stay whole in the window (clear.ts): the
	 *  stage's chart, and the one at the head of the area's page */
	clear?: { work?: Chart; head: Chart };
};

const still: Pose = { cam: [0, 0, 0], shift: [0, 0], focus: 5.7, aperture: 0.018 };

/** a chart's time from u0 through now (halfway along) to u1, its values from base up to top */
const span = (u0: number, u1: number, base: number, top: number, tall: boolean): ChartSpec => ({
	u0,
	un: u0 + (u1 - u0) * 0.5,
	u1,
	base,
	top,
	near: 0.92,
	futures: tall ? 22 : 36,
	runner: tall ? 0.7 : 1
});
/** Where the outlook over the first place's roof stands, on each plate: on the stage and its doors, and at the head
 *  of the area's page, which has a drawing of its own. It reads from left to right: its past starts where the words
 *  are (over them on the stage, beside them at the head of the area's page), now stands halfway, and the futures
 *  spread over the building, which stands under them. */
const CHART = {
	wide: span(0.0336, 0.7316, 0.2436, -0.0479, false),
	tall: span(0.0834, 0.9166, 0.3079, 0.0926, true),
	headWide: span(0.3363, 0.7523, 0.2353, -0.0768, false),
	headTall: span(0.0834, 0.9166, 0.3079, 0.0926, true)
};
/** the chart must stay whole on the wide plate: on a view narrower than its pose was made for, the picture draws
 *  back about the chart's upper left corner, away from the words (they stand left of it and under it) */
const keepOf = (c: ChartSpec): [number, number, number] => [c.u0, c.u1, c.top];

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

/** which telling of the first place stands: the street of futures (`?scene=street`), or the skies of tomorrow
 *  (`?scene=skies`); the pages opened from it keep to it */
const SKIES = (() => {
	if (typeof location === 'undefined') return false;
	const asked = new URLSearchParams(location.search).get('scene');
	try {
		if (asked) sessionStorage.setItem('e1v4-scene', asked);
		return (asked ?? sessionStorage.getItem('e1v4-scene')) === 'skies';
	} catch {
		return asked === 'skies';
	}
})();

/** the person in the lit room of the last place: where on its plate, and how far the light around them reaches (u, v) */
const SEAT: [number, number, number, number] = [0.392, 0.728, 0.034, 0.05];

export const places: Place[] = [
	{
		id: 'probabilistic',
		plate: { file: 's1', aspect: 16 / 9, horizon: 0.645, rows: 540 },
		tall: { file: 's1p', aspect: 9 / 16, horizon: 0.552, rows: 960 },
		mode: 0,
		cycle: 0,
		fill: 8.4,
		moment: SPREAD_STILL,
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
		avenue: SKIES ? undefined : (tall) => ({ ...(tall ? avenueTall : avenue), pond: tall ? [-0.293, 1.756, 5.5, -0.682] : [-0.15, 1.03, 5.5, -0.685] }),
		face: 'v4/s1-face',
		arrive: still,
		work: {
			wide: { cam: [0, 0, 0], shift: [0.0, 0.02], focus: 5.3, aperture: 0.006, zoom: 1 },
			phone: { cam: [0, 0, 0.3], shift: [0, -0.048], focus: 4.9, aperture: 0.008 },
			door: SKIES ? { cam: [0, 0, 0], shift: [0.235, 0.012], focus: 5.3, aperture: 0.004, zoom: 1.02 } : { cam: [0, 0, 0], shift: [0, 0.1], focus: 5.3, aperture: 0.004, zoom: 0.4 }
		},
		// the area page's words stand wider on a wide head and at the top of a phone's: the chart stands right of
		// them, and under them
		head: {
			wide: { cam: [0, 0, 0], shift: [0.1892, 0.4488], focus: 5.3, aperture: 0.006, zoom: 1.2, keep: keepOf(CHART.headWide) },
			phone: { cam: [0, 0, 0.3], shift: [0, 0.42], focus: 4.9, aperture: 0.008 }
		},
		band: [0.56, 0.36],
		windows: (tall) => ({ wins: lattice(tall ? facadeTall : facade, 11) }),
		clear: { work: undefined, head: { left: chartLeft(CHART.headWide), base: CHART.headWide.base } },
		build: (cloud, _kind, w, look, head) => {
			const tall = cloud.aspect < 1;
			return head ? outlook(cloud, w.wins, 23, tall ? CHART.headTall : CHART.headWide, look) : none();
		}
	},
	{
		id: 'ai',
		plate: { file: 's2', aspect: 16 / 9, horizon: 0.685, rows: 540 },
		mode: 2,
		cycle: 0,
		fill: 9.5,
		mind: { wall: [0.3333, 0.667, 0.252, 0.7236], z: 6.95, deep: 1.15, lattice: hall, low: [0.6655, 0.719], lowLit: '01101111', pent: [0.4155, 0.585, 0.2275] },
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
		fill: 5,
		moment: 9,
		dim: [0, 0, 0],
		far: [5.5, 0.34, 0.13],
		fire: roofs,
		arrive: { ...still, focus: 1.9, aperture: 0.007 },
		work: {
			wide: { cam: [0.04, 0.01, 0.1], shift: [0.08, 0.17], focus: 1.8, aperture: 0.007 },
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
		fill: 8,
		earth: {
			feet: [
				[-1.97, 3.7, -1.76, 5.1],
				[-1.24, 5.42, -0.22, 5.42],
				[0.24, 5.42, 1.26, 5.42],
				[2.05, 3.85, 1.88, 5.3]
			],
			field: [-1.85, 1.85, 2.5, 5.6],
			roofs: [
				[[0.322, 0.402], [0.464, 0.402], [0.466, 0.458], [0.298, 0.458]],
				[[0.536, 0.402], [0.678, 0.402], [0.702, 0.458], [0.534, 0.458]],
				[[0, 0.268], [0.108, 0.338], [0.17, 0.432], [0, 0.335]],
				[[1, 0.262], [0.892, 0.338], [0.83, 0.434], [1, 0.33]]
			]
		},
		moment: 6,
		dim: [0.8, 0, 0],
		zone: (_u, v) => (v > 0.69 ? 1 : 0),
		arrive: { ...still, focus: 6 },
		// (the view goes down to the ground by the place's own clock: earth.ts)
		work: {
			wide: { cam: [0, 0, 0.25], shift: [0, 0], focus: 4.8, aperture: 0.005 },
			phone: { cam: [0, 0, 0.25], shift: [0, 0], focus: 4.8, aperture: 0.005 },
			door: { cam: [0, 0, 0.25], shift: [0, 0], focus: 4.8, aperture: 0.004 }
		},
		// the head of the area's page: the line of the ground lies at about five eighths of the view
		head: {
			wide: { cam: [0, -(EYE - 0.024), 0.25], shift: [0, -0.02], focus: 3.4, aperture: 0.006 },
			phone: { cam: [0, -(EYE - 0.024), 0.25], shift: [0, 0.02], focus: 3.4, aperture: 0.006 }
		},
		band: [0.56, 0.53],
		build: (cloud, kind, _w, look) => ground(cloud, 51, kind === 'phone' ? 0.54 : 1, look)
	},
	{
		id: 'environment',
		// seen from the front: a low pavilion with one lit room, an alley, a taller building, at night. The room's light comes
		// loose and is its air; then the wind over the city arrives, with what a flow solver found for this section (air.ts)
		plate: { file: 's6', aspect: 16 / 9, horizon: 0.725, rows: 540 },
		mode: 0,
		cycle: 0,
		fill: 7,
		moment: 11,
		// the wet ground and the light on the room's walls step back, so that the air reads; it stays on around the person
		dim: [0.5, 0.84, 0],
		zone: (u, v) => {
			if (v > 0.785) return 1;
			if (u < 0.095 || u > 0.472 || v < 0.518 || v > 0.768) return 0;
			const [a, b, c, d] = SEAT, chance = Math.abs(Math.sin(u * 9127.3 + v * 5311.7) * 43758.5) % 1;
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
			door: { cam: [0, 0, 0], shift: [0.06, -0.1], focus: 3.5, aperture: 0.003, zoom: 1.4 }
		},
		band: [0.56, 0.36],
		build: () => none(),
		air: { ways: 'v4/s6-air.bin', near: [3.5, 7.6, 0.47, 0.56], room: [0.095, 0.488, 0.518, 0.765], seat: SEAT, first: { at: [0.392, 0.722, 3.55], file: 'v4/s6-near', part: [0.0997, 0.5603, 0.4206, 0.8399], within: 4.2 }, hides: [-0.036, -0.2, 0.55, 3.55] }
	}
];

export const placeOf = (id: TopicId): Place => places.find((q) => q.id === id)!;
