// The camera of a photograph made from a 3D scene (the `depth` trials, `?geo=k|l`, `?ai=k|l`).
// The photographs were generated from a grey render of the scene, taken by this camera, and keep its
// edges; so a point in the scene (metres, y up) has its place on the photograph, and what is drawn
// there stands in the photograph's own space: it recedes with it, it is finer and fainter far off, and
// it can pass behind what the photograph shows nearer. The camera's square picture is cut into the
// stage's two frames (L 4:3, V 4:5); `crop` is the frame's part of it.
import type { FrameId, View } from '../scenes.js';

export type V3 = readonly [number, number, number];
/** the camera as the render placed it: where it stands, what it looks at, its vertical field of view (°) */
export type Cam3 = { pos: V3; target: V3; fov: number };
/** a frame's part of the square picture, as fractions [x0, y0, x1, y1] */
export type Crop = readonly [number, number, number, number];

export type Lens = {
	/** a scene point → the box (CSS px) and its depth along the view (m) */
	at(p: readonly number[], out?: number[]): number[];
	/** CSS px per metre at a depth along the view */
	scale(depth: number): number;
	/** the ray through a box point (CSS px), as a direction in the scene */
	ray(x: number, y: number): [number, number, number];
	pos: V3;
};

const norm = (v: number[]) => {
	const n = Math.hypot(v[0], v[1], v[2]);
	return [v[0] / n, v[1] / n, v[2] / n];
};
const cross = (a: number[], b: number[]) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** the lens for a view of the frame (scenes.ts `viewOf`) */
export const lensOf = (cam: Cam3, crops: Record<FrameId, Crop>, view: View): Lens => {
	const f = norm([cam.target[0] - cam.pos[0], cam.target[1] - cam.pos[1], cam.target[2] - cam.pos[2]]);
	const r = norm(cross(f, [0, 1, 0]));
	const u = cross(r, f);
	const t = Math.tan((cam.fov * Math.PI) / 360);
	const c = crops[view.frame];
	const cw = c[2] - c[0];
	const ch = c[3] - c[1];
	// the square picture's fraction → the box
	const kx = view.dw / cw;
	const ky = view.dh / ch;
	const bx = view.ox - c[0] * kx;
	const by = view.oy - c[1] * ky;
	const [px, py, pz] = cam.pos;
	return {
		pos: cam.pos,
		at(p, out = [0, 0, 0]) {
			const dx = p[0] - px;
			const dy = p[1] - py;
			const dz = p[2] - pz;
			const x = dx * r[0] + dy * r[1] + dz * r[2];
			const y = dx * u[0] + dy * u[1] + dz * u[2];
			const z = Math.max(0.01, dx * f[0] + dy * f[1] + dz * f[2]);
			out[0] = bx + (0.5 + (0.5 * x) / (z * t)) * kx;
			out[1] = by + (0.5 - (0.5 * y) / (z * t)) * ky;
			out[2] = z;
			return out;
		},
		scale: (depth) => kx / (2 * t * Math.max(0.01, depth)),
		ray(x, y) {
			const sx = ((x - bx) / kx - 0.5) * 2 * t;
			const sy = (0.5 - (y - by) / ky) * 2 * t;
			return [f[0] + sx * r[0] + sy * u[0], f[1] + sx * r[1] + sy * u[1], f[2] + sx * r[2] + sy * u[2]];
		}
	};
};

export const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const ease = (x: number) => {
	const k = clamp(x);
	return k * k * (3 - 2 * k);
};
/** 0 → 1 → 0 over [a, b] */
export const bump = (x: number, a: number, b: number) => Math.sin(Math.PI * clamp((x - a) / (b - a)));
