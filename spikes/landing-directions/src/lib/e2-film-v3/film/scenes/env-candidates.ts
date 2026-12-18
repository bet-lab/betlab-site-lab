// The drawing of the trial versions of the environment frame (?env=a|b|c|d, env-trial.ts), fetched
// only when the address asks for one. One computed room (env-room.ts) under all four: the air that
// comes in at the bottom of the open balcony door, falls and runs over the floor, and the warm air
// that rises over the person and the lamp and leaves under the head of the door.
//   a: a slice standing in the room, from the middle of the opening obliquely to the front of the
//      desk, as a lattice of arrows that bend with the air and take its temperature's colour.
//   b: streamlines through the room that grow along the air and fade, coloured along their length,
//      each one sweep long.
//   c: a few arrows lying on the floor (the floor's and the back wall's bands are the shader's).
//   d: fine traces flowing through the room's volume (env-flow.ts).
import { meta } from '../meta.js';
import { pmv } from '../physics.js';
import { clamp, loopAt, rng, type Run } from '../types.js';
import { AIR0 } from './env-air-state.js';
import { Layer } from './env-draw.js';
import { Flow } from './env-flow.js';
import { heat } from './env-heat.js';
import { Air, DESK, G, GAP, LAMP, PERSON, ROOM, project } from './env-room.js';
import { C_ZERO, UNIT_FREE, type Desk, type DeskPanel, type Kind } from './env-trial.js';

const M = meta.environment;

// ---------------------------------------------------------------- the air, kept running

/** How often the air is advanced (s of film). */
const STEP = 0.1;

/** How many of the model's steps the worker runs first for the air's mean (d): eight seconds. */
const WARM = 80;

/** The room's air for a run: a worker computes it when there is one; otherwise this thread does,
 *  less often. `blend` is how far the page is from the last answer toward the next (0..1). With
 *  `wantMean` the worker first runs on a while and answers with the air's mean over that time too
 *  (`mean`, at the cells' centres) — even when the air is not kept running (motion reduced), for
 *  that one answer; `meanLost` if it cannot. `told` hears when the mean has come or will not (a
 *  frame held still draws only when asked). */
function keepAir(live: boolean, wantMean = false, told?: () => void) {
	const air = new Air();
	air.unpack(AIR0);
	const prev = new Air();
	prev.unpack(AIR0);
	let worker: Worker | null = null;
	let busy = false;
	let owed = 0;
	let since = 0;
	let gust = 0.4;
	let snaps = 0;
	let mean: Float32Array | null = null;
	let meanLost = wantMean;
	if ((live || wantMean) && typeof Worker !== 'undefined') {
		try {
			worker = new Worker(new URL('./env-air.worker.ts', import.meta.url), { type: 'module' });
			worker.onmessage = (e: MessageEvent<{ u: Float32Array; v: Float32Array; w: Float32Array; T: Float32Array; inflow: number; mean: Float32Array | null }>) => {
				busy = false;
				if (e.data.mean) {
					mean = e.data.mean;
					told?.();
				}
				// Held still, the air stays where it started; the worker had only the mean to give.
				if (!live) {
					worker?.terminate();
					worker = null;
					return;
				}
				prev.u = air.u;
				prev.v = air.v;
				prev.w = air.w;
				prev.T = air.T;
				air.u = e.data.u;
				air.v = e.data.v;
				air.w = e.data.w;
				air.T = e.data.T;
				air.inflow = e.data.inflow;
				since = 0;
				snaps++;
			};
			worker.onerror = () => {
				worker?.terminate();
				worker = null;
				busy = false;
				meanLost = wantMean && !mean;
				if (meanLost) told?.();
			};
			busy = true;
			meanLost = false;
			worker.postMessage(wantMean ? { start: AIR0, mean: WARM, dt: STEP, gust: 0.45 } : { start: AIR0 });
		} catch {
			worker?.terminate();
			worker = null;
			busy = false;
			meanLost = wantMean;
		}
	}
	return {
		air,
		prev,
		get snaps() {
			return snaps;
		},
		get mean() {
			return mean;
		},
		get meanLost() {
			return meanLost;
		},
		get blend() {
			return Math.min(1, since / STEP);
		},
		tick(dt: number, clip: number) {
			// The wind is the film's: how far the curtain is blown in, in this frame of the loop.
			const blown = loopAt(M.gust, clip);
			gust += (clamp(blown) - gust) * (1 - Math.exp(-dt / 0.25));
			if (!live || dt <= 0) return;
			since += dt;
			owed += dt;
			if (worker) {
				if (!busy && owed >= STEP) {
					const n = Math.min(3, Math.floor(owed / STEP));
					owed -= n * STEP;
					busy = true;
					worker.postMessage({ dt: STEP, n, gust });
				}
			} else if (owed >= 0.2) {
				// Without a worker, a longer step and no catching up.
				prev.u.set(air.u);
				prev.v.set(air.v);
				prev.w.set(air.w);
				prev.T.set(air.T);
				air.step(0.2, gust);
				owed = 0;
				since = 0;
				snaps++;
			}
		},
		stop() {
			worker?.terminate();
			worker = null;
		}
	};
}
type Kept = ReturnType<typeof keepAir>;

/** At the desk, where the person sits: the air from the ankles to the head, and its speed at the
 *  waist. (env-trial.ts holds what this gives for the starting state.) */
function comfort(air: Air): Desk {
	const x = 1.95;
	const z = 7.7;
	const ta = (air.temp(x, 0.1, z) + air.temp(x, 0.6, z) + air.temp(x, 1.1, z)) / 3;
	const v = air.vel(x, 0.6, z);
	const sp = Math.max(0.05, Math.hypot(v[0], v[1], v[2]));
	return { ta, v: sp, vote: pmv(ta, ta + 0.8, sp, 55) };
}

// ---------------------------------------------------------------- drawing each version

/** Screen-scale stroke width at a depth (thinner farther away). */
const ZREF = 8.5;

type Draw = (dt: number) => void;

const inBox = (b: readonly number[], x: number, y: number, z: number, pad = 0) =>
	x > b[0] - pad && x < b[1] + pad && y > b[2] - pad && y < b[3] + pad && z > b[4] - pad && z < b[5] + pad;

/** a: the slice. It stands upright on the floor, from the middle of the opening obliquely into the
 *  room, in front of the desk, so it runs toward the camera and its arrows grow with nearness; the
 *  arrows draw the air's motion in its plane. */
const SLICE = { x0: 1.2, z0: 6.3, x1: ROOM.R, z1: (GAP.z0 + GAP.z1) / 2 };
function sectionArrows(layer: Layer, keep: Kept, calm: boolean): Draw {
	const ink = layer.ink;
	const L = Math.hypot(SLICE.x1 - SLICE.x0, SLICE.z1 - SLICE.z0);
	const tx = (SLICE.x1 - SLICE.x0) / L;
	const tz = (SLICE.z1 - SLICE.z0) / L;
	const X = (s: number) => SLICE.x0 + tx * s;
	const Zs_ = (s: number) => SLICE.z0 + tz * s;
	// The lattice: a quarter metre along the slice, 0.22 m up it.
	const pts: [number, number][] = [];
	for (let s = 0.12; s <= L - 0.08; s += 0.25)
		for (let y = 0.14; y <= ROOM.H - 0.12; y += 0.22) {
			const x = X(s);
			const z = Zs_(s);
			// Nothing inside the person or the desk.
			if (inBox(PERSON, x, y, z, 0.05) || inBox(DESK, x, y, z, 0.04)) continue;
			pts.push([s, y]);
		}
	const va = [0, 0, 0];
	const vb = [0, 0, 0];
	let k = 1;
	/** The air's velocity in the slice's plane (along it, up), between the last two answers. */
	const inPlane = (s: number, y: number, out: number[]) => {
		const x = X(s);
		const z = Zs_(s);
		keep.prev.vel(x, y, z, va);
		keep.air.vel(x, y, z, vb);
		const u = va[0] + (vb[0] - va[0]) * k;
		const w = va[2] + (vb[2] - va[2]) * k;
		out[0] = u * tx + w * tz;
		out[1] = va[1] + (vb[1] - va[1]) * k;
		return out;
	};
	const tempAt = (s: number, y: number) => {
		const x = X(s);
		const z = Zs_(s);
		const a = keep.prev.temp(x, y, z);
		return a + (keep.air.temp(x, y, z) - a) * k;
	};
	/** Points along the shaft each side of the lattice point. */
	const HALF = 4;
	const NP = HALF * 2 + 1;
	const ss = new Float32Array(NP);
	const sy = new Float32Array(NP);
	const P = new Float32Array(NP * 2);
	const W = new Float32Array(NP);
	const C = new Float32Array(NP * 3);
	const Al = new Float32Array(NP);
	const Zd = new Float32Array(NP);
	const pa = [0, 0, 0];
	const pb = [0, 0, 0];
	const v = [0, 0, 0];
	const c = [0, 0, 0];
	const pw = [0, 0, 0];
	/** How near the arrow through these points comes, on the photograph, to the person, the desk or
	 *  the lamp (0 … 1): an arrow there would sit on them, however near it stands in the room. */
	const touches = () => {
		const m = layer.masks;
		if (!m) return 0;
		let most = 0;
		for (let i = 0; i < NP; i += 2) {
			project(X(ss[i]), sy[i], Zs_(ss[i]), pw);
			most = Math.max(most, m.nearAt(pw[0], pw[1]));
		}
		return most;
	};
	/** Walk along the air from (s, y) a distance `d` (negative: against it), in `HALF` steps. */
	const walk = (s: number, y: number, d: number, from: number, dir: number) => {
		const ds = d / HALF;
		for (let i = 1; i <= HALF; i++) {
			inPlane(s, y, v);
			const m = Math.hypot(v[0], v[1]);
			if (m < 1e-5) break;
			s += (v[0] / m) * ds;
			y += (v[1] / m) * ds;
			ss[from + dir * i] = s;
			sy[from + dir * i] = y;
		}
	};
	/** Where the slice stands: its foot along the floor, as a hairline. */
	const EDGE = 24;
	const Pe = new Float32Array(EDGE * 2);
	const We = new Float32Array(EDGE);
	const Ce = new Float32Array(EDGE * 3);
	const Ae = new Float32Array(EDGE);
	const Ze = new Float32Array(EDGE);
	const edge = (at: (f: number, out: number[]) => void, alpha: number) => {
		const u = ink.unit;
		heat(23.4, c);
		for (let i = 0; i < EDGE; i++) {
			const f = i / (EDGE - 1);
			at(f, pb);
			ink.at(pb[0], pb[1], pb[2], pa);
			Pe[i * 2] = pa[0];
			Pe[i * 2 + 1] = pa[1];
			We[i] = 1.3 * u * (ZREF / pa[2]);
			Ce.set(c, i * 3);
			Ae[i] = alpha;
			Ze[i] = pb[2];
		}
		ink.line(Pe, EDGE, We, Ce, Ae, Ze);
	};
	const foot = (f: number, o: number[]) => {
		o[0] = X(f * L);
		o[1] = 0.004;
		o[2] = Zs_(f * L);
	};
	return () => {
		k = calm ? 1 : keep.blend;
		ink.clear();
		const u = ink.unit;
		edge(foot, 0.28);
		for (const [s, y] of pts) {
			inPlane(s, y, v);
			const sp = Math.hypot(v[0], v[1]);
			heat(tempAt(s, y), c);
			const x = X(s);
			const z = Zs_(s);
			ink.at(x, y, z, pa);
			const depth = ZREF / pa[2];
			// Farther along the slice, a little fainter.
			const far = 1 - 0.3 * clamp((s - 0.4) / (L - 0.4));
			// Opacity follows the speed (0.2 m/s and more: full), so a slow drift stays quiet.
			const strong = clamp(sp / 0.2);
			if (sp < 0.015) {
				// Still air leaves a point: a stroke as long as it is wide (none on the person or the desk).
				project(x, y, z, pw);
				if ((layer.masks?.nearAt(pw[0], pw[1]) ?? 0) > 0.05) continue;
				const r = 1.0 * u * depth;
				P[0] = pa[0] - r;
				P[1] = pa[1];
				P[2] = pa[0] + r;
				P[3] = pa[1];
				W[0] = W[1] = 2.0 * u * depth;
				C.set(c, 0);
				C.set(c, 3);
				Al[0] = Al[1] = 0.3 * far;
				Zd[0] = Zd[1] = z;
				ink.line(P, 2, W, C, Al, Zd);
				continue;
			}
			// The shaft follows the air through the point, as long as the air goes in about 0.75 s (at
			// most 0.21 m, so neighbours do not touch); it bends where the air bends.
			const len = Math.min(0.21, 0.035 + 0.75 * sp);
			ss.fill(s);
			sy.fill(y);
			walk(s, y, -len * 0.5, HALF, -1);
			walk(s, y, len * 0.5, HALF, 1);
			// Near the person, the desk or the lamp on the photograph it gives way, softly (an arrow
			// that the air bends toward them fades rather than blinks).
			const off = 1 - clamp(touches() / 0.25);
			if (off <= 0) continue;
			const wpx = (1.9 + 1.4 * strong) * u * depth;
			const alpha = (0.14 + 0.78 * strong) * far * off;
			for (let i = 0; i < NP; i++) {
				const xi = X(ss[i]);
				const zi = Zs_(ss[i]);
				ink.at(xi, sy[i], zi, pb);
				P[i * 2] = pb[0];
				P[i * 2 + 1] = pb[1];
				const f = i / (NP - 1);
				W[i] = wpx * (0.5 + 0.5 * f);
				C.set(c, i * 3);
				Al[i] = alpha * (0.3 + 0.7 * f);
				Zd[i] = zi;
			}
			ink.line(P, NP, W, C, Al, Zd);
			// The head: two short strokes back from the tip, along the shaft's last direction.
			const es = ss[NP - 1];
			const ey = sy[NP - 1];
			let ds = es - ss[NP - 2];
			let dy = ey - sy[NP - 2];
			const dm = Math.hypot(ds, dy) || 1;
			ds /= dm;
			dy /= dm;
			const hl = 0.03 + 0.24 * len;
			const hw = hl * 0.5;
			const bs = es - ds * hl;
			const by = ey - dy * hl;
			ink.at(X(es), ey, Zs_(es), pb);
			ink.at(X(bs - dy * hw), by + ds * hw, Zs_(bs - dy * hw), pa);
			P[0] = pa[0];
			P[1] = pa[1];
			P[2] = pb[0];
			P[3] = pb[1];
			ink.at(X(bs + dy * hw), by - ds * hw, Zs_(bs + dy * hw), pa);
			P[4] = pa[0];
			P[5] = pa[1];
			W[0] = W[1] = W[2] = wpx;
			Al[0] = Al[1] = Al[2] = alpha;
			Zd[0] = Zd[1] = Zd[2] = Zs_(es);
			ink.line(P, 3, W, C, Al, Zd);
		}
	};
}

/** b: streamlines that grow along the air and fade. */
function streamlines(layer: Layer, keep: Kept, calm: boolean): Draw {
	const ink = layer.ink;
	const rand = rng(53);
	const LIVE = 58;
	const PTS = 150;
	const H = 0.08; // seconds of air travel between points
	/** Points of the line drawn per second: the line runs ahead 2.4 times as fast as the air does. */
	const RATE = 2.4 / H;
	/** Lines end before they come near the camera (and the page's words at the foot of the screen). */
	const NEAR = 6.3;
	/** A new line starts no nearer than this to a line already drawn (m), so they do not fray into a bundle. */
	const APART = 0.17;
	type Line = { xyz: Float32Array; T: Float32Array; n: number; age: number; life: number; hold: number };
	const lines: Line[] = [];
	const vel = [0, 0, 0];
	const vel2 = [0, 0, 0];
	const solid = (x: number, y: number, z: number) => inBox(PERSON, x, y, z) || inBox(DESK, x, y, z);
	const seed = (): [number, number, number] => {
		const r = rand();
		// Where the air is going somewhere: in at the opening, over the floor, up over the person and
		// the lamp, and along the ceiling.
		if (r < 0.42) return [ROOM.R - 0.12, 0.08 + 0.95 * rand(), GAP.z0 + 0.08 + (GAP.z1 - GAP.z0 - 0.16) * rand()];
		// (over the person, a little above the head, where the rising column has formed)
		if (r < 0.54) return [PERSON[0] + 0.05 + (PERSON[1] - PERSON[0] - 0.1) * rand(), PERSON[3] + 0.22 + 0.12 * rand(), PERSON[4] + 0.1 + (PERSON[5] - PERSON[4] - 0.2) * rand()];
		if (r < 0.6) return [LAMP[0] + 0.2 * (rand() - 0.5), LAMP[1] + 0.12 + 0.1 * rand(), LAMP[2] + 0.2 * (rand() - 0.5)];
		if (r < 0.9) return [0.3 + 4.0 * rand(), 0.05 + 0.25 * rand(), NEAR + 0.3 + (ROOM.D - NEAR - 0.5) * rand()];
		// (the warm layer under the ceiling, drifting back to the head of the door)
		return [2.4 + 2.0 * rand(), 1.8 + 0.5 * rand(), 7.6 + 1.6 * rand()];
	};
	const crowded = (x: number, y: number, z: number) => {
		for (const l of lines)
			for (let i = 0; i < l.n; i += 3) {
				const dx = l.xyz[i * 3] - x;
				const dy = l.xyz[i * 3 + 1] - y;
				const dz = l.xyz[i * 3 + 2] - z;
				if (dx * dx + dy * dy + dz * dz < APART * APART) return true;
			}
		return false;
	};
	const trace = (air: Air): Line | null => {
		let [x, y, z] = seed();
		if (crowded(x, y, z)) return null;
		const xyz = new Float32Array(PTS * 3);
		const T = new Float32Array(PTS);
		let n = 0;
		let len = 0;
		let turned = 0;
		let hx = 0;
		let hy = 0;
		let hz = 0;
		for (; n < PTS; n++) {
			xyz[n * 3] = x;
			xyz[n * 3 + 1] = y;
			xyz[n * 3 + 2] = z;
			T[n] = air.temp(x, y, z);
			air.vel(x, y, z, vel);
			const mx = x + 0.5 * H * vel[0];
			const my = y + 0.5 * H * vel[1];
			const mz = z + 0.5 * H * vel[2];
			air.vel(mx, my, mz, vel2);
			const sx = H * vel2[0];
			const sy = H * vel2[1];
			const sz = H * vel2[2];
			const s = Math.hypot(sx, sy, sz);
			if (s < 0.0015) break;
			// A line ends once it has turned about a right angle: one sweep each, not a tangle.
			if (n > 0) turned += Math.acos(clamp((hx * sx + hy * sy + hz * sz) / s, -1, 1));
			hx = sx / s;
			hy = sy / s;
			hz = sz / s;
			if (turned > 1.7) break;
			x += sx;
			y += sy;
			z += sz;
			len += s;
			if (len > 3.6 || x < G.x0 || x > ROOM.R || y < 0.01 || y > ROOM.H - 0.01 || z < NEAR || z > ROOM.D || solid(x, y, z)) {
				n++;
				break;
			}
		}
		if (n < 8 || len < 0.45) return null;
		// The model's cells are a hand wide: smooth the corners its grid leaves in the line.
		for (let pass = 0; pass < 3; pass++)
			for (let c3 = 0; c3 < 3; c3++) {
				let prev = xyz[c3];
				for (let i = 1; i < n - 1; i++) {
					const cur = xyz[i * 3 + c3];
					xyz[i * 3 + c3] = 0.25 * prev + 0.5 * cur + 0.25 * xyz[i * 3 + 3 + c3];
					prev = cur;
				}
			}
		return { xyz, T, n, age: 0, life: n / RATE + 0.7 + 1.1, hold: 0.7 };
	};
	const add = (age: number) => {
		for (let tries = 0; tries < 8; tries++) {
			const l = trace(keep.air);
			if (l) {
				l.age = Math.min(age, l.life - 0.05);
				lines.push(l);
				return;
			}
		}
	};
	// The lines that are already on their way when the frame is first seen (with motion reduced, all
	// of them drawn whole).
	for (let i = 0; i < LIVE; i++) add(calm ? 1e3 : rand() * 5);
	if (calm) for (const l of lines) l.age = l.n / RATE;
	const P = new Float32Array(PTS * 2);
	const W = new Float32Array(PTS);
	const C = new Float32Array(PTS * 3);
	const Al = new Float32Array(PTS);
	const Zs = new Float32Array(PTS);
	const pa = [0, 0, 0];
	const c = [0, 0, 0];
	let wait = 0;
	return (dt: number) => {
		for (const l of lines) l.age += dt;
		for (let i = lines.length - 1; i >= 0; i--) if (lines[i].age >= lines[i].life) lines.splice(i, 1);
		// Lines that could not find room are tried again a little later, not every frame.
		wait -= dt;
		if (lines.length < LIVE && wait <= 0) {
			const had = lines.length;
			while (lines.length < LIVE) {
				const before = lines.length;
				add(0);
				if (lines.length === before) break;
			}
			if (lines.length === had || lines.length < LIVE) wait = 0.2;
		}
		ink.clear();
		const u = ink.unit;
		for (const l of lines) {
			const grown = l.n / RATE;
			const head = Math.min(l.n - 1, l.age * RATE);
			const fadeIn = clamp(l.age / 0.35);
			const fadeOut = 1 - clamp((l.age - grown - l.hold) / (l.life - grown - l.hold));
			const env = fadeIn * fadeOut * fadeOut;
			if (env <= 0.002) continue;
			const m = Math.floor(head) + 1;
			const k = Math.min(PTS, m + 1);
			for (let i = 0; i < k; i++) {
				// The last point is where the line has got to, between two of its points.
				const j = Math.min(i, l.n - 1);
				let x = l.xyz[j * 3];
				let y = l.xyz[j * 3 + 1];
				let z = l.xyz[j * 3 + 2];
				let t = l.T[j];
				if (i === k - 1 && i > 0 && head < l.n - 1) {
					const f = head - Math.floor(head);
					const j0 = Math.floor(head);
					x = l.xyz[j0 * 3] + (l.xyz[j0 * 3 + 3] - l.xyz[j0 * 3]) * f;
					y = l.xyz[j0 * 3 + 1] + (l.xyz[j0 * 3 + 4] - l.xyz[j0 * 3 + 1]) * f;
					z = l.xyz[j0 * 3 + 2] + (l.xyz[j0 * 3 + 5] - l.xyz[j0 * 3 + 2]) * f;
					t = l.T[j0] + (l.T[j0 + 1] - l.T[j0]) * f;
				}
				ink.at(x, y, z, pa);
				P[i * 2] = pa[0];
				P[i * 2 + 1] = pa[1];
				// One even width along the line; it is fuller only toward the end that is growing.
				const s = k > 1 ? i / (k - 1) : 1;
				W[i] = (2.1 + 0.5 * s) * u * (ZREF / pa[2]);
				heat(t, c);
				C[i * 3] = c[0];
				C[i * 3 + 1] = c[1];
				C[i * 3 + 2] = c[2];
				Al[i] = env * (0.3 + 0.55 * s);
				Zs[i] = z;
			}
			ink.line(P, k, W, C, Al, Zs);
		}
	};
}

/** c: a few arrows lying on the floor (and the bands, in the shader). */
function floorArrows(layer: Layer, keep: Kept, calm: boolean): Draw {
	const ink = layer.ink;
	const pts: [number, number][] = [];
	for (let z = 6.1; z <= 9.25; z += 0.62) for (let x = 0.35; x <= 4.3; x += 0.62) pts.push([x, z]);
	const A = new Float32Array(pts.length * 3);
	const B = new Float32Array(pts.length * 3);
	let seen = -1;
	const vel = [0, 0, 0];
	const Y = 0.07;
	const sample = (air: Air, out: Float32Array) => {
		pts.forEach(([x, z], i) => {
			air.vel(x, Y, z, vel);
			out[i * 3] = vel[0];
			out[i * 3 + 1] = vel[2];
			out[i * 3 + 2] = air.temp(x, Y, z);
		});
	};
	const pa = [0, 0, 0];
	const pb = [0, 0, 0];
	const P = new Float32Array(6);
	const w = new Float32Array(3);
	const col = new Float32Array(9);
	const al = new Float32Array(3);
	const zs = new Float32Array(3);
	const c = [0, 0, 0];
	return () => {
		if (keep.snaps !== seen) {
			seen = keep.snaps;
			sample(keep.prev, A);
			sample(keep.air, B);
		}
		const k = calm ? 1 : keep.blend;
		ink.clear();
		const u = ink.unit;
		pts.forEach(([x, z], i) => {
			const vx = A[i * 3] + (B[i * 3] - A[i * 3]) * k;
			const vz = A[i * 3 + 1] + (B[i * 3 + 1] - A[i * 3 + 1]) * k;
			const sp = Math.hypot(vx, vz);
			if (sp < 0.03) return;
			// As far as the air goes in about a second, at most half a metre.
			const len = 0.5 * (1 - Math.exp(-sp / 0.35));
			const dx = vx / sp;
			const dz = vz / sp;
			// Near white, so the arrows read over the bands; a little of the air's colour.
			heat(A[i * 3 + 2] + (B[i * 3 + 2] - A[i * 3 + 2]) * k, c);
			c[0] = 0.55 * c[0] + 0.45;
			c[1] = 0.55 * c[1] + 0.45;
			c[2] = 0.55 * c[2] + 0.45;
			const ax = x - dx * len * 0.5;
			const az = z - dz * len * 0.5;
			const hx = x + dx * len * 0.5;
			const hz = z + dz * len * 0.5;
			ink.at(ax, 0.004, az, pa);
			ink.at(hx, 0.004, hz, pb);
			const wpx = 2.8 * u * (ZREF / pb[2]);
			P[0] = pa[0];
			P[1] = pa[1];
			P[2] = pb[0];
			P[3] = pb[1];
			w[0] = wpx * 0.7;
			w[1] = wpx;
			for (let j = 0; j < 3; j++) col.set(c, j * 3);
			al[0] = 0.3;
			al[1] = al[2] = 0.72;
			zs[0] = az;
			zs[1] = zs[2] = hz;
			ink.line(P, 2, w, col, al, zs);
			const hl = Math.min(0.14, 0.05 + len * 0.25);
			const hw = hl * 0.55;
			const bx = hx - dx * hl;
			const bz = hz - dz * hl;
			ink.at(bx - dz * hw, 0.004, bz + dx * hw, pa);
			P[0] = pa[0];
			P[1] = pa[1];
			P[2] = pb[0];
			P[3] = pb[1];
			ink.at(bx + dz * hw, 0.004, bz - dx * hw, pa);
			P[4] = pa[0];
			P[5] = pa[1];
			w[0] = w[1] = w[2] = wpx;
			al[0] = al[1] = al[2] = 0.72;
			zs[0] = zs[1] = zs[2] = hz;
			ink.line(P, 3, w, col, al, zs);
		});
	};
}

/** c: the air's temperature against the floor and the back wall, as two small textures of degrees
 *  (and the pair before, so the shader can pass from one answer of the model to the next). The
 *  shader takes them (`uOn`) once the first pair is in. */
function surfaces(gl: WebGL2RenderingContext, prog: WebGLProgram) {
	// About five texels to a model cell each way, so the shader's B-spline has room to run smooth.
	const FW = 112;
	const FH = 120;
	const WW = 112;
	const WH = 56;
	const tex: WebGLTexture[] = [];
	const names = ['uFloor0', 'uFloor1', 'uWall0', 'uWall1'];
	const keepActive = gl.getParameter(gl.ACTIVE_TEXTURE);
	names.forEach((name, i) => {
		const t = gl.createTexture()!;
		tex.push(t);
		gl.activeTexture(gl.TEXTURE0 + UNIT_FREE + i);
		gl.bindTexture(gl.TEXTURE_2D, t);
		const [w, h] = i < 2 ? [FW, FH] : [WW, WH];
		// Half floats, holding the distance from C_ZERO: the bands' edges are found to a few
		// thousandths of a degree, not to eight bits.
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, w, h, 0, gl.RED, gl.FLOAT, new Float32Array(w * h));
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
		gl.uniform1i(gl.getUniformLocation(prog, name), UNIT_FREE + i);
	});
	gl.activeTexture(keepActive);
	const fl = new Float32Array(FW * FH);
	const wl = new Float32Array(WW * WH);
	const tmp = new Float32Array(Math.max(FW * FH, WW * WH));
	/** The model's cells are a hand wide and its values run straight between their centres, turning
	 *  at each: a Gaussian about half a cell wide takes those corners out of the bands' lines. */
	const R = 8;
	const SIGMA = 2.8;
	const kern = new Float32Array(2 * R + 1);
	{
		let sum = 0;
		for (let i = -R; i <= R; i++) sum += kern[i + R] = Math.exp(-(i * i) / (2 * SIGMA * SIGMA));
		for (let i = 0; i < kern.length; i++) kern[i] /= sum;
	}
	const soften = (t: Float32Array, w: number, h: number) => {
		for (let j = 0; j < h; j++)
			for (let i = 0; i < w; i++) {
				let v = 0;
				for (let d = -R; d <= R; d++) v += kern[d + R] * t[Math.min(w - 1, Math.max(0, i + d)) + w * j];
				tmp[i + w * j] = v;
			}
		for (let j = 0; j < h; j++)
			for (let i = 0; i < w; i++) {
				let v = 0;
				for (let d = -R; d <= R; d++) v += kern[d + R] * tmp[i + w * Math.min(h - 1, Math.max(0, j + d))];
				t[i + w * j] = v;
			}
	};
	const bake = (air: Air) => {
		for (let j = 0; j < FH; j++)
			for (let i = 0; i < FW; i++) {
				const x = G.x0 + ((ROOM.R - G.x0) * (i + 0.5)) / FW;
				const z = G.z0 + ((ROOM.D - G.z0) * (j + 0.5)) / FH;
				fl[i + FW * j] = air.temp(x, 0.07, z) - C_ZERO;
			}
		for (let j = 0; j < WH; j++)
			for (let i = 0; i < WW; i++) {
				const x = G.x0 + ((ROOM.R - G.x0) * (i + 0.5)) / WW;
				const y = (ROOM.H * (j + 0.5)) / WH;
				wl[i + WW * j] = air.temp(x, y, ROOM.D - 0.12) - C_ZERO;
			}
		soften(fl, FW, FH);
		soften(wl, WW, WH);
	};
	let seen = -1;
	let flip = 0;
	const mixAt = gl.getUniformLocation(prog, 'uMix');
	const onAt = gl.getUniformLocation(prog, 'uOn');
	const upload = (slot: number, data: Float32Array, w: number, h: number) => {
		const a = gl.getParameter(gl.ACTIVE_TEXTURE);
		gl.activeTexture(gl.TEXTURE0 + UNIT_FREE + slot);
		gl.bindTexture(gl.TEXTURE_2D, tex[slot]);
		gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, w, h, gl.RED, gl.FLOAT, data);
		gl.activeTexture(a);
	};
	return {
		frame(keep: Kept) {
			if (keep.snaps !== seen) {
				const first = seen < 0;
				seen = keep.snaps;
				// The newer pair goes where the older was; the shader is told which is which.
				if (first) {
					bake(keep.prev);
					upload(0, fl, FW, FH);
					upload(2, wl, WW, WH);
				}
				bake(keep.air);
				flip = first ? 1 : 1 - flip;
				upload(flip, fl, FW, FH);
				upload(2 + flip, wl, WW, WH);
				if (first) gl.uniform1f(onAt, 1);
			}
			const b = keep.blend;
			gl.uniform1f(mixAt, flip ? b : 1 - b);
		},
		dispose() {
			for (const t of tex) gl.deleteTexture(t);
		}
	};
}

// ---------------------------------------------------------------- the run

/**
 * The run that draws a version on the frame's context (its program in use). What can fail comes
 * first: the layer's shader, then the textures; the air (and its worker) is started only when both
 * stand. Anything made before a failure is given up before the failure is passed on.
 */
export function start(
	kind: Kind,
	gl: WebGL2RenderingContext,
	prog: WebGLProgram,
	o: { calm: boolean; desk: DeskPanel; again: () => void; upright: readonly number[] | null }
): Run {
	if (kind === 'd') return flowRun(gl, prog, o);
	let layer: Layer | null = null;
	let field: ReturnType<typeof surfaces> | null = null;
	let keep: Kept | null = null;
	try {
		layer = new Layer(gl, prog, o.upright, o.again);
		field = kind === 'c' ? surfaces(gl, prog) : null;
		keep = keepAir(!o.calm);
	} catch (e) {
		field?.dispose();
		layer?.dispose();
		throw e;
	}
	const air = keep;
	const lay = layer;
	const draw = kind === 'a' ? sectionArrows(lay, air, o.calm) : kind === 'b' ? streamlines(lay, air, o.calm) : floorArrows(lay, air, o.calm);
	o.desk.update(comfort(air.air), 0);
	return {
		frame(_t, dt, clip) {
			air.tick(dt, clip);
			o.desk.update(comfort(air.air), dt);
			lay.fit();
			draw(dt);
			lay.draw(prog);
			field?.frame(air);
		},
		reading(lang) {
			return o.desk.reading(lang);
		},
		dispose() {
			air.stop();
			lay.dispose();
			field?.dispose();
		}
	};
}

/** d's run: the traces (their shader first, as what can fail), then the air. */
function flowRun(gl: WebGL2RenderingContext, prog: WebGLProgram, o: { calm: boolean; desk: DeskPanel; again: () => void; upright: readonly number[] | null }): Run {
	const flow = new Flow(gl, prog, o.upright, o.calm, o.again);
	let air: Kept;
	try {
		air = keepAir(!o.calm, true, o.again);
	} catch (e) {
		flow.dispose();
		throw e;
	}
	o.desk.update(comfort(air.air), 0);
	return {
		frame(_t, dt, clip) {
			air.tick(dt, clip);
			o.desk.update(comfort(air.air), dt);
			flow.frame(dt, air);
		},
		reading(lang) {
			return o.desk.reading(lang);
		},
		dispose() {
			air.stop();
			flow.dispose();
		}
	};
}
