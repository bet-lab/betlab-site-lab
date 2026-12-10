// The air of the fifth place. Its motion is not drawn by hand: a flow solver ran beforehand on the
// section the plate shows (a low pavilion with one room, an alley, a taller building; wind from the
// left, a person and a laptop as sources of heat, a window open low and high), and the time-mean of
// what it found is stored as a small picture: speed along u and v, temperature, and how much the
// flow fluctuates (see the notes). Here that field carries dots: each one is followed through the
// field for a few seconds, and its way is written into a row of a texture the path program reads.
//
// Dots start evenly over the air and the field is free of divergence, so they stay even: they do not
// pile up or thin out, they do not cross walls, and where the air is slow they hardly move.
import { mulberry32, type Grid } from './cloud.js';
import type { Kind } from './places.js';

/** The part of the plate the field covers (u, v of the plate), and its cells per plate height.
 *  The same numbers are in the script that writes the picture. */
const U0 = -0.6, U1 = 1.12, V0 = -0.08, V1 = 0.775;
/** The room of the pavilion, with the wall its window is in. */
const ROOM = { u0: 0.095, u1: 0.49, v0: 0.518, v1: 0.765 };
/** A reference wind crosses this share of the plate's height in a second. */
const SPEED = 0.105;
/** samples of a dot's way */
export const STEPS = 28;
/** dots drawn for each way: a head and what trails it */
export const TRAIL = 5;

export type PathData = {
	rows: number;
	steps: number;
	/** rows × steps × (u, v, quantity 0…1, 0 gone · 1 outdoors · 2 in the room) */
	tex: Float32Array;
	count: number;
	/** row, place in the trail, start (s), life (s) */
	a: Float32Array;
	/** random, size factor, 0, 0 */
	b: Float32Array;
};

type Field = { nx: number; ny: number; u: Float32Array; v: Float32Array; t: Float32Array; rms: Float32Array; solid: Uint8Array };

function read(grid: Grid): Field {
	const nx = grid.w >> 1, ny = grid.h;
	const n = nx * ny;
	const f: Field = { nx, ny, u: new Float32Array(n), v: new Float32Array(n), t: new Float32Array(n), rms: new Float32Array(n), solid: new Uint8Array(n) };
	const d = grid.data;
	for (let j = 0; j < ny; j++) {
		for (let i = 0; i < nx; i++) {
			const a = (j * grid.w + i) * 4, b = a + nx * 4, k = j * nx + i;
			if (d[a + 2] === 255) {
				f.solid[k] = 1;
				continue;
			}
			f.u[k] = ((d[a] * 256 + d[a + 1]) / 65535) * 4 - 2;
			f.v[k] = ((d[b] * 256 + d[b + 1]) / 65535) * 4 - 2;
			f.t[k] = (d[a + 2] / 254) * 0.6;
			f.rms[k] = (d[b + 2] / 255) * 0.8;
		}
	}
	return f;
}

export function paths(grid: Grid, kind: Kind, aspect: number, seed: number): PathData {
	const f = read(grid);
	const rand = mulberry32(seed);
	const gx = (u: number) => ((u - U0) / (U1 - U0)) * f.nx - 0.5, gy = (v: number) => ((v - V0) / (V1 - V0)) * f.ny - 0.5;
	const cell = (u: number, v: number) => {
		const i = Math.floor(gx(u) + 0.5), j = Math.floor(gy(v) + 0.5);
		return i < 0 || j < 0 || i >= f.nx || j >= f.ny ? -1 : j * f.nx + i;
	};
	const wall = (u: number, v: number) => {
		const k = cell(u, v);
		return k >= 0 && f.solid[k] === 1;
	};
	/** a value of the field between its cells (a wall counts as still air) */
	const at = (a: Float32Array, u: number, v: number) => {
		const x = Math.min(f.nx - 1.001, Math.max(0, gx(u))), y = Math.min(f.ny - 1.001, Math.max(0, gy(v)));
		const i = Math.floor(x), j = Math.floor(y), s = x - i, t = y - j, k = j * f.nx + i;
		return (a[k] * (1 - s) + a[k + 1] * s) * (1 - t) + (a[k + f.nx] * (1 - s) + a[k + f.nx + 1] * s) * t;
	};
	const inRoom = (u: number, v: number) => u > ROOM.u0 && u < ROOM.u1 && v > ROOM.v0 && v < ROOM.v1;

	// How many: a phone shows less of the plate, the small views less still.
	const outdoors = kind === 'wide' ? 3400 : 2100, indoors = kind === 'wide' ? 1500 : 1000;
	const rows = outdoors + indoors;
	const tex = new Float32Array(rows * STEPS * 4);
	const a = new Float32Array(rows * TRAIL * 4), b = new Float32Array(rows * TRAIL * 4);
	const SUB = 3;
	for (let r = 0; r < rows; r++) {
		const room = r >= outdoors;
		// an even start: anywhere in the air of the room, or anywhere in the air outside it
		let u = 0, v = 0;
		for (let tries = 0; tries < 200; tries++) {
			if (room) {
				u = ROOM.u0 + rand() * (0.472 - ROOM.u0);
				v = ROOM.v0 + rand() * (ROOM.v1 - ROOM.v0);
			} else {
				u = -0.56 + rand() * 1.66;
				v = V0 + 0.01 + rand() * (V1 - V0 - 0.012);
			}
			if (!wall(u, v) && (room || !inRoom(u, v))) break;
		}
		const life = room ? 8 + rand() * 4 : 5.5 + rand() * 3;
		const dt = life / (STEPS - 1) / SUB;
		// the fluctuating part of the wind, as a slowly changing push
		let wu = 0, wv = 0;
		const TAU = 0.5, keep = Math.exp(-dt / TAU), kick = Math.sqrt(1 - keep * keep);
		let gone = false;
		for (let n = 0; n < STEPS; n++) {
			const o = (r * STEPS + n) * 4;
			if (gone || u < U0 + 0.005 || u > U1 - 0.005 || v < V0 + 0.004 || v > V1) {
				gone = true;
				tex[o] = u;
				tex[o + 1] = v;
				continue;
			}
			const here = inRoom(u, v);
			tex[o] = u;
			tex[o + 1] = v;
			// what the dot shows: the temperature where it is in the room, the speed of the wind outside
			tex[o + 2] = here ? Math.min(1.3, at(f.t, u, v) / 0.4) : Math.min(1, Math.hypot(at(f.u, u, v), at(f.v, u, v)) / 1.25);
			tex[o + 3] = here ? 2 : 1;
			if (n === STEPS - 1) break;
			for (let s = 0; s < SUB; s++) {
				const sig = 0.4 * at(f.rms, u, v);
				wu = wu * keep + sig * kick * (rand() * 2 - 1) * 1.73;
				wv = wv * keep + sig * kick * (rand() * 2 - 1) * 1.73;
				// midpoint step
				const mu = u + ((at(f.u, u, v) + wu) * SPEED * dt * 0.5) / aspect, mv = v + (at(f.v, u, v) + wv) * SPEED * dt * 0.5;
				const nu = u + ((at(f.u, mu, mv) + wu) * SPEED * dt) / aspect, nv = v + (at(f.v, mu, mv) + wv) * SPEED * dt;
				// air does not enter a wall: it slides along it
				if (!wall(nu, nv)) {
					u = nu;
					v = nv;
				} else if (!wall(nu, v)) {
					u = nu;
					wv = 0;
				} else if (!wall(u, nv)) {
					v = nv;
					wu = 0;
				} else {
					wu = 0;
					wv = 0;
				}
			}
		}
		const start = rand() * life, rnd = rand(), size = room ? 1.25 : 0.86 + rand() * 0.28;
		for (let j = 0; j < TRAIL; j++) {
			const o = (r * TRAIL + j) * 4;
			a[o] = r;
			a[o + 1] = j;
			a[o + 2] = start;
			a[o + 3] = life;
			b[o] = rnd;
			b[o + 1] = size;
		}
	}
	return { rows, steps: STEPS, tex, count: rows * TRAIL, a, b };
}
