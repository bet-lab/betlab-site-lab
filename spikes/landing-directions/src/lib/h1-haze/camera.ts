// Camera and timeline maths shared by the WebGL plate (shader uniforms) and the thread drawn on a
// 2D canvas, so a point of the thread stays exactly on the object it touches.
import { MOBILE_ASPECT, PLATE_ASPECT, type CamSpec, type Cut, type SceneDef } from './scenes.js';

export const SCENE_LEN = 0.9; // screens of scroll per scene
export const SCENE_COUNT = 5; // four plates and the clearing
export const TOTAL = SCENE_LEN * SCENE_COUNT;
/** Screen height of the level line the thread rests on, as a fraction from the top. */
export const LEVEL = 0.5;
/** Depth the parallax pivots around: things nearer than this run ahead of the pan. */
export const PIVOT = 0.35;

export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (a: number, b: number, x: number) => {
	const t = clamp((x - a) / (b - a));
	return t * t * (3 - 2 * t);
};
export const easeOut = (t: number) => 1 - Math.pow(1 - clamp(t), 3);

export type Cam = {
	cx: number;
	cy: number;
	spanX: number;
	spanY: number;
	parX: number;
	parY: number;
	dolly: number;
};

/** Where scroll position `p` (in screens) falls: scene index and local time 0..1. */
export function locate(p: number) {
	const q = clamp(p, 0, TOTAL - 1e-6) / SCENE_LEN;
	const i = Math.min(SCENE_COUNT - 1, Math.floor(q));
	return { i, t: clamp(q - i) };
}

/** Transition fog: 1 hides the plate completely, which is when the plate is swapped. */
export function fogAt(i: number, t: number) {
	const last = SCENE_COUNT - 1;
	if (i === last) return 1 - smooth(0.0, 0.26, t);
	// Kept short: with the wider ramps (0.78–0.985 out, 0.015–0.2 in) the screen held nothing but the
	// level line for about 0.2 screens at every change of scene.
	const fogIn = i > 0 ? 1 - smooth(0.004, 0.13, t) : 0;
	const fogOut = smooth(0.85, 0.996, t);
	return Math.max(fogIn, fogOut);
}

/** The haze lifting in the last scene. */
export const clearAt = (i: number, t: number) => (i === SCENE_COUNT - 1 ? smooth(0.0, 0.3, t) : 0);

/** Text island: 0 hidden, 1 shown. `rise` is 0..1 while it comes in, `leave` while it goes. */
export function islandAt(i: number, t: number) {
	const last = SCENE_COUNT - 1;
	// The doors follow the clearing closely, so the bright haze is never left empty for long.
	const rise = i === 0 ? 1 : i === last ? smooth(0.03, 0.22, t) : smooth(0.1, 0.27, t);
	const leave = i === last ? 0 : smooth(0.54, 0.72, t);
	return { rise, leave, opacity: rise * (1 - leave) };
}

/** How far the thread has caught on the objects (0 = resting on the level line). */
export function attachAt(i: number, t: number, intro: number) {
	const grab = i === 0 ? lerp(0.5 * intro, 1, clamp(t / 0.4)) : clamp((t - 0.04) / 0.4);
	const release = clamp((t - 0.68) / 0.22);
	return { grab, release };
}

/** Staggered 0..1 for point k of n: a wave travelling left to right as `progress` goes 0..1. */
export function wave(progress: number, k: number, n: number, width = 0.34) {
	const o = n > 1 ? k / (n - 1) : 0;
	return clamp((progress - o * (1 - width)) / width);
}

export type Layout = { mobile: boolean; aspect: number };

export const camSpec = (scene: SceneDef, mobile: boolean): CamSpec => (mobile ? scene.mobile : scene.desktop);

/** Scene time at which the still composition (reduced motion, no WebGL) is taken. */
export const stillT = (i: number) => (i === 0 ? 0 : 0.4);

/** Pan and zoom of the still composition; Stage.svelte reproduces the same crop in CSS. */
export function stillFrame(spec: CamSpec, i: number) {
	const t = stillT(i);
	return { pan: lerp(spec.pan[0], spec.pan[1], t), zoom: spec.zoom[0] };
}

/**
 * Camera over a plate. `t` is the scene's local time; `sway` adds the idle drift and pointer look.
 * With `still` it is a plain `object-fit: cover` crop at that pan and zoom (no parallax), which is
 * what CSS can reproduce exactly.
 */
export function sceneCam(
	spec: CamSpec,
	layout: Layout,
	t: number,
	sway: { x: number; y: number } = { x: 0, y: 0 },
	still?: { pan: number; zoom: number }
): Cam {
	const plate = layout.mobile ? MOBILE_ASPECT : PLATE_ASPECT;
	const w0 = layout.aspect / plate; // visible width of the plate at zoom 1 (cover)
	const zoom = still ? still.zoom : lerp(spec.zoom[0], spec.zoom[1], t);
	const pan = still ? still.pan : lerp(spec.pan[0], spec.pan[1], t);
	// `object-fit: cover`, then zoom; the pan runs over whatever the zoom leaves outside the frame.
	const spanX = Math.min(1, w0) / zoom;
	const spanY = Math.min(1, 1 / w0) / zoom;
	return {
		cx: spanX / 2 + pan * (1 - spanX),
		cy: 0.5,
		spanX,
		spanY,
		parX: still ? 0 : spec.par * (t - spec.ref) + sway.x,
		parY: still ? 0 : sway.y,
		dolly: still ? 0 : spec.dolly * t
	};
}

/** Plate point (u, v, depth) to screen fraction. Inverse of the shader's lookup. */
export function project(cam: Cam, u: number, v: number, d: number) {
	const k = d - PIVOT;
	const g = 1 + cam.dolly * k;
	return {
		x: 0.5 + ((u - k * cam.parX - cam.cx) * g) / cam.spanX,
		y: 0.5 + ((v - k * cam.parY - cam.cy) * g) / cam.spanY
	};
}

/** Full-plate (u, v) to the coordinates of the phone cut. */
export const cutPoint = (u: number, v: number, cut: Cut) => ({
	u: (u - cut.x0) / cut.w,
	v: (v + cut.pad) / (1 + cut.pad)
});
