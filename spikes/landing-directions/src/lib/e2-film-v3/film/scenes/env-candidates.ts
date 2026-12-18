// Three ways to draw the room's air (?env=a|b|c). One computed room (env-room.ts) under all three:
// the air that comes in at the bottom of the open balcony door, falls and runs over the floor, the
// warm air that rises over the person and the lamp and returns under the ceiling.
//   a: a section through the room, from the opening past the desk, as a lattice of arrows that turn
//      and lengthen with the air and take its temperature's colour.
//   b: streamlines through the room that grow along the air and fade, coloured along their length.
//   c: the floor and the back wall coloured by the air's temperature against them, in bands, with a
//      few arrows lying on the floor.
import { HEAD } from '../glsl.js';
import { meta } from '../meta.js';
import { pmv } from '../physics.js';
import { clamp, loopAt, noGL, ring, rng, type Run, type Scene } from '../types.js';
import { AIR0 } from './env-air-state.js';
import { HEAT_GLSL, Layer, UNIT_FREE, heat, stillNow, uprightNow } from './env-draw.js';
import { Air, CAM_GLSL, DESK, G, GAP, LAMP, PERSON, ROOM } from './env-room.js';

export type Kind = 'a' | 'b' | 'c';
const M = meta.environment;

/** The candidate the address asks for, if any. */
export const asked = (): Kind | null => {
	if (typeof location === 'undefined') return null;
	const v = new URLSearchParams(location.search).get('env');
	return v === 'a' || v === 'b' || v === 'c' ? v : null;
};

// ---------------------------------------------------------------- the air, kept running

/** How often the air is advanced (s of film). */
const STEP = 0.1;

/** The room's air for a run: a worker computes it when there is one; otherwise this thread does,
 *  less often. `blend` is how far the page is from the last answer toward the next (0..1). */
function keepAir(live: boolean) {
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
	if (live && typeof Worker !== 'undefined') {
		try {
			worker = new Worker(new URL('./env-air.worker.ts', import.meta.url), { type: 'module' });
			worker.onmessage = (e: MessageEvent<{ u: Float32Array; v: Float32Array; w: Float32Array; T: Float32Array; inflow: number }>) => {
				busy = false;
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
			};
			busy = true;
			worker.postMessage({ start: AIR0 });
		} catch {
			worker = null;
		}
	}
	return {
		air,
		prev,
		get gust() {
			return gust;
		},
		get snaps() {
			return snaps;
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

// ---------------------------------------------------------------- the panel

function comfort(air: Air) {
	// At the desk, where the person sits: the air from the ankles to the head, and its speed at the waist.
	const x = 1.95;
	const z = 7.7;
	const ta = (air.temp(x, 0.1, z) + air.temp(x, 0.6, z) + air.temp(x, 1.1, z)) / 3;
	const v = air.vel(x, 0.6, z);
	const sp = Math.max(0.05, Math.hypot(v[0], v[1], v[2]));
	return { ta, v: sp, vote: pmv(ta, ta + 0.8, sp, 55) };
}
function panel() {
	const trail = ring(40, 0.5);
	let acc = 0;
	let started = false;
	let now = { ta: 23, v: 0.1, vote: 0 };
	return {
		update(air: Air, dt: number) {
			now = comfort(air);
			const at = clamp((now.vote + 1.2) / 1.8);
			// The trace starts level at the first reading, then moves on four times a second.
			if (!started) {
				trail.values.fill(at);
				started = true;
			}
			acc += dt;
			if (acc >= 0.25) {
				acc = 0;
				trail.push(at);
			}
		},
		reading(lang: 'en' | 'ko') {
			const sign = now.vote < 0 ? '−' : '+';
			return {
				title: lang === 'ko' ? '책상 자리의 온열 쾌적 (PMV)' : 'Thermal comfort at the desk (PMV)',
				rows: (lang === 'ko'
					? [
							['PMV', `${sign}${Math.abs(now.vote).toFixed(2)}`],
							['책상 자리의 공기', `${now.ta.toFixed(1)} °C · ${now.v.toFixed(2)} m/s`]
						]
					: [
							['PMV', `${sign}${Math.abs(now.vote).toFixed(2)}`],
							['Air at the desk', `${now.ta.toFixed(1)} °C · ${now.v.toFixed(2)} m/s`]
						]) as [string, string][],
				chart: { kind: 'band' as const, lo: 0.7 / 1.8, hi: 1.7 / 1.8, trail: trail.values.slice() }
			};
		}
	};
}

// ---------------------------------------------------------------- shaders

/** Nothing drawn under the page's header: the drawing gives way over the top of the screen. */
const CLEAR = `float clear() { return smoothstep(0.075, 0.17, 1.0 - gl_FragCoord.y / uRes.y); }`;

/** The layer of strokes laid over the plate, arriving from the opening across the room. */
const LAYERED = `${HEAD}
uniform sampler2D uMore;
uniform sampler2D uLayer;
float haloGate(vec2 q) { return 1.0; }
// The air comes in at the open door on the right: the drawing arrives from there across the room.
float arrive(vec2 p) { return come(clamp((0.86 - wide(p).x) * 1.25, 0.0, 1.0)); }
${CLEAR}
void main() {
	vec2 p = photo();
	vec3 d = texture(uData, p).rgb;
	vec3 c = plate(p, d.b);
	vec4 L = texture(uLayer, vec2(p.x, 1.0 - p.y)) * arrive(p) * clear();
	c = c * (1.0 - L.a) + L.rgb;
	o = vec4(finish(grain(under(c, p), L.a), p), 1.0);
}`;

/** c: the temperature of the air against the floor and the back wall, in bands half a degree wide,
 *  and the layer's arrows on top. */
const SURFACES = `${HEAD}
uniform sampler2D uMore;
uniform sampler2D uLayer;
uniform sampler2D uFloor0;
uniform sampler2D uFloor1;
uniform sampler2D uWall0;
uniform sampler2D uWall1;
uniform float uMix;
${CAM_GLSL}
${HEAT_GLSL}
const float X0 = ${G.x0.toFixed(4)};
const float Z0 = ${G.z0.toFixed(4)};
const float RH = ${ROOM.H.toFixed(4)};
float haloGate(vec2 q) { return 1.0; }
${CLEAR}
float tOf(float v) { return 15.0 + 12.0 * v; }
void main() {
	vec2 p = photo();
	vec3 d = texture(uData, p).rgb;
	vec3 c = plate(p, d.b);
	vec3 m = texture(uMore, p).rgb;
	vec3 r = roomRay(wide(p));
	float t = -1.0;
	float T = 0.0;
	vec3 at = vec3(0.0);
	// The floor, then the back wall: whichever the ray meets first inside the room.
	if (r.y < -1e-4) {
		float tf = -CAM_O.y / r.y;
		vec3 q = CAM_O + r * tf;
		if (q.z > Z0 && q.z < ROOM_D && q.x > X0 && q.x < ROOM_R) {
			vec2 uv = vec2((q.x - X0) / (ROOM_R - X0), (q.z - Z0) / (ROOM_D - Z0));
			T = tOf(mix(texture(uFloor0, uv).r, texture(uFloor1, uv).r, uMix));
			t = tf;
			at = q;
		}
	}
	if (t < 0.0 && r.z > 1e-4) {
		float tw = (ROOM_D - CAM_O.z) / r.z;
		vec3 q = CAM_O + r * tw;
		if (q.y > 0.0 && q.y < RH && q.x > X0 && q.x < ROOM_R) {
			vec2 uv = vec2((q.x - X0) / (ROOM_R - X0), q.y / RH);
			T = tOf(mix(texture(uWall0, uv).r, texture(uWall1, uv).r, uMix));
			t = tw;
			at = q;
		}
	}
	float amt = 0.0;
	if (t > 0.0) {
		// Bands half a degree wide, each the colour of its middle; a thin line where two meet.
		float b = T / 0.5;
		float band = (floor(b) + 0.5) * 0.5;
		float f = fract(b);
		float w = fwidth(b);
		float line = 1.0 - smoothstep(0.0, w * 1.6, min(f, 1.0 - f));
		// How far the air is from the room's own temperature sets how much colour it takes.
		float dev = clamp(abs(band - 23.4) / 4.0, 0.0, 1.0);
		// It arrives from the opening's foot outward, and hides behind the person, the desk and (half)
		// the curtain.
		float reach = length(at.xz - vec2(ROOM_R, ${((GAP.z0 + GAP.z1) / 2).toFixed(3)}));
		float a = come(clamp(reach / 6.5, 0.0, 1.0)) * (1.0 - m.b) * clear();
		vec3 lab = toLab(c);
		vec3 hc = heatOf(band);
		vec3 hl = toLab(hc);
		// The surface keeps its own light and texture; its colour moves to the band's.
		vec3 tinted = toSrgb(labToLin(vec3(mix(lab.x, max(lab.x, hl.x * 0.62), 0.55 * dev + 0.1), hl.yz * (0.35 + 0.9 * dev))));
		amt = a * (0.06 + 0.34 * dev);
		c = mix(c, tinted, amt);
		c = mix(c, hc, a * line * (0.3 + 0.45 * dev));
	}
	vec4 L = texture(uLayer, vec2(p.x, 1.0 - p.y)) * come(clamp((0.86 - wide(p).x) * 1.25, 0.0, 1.0)) * clear();
	c = c * (1.0 - L.a) + L.rgb;
	o = vec4(finish(grain(under(c, p), max(amt, L.a)), p), 1.0);
}`;

// ---------------------------------------------------------------- drawing each candidate

/** Screen-scale stroke width at a depth (thinner farther away). */
const ZREF = 8.5;

type Draw = (dt: number) => void;

/** a: the section. */
function sectionArrows(layer: Layer, keep: ReturnType<typeof keepAir>, calm: boolean): Draw {
	const ink = layer.ink;
	const Z = 8.3;
	const cols: number[] = [];
	const rows: number[] = [];
	for (let x = 0.95; x <= ROOM.R - 0.12; x += 0.26) cols.push(x);
	for (let y = 0.14; y <= ROOM.H - 0.12; y += 0.22) rows.push(y);
	const va = [0, 0, 0];
	const vb = [0, 0, 0];
	let k = 1;
	/** The air's velocity in the section's plane, between the last two answers of the model. */
	const inPlane = (x: number, y: number, out: number[]) => {
		keep.prev.vel(x, y, Z, va);
		keep.air.vel(x, y, Z, vb);
		out[0] = va[0] + (vb[0] - va[0]) * k;
		out[1] = va[1] + (vb[1] - va[1]) * k;
		return out;
	};
	const tempAt = (x: number, y: number) => {
		const a = keep.prev.temp(x, y, Z);
		return a + (keep.air.temp(x, y, Z) - a) * k;
	};
	/** Points along the shaft each side of the lattice point. */
	const HALF = 4;
	const NP = HALF * 2 + 1;
	const sx = new Float32Array(NP);
	const sy = new Float32Array(NP);
	const P = new Float32Array(NP * 2);
	const W = new Float32Array(NP);
	const C = new Float32Array(NP * 3);
	const Al = new Float32Array(NP);
	const Zs = new Float32Array(NP).fill(Z);
	const pa = [0, 0, 0];
	const pb = [0, 0, 0];
	const v = [0, 0, 0];
	const c = [0, 0, 0];
	const inside = (x: number, y: number) =>
		(x > PERSON[0] - 0.04 && x < PERSON[1] + 0.04 && y > PERSON[2] && y < PERSON[3] + 0.08) || (x > DESK[0] && x < DESK[1] && y > DESK[2] - 0.05 && y < DESK[3] + 0.05);
	/** Walk along the air from (x, y) a distance `d` (negative: against it), in `HALF` steps. */
	const walk = (x: number, y: number, d: number, from: number, dir: number) => {
		const ds = d / HALF;
		for (let i = 1; i <= HALF; i++) {
			inPlane(x, y, v);
			const m = Math.hypot(v[0], v[1]);
			if (m < 1e-5) break;
			x += (v[0] / m) * ds;
			y += (v[1] / m) * ds;
			sx[from + dir * i] = x;
			sy[from + dir * i] = y;
		}
	};
	return () => {
		k = calm ? 1 : keep.blend;
		ink.clear();
		const u = ink.unit;
		// Where the section stands: a hairline along the floor.
		{
			const m = 24;
			const Pf = new Float32Array(m * 2);
			const Wf = new Float32Array(m).fill(1.6 * u);
			const Cf = new Float32Array(m * 3);
			const Af = new Float32Array(m).fill(0.3);
			const Zf = new Float32Array(m).fill(Z);
			heat(23.4, c);
			for (let i = 0; i < m; i++) {
				ink.at(0.3 + ((ROOM.R - 0.3) * i) / (m - 1), 0.004, Z, pa);
				Pf[i * 2] = pa[0];
				Pf[i * 2 + 1] = pa[1];
				Cf.set(c, i * 3);
			}
			ink.line(Pf, m, Wf, Cf, Af, Zf);
		}
		for (const y of rows)
			for (const x of cols) {
				if (inside(x, y)) continue;
				inPlane(x, y, v);
				const sp = Math.hypot(v[0], v[1]);
				heat(tempAt(x, y), c);
				ink.at(x, y, Z, pa);
				const depth = ZREF / pa[2];
				// How strongly the air moves here, 0 … 1 (a breath of 0.14 m/s is already most of the way).
				const s = 1 - Math.exp(-sp / 0.14);
				if (sp < 0.02) {
					// Still air leaves a point: a stroke as long as it is wide.
					const r = 1.4 * u * depth;
					P[0] = pa[0] - r;
					P[1] = pa[1];
					P[2] = pa[0] + r;
					P[3] = pa[1];
					W[0] = W[1] = 2.8 * u * depth;
					C.set(c, 0);
					C.set(c, 3);
					Al[0] = Al[1] = 0.5;
					ink.line(P, 2, W, C, Al, Zs);
					continue;
				}
				// The shaft follows the air through the point, as long as the air goes in about half a
				// second (shortened for strong air so neighbours do not touch); it bends where the air bends.
				const len = 0.05 + 0.19 * s;
				sx.fill(x);
				sy.fill(y);
				walk(x, y, -len * 0.5, HALF, -1);
				walk(x, y, len * 0.5, HALF, 1);
				const wpx = (2.6 + 2.6 * s) * u * depth;
				for (let i = 0; i < NP; i++) {
					ink.at(sx[i], sy[i], Z, pb);
					P[i * 2] = pb[0];
					P[i * 2 + 1] = pb[1];
					const f = i / (NP - 1);
					W[i] = wpx * (0.45 + 0.55 * f);
					C.set(c, i * 3);
					Al[i] = (0.5 + 0.5 * s) * (0.25 + 0.75 * f);
				}
				ink.line(P, NP, W, C, Al, Zs);
				// The head: two short strokes back from the tip, along the shaft's last direction.
				const ex = sx[NP - 1];
				const ey = sy[NP - 1];
				let dx = ex - sx[NP - 2];
				let dy = ey - sy[NP - 2];
				const dm = Math.hypot(dx, dy) || 1;
				dx /= dm;
				dy /= dm;
				const hl = 0.035 + 0.055 * s;
				const hw = hl * 0.5;
				const bx = ex - dx * hl;
				const by = ey - dy * hl;
				ink.at(ex, ey, Z, pb);
				ink.at(bx - dy * hw, by + dx * hw, Z, pa);
				P[0] = pa[0];
				P[1] = pa[1];
				P[2] = pb[0];
				P[3] = pb[1];
				ink.at(bx + dy * hw, by - dx * hw, Z, pa);
				P[4] = pa[0];
				P[5] = pa[1];
				W[0] = W[1] = W[2] = wpx;
				Al[0] = Al[1] = Al[2] = 0.5 + 0.5 * s;
				ink.line(P, 3, W, C, Al, Zs);
			}
	};
}

/** b: streamlines that grow along the air and fade. */
function streamlines(layer: Layer, keep: ReturnType<typeof keepAir>, calm: boolean): Draw {
	const ink = layer.ink;
	const rand = rng(53);
	const LIVE = 84;
	const PTS = 150;
	const H = 0.08; // seconds of air travel between points
	/** Points of the line drawn per second: the line runs ahead 2.4 times as fast as the air does. */
	const RATE = 2.4 / H;
	/** Lines end before they come near the camera (and the page's words at the foot of the screen). */
	const NEAR = 6.3;
	type Line = { xyz: Float32Array; T: Float32Array; n: number; age: number; life: number; hold: number };
	const lines: Line[] = [];
	const vel = [0, 0, 0];
	const vel2 = [0, 0, 0];
	const solid = (x: number, y: number, z: number) =>
		(x > PERSON[0] && x < PERSON[1] && y > PERSON[2] && y < PERSON[3] && z > PERSON[4] && z < PERSON[5]) ||
		(x > DESK[0] && x < DESK[1] && y > DESK[2] && y < DESK[3] && z > DESK[4] && z < DESK[5]);
	const seed = (): [number, number, number] => {
		const r = rand();
		// Where the air is going somewhere: in at the opening, over the floor, up over the person and
		// the lamp, and along the ceiling.
		if (r < 0.4) return [ROOM.R - 0.12, 0.08 + 0.95 * rand(), GAP.z0 + 0.08 + (GAP.z1 - GAP.z0 - 0.16) * rand()];
		// (over the person, a little above the head, where the rising column has formed)
		if (r < 0.5) return [PERSON[0] + 0.05 + (PERSON[1] - PERSON[0] - 0.1) * rand(), PERSON[3] + 0.22 + 0.12 * rand(), PERSON[4] + 0.1 + (PERSON[5] - PERSON[4] - 0.2) * rand()];
		if (r < 0.55) return [LAMP[0] + 0.2 * (rand() - 0.5), LAMP[1] + 0.12 + 0.1 * rand(), LAMP[2] + 0.2 * (rand() - 0.5)];
		if (r < 0.86) return [0.3 + 4.0 * rand(), 0.05 + 0.25 * rand(), NEAR + 0.3 + (ROOM.D - NEAR - 0.5) * rand()];
		return [0.4 + 4.0 * rand(), 1.4 + 1.0 * rand(), 6.6 + 2.8 * rand()];
	};
	const trace = (air: Air): Line | null => {
		let [x, y, z] = seed();
		const xyz = new Float32Array(PTS * 3);
		const T = new Float32Array(PTS);
		let n = 0;
		let len = 0;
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
			x += sx;
			y += sy;
			z += sz;
			len += s;
			if (len > 3.6 || x < G.x0 || x > ROOM.R || y < 0.01 || y > ROOM.H - 0.01 || z < NEAR || z > ROOM.D || solid(x, y, z)) {
				n++;
				break;
			}
		}
		if (n < 8 || len < 0.35) return null;
		// The model's cells are a hand wide: smooth the corners its grid leaves in the line.
		for (let pass = 0; pass < 2; pass++)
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
		for (let tries = 0; tries < 6; tries++) {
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
	return (dt: number) => {
		for (const l of lines) l.age += dt;
		for (let i = lines.length - 1; i >= 0; i--) if (lines[i].age >= lines[i].life) lines.splice(i, 1);
		while (lines.length < LIVE) add(0);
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
				// Fuller toward the end that is growing, so the direction reads.
				const s = k > 1 ? i / (k - 1) : 1;
				W[i] = (2.0 + 1.6 * s) * u * (ZREF / pa[2]);
				heat(t, c);
				C[i * 3] = c[0];
				C[i * 3 + 1] = c[1];
				C[i * 3 + 2] = c[2];
				Al[i] = env * (0.22 + 0.78 * s * s);
				Zs[i] = z;
			}
			ink.line(P, k, W, C, Al, Zs);
		}
	};
}

/** c: a few arrows lying on the floor (and the bands, in the shader). */
function floorArrows(layer: Layer, keep: ReturnType<typeof keepAir>, calm: boolean): Draw {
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
			const wpx = 3.4 * u * (ZREF / pb[2]);
			P[0] = pa[0];
			P[1] = pa[1];
			P[2] = pb[0];
			P[3] = pb[1];
			w[0] = wpx * 0.7;
			w[1] = wpx;
			for (let j = 0; j < 3; j++) col.set(c, j * 3);
			al[0] = 0.45;
			al[1] = al[2] = 0.95;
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
			al[0] = al[1] = al[2] = 0.95;
			zs[0] = zs[1] = zs[2] = hz;
			ink.line(P, 3, w, col, al, zs);
		});
	};
}

/** c: the air's temperature against the floor and the back wall, as two small textures (and the
 *  pair before, so the shader can pass from one answer of the model to the next). */
function surfaces(gl: WebGL2RenderingContext, prog: WebGLProgram, keep: ReturnType<typeof keepAir>) {
	const FW = 56;
	const FH = 60;
	const WW = 56;
	const WH = 28;
	const real = gl !== noGL;
	const tex: WebGLTexture[] = [];
	const names = ['uFloor0', 'uFloor1', 'uWall0', 'uWall1'];
	if (real) {
		const keepActive = gl.getParameter(gl.ACTIVE_TEXTURE);
		names.forEach((name, i) => {
			const t = gl.createTexture()!;
			tex.push(t);
			gl.activeTexture(gl.TEXTURE0 + UNIT_FREE + i);
			gl.bindTexture(gl.TEXTURE_2D, t);
			const [w, h] = i < 2 ? [FW, FH] : [WW, WH];
			gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, w, h, 0, gl.RED, gl.UNSIGNED_BYTE, new Uint8Array(w * h).fill(Math.round(((23.5 - 15) / 12) * 255)));
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
			gl.uniform1i(gl.getUniformLocation(prog, name), UNIT_FREE + i);
		});
		gl.activeTexture(keepActive);
	}
	const fl = new Uint8Array(FW * FH);
	const wl = new Uint8Array(WW * WH);
	const enc = (T: number) => Math.round(clamp((T - 15) / 12) * 255);
	const bake = (air: Air) => {
		for (let j = 0; j < FH; j++)
			for (let i = 0; i < FW; i++) {
				const x = G.x0 + ((ROOM.R - G.x0) * (i + 0.5)) / FW;
				const z = G.z0 + ((ROOM.D - G.z0) * (j + 0.5)) / FH;
				fl[i + FW * j] = enc(air.temp(x, 0.07, z));
			}
		for (let j = 0; j < WH; j++)
			for (let i = 0; i < WW; i++) {
				const x = G.x0 + ((ROOM.R - G.x0) * (i + 0.5)) / WW;
				const y = (ROOM.H * (j + 0.5)) / WH;
				wl[i + WW * j] = enc(air.temp(x, y, ROOM.D - 0.12));
			}
	};
	let seen = -1;
	let flip = 0;
	const mixAt = real ? gl.getUniformLocation(prog, 'uMix') : null;
	const upload = (slot: number, data: Uint8Array, w: number, h: number) => {
		const a = gl.getParameter(gl.ACTIVE_TEXTURE);
		gl.activeTexture(gl.TEXTURE0 + UNIT_FREE + slot);
		gl.bindTexture(gl.TEXTURE_2D, tex[slot]);
		gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
		gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, w, h, gl.RED, gl.UNSIGNED_BYTE, data);
		gl.activeTexture(a);
	};
	return {
		frame() {
			if (!real) return;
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
			}
			const b = keep.blend;
			gl.uniform1f(mixAt, flip ? b : 1 - b);
		},
		dispose() {
			if (real) for (const t of tex) gl.deleteTexture(t);
		}
	};
}

// ---------------------------------------------------------------- the scenes

function make(kind: Kind, base: Scene): Scene {
	return {
		stem: base.stem,
		more: base.more,
		frag: kind === 'c' ? SURFACES : LAYERED,
		focus: base.focus,
		upright: base.upright,
		ink: { l: 0.74, c: 0.12, h: 232 },
		create(gl, prog) {
			const real = gl !== noGL;
			const calm = stillNow();
			const keep = keepAir(real && !calm);
			const desk = panel();
			const layer = new Layer(gl, prog, uprightNow() ? base.upright : null);
			const draw = kind === 'a' ? sectionArrows(layer, keep, calm) : kind === 'b' ? streamlines(layer, keep, calm) : floorArrows(layer, keep, calm);
			const field = kind === 'c' ? surfaces(gl, prog, keep) : null;
			desk.update(keep.air, 0);
			const run: Run = {
				frame(_t, dt, clip) {
					keep.tick(dt, clip);
					desk.update(keep.air, dt);
					if (!real) return;
					layer.fit();
					draw(dt);
					layer.draw(prog);
					field?.frame();
				},
				reading(lang) {
					return desk.reading(lang);
				},
				dispose() {
					keep.stop();
					layer.dispose();
					field?.dispose();
				}
			};
			return run;
		}
	};
}

const made = new Map<Kind, Scene>();
/** The candidate scene of a kind, built on the frame as it is (its photograph, film and data). */
export const candidate = (kind: Kind, base: Scene) => {
	let s = made.get(kind);
	if (!s) made.set(kind, (s = make(kind, base)));
	return s;
};
