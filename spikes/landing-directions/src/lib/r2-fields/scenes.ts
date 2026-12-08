// The five scenes of the stage, one for each research topic, in the order of topics.ts. Each is
// one photograph and the quantity that topic reads in it. The quantity has one hue; its amount
// is how deep that hue is, down to the grey of the thing itself.
import { topics, type Topic, type TopicId } from '#lib/site/topics.js';

export type SceneId = 'facade' | 'plant' | 'steam' | 'pv' | 'room';

export type Scene = {
	id: SceneId;
	/** which reading the shader runs (stage.ts) */
	kind: number;
	topic: Topic;
	/** OKLCH hue of the quantity, degrees */
	hue: number;
	/** chroma at the strongest end */
	cmax: number;
	/** how far a bright thing deepens, and a dark thing lifts, at the strongest end */
	dk: number;
	lift: number;
	/** the point of the photograph that stays in view when the frame crops it (0–1) */
	focus: [number, number];
	/** the same, where a wide photograph sits in a frame that is nearly square */
	focusNarrow: [number, number];
	/** what the colour is, in one line */
	line: string;
	/** what the photograph shows */
	alt: string;
};

const of = (id: TopicId): Topic => {
	const t = topics.find((x) => x.id === id);
	if (!t) throw new Error(`no topic ${id}`);
	return t;
};

export const scenes: Scene[] = [
	{
		id: 'facade',
		kind: 0,
		topic: of('probabilistic'),
		hue: 286,
		cmax: 0.22,
		dk: 0.36,
		lift: 0.5,
		focus: [0.62, 0.42],
		focusNarrow: [0.82, 0.42],
		line: 'The color is the chance that each room is in use. We design, control and retrofit on odds like these.',
		alt: 'A dark brick building at dusk. Each window is tinted by how likely its room is to be in use.'
	},
	{
		id: 'plant',
		kind: 1,
		topic: of('ai'),
		hue: 246,
		cmax: 0.165,
		dk: 0.3,
		lift: 0.34,
		focus: [0.62, 0.5],
		focusNarrow: [0.78, 0.5],
		line: 'The color is heat held in the tank. A forecast decides when to store it and when to spend it.',
		alt: 'A plant room with a steel storage tank and insulated pipes. The tank is tinted from the top down by the heat it holds.'
	},
	{
		id: 'steam',
		kind: 2,
		topic: of('exergy'),
		hue: 27.5,
		cmax: 0.215,
		dk: 0.31,
		lift: 0,
		focus: [0.66, 0.36],
		focusNarrow: [0.93, 0.36],
		line: 'The color is exergy, the part of heat that can still do work. It is spent as the plume mixes into the air.',
		alt: 'Steam rising from a rooftop stack against a dark sky. The plume is red at the mouth and fades to grey as it spreads.'
	},
	{
		id: 'pv',
		kind: 3,
		topic: of('renewable'),
		hue: 72,
		cmax: 0.17,
		dk: 0.1,
		lift: 0.42,
		focus: [0.64, 0.62],
		focusNarrow: [0.86, 0.62],
		line: 'The color is sunlight arriving on each surface. We design the systems that turn it, and the heat of the ground, into supply.',
		alt: 'Solar panels and a heat pump on a gravel roof in the last low sun. Every sunlit surface is tinted amber.'
	},
	{
		id: 'room',
		kind: 4,
		topic: of('environment'),
		hue: 207,
		cmax: 0.13,
		dk: 0.1,
		lift: 0.36,
		focus: [0.62, 0.56],
		focusNarrow: [0.8, 0.56],
		line: 'The color is cold air sliding off the glass. We study how heat and air reach the people inside.',
		alt: 'A person reading beside a tall window in winter. Cold air is tinted where it runs down the glass and spreads over the floor.'
	}
];

/** The line the page opens with. */
export const opening = 'We read the heat, light and air that buildings run on.';

/** The pale tint of a scene's hue that its topic name is set in, and the full colour of its rule. */
export const tint = (s: Scene) => `oklch(0.9 0.055 ${s.hue})`;
export const full = (s: Scene) => `oklch(0.7 ${Math.min(s.cmax, 0.19)} ${s.hue})`;
