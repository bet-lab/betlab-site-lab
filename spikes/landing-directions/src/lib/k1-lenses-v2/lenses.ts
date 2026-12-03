// Scroll timeline of the K1 stage, the lens copy, and the camera keyframes.
// The stage is measured in screens (1 = one viewport height). Copy is proposed wording, not a factual claim;
// topic names come verbatim from content.ts.
import { topics, type TopicId } from '#lib/content.js';

export const palette = {
	paper: '#edf0eb',
	paper2: '#e1e6e0',
	ink: '#101417',
	heat: '#d8435a',
	power: '#2f54e0',
	unc: '#7b54e8',
	learn: '#0b8f7e',
	exHi: '#3c1a6e',
	exMid: '#4f77ad',
	exLo: '#9ed9cf'
} as const;

/** Exergy colour ramp (high quality → low quality), three stops; q in 0..1. */
export function exergyAt(q: number): string {
	const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
	const [a, b] = q < 0.5 ? [hex(palette.exHi), hex(palette.exMid)] : [hex(palette.exMid), hex(palette.exLo)];
	const f = q < 0.5 ? q * 2 : (q - 0.5) * 2;
	return '#' + a.map((v, i) => Math.round(v + (b[i] - v) * f).toString(16).padStart(2, '0')).join('');
}

/** Six steps of the exergy map, as drawn on the ground. */
export const exergySteps = [0, 1, 2, 3, 4, 5].map((i) => exergyAt(i / 5));

/** Colour that stands for each research theme across the page (rail, glyphs, paper plates). */
export const topicColor: Record<TopicId, string> = {
	network: palette.heat,
	probabilistic: palette.unc,
	ml: palette.learn,
	exergy: palette.exHi
};

export type Lens = {
	id: TopicId;
	anchor: string;
	n: string;
	label: string;
	topic: string;
	sentence: string;
	/** Start and end of the lens on the stage timeline, in screens. */
	a: number;
	b: number;
};

const topic = (id: TopicId) => topics.find((t) => t.id === id)!.en;

export const OPEN_END = 1;
export const LENS_LEN = 1.4;
const L0 = OPEN_END;

export const lenses: Lens[] = [
	{
		id: 'network',
		anchor: 'lens-network',
		n: '01',
		label: 'the network lens',
		topic: topic('network'),
		sentence:
			'Take the walls away and the city becomes a network. Heat runs under the streets, power comes down from the roofs, and the work is to design and run them together.',
		a: L0,
		b: L0 + LENS_LEN
	},
	{
		id: 'probabilistic',
		anchor: 'lens-uncertainty',
		n: '02',
		label: 'the uncertainty lens',
		topic: topic('probabilistic'),
		sentence:
			'No building has a single number. Its demand is a spread, so we forecast the whole distribution and every plan knows how wrong it could be.',
		a: L0 + LENS_LEN,
		b: L0 + 2 * LENS_LEN
	},
	{
		id: 'ml',
		anchor: 'lens-learning',
		n: '03',
		label: 'the learning lens',
		topic: topic('ml'),
		sentence:
			'What one building has learned need not stay there. A model trained here carries over to its neighbours, and forecasts rise where data is thin.',
		a: L0 + 2 * LENS_LEN,
		b: L0 + 3 * LENS_LEN
	},
	{
		id: 'exergy',
		anchor: 'lens-exergy',
		n: '04',
		label: 'the exergy lens',
		topic: topic('exergy'),
		sentence:
			'Energy is conserved; its quality is not. Follow the flow and you can see where high-grade energy is spent on low-grade work.',
		a: L0 + 3 * LENS_LEN,
		b: L0 + 4 * LENS_LEN
	}
];

export const PLAN_A = L0 + 4 * LENS_LEN; // 6.6
export const PLAN_LEN = 1.4;
export const TAIL = 0.6;
/** Height of the whole stage section in screens (the last screen is the sticky viewport itself). */
export const STAGE_SCREENS = PLAN_A + PLAN_LEN + TAIL; // 8.6
export const T_MAX = STAGE_SCREENS - 1; // 7.6

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const ss = (e0: number, e1: number, x: number) => {
	const t = clamp01((x - e0) / (e1 - e0));
	return t * t * (3 - 2 * t);
};
const band = (a: number, b: number, t: number) => ss(a - 0.2, a + 0.35, t) * (1 - ss(b - 0.3, b + 0.2, t));

export type Weights = {
	open: number;
	net: number;
	unc: number;
	learn: number;
	ex: number;
	plan: number;
	/** progress inside each lens 0..1 */
	pNet: number;
	pUnc: number;
	pLearn: number;
	pEx: number;
	pPlan: number;
	recede: number;
};

export function weights(t: number): Weights {
	const [n, u, l, e] = lenses;
	return {
		open: 1 - ss(0.45, 1.05, t),
		net: band(n.a, n.b, t),
		unc: band(u.a, u.b, t),
		learn: band(l.a, l.b, t),
		ex: band(e.a, e.b, t),
		plan: ss(PLAN_A - 0.2, PLAN_A + 0.45, t),
		pNet: clamp01((t - n.a + 0.2) / LENS_LEN),
		pUnc: clamp01((t - u.a + 0.2) / LENS_LEN),
		pLearn: clamp01((t - l.a + 0.15) / LENS_LEN),
		pEx: clamp01((t - e.a + 0.2) / LENS_LEN),
		pPlan: clamp01((t - PLAN_A + 0.1) / PLAN_LEN),
		recede: ss(T_MAX - 0.5, T_MAX, t)
	};
}

export type Cam = { tx: number; ty: number; tz: number; az: number; el: number; zoom: number };

const deg = Math.PI / 180;
/** Camera keyframes at the middle of each chapter; between them the camera eases. */
const keys: { t: number; c: Cam }[] = [
	{ t: 0, c: { tx: 0, ty: 1.5, tz: 0, az: 45 * deg, el: 31 * deg, zoom: 0.74 } },
	{ t: 0.35, c: { tx: 0, ty: 1.5, tz: 0, az: 45 * deg, el: 31 * deg, zoom: 0.74 } },
	{ t: 1.6, c: { tx: -5, ty: 0.5, tz: 3.2, az: 24 * deg, el: 42 * deg, zoom: 1.45 } },
	{ t: 2.0, c: { tx: -4, ty: 0.5, tz: 2.6, az: 28 * deg, el: 42 * deg, zoom: 1.4 } },
	{ t: 3.0, c: { tx: 5.5, ty: 4, tz: -1, az: 66 * deg, el: 22 * deg, zoom: 1.25 } },
	{ t: 3.4, c: { tx: 5.5, ty: 4, tz: -0.5, az: 60 * deg, el: 23 * deg, zoom: 1.3 } },
	{ t: 4.4, c: { tx: 0.5, ty: 3.5, tz: -1.5, az: 14 * deg, el: 33 * deg, zoom: 1.0 } },
	{ t: 4.8, c: { tx: 0.5, ty: 3.5, tz: -1, az: 20 * deg, el: 34 * deg, zoom: 1.0 } },
	{ t: 5.8, c: { tx: -1.5, ty: 0, tz: 2, az: 36 * deg, el: 57 * deg, zoom: 1.05 } },
	{ t: 6.2, c: { tx: -1.5, ty: 0, tz: 2, az: 40 * deg, el: 58 * deg, zoom: 1.05 } },
	{ t: 7.0, c: { tx: 0, ty: 0, tz: 0, az: 32 * deg, el: 74 * deg, zoom: 0.86 } },
	{ t: 7.2, c: { tx: 0, ty: 0, tz: 0, az: 32 * deg, el: 74 * deg, zoom: 0.86 } },
	{ t: 7.6, c: { tx: 0, ty: 0, tz: 0, az: 30 * deg, el: 66 * deg, zoom: 0.6 } }
];

export function camAt(t: number): Cam {
	if (t <= keys[0].t) return keys[0].c;
	for (let i = 1; i < keys.length; i++) {
		const k0 = keys[i - 1];
		const k1 = keys[i];
		if (t <= k1.t) {
			const f = ss(k0.t, k1.t, t);
			const lerp = (a: number, b: number) => a + (b - a) * f;
			return {
				tx: lerp(k0.c.tx, k1.c.tx),
				ty: lerp(k0.c.ty, k1.c.ty),
				tz: lerp(k0.c.tz, k1.c.tz),
				az: lerp(k0.c.az, k1.c.az),
				el: lerp(k0.c.el, k1.c.el),
				zoom: Math.exp(lerp(Math.log(k0.c.zoom), Math.log(k1.c.zoom)))
			};
		}
	}
	return keys[keys.length - 1].c;
}

/** Representative stage times used for the reduced-motion still frames. */
export const stills = [
	{ key: 'open', t: 0 },
	{ key: 'network', t: 2.0 },
	{ key: 'probabilistic', t: 3.4 },
	{ key: 'ml', t: 4.95 },
	{ key: 'exergy', t: 6.2 },
	{ key: 'plan', t: 7.2 }
] as const;
