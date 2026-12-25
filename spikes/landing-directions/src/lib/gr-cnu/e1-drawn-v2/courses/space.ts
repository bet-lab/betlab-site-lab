// Where everything lies in the photograph of the desk. Units are the photograph's own: 1700 to its width, x to the right and
// y down. The wide picture shows more of the wall and of the desk round it; an upright phone has a desk of its own, on
// which the sheet lies before the model.
import type { Pt, Quad } from '../about/pencil.js';
import type { Rect } from '../walk/media.js';

/** The pictures of a wide screen, and of an upright phone. */
export type Cut = 'd' | 'p';
export const CUTS: readonly Cut[] = ['d', 'p'];

/** The part of the photograph each picture shows. */
export const LIES: Record<Cut, Rect> = {
	d: { x: -250, y: -200, w: 2200, h: 1156.25 },
	p: { x: 520, y: -200, w: 560, h: 1205.5 }
};
/** The part of it in which the model changes from one stage to the next. */
export const MODEL: Record<Cut, Rect> = {
	d: { x: 320, y: 185, w: 1105, h: 625 },
	p: { x: 520, y: 185, w: 560, h: 625 }
};

export type Paper = {
	/** The corners of the sheet as it lies on the desk: the far left one first, clockwise. */
	corners: Quad;
	/** Its width and its depth, in metres of the model. */
	size: Pt;
	/** Metres of the building to a metre of the sheet, and the point of the section that lies in its middle. */
	scale: number;
	middle: Pt;
	/** What of it is seen, round the pencil and the rule that lie on it. */
	seen: readonly Pt[];
	/** The band of the picture the drawing is laid over. */
	band: Rect;
};

export const PAPER: Record<Cut, Paper> = {
	d: {
		corners: [[404.2, 731.3], [852.7, 802], [691, 925], [202.5, 831.7]],
		size: [10.45, 6.23],
		scale: 1.85,
		middle: [2.55, 3.95],
		seen: [
			[404.2, 731.3], [852.7, 802], [815.5, 830.5], [804, 832.5], [795.4, 830.3], [780, 835], [725, 840.2], [664.5, 849.2], [646.7, 855.8],
			[637.2, 858.8], [654.6, 860.7], [665.8, 861.8], [725, 856.2], [778.3, 848.9], [786.5, 853.8], [691, 925], [202.5, 831.7]
		],
		band: { x: -250, y: 725, w: 2200, h: 205 }
	},
	p: {
		corners: [[726.2, 805.8], [1063.3, 891.3], [892.5, 997.2], [546.3, 890.2]],
		size: [7.4, 4.93],
		scale: 2.45,
		middle: [2.35, 3.95],
		seen: [[726.2, 805.8], [1063.3, 891.3], [892.5, 997.2], [546.3, 890.2]],
		band: { x: 520, y: 800, w: 560, h: 202 }
	}
};

/** Where a point of a sheet lies in the photograph: `u` of the way across it and `v` of the way towards the reader. */
export function onSheet([a, b, c, d]: Quad): (u: number, v: number) => Pt {
	const [sx, sy] = [a[0] - b[0] + c[0] - d[0], a[1] - b[1] + c[1] - d[1]];
	const [px, py, qx, qy] = [b[0] - c[0], b[1] - c[1], d[0] - c[0], d[1] - c[1]];
	const n = px * qy - qx * py;
	const g = (sx * qy - qx * sy) / n;
	const h = (px * sy - sx * py) / n;
	return (u, v) => {
		const w = g * u + h * v + 1;
		return [((b[0] - a[0] + g * b[0]) * u + (d[0] - a[0] + h * d[0]) * v + a[0]) / w, ((b[1] - a[1] + g * b[1]) * u + (d[1] - a[1] + h * d[1]) * v + a[1]) / w];
	};
}

/** A part of the photograph as a share of the picture that shows it, for a box in the style sheet. */
export const within = (r: Rect, of: Rect): string =>
	`left:${(((r.x - of.x) / of.w) * 100).toFixed(4)}%;top:${(((r.y - of.y) / of.h) * 100).toFixed(4)}%;width:${((r.w / of.w) * 100).toFixed(4)}%;height:${((r.h / of.h) * 100).toFixed(4)}%`;
/** An outline in the photograph as a clip path of the box `r`. */
export const outline = (pts: readonly Pt[], r: Rect): string =>
	`polygon(${pts.map(([x, y]) => `${(((x - r.x) / r.w) * 100).toFixed(3)}% ${(((y - r.y) / r.h) * 100).toFixed(3)}%`).join(', ')})`;
