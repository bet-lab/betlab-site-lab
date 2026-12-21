// Isometric drawing for the wall's last part: a point in plan (x across, y deep, z up) to the sheet, a box as
// its three seen faces, an open room as its floor and two back walls, and the frame that holds a set of them.
export type Pt = [number, number];
const C = Math.cos(Math.PI / 6);
const U = 10;

export const iso = (x: number, y: number, z = 0): Pt => [(x - y) * C * U, ((x + y) * 0.5 - z) * U];
const join = (ps: Pt[]) => ps.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');

export type Solid = { x: number; y: number; z: number; w: number; d: number; h: number };
export type Faces = { top: string; left: string; right: string };

/** The three faces of a box the eye sees: its top, the face toward the lower left and the one toward the lower right. */
export function faces({ x, y, z, w, d, h }: Solid): Faces {
	const t = z + h;
	return {
		top: join([iso(x, y, t), iso(x + w, y, t), iso(x + w, y + d, t), iso(x, y + d, t)]),
		left: join([iso(x, y + d, z), iso(x + w, y + d, z), iso(x + w, y + d, t), iso(x, y + d, t)]),
		right: join([iso(x + w, y, z), iso(x + w, y + d, z), iso(x + w, y + d, t), iso(x + w, y, t)])
	};
}

/** A floor, flat on the ground. */
export const floor = (x: number, y: number, w: number, d: number, z = 0) =>
	join([iso(x, y, z), iso(x + w, y, z), iso(x + w, y + d, z), iso(x, y + d, z)]);

/** The two walls at the back of an open room: the one along its far edge and the one along its left edge. */
export const walls = (x: number, y: number, w: number, d: number, h: number) => ({
	back: join([iso(x, y), iso(x + w, y), iso(x + w, y, h), iso(x, y, h)]),
	side: join([iso(x, y), iso(x, y + d), iso(x, y + d, h), iso(x, y, h)])
});

/** A straight line on the sheet between two points in plan. */
export function line(a: [number, number, number], b: [number, number, number]) {
	const [x1, y1] = iso(...a);
	const [x2, y2] = iso(...b);
	return { x1, y1, x2, y2 };
}

/** The viewBox that holds every given box with `pad` of room around it. */
export function frame(solids: Solid[], pad = 12) {
	const ps = solids.flatMap(({ x, y, z, w, d, h }) => [iso(x, y + d, z), iso(x + w, y, z), iso(x, y, z + h), iso(x + w, y + d, z)]);
	const xs = ps.map((p) => p[0]);
	const ys = ps.map((p) => p[1]);
	const x0 = Math.min(...xs) - pad;
	const y0 = Math.min(...ys) - pad;
	return `${x0.toFixed(1)} ${y0.toFixed(1)} ${(Math.max(...xs) - x0 + pad).toFixed(1)} ${(Math.max(...ys) - y0 + pad).toFixed(1)}`;
}
