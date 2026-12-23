// The air of the street (`?env=a`): the wind round its two blocks, worked out beforehand for two directions, and the
// smoke let go in it. Metres: x to the right, y up from the ground, z into the picture along the street; the camera
// stands at z = 0, the two fronts at z = 18. Speeds are shares of the wind's own at 25 m.
//
// The two flows are time means of a lattice Boltzmann calculation of the same blocks (notes/e3-strata-v2.md): one with
// the wind square across the street, which skims over it, and one with the wind turned toward it, which goes in and runs
// down it in a long helix (the way in, from before the blocks to the mouth and on, is drawn: it is what is to be seen).
// Between the two the air here goes from the one to the other, as the turn reaches each place.
import { clamp, ease } from './depth-cam.js';

// ---- the blocks ----------------------------------------------------------------------------------------------------------
export const FRONT = 18;
/** half the street's width */
export const HALF = 3.5;
/** the roofs, and how far in the taller part of each goes */
export const ROOF = { left: 21, right: 16 } as const;
const BACK = { left: [41, 15], right: [50, 15.5] } as const;
export const roofAt = (x: number, z: number) => (x < 0 ? (z < BACK.left[0] ? ROOF.left : BACK.left[1]) : z < BACK.right[0] ? ROOF.right : BACK.right[1]);
export const within = (x: number, y: number, z: number) => y < 0 || (z > FRONT && Math.abs(x) > HALF && y < roofAt(x, z));

/** the four casements of the top floor on the right that stand open: from x to x, sill to head */
export const OPEN = [
	[6.38, 6.6],
	[8.41, 9.05],
	[10.33, 10.88],
	[12.12, 12.77]
] as const;
export const SILL = 13.04;
export const HEAD = 14.79;

// ---- the table -----------------------------------------------------------------------------------------------------------
/** cells of half a metre across the street, of one or two elsewhere */
const [NX, NY, NZ] = [46, 36, 47];
const CELLS = NX * NY * NZ;
export const BYTES = CELLS * 6;
const TOP = 1.6;
const ix = (x: number) => (x < -5 ? x + 16.5 : x < 5 ? 11.5 + (x + 5) * 2 : 31.5 + (x - 5));
const iz = (z: number) => (z < 30 ? z - 0.5 : 29.5 + (z - 30) / 2);

export type Wind = Float32Array;
/** the file's numbers (each flow's three components one after another, on a square-root scale) as speeds, cell by cell */
export const windOf = (file: Int8Array): Wind => {
	const out = new Float32Array(BYTES);
	for (let c = 0; c < 6; c++)
		for (let k = 0; k < CELLS; k++) {
			const q = file[c * CELLS + k] / 127;
			out[k * 6 + c] = q * Math.abs(q) * TOP;
		}
	return out;
};

/** the wind at a place, `s` of the way from the one flow to the other: into V */
export const V = new Float64Array(3);
export const windAt = (w: Wind, x: number, y: number, z: number, s: number) => {
	const fx = clamp(ix(x), 0, NX - 1.001);
	const fy = clamp(y - 0.5, 0, NY - 1.001);
	const fz = clamp(iz(z), 0, NZ - 1.001);
	const [i, j, k] = [fx | 0, fy | 0, fz | 0];
	const [a, b, c] = [fx - i, fy - j, fz - k];
	const o = ((i * NY + j) * NZ + k) * 6;
	const [dx, dy] = [NY * NZ * 6, NZ * 6];
	const [a0, b0, c0] = [1 - a, 1 - b, 1 - c];
	const [p000, p001, p010, p011] = [a0 * b0 * c0, a0 * b0 * c, a0 * b * c0, a0 * b * c];
	const [p100, p101, p110, p111] = [a * b0 * c0, a * b0 * c, a * b * c0, a * b * c];
	const at = (q: number) =>
		w[q] * p000 + w[q + 6] * p001 + w[q + dy] * p010 + w[q + dy + 6] * p011 + w[q + dx] * p100 + w[q + dx + 6] * p101 + w[q + dx + dy] * p110 + w[q + dx + dy + 6] * p111;
	if (s <= 0) {
		V[0] = at(o);
		V[1] = at(o + 1);
		V[2] = at(o + 2);
	} else if (s >= 1) {
		V[0] = at(o + 3);
		V[1] = at(o + 4);
		V[2] = at(o + 5);
	} else {
		V[0] = at(o) * (1 - s) + at(o + 3) * s;
		V[1] = at(o + 1) * (1 - s) + at(o + 4) * s;
		V[2] = at(o + 2) * (1 - s) + at(o + 5) * s;
	}
};

// ---- the story: the wind turns, and turns back ------------------------------------------------------------------------------
export const ROUND = 26;
const TURNS = 6.6;
const TURNS_BACK = 19;
/** the wind it is, m/s at 25 m, across the street and into it: the smoke goes as fast as it would */
export const PACE = [2, 6.2] as const;
/** the turn goes over the place this fast, m/s, from where the new wind comes from, and takes so long at each, s */
const SPREADS = 15;
const TAKES = 1.9;
const [CX, CZ] = [0.64, 0.77];
/** 0, square across the street; 1, into it */
export const turned = (t: number, x: number, z: number) => {
	const u = t % ROUND;
	if (u < TURNS) return 0;
	if (u < TURNS_BACK) return ease((u - TURNS - Math.max(0, (x + 8) * CX + (z - 5) * CZ) / SPREADS) / TAKES);
	return 1 - ease((u - TURNS_BACK - Math.max(0, x + 8) / SPREADS) / TAKES);
};
const steady = (t: number) => t % ROUND < TURNS;
const paceAt = (t: number) => PACE[0] + (PACE[1] - PACE[0]) * turned(t, 0, 10);
/** how much of the air that stays is to be seen: it is carried off as the wind goes in, and gathers again once it is shut */
const keeps = (t: number) => {
	const u = t % ROUND;
	return u < TURNS_BACK ? 1 : ease((u - TURNS_BACK - 1.9) / 3.2);
};

// ---- the smoke --------------------------------------------------------------------------------------------------------------
/** where a nozzle's smoke goes: over the street or into it from before the blocks, over their roofs, round in the street,
 *  or in at a window */
export type Kind = 'near' | 'far' | 'kept' | 'room';
export type Nozzle = { x: number; y: number; z: number; kind: Kind; /** 0–1, its own small differences */ own: number; /** the window it goes to */ to?: number };
/** Threads that are let go alike: `n` of them, `k` places along each, one more every `every` s. */
export type Rake = {
	kind: Kind;
	n: number;
	k: number;
	every: number;
	/** the place let go last, and s since */
	head: number;
	since: number;
	nozzles: Nozzle[];
	x: Float32Array;
	y: Float32Array;
	z: Float32Array;
	/** how warm it is (0, as over the roofs; 1, as in the shut street), and how much smoke there is (0, none) */
	warm: Float32Array;
	thick: Float32Array;
	/** (a window's) how far along its way it is, m of wind; and the ways, `STEP` m between their places */
	run?: Float32Array;
	ways?: Float32Array[];
	/** each thread's rank, 0–1 */
	rank: Float32Array;
};
type Calm = Pick<Rake, 'head' | 'since' | 'x' | 'y' | 'z' | 'warm' | 'thick'>;
export type Smoke = {
	/** the story's time, s, and the smoke's own, which goes on while the story waits to be seen */
	clock: number;
	time: number;
	rakes: Rake[];
	/** how far the street and the rooms have been aired, 0–1 */
	street: number;
	rooms: number;
	/** how much of the air that stays is seen, 0–1 */
	shut: number;
	/** the threads whose rank is under this are blown, the others wait */
	share: number;
	/** each rake as it stood before the wind turned */
	calm: Calm[];
};

/** 0–1: which threads go on being shown when fewer are, so that those left are still evenly spread */
const rankOf = (i: number) => {
	let [v, f, n] = [0, 0.5, i + 1];
	while (n) {
		if (n & 1) v += f;
		n >>= 1;
		f /= 2;
	}
	return v;
};

const rakeOf = (kind: Kind, nozzles: Nozzle[], k: number, every: number): Rake => {
	const n = nozzles.length;
	const of = () => new Float32Array(n * k);
	return { kind, n, k, every, head: 0, since: 0, nozzles, x: of(), y: of(), z: of(), warm: of(), thick: of(), rank: Float32Array.from(nozzles, (_, i) => rankOf(i)) };
};
const PLACES = ['x', 'y', 'z', 'warm', 'thick'] as const;
const calmOf = ({ head, since, x, y, z, warm, thick }: Rake): Calm => ({ head, since, x: x.slice(), y: y.slice(), z: z.slice(), warm: warm.slice(), thick: thick.slice() });
const restore = (r: Rake, c: Calm) => {
	[r.head, r.since] = [c.head, c.since];
	for (const q of PLACES) r[q].set(c[q]);
};

/** the air that stays is as warm as this */
const KEPT = 0.95;
/** how fast air grows warm in the shut street and cool in the one the wind goes through, and over the roofs, 1/s */
const [WARMS, AIRS, COOLS] = [0.09, 0.5, 0.14];

/** a place moved on by dt, s: its wind taken halfway */
const P = new Float64Array(3);
const move = (w: Wind, n: Nozzle, x: number, y: number, z: number, t: number, time: number, dt: number) => {
	const s = steady(t) ? 0 : turned(t, x, z);
	const go = dt * paceAt(t);
	// small eddies, more of them behind the edge of a roof, and few in the wind that runs down the street
	const wave = n.kind === 'kept' ? 0.02 : 0.011 * (1 - 0.8 * s) + (z > FRONT ? 0.03 * clamp((x + HALF) / 9) * (1 - s) : 0);
	const u = time * 1.1 + n.own * (n.kind === 'near' ? 0.4 : 1.7);
	windAt(w, x, y, z, s);
	V[0] += wave * Math.sin(0.7 * y + 0.31 * z - u);
	V[1] += wave * Math.sin(0.55 * x + 0.23 * z - 1.3 * u + 1.9);
	const [hx, hy, hz] = [x + V[0] * go * 0.5, y + V[1] * go * 0.5, z + V[2] * go * 0.5];
	windAt(w, hx, hy, hz, s);
	V[0] += wave * Math.sin(0.7 * hy + 0.31 * hz - u);
	V[1] += wave * Math.sin(0.55 * hx + 0.23 * hz - 1.3 * u + 1.9);
	let [nx, ny, nz] = [x + V[0] * go, y + V[1] * go, z + V[2] * go];
	if (within(nx, ny, nz)) {
		if (ny < 0) ny = 0.03;
		if (z <= FRONT) nz = FRONT - 0.04;
		else if (Math.abs(x) <= HALF) nx = Math.sign(nx) * (HALF - 0.04);
		else ny = roofAt(nx, nz) + 0.04;
	}
	P[0] = nx;
	P[1] = ny;
	P[2] = nz;
};

/** how much smoke a nozzle gives at t: never quite the same, so that it is seen to go */
const given = (n: Nozzle, t: number, time: number) => {
	const own = n.own * 40;
	return gives(n, t) * (0.74 + 0.16 * Math.sin(2.1 * time + own) + 0.1 * Math.sin(4.7 * time + 2.3 * own));
};
const gives = (n: Nozzle, t: number) => {
	if (n.kind === 'near') return 1;
	const s = steady(t) ? 0 : turned(t, n.x, n.z);
	return n.kind === 'far' ? 1 - 0.85 * s : n.kind === 'kept' ? (s < 0.03 ? 1 : 0) : s;
};
const inStreet = (x: number, y: number, z: number) => z > FRONT && Math.abs(x) < HALF && y < 17;

const LEFT = -24;
const RIGHT = 26;
const gone = (x: number, y: number, z: number) => x > RIGHT || x < LEFT || y > 44 || z > 84;

const warmed = (n: Nozzle, x: number, y: number, z: number, warm: number, s: number, dt: number) => {
	if (n.kind === 'kept' && s < 0.02) return warm;
	if (inStreet(x, y, z)) return warm + dt * (s * AIRS * (0.12 - warm) + (1 - s) * WARMS * (KEPT - warm));
	return warm - dt * COOLS * warm;
};

/** the smoke as it stands in a wind that has long been the same: along each thread, what has been let go one after another */
const settle = (w: Wind, r: Rake) => {
	const sub = Math.max(1, Math.round(r.every / 0.1));
	const dt = r.every / sub;
	for (let i = 0; i < r.n; i++) {
		const n = r.nozzles[i];
		let [x, y, z] = [n.x, n.y, n.z];
		let warm = n.kind === 'kept' ? KEPT : 0;
		let on = true;
		for (let j = 0; j < r.k; j++) {
			for (let q = 0; q < sub && j && on; q++) {
				move(w, n, x, y, z, 0, 0, dt);
				[x, y, z] = P;
				warm = warmed(n, x, y, z, warm, 0, dt);
				if (gone(x, y, z)) on = false;
			}
			const at = i * r.k + ((r.head - j + r.k) % r.k);
			r.x[at] = x;
			r.y[at] = y;
			r.z[at] = z;
			r.warm[at] = warm;
			r.thick[at] = on ? given(n, 0, -j * r.every) : 0;
		}
	}
	r.since = 0;
};

/** the story from its beginning */
export const rewind = (s: Smoke) => {
	s.clock = s.street = s.rooms = 0;
	s.shut = 1;
	for (const [c, r] of s.rakes.entries()) restore(r, s.calm[c]);
};

/** So many of the threads from now on. One that was not blown until now stands as it did before the wind turned, if the wind
 *  is as it was then; if not, it is let go anew. */
export const showing = (s: Smoke, share: number) => {
	if (share > s.share)
		for (const [c, r] of s.rakes.entries()) {
			const calm = s.calm[c];
			for (let i = 0; i < r.n; i++) {
				if (r.rank[i] < s.share || r.rank[i] >= share) continue;
				for (let j = 0; j < r.k; j++) {
					const [to, from] = [i * r.k + ((r.head - j + r.k) % r.k), i * r.k + ((calm.head - j + r.k) % r.k)];
					for (const q of PLACES) r[q][to] = calm[q][from];
					if (!steady(s.clock)) r.thick[to] = 0;
				}
			}
		}
	s.share = share;
};

const airing = (s: Smoke, dt: number) => {
	// the street's air is changed as the turned wind's smoke comes to its mouth, the rooms' as it comes to their windows
	const [a, b] = [turned(Math.max(0, s.clock - 1.6), 0, 26), turned(Math.max(0, s.clock - 2.2), 9, 17)];
	s.street += (a - s.street) * (1 - Math.exp(-dt / 1.5));
	s.rooms += (b - s.rooms) * (1 - Math.exp(-dt / 1.7));
};

/** one step on; the story too, unless it waits */
export const blow = (w: Wind, s: Smoke, dt: number, waits = false) => {
	const { clock: t, time } = s;
	const still = steady(t);
	const pace = paceAt(t);
	const before = s.shut;
	s.shut = keeps(t);
	for (const [c, r] of s.rakes.entries()) {
		const { x, y, z, warm, thick, n, k, run } = r;
		if (r.kind === 'kept' && before === 1 && s.shut < 1) {
			// the street is shut again: the air in it as it was
			restore(r, s.calm[c]);
		}
		for (let i = 0; i < n; i++) {
			if (r.rank[i] >= s.share) continue;
			const nozzle = r.nozzles[i];
			for (let at = i * k, end = at + k; at < end; at++) {
				if (thick[at] <= 0) continue;
				if (run) {
					run[at] += dt * pace;
					along(r, i, at);
					continue;
				}
				move(w, nozzle, x[at], y[at], z[at], t, time, dt);
				x[at] = P[0];
				y[at] = P[1];
				z[at] = P[2];
				warm[at] = warmed(nozzle, P[0], P[1], P[2], warm[at], still ? 0 : turned(t, P[0], P[2]), dt);
				if (gone(P[0], P[1], P[2])) thick[at] = 0;
				else if (!still) {
					// what is carried off grows thin; so does what is left in the street once it is shut again
					const s = turned(t, P[0], P[2]);
					const goes = r.kind === 'kept' ? (0.7 + 3 * clamp(P[1] - 15.6)) * s : r.kind === 'far' ? 0 : P[2] > FRONT && Math.abs(P[0]) < HALF ? 0.9 * (1 - s) : t > TURNS_BACK ? 1.3 * clamp((P[2] - 7) / 4) : 2.2 * s * clamp((P[0] - 3) / 3);
					// (so does what was let go while the wind was still square: the new stream comes after it)
					const old = r.kind === 'near' && t < TURNS_BACK && ((r.head - at + i * k + k) % k) * r.every > t - TURNS - 2 ? s * (0.4 + 2.6 * clamp((P[2] - 15) / 4)) : 0;
					thick[at] *= Math.max(0, 1 - dt * (goes + old));
					if (thick[at] < 0.003) thick[at] = 0;
				}
			}
		}
		r.since += dt;
		while (r.since >= r.every) {
			r.since -= r.every;
			r.head = (r.head + 1) % k;
			for (let i = 0; i < n; i++) {
				if (r.rank[i] >= s.share) continue;
				const nozzle = r.nozzles[i];
				const at = i * k + r.head;
				thick[at] = given(nozzle, t, time);
				x[at] = nozzle.x;
				y[at] = nozzle.y;
				z[at] = nozzle.z;
				warm[at] = nozzle.kind === 'kept' ? KEPT : 0;
				// let go a little before now, it has gone on since
				if (run) {
					run[at] = r.since * pace;
					along(r, i, at);
				} else if (r.since > 0 && thick[at] > 0) {
					move(w, nozzle, nozzle.x, nozzle.y, nozzle.z, t, time, r.since);
					x[at] = P[0];
					y[at] = P[1];
					z[at] = P[2];
				}
			}
		}
	}
	s.time += dt;
	if (!waits) s.clock = (t + dt) % ROUND;
	airing(s, dt);
};

// ---- where it is let go -------------------------------------------------------------------------------------------------------
/** the photograph's own numbers: the eye's height, m; at z = 1 m, so much of the wide picture's width to a metre; and where
 *  it looks, in shares of it. The nozzles stand outside its left edge. */
export const EYE = 11.3;
export const WIDE = { k: (70.8 * FRONT) / 2336, x: 1165.17 / 2336, y: 1222.1 / 1752, tall: 1752 / 2336 } as const;
const EDGE = 0.53;
const leftOf = (z: number) => (-EDGE * z) / WIDE.k;
const heightAt = (v: number, z: number) => EYE + ((WIDE.y - v) * WIDE.tall * z) / WIDE.k;

/** 0–1, evenly scattered */
const golden = (i: number) => (i * 0.61803398875 + 0.37) % 1;

/** how many threads of each, and how high up the picture they begin */
export type Setting = { near: number; far: number; kept: number; room: number; top: number };
export const SETTING: Setting = { near: 56, far: 20, kept: 34, room: 9, top: 0.06 };

export const makeSmoke = (w: Wind, set: Setting = SETTING): Smoke => {
	const near: Nozzle[] = [];
	// A comb before the blocks, evenly one over another at the picture's edge. Each thread has its own place in the mouth of the
	// street: the highest is to go in along the right wall, the next lower down there, and the lowest over the ground. So they
	// go in as one sheet, none across another, and the street winds it up toward the vanishing point. The turned wind (the
	// table) brings what is let go at a height to a height in the mouth, and slantwise from the left; the nozzles stand where
	// that begins.
	for (let i = 0; i < set.near; i++) {
		const u = (i + 0.5) / set.near;
		const v = set.top + (0.296 - set.top) * (u + (0.6 * (golden(i * 3) - 0.5)) / set.near);
		const turn = 1.9 * u;
		const wide = 1 - 0.14 * golden(i * 5 + 1);
		const [mx, my] = [2.9 * wide * Math.sign(Math.cos(turn)) * Math.abs(Math.cos(turn)) ** 0.75, 8.2 - 3.9 * wide * Math.sin(turn)];
		const y = 13.2 + (my - 3.8) / 5.667;
		const z = ((y - EYE) * WIDE.k) / ((WIDE.y - v) * WIDE.tall);
		near.push({ kind: 'near', own: golden(i * 7), x: Math.min(leftOf(z) - 0.3, mx - 0.839 * 3.2 * Math.log1p(Math.exp((FRONT - 6 - z) / 3.2))), y, z });
	}
	// and one over the roofs, which comes from behind the left block
	const far: Nozzle[] = [];
	for (let i = 0; i < set.far; i++) {
		const z = 20.5 + 18 * golden(i * 3 + 2);
		const u = (i + 0.5) / set.far;
		far.push({ kind: 'far', own: golden(i * 5), x: -11, y: ROOF.left + 0.5 + (Math.min(heightAt(0.3, z), 29) - ROOF.left - 0.8) * u, z });
	}
	// the air that stays in the street
	const kept: Nozzle[] = [];
	for (let i = 0; i < set.kept; i++) {
		const u = (i + 0.5) / set.kept;
		const low = i % 4 === 3;
		const [mid, tall] = low ? [3.3, 3.3] : [11.6, 5];
		const [out, turn] = [0.3 + 0.44 * golden(i * 2 + 1), i * 2.4];
		kept.push({ kind: 'kept', own: golden(i * 11 + 3), x: HALF * out * Math.cos(turn), y: mid + tall * out * Math.sin(turn), z: FRONT + 3.4 + 24 * u ** 1.7 });
	}
	const rakes = [rakeOf('near', near, 160, 0.11), rakeOf('far', far, 84, 0.16), rakeOf('kept', kept, 84, 0.4), rooms(set.room)];
	for (const r of rakes) if (r.kind !== 'room') settle(w, r);
	return { clock: 0, time: 0, rakes, street: 0, rooms: 0, shut: 1, share: 2, calm: rakes.map(calmOf) };
};

/** m of wind between the places of a way */
const STEP = 0.3;
/** the smoke that goes in at the windows: out of the comb before the blocks, with the turned wind to the front of the right
 *  one, and there an open window takes it in. Its ways are drawn once. */
const rooms = (many: number): Rake => {
	const nozzles: Nozzle[] = [];
	const ways: Float32Array[] = [];
	const shares = [0, 3, 3, 3];
	const all = shares.reduce((a, b) => a + b);
	OPEN.forEach(([a, b], to) => {
		const n = Math.round((many * shares[to]) / all);
		for (let i = 0; i < n; i++) {
			const [x, y] = [a + (b - a) * (0.2 + (0.6 * (i + 0.5)) / n), SILL + (HEAD - SILL) * (0.25 + (0.55 * (((i * 2 + to) % n) + 0.5)) / n)];
			const from = { z: 3.4 + 0.9 * golden(to * 3 + i), v: 0.43 + 0.1 * golden(to * 7 + i * 4) };
			const nozzle: Nozzle = { kind: 'room', own: golden(to * 5 + i), to, x: 0, y: heightAt(from.v, from.z), z: from.z };
			// one long bend: off as the turned wind goes, and square in at the window
			nozzle.x = leftOf(from.z) - 0.4 - 1.2 * golden(to * 2 + i);
			const [dx, dy, dz] = [x - nozzle.x, y - nozzle.y, FRONT - 0.05 - from.z];
			const d = Math.hypot(dx, dy, dz);
			const [ox, oy, oz] = [d * 1.05, 0, d * 0.35];
			const [ix, iy, iz] = [d * 0.55, -d * 0.02, d * 1];
			const way = [nozzle.x, nozzle.y, nozzle.z];
			let [px, py, pz] = way;
			for (let q = 1; q <= 400; q++) {
				const u = q / 400;
				const [h1, h2, h3] = [u * (1 - u) * (1 - u), u * u * (3 - 2 * u), -u * u * (1 - u)];
				const [nx, ny, nz] = [nozzle.x + ox * h1 + dx * h2 + ix * h3, nozzle.y + oy * h1 + dy * h2 + iy * h3, nozzle.z + oz * h1 + dz * h2 + iz * h3];
				if (q < 400 && Math.hypot(nx - px, ny - py, nz - pz) < STEP * (1 - 0.45 * ease((u - 0.6) / 0.4))) continue;
				way.push(nx, ny, nz);
				[px, py, pz] = [nx, ny, nz];
			}
			// and on into the room, slower
			for (let q = 1; q < 15; q++) way.push(px + 0.05 * q, py - 0.012 * q, pz + 0.13 * q);
			ways.push(Float32Array.from(way));
			nozzles.push(nozzle);
		}
	});
	const r = rakeOf('room', nozzles, 84, 0.11);
	r.run = new Float32Array(r.n * r.k);
	r.ways = ways;
	return r;
};
/** where along its way it is */
const along = (r: Rake, i: number, at: number) => {
	const way = r.ways![i];
	const q = r.run![at] / STEP;
	const a = Math.floor(q) * 3;
	if (a + 5 >= way.length) {
		r.thick[at] = 0;
		return;
	}
	const u = q % 1;
	r.x[at] = way[a] + (way[a + 3] - way[a]) * u;
	r.y[at] = way[a + 1] + (way[a + 4] - way[a + 1]) * u;
	r.z[at] = way[a + 2] + (way[a + 5] - way[a + 2]) * u;
};

/** the smoke at a moment of the round, from the wind before it turned on: a step at a time, for whoever would rather not wait */
export function* smokeTo(w: Wind, t: number): Generator<void, Smoke> {
	const s = makeSmoke(w);
	const u = t % ROUND;
	s.clock = s.time = Math.min(u, TURNS);
	for (let left = u - s.clock; left > 1e-6; left -= 0.11) {
		yield;
		blow(w, s, Math.min(0.11, left));
	}
	return s;
}
export const smokeAt = (w: Wind, t: number): Smoke => {
	const steps = smokeTo(w, t);
	for (;;) {
		const { done, value } = steps.next();
		if (done) return value;
	}
};
