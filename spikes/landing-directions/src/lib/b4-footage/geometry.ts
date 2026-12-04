// B4 — where a point of the plate lands on screen, and how a leader line runs to it.
import { LAND, SHORT, TALL, ZOOM, type Anchor, type Cut, type Mark } from './cuts.js';

export type Pt = { x: number; y: number };
export type View = { w: number; h: number; tall: boolean };
export type Rect = { x: number; y: number; w: number; h: number };

export const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const easeOut = (t: number) => 1 - Math.pow(1 - t, 4);
export const easeIn = (t: number) => t * t * t;
export const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/**
 * The plate's box on screen: it covers the view, sits by object-position fractions, and over the
 * cut (q: 0..1) pushes in a little and pans. At q = 0 this is exactly `object-fit: cover` with
 * `object-position: ax0 ay`, which is what the server-rendered still uses.
 * `rise` (0..1) slides the plate up to its bottom edge: the last plate does this as the footer
 * rises over its foot, so what stood on the ground there moves up out from under the words.
 */
export function plateRect(view: View, cut: Cut, q: number, rise = 0): Rect {
	const plate = view.tall ? TALL : LAND;
	const lens = view.tall ? cut.tall : cut.desk;
	const s = Math.max(view.w / plate.w, view.h / plate.h) * lerp(1, view.tall ? ZOOM.tall : ZOOM.desk, q);
	const w = plate.w * s;
	const h = plate.h * s;
	const ay = view.tall && view.h < SHORT ? (lens.ayShort ?? lens.ay) : lens.ay;
	return { x: (view.w - w) * lerp(lens.ax0, lens.ax1, q), y: (view.h - h) * lerp(ay, 1, rise), w, h };
}

/** A landscape-plate anchor as a fraction of whichever plate is showing. */
export function inPlate(a: Anchor, cut: Cut, tall: boolean): Anchor {
	if (!tall) return a;
	return {
		u: (a.u * LAND.w - cut.cropX) / LAND.h,
		v: (TALL.squareY + a.v * TALL.square) / TALL.h
	};
}

export function project(rect: Rect, cut: Cut, tall: boolean, mark: Mark): Pt {
	const a = inPlate(mark.at, cut, tall);
	return { x: rect.x + a.u * rect.w, y: rect.y + a.v * rect.h };
}

/**
 * Three ruled lines carry the names; each rule runs on into the picture as the leader. `x` is where
 * the rules start (the left edge on the wide layout, the right edge on the portrait one), `y0` the
 * first rule, `pitch` the distance between rules, `knee` the longest 45° stroke.
 */
export type Grid = { x: number; y0: number; pitch: number; knee: number };

export function slotGrid(view: View): Grid {
	const gutter = Math.round(clamp(view.w * 0.05, 20, 72));
	if (view.tall)
		return { x: view.w - gutter, y0: Math.round(clamp(view.h * 0.142, 104, 150)), pitch: 40, knee: 18 };
	// A phone held sideways has little height: the rules move up under the navigation.
	if (view.h < 400) return { x: gutter, y0: 78, pitch: 30, knee: Infinity };
	if (view.h < 560) return { x: gutter, y0: 92, pitch: 36, knee: Infinity };
	return { x: gutter, y0: Math.round(view.h * 0.3), pitch: 46, knee: Infinity };
}

/**
 * Leader from the start of a rule to a point: along the rule, then one 45° stroke, then (only when
 * the point is further down or up than across, or the layout caps the diagonal at `knee`) straight
 * on to the point. Every corner is a multiple of 45°.
 */
export function leader(from: Pt, to: Pt, knee: number, minRule = 56): Pt[] {
	const dx = to.x - from.x;
	const dy = to.y - from.y;
	const sx = dx < 0 ? -1 : 1;
	const sy = dy < 0 ? -1 : 1;
	const d = Math.max(0, Math.min(Math.abs(dy), knee, Math.abs(dx) - minRule));
	const pts: Pt[] = [from, { x: to.x - sx * d, y: from.y }];
	if (d > 0.5) pts.push({ x: to.x, y: from.y + sy * d });
	if (Math.abs(dy) - d > 0.5) pts.push(to);
	return pts;
}

export function length(pts: Pt[]): number {
	let l = 0;
	for (let i = 1; i < pts.length; i++) l += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
	return l;
}

/** The point `along` px down the polyline. */
export function pointAt(pts: Pt[], along: number): Pt {
	let left = along;
	for (let i = 1; i < pts.length; i++) {
		const seg = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
		if (left <= seg || i === pts.length - 1) {
			const t = seg === 0 ? 0 : clamp(left / seg);
			return { x: lerp(pts[i - 1].x, pts[i].x, t), y: lerp(pts[i - 1].y, pts[i].y, t) };
		}
		left -= seg;
	}
	return pts[0];
}

// Hairlines are drawn on half pixels so a 1px stroke lands on one row of device pixels.
const snap = (v: number) => Math.round(v * 2) / 2;

export function pathOf(pts: Pt[]): string {
	return pts.map((p, i) => `${i ? 'L' : 'M'}${snap(p.x)} ${snap(p.y)}`).join('');
}
