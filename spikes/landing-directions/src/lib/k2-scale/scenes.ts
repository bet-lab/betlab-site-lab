// K2 — the five nested scenes of the zoom-out, and the scroll script that drives them.
// Each scene after the first names the rectangle (`anchor`, in its own image's 0..1 coordinates,
// y down) that holds the whole previous scene. `crop` is the part of the previous image that fits
// that rectangle. Numbers on screen (field width, scales) are illustrative, not survey data.
import { topics, type TopicId } from '#lib/content.js';

export type Rect = { x: number; y: number; w: number; h: number };

export type Scene = {
	id: 'room' | 'building' | 'block' | 'district' | 'city';
	label: string;
	/** Nominal field width in metres when this scene fills the screen (illustrative). */
	metres: number;
	/** Pixel size of the 2400-wide master (the 1400 version has the same aspect). */
	size: [number, number];
	topic?: TopicId;
	line?: string;
	alt: string;
	/** Centre (x, y) and width of the previous scene inside this image, in this image's uv. */
	anchor?: { cx: number; cy: number; w: number };
	/** Region of the previous image shown inside the anchor (defaults to the whole image). */
	crop?: Rect;
};

export const scenes: Scene[] = [
	{
		id: 'room',
		label: 'Room',
		metres: 1,
		size: [2400, 1600],
		alt: 'A tall double window with small panes above an old cast-iron radiator, light falling across the sill.'
	},
	{
		id: 'building',
		label: 'Building',
		metres: 10,
		size: [2400, 1600],
		topic: 'ml',
		line: 'A building learns its own load, then runs its plant a step ahead of it.',
		alt: 'A concrete apartment facade seen straight on: a grid of deep-set square windows.',
		anchor: { cx: 0.6035, cy: 0.4705, w: 0.066 },
		crop: { x: 0.145, y: 0, w: 0.71, h: 1 }
	},
	{
		id: 'block',
		label: 'Block',
		metres: 100,
		size: [2400, 1600],
		topic: 'probabilistic',
		line: 'Across a block of buildings a forecast is a spread, not a single line.',
		alt: 'Three white apartment towers standing in a band of poplars, low hills and warehouses behind.',
		anchor: { cx: 0.44, cy: 0.53, w: 0.085 }
	},
	{
		id: 'district',
		label: 'District',
		metres: 1000,
		size: [2400, 1480],
		topic: 'network',
		line: 'Rooftops, ground and plant rooms joined into one network that covers for each other.',
		alt: 'A high aerial view over a new housing district, towers fading into haze toward the horizon.',
		anchor: { cx: 0.6, cy: 0.18, w: 0.16 }
	},
	{
		id: 'city',
		label: 'City',
		metres: 10000,
		size: [2400, 1576],
		topic: 'exergy',
		line: 'At city scale the question is not only how much energy, but how much of it can still do work.',
		alt: 'Gwangju seen from the International Space Station: the grey city spreads through a valley ringed by forested ridges.',
		anchor: { cx: 0.36, cy: 0.47, w: 0.075 }
	}
];

export const topicName = (id?: TopicId) => topics.find((t) => t.id === id)?.en ?? '';

export const imageUrl = (id: Scene['id'], small: boolean) =>
	`media/${id}-${small ? 1400 : 2400}.webp`;

/** Scroll script of the pinned stage, in screen heights. */
export const script = {
	openHold: 0.45,
	transition: 0.9,
	hold: 0.38,
	lastHold: 0.5,
	fold: 0.85
};

export const stageScreens =
	script.openHold +
	(scenes.length - 1) * (script.transition + script.hold) -
	script.hold +
	script.lastHold +
	script.fold;

/**
 * Map scroll progress through the pinned stage (in screens) to a continuous scene position
 * `s` (0 = room … 4 = city) and the fold progress (0..1).
 */
export function stagePosition(screens: number): { s: number; fold: number } {
	let t = screens - script.openHold;
	if (t <= 0) return { s: 0, fold: 0 };
	for (let k = 0; k < scenes.length - 1; k++) {
		if (t < script.transition) return { s: k + t / script.transition, fold: 0 };
		t -= script.transition;
		if (k < scenes.length - 2) {
			if (t < script.hold) return { s: k + 1, fold: 0 };
			t -= script.hold;
		}
	}
	t -= script.lastHold;
	if (t <= 0) return { s: scenes.length - 1, fold: 0 };
	return { s: scenes.length - 1, fold: Math.min(1, t / script.fold) };
}

/** Screens (from the stage top) at which scene j is fully in frame and when its move out begins. */
export function sceneTimes(j: number): { arrive: number; leave: number } {
	if (j === 0) return { arrive: 0, leave: script.openHold };
	const arrive = script.openHold + j * script.transition + (j - 1) * script.hold;
	const leave = j === scenes.length - 1 ? arrive + script.lastHold : arrive + script.hold;
	return { arrive, leave };
}

/** Field width in metres for a scene position (log-linear between scenes). */
export function fieldMetres(s: number) {
	return Math.pow(10, s);
}

export function formatMetres(m: number) {
	if (m < 9.95) return `${m.toFixed(1)} m`;
	if (m < 999.5) return `${Math.round(m)} m`;
	return `${(m / 1000).toFixed(m < 9950 ? 1 : 0)} km`;
}
