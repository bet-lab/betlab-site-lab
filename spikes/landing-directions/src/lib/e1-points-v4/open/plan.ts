// The landing's building with its front wall taken off (media open-wide.webp), measured in units of a picture
// 1920 × 1080: where its storeys, rooms and plant are, which rooms are lit, and how near the view goes for each area.
import type { TopicId } from '#lib/site/topics.js';
import type { Numbers } from '../dots/field.js';

/** the picture's size in its own units */
export const SHEET = [1920, 1080] as const;
/** the building in it, from its plant room's roof to the foot of the plant under the ground: left, top, right, bottom */
export const HOUSE = [395, 88, 1525, 1010] as const;

/** ceiling and floor of each storey; the seventh lies half under the ground, the eighth is the plant */
export const STOREYS: readonly (readonly [number, number])[] = [
	[135, 234],
	[244, 339],
	[350, 445],
	[455, 550],
	[561, 656],
	[667, 762],
	[772, 871],
	[882, 993]
];

/** a room: storey, left, right, and how its light stands: 1 on, 0 off, 2 none of its own (the shaft) */
type Room = readonly [number, number, number, 0 | 1 | 2];
export const ROOMS: readonly Room[] = [
	[0, 413, 641, 1], [0, 649, 861, 1], [0, 867, 953, 1], [0, 967, 1063, 2], [0, 1070, 1271, 1], [0, 1279, 1368, 0], [0, 1376, 1507, 0],
	[1, 413, 553, 0], [1, 561, 861, 1], [1, 867, 953, 1], [1, 967, 1063, 2], [1, 1070, 1271, 1], [1, 1279, 1341, 1], [1, 1349, 1507, 1],
	[2, 413, 747, 1], [2, 755, 861, 1], [2, 867, 953, 1], [2, 967, 1063, 2], [2, 1070, 1271, 1], [2, 1279, 1507, 0],
	[3, 413, 641, 1], [3, 649, 861, 1], [3, 867, 953, 1], [3, 967, 1063, 2], [3, 1070, 1271, 1], [3, 1279, 1507, 0],
	[4, 413, 554, 0], [4, 562, 641, 0], [4, 649, 861, 1], [4, 867, 953, 1], [4, 967, 1063, 2], [4, 1070, 1368, 1], [4, 1376, 1507, 0],
	[5, 413, 641, 1], [5, 649, 861, 1], [5, 867, 953, 1], [5, 967, 1063, 2], [5, 1070, 1271, 1], [5, 1279, 1342, 0], [5, 1350, 1507, 0],
	[6, 413, 780, 1], [6, 786, 953, 1], [6, 967, 1063, 2], [6, 1070, 1271, 1], [6, 1279, 1342, 0], [6, 1350, 1507, 0],
	[7, 967, 1271, 1]
];
/** the office whose screens do the thinking, and the plant */
export const OFFICE = 24;
export const PLANT = 46;

/** left, top, right, bottom of a room */
export const boxOf = (i: number): [number, number, number, number] => {
	const [f, l, r] = ROOMS[i], [t, b] = STOREYS[f];
	return [l, t, r, b];
};

/** the number of the room at each place of the picture (from 1; 0 none), a cell of 4 units a texel */
export const roomMap = (): Numbers => {
	const w = SHEET[0] / 4, h = SHEET[1] / 4, data = new Uint8Array(w * h);
	ROOMS.forEach((_, i) => {
		const [l, t, r, b] = boxOf(i);
		for (let y = Math.floor(t / 4); y * 4 < b; y++) for (let x = Math.floor(l / 4); x * 4 < r; x++) data[y * w + x] = i + 1;
	});
	return { w, h, data, per: 1 };
};
/** the room at a place of the picture (-1 none) */
export const roomAt = (x: number, y: number) =>
	ROOMS.findIndex((_, i) => {
		const [l, t, r, b] = boxOf(i);
		return x >= l && x <= r && y >= t && y <= b;
	});

/** The view for an area: the point of the picture that comes to the middle of the building's frame, and how much
 *  larger it is drawn; beside the words, and on a phone (where the frame is small, and the view goes to the work). */
export type View = { at: readonly [number, number]; k: number };
export const WHOLE: View = { at: [960, 549], k: 1 };
export const VIEWS: Record<TopicId, { wide: View; phone: View }> = {
	// (further off: the snow falls beside the building and over its roof)
	probabilistic: { wide: { at: [960, 514], k: 0.89 }, phone: { at: [960, 530], k: 0.92 } },
	ai: { wide: { at: [960, 520], k: 1.02 }, phone: { at: [1110, 520], k: 1.55 } },
	exergy: { wide: { at: [960, 578], k: 1.02 }, phone: { at: [1030, 660], k: 1.45 } },
	renewable: { wide: { at: [960, 662], k: 0.9 }, phone: { at: [1010, 850], k: 1.3 } },
	environment: { wide: { at: [960, 372], k: 0.88 }, phone: { at: [900, 300], k: 1.45 } }
};
