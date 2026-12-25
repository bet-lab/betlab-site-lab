// A camera over a photograph. The photograph has its own measure (units); the camera says which unit stands at the top
// left corner of its box and how many px a unit is there. The pages that move over a picture share it.
export type Rect = { x: number; y: number; w: number; h: number };
/** A camera: the place at the top left corner of its box, and how many px one unit is on the screen. */
export type Cam = { x: number; y: number; k: number };

/** What a camera shows of the space in a box of this size. */
export const shownBy = (c: Cam, w: number, h: number): Rect => ({ x: c.x, y: c.y, w: w / c.k, h: h / c.k });

/** From one camera to another, `t` (0 – 1) of the way: the scale changes evenly, and the picture heads straight for where it ends. */
export function between(a: Cam, b: Cam, t: number): Cam {
	if (t <= 0) return a;
	if (t >= 1) return b;
	const k = a.k * (b.k / a.k) ** t;
	const s = Math.abs(1 / a.k - 1 / b.k) < 1e-9 ? t : (1 / a.k - 1 / k) / (1 / a.k - 1 / b.k);
	return { k, x: a.x + (b.x - a.x) * s, y: a.y + (b.y - a.y) * s };
}

/** A part of a canvas, in px: left, top, right, foot. */
export type Box = readonly [number, number, number, number];

/**
 * One picture, where it lies (`r`), seen by a camera, inside the px box `b` of a canvas with `ratio` pixels to a px.
 * Only the part that is seen is taken out of it: some browsers draw nothing for a source reaching outside the picture,
 * and all of them are slower for more.
 */
export function place(ctx: CanvasRenderingContext2D, ratio: number, img: HTMLImageElement | HTMLCanvasElement, r: Rect, cam: Cam, b: Box, alpha = 1) {
	const x0 = Math.max(r.x, cam.x + (b[0] - 1) / cam.k);
	const y0 = Math.max(r.y, cam.y + (b[1] - 1) / cam.k);
	const x1 = Math.min(r.x + r.w, cam.x + (b[2] + 1) / cam.k);
	const y1 = Math.min(r.y + r.h, cam.y + (b[3] + 1) / cam.k);
	if (x1 <= x0 || y1 <= y0) return;
	const [w, h] = 'naturalWidth' in img ? [img.naturalWidth, img.naturalHeight] : [img.width, img.height];
	const kx = w / r.w;
	const ky = h / r.h;
	const s = cam.k * ratio;
	ctx.globalAlpha = Math.min(1, alpha);
	ctx.drawImage(img, (x0 - r.x) * kx, (y0 - r.y) * ky, (x1 - x0) * kx, (y1 - y0) * ky, (x0 - cam.x) * s, (y0 - cam.y) * s, (x1 - x0) * s, (y1 - y0) * s);
}
