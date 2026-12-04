// Camera and timeline maths shared by the WebGL plates (shader uniforms) and the thread drawn on a
// 2D canvas, so a point of the thread stays exactly on the object it touches.
//
// v2: two plates overlap at every change of scene. The outgoing plate sinks into the haze from the
// far end forward while the incoming one rises from its nearest object back, so some object is on
// screen at every scroll position (H1 drew one plate at a time and swapped it under full fog).
import { MOBILE_ASPECT, PLATE_ASPECT, type CamSpec, type Cut, type SceneDef } from './scenes.js';

export const SCENE_LEN = 0.9; // screens of scroll per scene
export const SCENE_COUNT = 5; // four plates and the clearing
export const TOTAL = SCENE_LEN * SCENE_COUNT;
/** Screen height of the level line the thread rests on, as a fraction from the top. */
export const LEVEL = 0.5;
/** Depth the parallax pivots around: things nearer than this run ahead of the pan. */
export const PIVOT = 0.35;

/** Scene time before a boundary at which the outgoing plate starts to sink. */
export const OUT = 0.2;
/** Scene time after a boundary at which the incoming plate has fully risen. */
export const IN = 0.2;
/**
 * The last change (pipes into the clearing) runs longer after the boundary: the pipes stay in sight
 * while the haze brightens and the door comes up, instead of leaving the bright air empty.
 */
export const IN_LAST = 0.3;
/** Scene time after the boundary that follows plate scene `k`. */
const after = (k: number) => (k === SCENE_COUNT - 2 ? IN_LAST : IN);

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

/** Scene time of scene `k` at scroll `p`: may run below 0 (rising) or above 1 (sinking). */
export const sceneTime = (k: number, p: number) => p / SCENE_LEN - k;

/**
 * The change of scene under way at scroll `p`: the outgoing scene `k`, the incoming `k + 1`, and
 * `x` 0..1 across the window [boundary − OUT, boundary + IN]. Null outside any window.
 */
export function crossAt(p: number): { k: number; x: number } | null {
	const q = p / SCENE_LEN;
	const k = Math.round(q) - 1;
	if (k < 0 || k > SCENE_COUNT - 2) return null;
	const x = (q - (k + 1 - OUT)) / (OUT + after(k));
	return x > 0 && x < 1 ? { k, x } : null;
}

/**
 * How far the outgoing plate has sunk (0 whole, 1 gone) and the incoming one risen (0 hidden, 1
 * whole) at `x`. They overlap through the middle, so the nearest things of both are seen together.
 */
export const sinkAt = (x: number, k: number) => (k === SCENE_COUNT - 2 ? smooth(0.0, 0.9, x) : smooth(0.0, 0.8, x));
export const riseAt = (x: number) => smooth(0.2, 1.0, x);

/** Extra fog drifting through during a change of scene: a thickening, never a full cover. */
export const fogAt = (x: number) => 0.26 * Math.pow(Math.sin(Math.PI * clamp(x)), 2);

/**
 * Depth threshold of the sinking/rising: things nearer than the edge are visible. Two things bend
 * it, so the haze takes a plate like a rising sea of cloud rather than a flat cut through depth:
 * a cloud-shaped jitter of ±JITTER, and a slope with height (SLOPE): low things go under first and
 * high things come up first, as from a fog bank.
 */
export const EDGE_W = 0.06;
export const JITTER = 0.16;
export const SLOPE = 0.45;
/** Height on screen (0 top .. 1 bottom) at which the slope adds nothing. */
export const SLOPE_AT = 0.4;
/** The slope term at screen height `y`: what is added to a depth before it meets the edge. */
export const slopeAt = (y: number) => -SLOPE * (y - SLOPE_AT);
const span = (e: number) => lerp(-EDGE_W - JITTER + slopeAt(1), 1 + EDGE_W + JITTER + slopeAt(0), e);
export const sinkEdge = (sink: number) => span(sink);
export const riseEdge = (rise: number) => span(1 - rise);
/** Visibility of something at depth `d`, height `y` against an edge (no jitter: used for the thread). */
export const visible = (d: number, y: number, edge: number) => smooth(edge - EDGE_W, edge + EDGE_W, d + slopeAt(y));

/** The haze lifting into the last scene: starts while the pipes are still sinking. */
export const clearAt = (p: number) => smooth(SCENE_COUNT - 1 - 0.05, SCENE_COUNT - 1 + 0.3, p / SCENE_LEN);

/** Text island: 0 hidden, 1 shown. `rise` is 0..1 while it comes in, `leave` while it goes. */
export function islandAt(i: number, t: number) {
	const last = SCENE_COUNT - 1;
	// The door follows the clearing closely, so the bright haze is never left empty for long.
	const rise = i === 0 ? 1 : i === last ? smooth(-0.04, 0.18, t) : smooth(0.1, 0.27, t);
	const leave = i === last ? 0 : smooth(0.54, 0.72, t);
	return { rise, leave, opacity: rise * (1 - leave) };
}

/**
 * How far along the thread's catching wave is for scene `k` at scene time `t` (0..1 across its
 * anchors, left to right). It starts before the boundary so the nearest objects of an incoming
 * plate are caught as they surface; letting go follows the sinking (see engine.ts).
 */
export function grabAt(k: number, t: number, intro: number) {
	return k === 0 ? lerp(0.5 * intro, 1, clamp(t / 0.4)) : clamp((t + OUT) / 0.56);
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
 * Camera time 0..1 of plate scene `k` at scene time `t`: the pan, zoom and dolly run over the whole
 * time the plate is on screen, including the overlaps (the opening has no overlap before it, so its
 * first frame still matches the poster).
 */
export function camTime(k: number, t: number) {
	const before = k === 0 ? 0 : OUT;
	return clamp((t + before) / (1 + before + after(k)));
}

/**
 * Camera over a plate. `t` is the camera time (see camTime); `sway` adds the idle drift and pointer
 * look. With `still` it is a plain `object-fit: cover` crop at that pan and zoom (no parallax), which
 * is what CSS can reproduce exactly.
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
