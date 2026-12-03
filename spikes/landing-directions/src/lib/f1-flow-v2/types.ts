// Shared types for the F1 flow-line engine.

export type Rect = { x: number; y: number; w: number; h: number };
export type Pt = [number, number];

/** One annotation primitive drawn in the SVG overlay above the lines (crisp, non-animated geometry). */
export type Mark =
	| { k: 'path'; d: string; cls?: string; at?: number; draw?: [number, number] }
	| { k: 'rect'; x: number; y: number; w: number; h: number; cls?: string; at?: number }
	| { k: 'text'; x: number; y: number; t: string; cls?: string; at?: number; anchor?: 'start' | 'middle' | 'end' };

/**
 * A scene is a fixed set of L paths (one per line, same index in every scene), each resampled
 * to M points. Lines stream along their path with a fading tail. `alt` is an optional second
 * shape per line, blended in by `altGate` with the section's local progress.
 */
export type Scene = {
	L: number;
	M: number;
	pts: Float32Array; // L*M*2, CSS px (viewport, or anchor-local when anchored)
	col: Float32Array; // L*M colour along the path, 0 cool .. 0.5 silver .. 1 ember
	len: Float32Array; // L path length, px
	alpha: Float32Array; // L head alpha
	spd: Float32Array; // L speed, px/s
	group: Uint8Array; // L
	tail: number; // px
	alt?: Float32Array;
	altCol?: Float32Array;
	altLen?: Float32Array;
	gate?: (group: number, p: number) => number;
	altGate?: (group: number, p: number) => number;
	marks: Mark[];
	anchor?: string; // CSS selector; paths are relative to its top-left
	fade?: boolean; // enter this scene by per-line cross-fade instead of morph
};

export type BuildCtx = {
	L: number;
	M: number;
	W: number;
	H: number;
	F: Rect; // figure region
	mobile: boolean;
	rng: () => number;
};
