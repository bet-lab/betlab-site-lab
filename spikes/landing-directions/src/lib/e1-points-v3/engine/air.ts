// The air of the fifth place. Its motion is not drawn by hand: a flow solver ran beforehand on the
// section the plate shows (a low pavilion with one room, an alley, a taller building; wind from the
// left that swells and drops in gusts, a person and a laptop as sources of heat, a window open low and
// high) and kept the field as it changed. Dots were then followed through the changing field, and
// their ways were written into a small file: a row for each dot, a few dozen samples
// along its way, and the speed of the wind there.
//
// The gusts come again every `period` seconds, and each dot is let go at its own moment of that
// period: the eddies a crowd of dots shows are where the field had them at that moment. The crowd is
// spread evenly through the air (places.ts names its file), each dot followed for a few seconds.
import type { Kind } from './places.js';

/** dots drawn for each way: a head and what trails it */
export const TRAIL = 5;

/** The field window the ways are written over (u, v of the plate); the same numbers are in the script
 *  that writes them. */
const U0 = -0.6, U1 = 1.12, V0 = -0.08, V1 = 0.775;

export type PathData = {
	/** ways read (the kind's share of the file, never more than a texture holds) */
	rows: number;
	/** ways in the file */
	all: number;
	steps: number;
	/** rows × steps × (u, v of the plate, the wind's speed 0…1.3, 0 gone · 1 outdoors · 2 in the room) */
	tex: Float32Array;
	count: number;
	/** row, place in the trail, moment it is let go (s), life (s) */
	a: Float32Array;
	/** random, size factor, share of its life it takes to appear, share at which it starts to go */
	b: Float32Array;
	/** the gusts come again after this (s) */
	period: number;
	/** seconds between the dots of a trail */
	gap: number;
};

/** A phone and the small views show fewer dots of the same crowd (the rows are in random order). */
export const SHARE: Record<Kind, number> = { wide: 1, phone: 0.62, door: 0.5 };

/** Reads a file of ways. `most`: the most rows a texture can hold here; `trail`: dots drawn for each way. */
export function readWays(buf: ArrayBuffer, kind: Kind, most: number, trail = TRAIL): PathData {
	if (buf.byteLength < 16) throw new Error('ways: too short');
	const head = new Float32Array(buf, 0, 4);
	const all = head[0], steps = head[1], period = head[2], gap = head[3];
	// a file that does not hold what its head says fails the load, as a missing one does
	const ok = (n: number) => Number.isInteger(n) && n > 0;
	const time = (n: number) => Number.isFinite(n) && n > 0;
	if (!ok(all) || !ok(steps) || steps < 2 || steps > most || !time(period) || !time(gap) || buf.byteLength < 16 + all * 24 + all * steps * 6)
		throw new Error('ways: not a file of ways');
	let o = 16;
	const meta = new Float32Array(buf, o, all * 4);
	o += all * 16;
	const rnd = new Float32Array(buf, o, all);
	o += all * 4;
	const size = new Float32Array(buf, o, all);
	o += all * 4;
	const uv = new Uint16Array(buf, o, all * steps * 2);
	o += all * steps * 4;
	const qs = new Uint8Array(buf, o, all * steps * 2);
	const rows = Math.min(most, Math.round(all * SHARE[kind]));
	const tex = new Float32Array(rows * steps * 4);
	for (let i = 0; i < rows * steps; i++) {
		tex[i * 4] = U0 + (uv[i * 2] / 65535) * (U1 - U0);
		tex[i * 4 + 1] = V0 + (uv[i * 2 + 1] / 65535) * (V1 - V0);
		tex[i * 4 + 2] = (qs[i * 2] / 255) * 1.3;
		tex[i * 4 + 3] = qs[i * 2 + 1];
	}
	const a = new Float32Array(rows * trail * 4), b = new Float32Array(rows * trail * 4);
	for (let r = 0; r < rows; r++) {
		for (let j = 0; j < trail; j++) {
			const k = (r * trail + j) * 4;
			a[k] = r;
			a[k + 1] = j;
			a[k + 2] = meta[r * 4];
			a[k + 3] = meta[r * 4 + 1];
			b[k] = rnd[r];
			b[k + 1] = size[r];
			b[k + 2] = meta[r * 4 + 2];
			b[k + 3] = meta[r * 4 + 3];
		}
	}
	return { rows, all, steps, tex, count: rows * trail, a, b, period, gap };
}
