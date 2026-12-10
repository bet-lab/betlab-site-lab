import type { Lang } from '#lib/site/topics.js';

export type SceneId = 'open' | 'probabilistic' | 'ai' | 'exergy' | 'renewable' | 'environment';

/** What the small panel beside a frame draws. Every value is 0..1 in the chart's own box. */
export type Chart =
	| { kind: 'bars'; bars: number[]; mark: number }
	| { kind: 'forecast'; past: number[]; ahead: number[]; spread: number[]; now: number }
	| { kind: 'fall'; flat: number[]; fall: number[] }
	| { kind: 'pair'; a: number[]; b: number[] }
	| { kind: 'band'; lo: number; hi: number; trail: number[] };

export type Reading = { title: string; rows: [string, string][]; chart: Chart };

export type Run = {
	/** Advance the model and write this frame's uniforms. The program is in use. */
	frame(t: number, dt: number): void;
	reading(lang: Lang): Reading;
	dispose?(): void;
};

export type Scene = {
	/** The photograph every other texture is registered to. */
	base: string;
	/** Further textures: uniform name → file. */
	textures: Record<string, string>;
	frag: string;
	/** The point of the photograph kept in view when the frame is cropped (wide, then tall). */
	focus: [number, number];
	focusTall: [number, number];
	/** OKLCH of the colour laid on: for the panel and the page around it. */
	ink: { l: number; c: number; h: number };
	/** `shown`: the frame has been seen with its reading already, so nothing need arrive again. */
	create(gl: WebGL2RenderingContext, prog: WebGLProgram, shown?: boolean): Run;
};

/** A context that takes every call and draws nothing. A frame's model runs on it, so the panel has a
 *  reading from the same calculation whether or not a canvas draws. */
export const noGL = new Proxy({} as WebGL2RenderingContext, { get: () => () => null });

export const U = (gl: WebGL2RenderingContext, prog: WebGLProgram) => {
	const cache = new Map<string, WebGLUniformLocation | null>();
	return (name: string) => {
		if (!cache.has(name)) cache.set(name, gl.getUniformLocation(prog, name));
		return cache.get(name)!;
	};
};

/** A small ring of recent values for a chart. */
export const ring = (n: number, fill = 0) => {
	const v = new Array<number>(n).fill(fill);
	return {
		push(x: number) {
			v.push(x);
			v.shift();
		},
		get values() {
			return v;
		}
	};
};

/** Deterministic noise for the models (a page looks the same on every visit). */
export const rng = (seed: number) => {
	let s = seed >>> 0;
	return () => {
		s = (s + 0x6d2b79f5) >>> 0;
		let t = Math.imul(s ^ (s >>> 15), 1 | s);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
};
/** Run a frame's model for a while before it is first seen, so its panel opens with a history. */
export const warm = (run: Run, seconds = 24, dt = 0.05): Run => {
	for (let t = -seconds; t < 0; t += dt) run.frame(t, dt);
	return run;
};
export const gauss = (r: () => number) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
