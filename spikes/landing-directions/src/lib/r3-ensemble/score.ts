// The score: which shapes the bundle passes through on the stage, at which scroll positions
// (in screens), and what the page's text does meanwhile. Pure functions of the scroll position.
import { clamp01, smooth } from './path.js';
import { air, futures, hank, horizon, sources, steam, stem, type Shape, type View } from './shapes.js';
import type { Strand } from './strands.js';
import { ladder, manifold, type Geo } from './tail.js';

type Key = { shape: Shape; phase: number; at: number; sweep: number; gather: number };

/** The shapes of the stage in order. `sweep` is how strongly the change into a shape runs along
 *  the strands instead of happening everywhere at once; `gather`, how far the strands draw together
 *  into one stem on the way (between two research areas they do: the stem is what carries on). */
export const keys: readonly Key[] = [
	{ shape: hank, phase: 0, at: 0, sweep: 0, gather: 0 },
	{ shape: futures, phase: 0, at: 0.5, sweep: 0.9, gather: 1 },
	{ shape: futures, phase: 1, at: 0.95, sweep: 0.5, gather: 0 },
	{ shape: horizon, phase: 0, at: 1.45, sweep: 0.8, gather: 1 },
	{ shape: horizon, phase: 1, at: 1.95, sweep: 1.3, gather: 0 },
	{ shape: steam, phase: 0, at: 2.45, sweep: 0.8, gather: 1 },
	{ shape: steam, phase: 1, at: 2.95, sweep: 0.6, gather: 0 },
	{ shape: sources, phase: 0, at: 3.45, sweep: 0.8, gather: 1 },
	{ shape: sources, phase: 1, at: 3.95, sweep: 1, gather: 0 },
	{ shape: air, phase: 0, at: 4.45, sweep: 0.8, gather: 1 },
	{ shape: air, phase: 1, at: 4.95, sweep: 0.5, gather: 0 },
	{ shape: stem, phase: 0, at: 5.4, sweep: 0.7, gather: 0.6 }
];
/** How many screens the stage stays fixed for. */
export const PINNED = keys[keys.length - 1].at;
/** The texture layers after the stage's: the list's rules, the doors. */
export const LADDER = keys.length;
export const DOORS = keys.length + 1;
export const LAYERS = keys.length + 2;

/** The scenes that carry text: the opening, then one for each research area (two keys each). */
export const SCENES = 1 + (keys.length - 2) / 2;
/** The key a scene is best seen at when nothing moves (reduced motion, no drawing surface). */
export const stillKey = (scene: number) => (scene === 0 ? 0 : [2, 3, 5, 7, 10][scene - 1]);
/** Where to scroll to (in screens) to read a scene. */
export const sceneAt = (scene: number) => (scene === 0 ? 0 : keys[scene * 2 - 1].at + 0.08);

/** Between which two keys the stage is at scroll position `p`, and how far. Each change takes the
 *  first four fifths of its stretch; the rest holds. */
export const stageAt = (p: number) => {
	const last = keys.length - 1;
	if (p <= 0) return { a: 0, b: 1, mix: 0, sweep: keys[1].sweep, gather: keys[1].gather };
	if (p >= keys[last].at) return { a: last - 1, b: last, mix: 1, sweep: keys[last].sweep, gather: keys[last].gather };
	let i = 0;
	while (i < last - 1 && keys[i + 1].at <= p) i++;
	const span = keys[i + 1].at - keys[i].at;
	return { a: i, b: i + 1, mix: clamp01((p - keys[i].at) / (span * 0.82)), sweep: keys[i + 1].sweep, gather: keys[i + 1].gather };
};

/** How visible a scene's text is at scroll position `p`. */
export const textAt = (scene: number, p: number) => {
	if (scene === 0) return 1 - smooth(0.1, 0.26, p);
	const a = keys[scene * 2 - 1].at;
	const b = keys[scene * 2].at;
	return smooth(a - 0.17, a - 0.03, p) * (1 - smooth(b + 0.07, b + 0.2, p));
};

export const strandData = (strands: readonly Strand[]) => {
	const out = new Float32Array(strands.length * 4);
	strands.forEach((s, i) => out.set([i, s.r[7], s.width, s.area], i * 4));
	return out;
};

/** One shape of the stage for every strand, as the renderer's textures want it: x, y, depth,
 *  looseness in `pos` and r, g, b, alpha in `col`, each `strands.length × n × 4` long. */
export const buildKey = (key: number, strands: readonly Strand[], n: number, view: View, pos: Float32Array, col: Uint8Array) => {
	const k = keys[key];
	strands.forEach((s, row) => k.shape(s, view, k.phase).sample(n, pos, col, row));
};

/** The two shapes below the stage, one after the other. */
export const buildTail = (strands: readonly Strand[], n: number, geo: Geo) => {
	const per = strands.length * n * 4;
	const pos = new Float32Array(per * 2);
	const col = new Uint8Array(per * 2);
	[ladder, manifold].forEach((make, layer) => {
		const p = pos.subarray(layer * per, (layer + 1) * per);
		const c = col.subarray(layer * per, (layer + 1) * per);
		strands.forEach((s, row) => make(s, geo).sample(n, p, c, row));
	});
	return { pos, col };
};
