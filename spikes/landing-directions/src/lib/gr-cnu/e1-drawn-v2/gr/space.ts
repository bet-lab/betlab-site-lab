// Where everything on the stage lies. One measure runs through all of it: the photograph of the one building,
// 1360 × 765 units, half its pixels. The nearer pictures of its wall and its ground floor lie on that photograph, and
// it lies on the photograph of the neighbourhood, taken from the same place with a wider lens. A camera moves over
// all of them at once, so a line drawn on a window stays on it from the one wall out to the whole hillside.
export type Rect = { x: number; y: number; w: number; h: number };
/** A camera: the place at the top left corner of its box, and how many px one unit is on the screen. */
export type Cam = { x: number; y: number; k: number };

export const W = 1360;
export const H = 765;
/** The photograph of the neighbourhood: where its corner lies, and how many units one of its own is (it is W × H of its own, too). */
export const FAR = { x: -1192.62, y: -1013.61, k: 2.324787 };

/** The five places along the wall where one kind of work gives way to the next; `END` is the wall's right end. */
export const CUTS = [632.5, 756.25, 878.2, 1013.35] as const;
export const ENDS = { left: 504.3, right: 1186.6 } as const;
/** How far the mesh of the render runs ahead of the finish. */
export const MESH = 16;
/** The height of the wall between the coping of the roof and the band over the ground floor. */
export const WALL = { top: 201, foot: 455 } as const;

/** The part of the building the page shows whole: with the lane beside it, where the words stand… */
const HOUSE = { left: 194, right: 1226, top: 75, foot: 668 } as const;
/** …or close round the building, where they stand under the picture. */
const CLOSE = { left: 470, right: 1214 } as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** What a camera shows of the space in a box of this size. */
export const shownBy = (c: Cam, w: number, h: number): Rect => ({ x: c.x, y: c.y, w: w / c.k, h: h / c.k });

/** The camera in front of the whole building. Beside the words it keeps to the right; over them (`under`) the building stands in the middle, and a box higher than the photograph shows the hillside and the sky above it. */
export function houseCam(w: number, h: number, under = false): Cam {
	const { left, right } = under ? CLOSE : HOUSE;
	const k = Math.min(w / (right - left), h / (HOUSE.foot - HOUSE.top));
	const wide = w / k;
	const high = h / k;
	return {
		k,
		x: under ? clamp((left + right - wide) / 2, 0, Math.max(0, W - wide)) : Math.max(right - wide, (W - wide) / 2),
		y: high > H ? H - high : clamp((HOUSE.top + HOUSE.foot - high) / 2, 0, H - high)
	};
}

/** The buildings of the neighbourhood, from the kindergarten at the left to the shops at the right, in its own units. */
const ROW = { left: 90, right: 1298, foot: 722 } as const;
/** The camera before the whole neighbourhood. A box too narrow for the row of buildings shows a part of it, `along` (0 – 1) of the way. */
export function townCam(w: number, h: number, along = 0): Cam {
	const k = Math.max(w / W, h / H);
	const wide = w / k;
	const high = h / k;
	const x = wide < ROW.right - ROW.left ? ROW.left + (ROW.right - wide - ROW.left) * along : clamp((ROW.left + ROW.right - wide) / 2, 0, W - wide);
	const y = clamp(ROW.foot - high, 0, H - high);
	return { k: k / FAR.k, x: FAR.x + x * FAR.k, y: FAR.y + y * FAR.k };
}
/** Whether that box has to pass along the row. */
export const narrow = (w: number, h: number) => w / Math.max(w / W, h / H) < ROW.right - ROW.left;

/** From one camera to another, `t` (0 – 1) of the way: the scale changes evenly, and the picture heads straight for where it ends. */
export function between(a: Cam, b: Cam, t: number): Cam {
	if (t <= 0) return a;
	if (t >= 1) return b;
	const k = a.k * (b.k / a.k) ** t;
	const s = Math.abs(1 / a.k - 1 / b.k) < 1e-9 ? t : (1 / a.k - 1 / k) / (1 / a.k - 1 / b.k);
	return { k, x: a.x + (b.x - a.x) * s, y: a.y + (b.y - a.y) * s };
}
