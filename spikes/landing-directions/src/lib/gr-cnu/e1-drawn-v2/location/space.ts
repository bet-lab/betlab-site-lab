// One picture holds the page: the campus as it stands, drawn in pencil on a sheet that lies on a desk at night. The
// photograph is of the bare sheet; the drawing is laid over it, and drawn anew, finer, for each distance the camera comes
// to. Everything lies in the units of the photograph. A stage held upright has its own sheet, with the campus turned on it.
import type { Cam, Rect } from '../walk/cam.js';
import { DRAWN } from './drawn.js';

export type Cut = 'd' | 'p';
export type Point = readonly [number, number];

const points = (s: string) => s.split(' ').map((p) => p.split(',').map(Number) as unknown as Point);

/** The photograph of the desk. */
export const DESK: Record<Cut, Rect> = { d: { x: -165, y: 150, w: 2667, h: 1500 }, p: { x: 760, y: 0, w: 1576, h: 2101 } };
/** The drawing, from the whole campus to the building and what is round it. */
export const SHEETS: Record<Cut, { name: string; at: Rect }[]> = {
	d: [
		{ name: 'd/all', at: { x: -165, y: 596, w: 2667, h: 1054.3 } },
		{ name: 'd/town', at: { x: 660, y: 596, w: 1330, h: 783.9 } },
		{ name: 'd/block', at: { x: 1075, y: 700, w: 660, h: 439.9 } },
		{ name: 'd/near', at: { x: 1330, y: 800, w: 330, h: 210 } }
	],
	p: [
		{ name: 'p/all', at: { x: 760, y: 596, w: 1576, h: 1505.3 } },
		{ name: 'p/town', at: { x: 1370, y: 596, w: 560, h: 874 } },
		{ name: 'p/near', at: { x: 1570, y: 790, w: 190, h: 170.1 } }
	]
};

/** The ways in, each from where one gets off. */
export type Way = 'gate' | 'north' | 'east' | 'stop';
export const WAYS: Way[] = ['gate', 'north', 'east', 'stop'];

/** A line through these places as the hand draws it, past its corners and not into them: the path of an SVG. */
export const bent = (through: readonly Point[]): string =>
	through
		.map((p, i) => {
			const next = through[i + 1];
			if (!i) return `M${p}`;
			if (!next) return `L${p}`;
			// a corner is rounded over no more than a few units, however long the lines to and from it are
			const [a, b] = [through[i - 1], next].map((q) => {
				const d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
				const r = Math.min(d / 2, 9) / d;
				return [p[0] + (q[0] - p[0]) * r, p[1] + (q[1] - p[1]) * r].map((v) => v.toFixed(2));
			});
			return `L${a}Q${p} ${b}`;
		})
		.join('');

type Drawn = {
	/** The box round the building the school is in, as it stands in the picture. */
	box: Rect;
	ways: Record<Way, Point[]>;
};
const read = (cut: Cut): Drawn => {
	const { box, ways } = DRAWN[cut];
	const [x, y, w, h] = box;
	return { box: { x, y, w, h }, ways: Object.fromEntries(WAYS.map((k) => [k, points(ways[k])])) as Record<Way, Point[]> };
};
export const HERE: Record<Cut, Drawn> = { d: read('d'), p: read('p') };
/** Where one box lies in another, for a style: its left, top, width and height as parts of it. */
export const lies = (r: Rect, on: Rect) => {
	const part = (v: number) => `${(v * 100).toFixed(3)}%`;
	return `left:${part((r.x - on.x) / on.w)};top:${part((r.y - on.y) / on.h)};width:${part(r.w / on.w)};height:${part(r.h / on.h)}`;
};
/** What a coloured pencil has left on that building: a picture of its own, with a little of the paper round it. */
const coloured = ({ box: { x, y, w, h } }: Drawn): Rect => ({ x: x - 2, y: y - 2, w: w + 4, h: h + 4 });
export const COLOURED: Record<Cut, Rect> = { d: coloured(HERE.d), p: coloured(HERE.p) };

/** The last drawing grows faint towards its sides, and the ways end there with it: from where it is whole to where nothing is left. */
export const ENDS: Record<Cut, { left: Point; top: Point; right: Point; foot: Point }> = {
	d: { left: [1404, 1362], top: [822, 800], right: [1602, 1656], foot: [964, 1008] },
	p: { left: [1580, 1569], top: [806, 790], right: [1748, 1759], foot: [930, 958] }
};

/** The camera where the way ends, before the building, on a stage `w` × `h` px: to the right of what is said about it, or over that. */
export function lastCam(cut: Cut, w: number, h: number): Cam {
	const b = HERE[cut].box;
	const [wide, across, down] = cut === 'd' ? [0.48, 0.68, 0.47] : w < 600 ? [0.94, 0.5, 0.37] : [0.74, 0.5, 0.34];
	const k = (wide * w) / b.w;
	return { k, x: b.x + b.w / 2 - (across * w) / k, y: b.y + b.h / 2 - (down * h) / k };
}
