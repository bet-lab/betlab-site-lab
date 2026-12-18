// The room of the environment frame, in metres, and the air in it.
//
// The camera was found from the photograph's own lines (the back wall's floor and ceiling, the
// corner, the window's head and track): its focal length, where it looks, its height. With it a
// point in the room has its place on the photograph, and a point on the photograph its ray.
// Room axes: X along the back wall (to the right), Y up from the floor, Z from the camera toward
// the back wall. The camera stands at (0, CAM.h, 0).
//
// The air is computed: an incompressible, buoyant (Boussinesq) flow on a staggered grid filling
// the part of the room in view. Outdoor air comes in through the lower part of the open door to
// the balcony as the wind blows (the film's wind: the same gusts move the curtain), is heavier,
// falls and runs along the floor; the person at the desk and the lamp warm the air round them and
// it rises; warm air leaves through the top of the opening and the room's open side behind the
// camera. The walls are near room temperature.

export const CAM = { f: 1.5023, yaw: (18.2134 * Math.PI) / 180, cy: 0.4237, roll: (1.4966 * Math.PI) / 180, h: 1.1819 };
/** The back wall (Z), the window wall (X), the ceiling (Y). */
export const ROOM = { D: 9.6178, R: 4.6141, H: 2.5 };
/** The open part of the door to the balcony, on the window wall: from Z0 to Z1, up to its head. */
export const GAP = { z0: 8.1, z1: 9.0, top: 2.33 };
/** Where the person sits and the desk and lamp stand (boxes: x0, x1, y0, y1, z0, z1). */
export const PERSON = [1.75, 2.15, 0.42, 1.18, 7.85, 8.42] as const;
export const DESK = [1.3, 2.45, 0.62, 0.72, 8.2, 8.9] as const;
export const LAMP = [1.42, 0.95, 8.62] as const;

const sy = Math.sin(CAM.yaw);
const cyw = Math.cos(CAM.yaw);
const cr = Math.cos(CAM.roll);
const sr = Math.sin(CAM.roll);

/** A room point on the 16:9 photograph (x, y in 0..1 from its top left) and its depth along the view. */
export function project(x: number, y: number, z: number, out: Float32Array | number[] = [0, 0, 0], o = 0) {
	const dy = y - CAM.h;
	const xc = x * cyw - z * sy;
	const zc = x * sy + z * cyw;
	const u = (CAM.f * xc) / zc;
	const v = (-CAM.f * dy) / zc;
	out[o] = 0.5 + u * cr - v * sr;
	out[o + 1] = CAM.cy + (u * sr + v * cr) / 0.5625;
	out[o + 2] = zc;
	return out;
}

/** The same camera as GLSL: the ray through a point of the wide photograph, in room axes. */
export const CAM_GLSL = `
const float CAM_F = ${CAM.f.toFixed(5)};
const float CAM_SY = ${sy.toFixed(6)};
const float CAM_CY = ${cyw.toFixed(6)};
const float CAM_CR = ${cr.toFixed(6)};
const float CAM_SR = ${sr.toFixed(6)};
const float CAM_V = ${CAM.cy.toFixed(5)};
const vec3 CAM_O = vec3(0.0, ${CAM.h.toFixed(5)}, 0.0);
const float ROOM_D = ${ROOM.D.toFixed(5)};
const float ROOM_R = ${ROOM.R.toFixed(5)};
vec3 roomRay(vec2 w) {
	float dx = w.x - 0.5, dy = (w.y - CAM_V) * 0.5625;
	float u = dx * CAM_CR + dy * CAM_SR, v = -dx * CAM_SR + dy * CAM_CR;
	vec3 fwd = vec3(CAM_SY, 0.0, CAM_CY), right = vec3(CAM_CY, 0.0, -CAM_SY);
	return normalize(fwd + right * (u / CAM_F) - vec3(0.0, 1.0, 0.0) * (v / CAM_F));
}`;

// The grid: the room from its left side (hidden behind the door frame) to the window wall, floor
// to ceiling, and from the open side behind the camera's view to the back wall.
export const G = { nx: 24, ny: 12, nz: 26, x0: -0.6, z0: 4.0 };
const NX = G.nx;
const NY = G.ny;
const NZ = G.nz;
export const DX = (ROOM.R - G.x0) / NX;
export const DY = ROOM.H / NY;
export const DZ = (ROOM.D - G.z0) / NZ;
const N = NX * NY * NZ;
const NU = (NX + 1) * NY * NZ;
const NV = NX * (NY + 1) * NZ;
const NW = NX * NY * (NZ + 1);

export const T_IN = 24;
export const T_OUT = 17;
const T_REF = 23.5;
const GB = 9.81 / 297; // g times the expansion coefficient of air
const RCP = 1206; // volumetric heat capacity of air, J/(m3 K)

const ic = (i: number, j: number, k: number) => i + NX * (j + NY * k);
const iu = (i: number, j: number, k: number) => i + (NX + 1) * (j + NY * k);
const iv = (i: number, j: number, k: number) => i + NX * (j + (NY + 1) * k);
const iw = (i: number, j: number, k: number) => i + NX * (j + NY * k);
const cellOf = (x: number, n: number) => Math.min(n - 1, Math.max(0, Math.floor(x)));
const VEL = [0, 0, 0];
const PAD = NX * NY + 1;
const AT = [0, 0, 0];

/** Interpolate a field stored on a box lattice of size (a, b, c) at lattice coordinates (x, y, z). */
function tri(f: Float32Array, a: number, b: number, c: number, x: number, y: number, z: number) {
	x = Math.min(a - 1.001, Math.max(0, x));
	y = Math.min(b - 1.001, Math.max(0, y));
	z = Math.min(c - 1.001, Math.max(0, z));
	const i = x | 0;
	const j = y | 0;
	const k = z | 0;
	const fx = x - i;
	const fy = y - j;
	const fz = z - k;
	const o = i + a * (j + b * k);
	const ab = a * b;
	const c00 = f[o] + (f[o + 1] - f[o]) * fx;
	const c10 = f[o + a] + (f[o + a + 1] - f[o + a]) * fx;
	const c01 = f[o + ab] + (f[o + ab + 1] - f[o + ab]) * fx;
	const c11 = f[o + ab + a] + (f[o + ab + a + 1] - f[o + ab + a]) * fx;
	const c0 = c00 + (c10 - c00) * fy;
	const c1 = c01 + (c11 - c01) * fy;
	return c0 + (c1 - c0) * fz;
}

const box = (b: readonly number[]) => ({
	i0: Math.round((b[0] - G.x0) / DX),
	i1: Math.round((b[1] - G.x0) / DX),
	j0: Math.round(b[2] / DY),
	j1: Math.round(b[3] / DY),
	k0: Math.round((b[4] - G.z0) / DZ),
	k1: Math.round((b[5] - G.z0) / DZ)
});

export class Air {
	u: Float32Array = new Float32Array(NU);
	v: Float32Array = new Float32Array(NV);
	w: Float32Array = new Float32Array(NW);
	T: Float32Array = new Float32Array(N).fill(T_IN);
	/** Pressure, with a margin either side so a cell's neighbours can always be read. */
	private pbuf = new Float32Array(N + 2 * PAD);
	p = this.pbuf.subarray(PAD, PAD + N);
	/** For each cell, the weights of its six neighbours in the pressure equation and one over their sum. */
	private wn = new Float32Array(N * 6);
	private wd = new Float32Array(N);
	private u2 = new Float32Array(NU);
	private v2 = new Float32Array(NV);
	private w2 = new Float32Array(NW);
	private T2 = new Float32Array(N);
	private div = new Float32Array(N);
	/** 1 where something solid stands (the person, the desk's top). */
	solid = new Uint8Array(N);
	/** Heat put into the air, W per cell. */
	private heat = new Float32Array(N);
	/** How much the air is held back (the curtain). */
	private drag = new Float32Array(N);
	/** The opening's cells on the window wall: k range and the j where outflow starts. */
	private gk0 = Math.round((GAP.z0 - G.z0) / DZ);
	private gk1 = Math.round((GAP.z1 - G.z0) / DZ);
	private gj1 = Math.round(GAP.top / DY);
	private split = 5;
	/** The inflow speed through the lower part of the opening now (m/s). */
	inflow = 0.5;
	time = 0;
	/** How much of the small eddies the coarse grid smears out is given back (vorticity confinement). */
	swirl = 0.5;
	private wx = new Float32Array(N);
	private wy = new Float32Array(N);
	private wz = new Float32Array(N);
	private wm = new Float32Array(N);

	constructor() {
		const P = box(PERSON);
		for (let k = P.k0; k < P.k1; k++) for (let j = P.j0; j < P.j1; j++) for (let i = P.i0; i < P.i1; i++) this.solid[ic(i, j, k)] = 1;
		const Dk = box(DESK);
		const dj = Math.round(((DESK[2] + DESK[3]) / 2) / DY - 0.5);
		for (let k = Dk.k0; k < Dk.k1; k++) for (let i = Dk.i0; i < Dk.i1; i++) this.solid[ic(i, dj, k)] = 1;
		// The person gives off about 75 W of sensible heat: most of it to the air over the shoulders and
		// head (where the plume starts), the rest along the back; the lamp about 25 W at its shade.
		const top: number[] = [];
		const back: number[] = [];
		for (let k = P.k0; k < P.k1; k++)
			for (let i = P.i0; i < P.i1; i++) {
				top.push(ic(i, P.j1, k));
				for (let j = P.j0 + 1; j < P.j1; j++) back.push(ic(i, j, P.k0 - 1));
			}
		for (const c of top) this.heat[c] += 50 / top.length;
		for (const c of back) this.heat[c] += 25 / back.length;
		const li = cellOf((LAMP[0] - G.x0) / DX, NX);
		const lj = cellOf(LAMP[1] / DY, NY);
		const lk = cellOf((LAMP[2] - G.z0) / DZ, NZ);
		this.heat[ic(li, lj, lk)] += 16;
		this.heat[ic(li, lj + 1, lk)] += 9;
		// The curtain hangs by the corner, in front of the closed part of the window.
		for (let k = 0; k < NZ; k++)
			for (let j = 0; j < NY; j++)
				for (let i = 0; i < NX; i++) {
					const x = G.x0 + (i + 0.5) * DX;
					const z = G.z0 + (k + 0.5) * DZ;
					if (x > 3.9 && z > 8.85) this.drag[ic(i, j, k)] = 0.35;
				}
		// The pressure equation's weights: a neighbour that is air counts; a wall or a solid does not (no
		// flow through it); an open face counts with the pressure outside held at nought.
		const ax = 1 / (DX * DX);
		const ay = 1 / (DY * DY);
		const az = 1 / (DZ * DZ);
		for (let k = 0; k < NZ; k++)
			for (let j = 0; j < NY; j++)
				for (let i = 0; i < NX; i++) {
					const c = ic(i, j, k);
					if (this.solid[c]) continue;
					const air = (n: number) => !this.solid[n];
					const o = c * 6;
					let d = 0;
					if (i > 0 && air(c - 1)) (this.wn[o] = ax), (d += ax);
					if (i < NX - 1 && air(c + 1)) (this.wn[o + 1] = ax), (d += ax);
					else if (this.openX(i, j, k)) d += ax;
					if (j > 0 && air(c - NX)) (this.wn[o + 2] = ay), (d += ay);
					if (j < NY - 1 && air(c + NX)) (this.wn[o + 3] = ay), (d += ay);
					if (k > 0 && air(c - NX * NY)) (this.wn[o + 4] = az), (d += az);
					else if (k === 0) d += az;
					if (k < NZ - 1 && air(c + NX * NY)) (this.wn[o + 5] = az), (d += az);
					this.wd[c] = d ? 1 / d : 0;
				}
	}

	/** Velocity at a room point (m/s). */
	vel(x: number, y: number, z: number, out: number[] = [0, 0, 0]) {
		const gx = (x - G.x0) / DX;
		const gy = y / DY;
		const gz = (z - G.z0) / DZ;
		out[0] = tri(this.u, NX + 1, NY, NZ, gx, gy - 0.5, gz - 0.5);
		out[1] = tri(this.v, NX, NY + 1, NZ, gx - 0.5, gy, gz - 0.5);
		out[2] = tri(this.w, NX, NY, NZ + 1, gx - 0.5, gy - 0.5, gz);
		return out;
	}
	/** Air temperature at a room point (°C). */
	temp(x: number, y: number, z: number) {
		return tri(this.T, NX, NY, NZ, (x - G.x0) / DX - 0.5, y / DY - 0.5, (z - G.z0) / DZ - 0.5);
	}

	/** Advance by dt seconds with the wind blowing at `gust` (0 calm … 1 the strongest in the film). */
	step(dt: number, gust: number) {
		this.time += dt;
		this.inflow = 0.12 + 1.15 * gust;
		this.boundary();
		this.advect(dt);
		this.forces(dt);
		this.confine(dt, this.swirl);
		this.boundary();
		this.project(dt, 18);
		this.boundary();
	}

	private boundary() {
		const { u, v, w } = this;
		// Walls: no flow through them.
		for (let k = 0; k < NZ; k++)
			for (let j = 0; j < NY; j++) {
				u[iu(0, j, k)] = 0;
				const inGap = k >= this.gk0 && k < this.gk1 && j < this.gj1;
				if (!inGap) u[iu(NX, j, k)] = 0;
				else if (j < this.split) {
					// Outdoor air pushed in through the lower part (a profile that is zero at the floor sill).
					const s = Math.sin((Math.PI * (j + 0.5)) / (this.split * 2));
					u[iu(NX, j, k)] = -this.inflow * (0.55 + 0.45 * s);
				}
			}
		for (let k = 0; k < NZ; k++)
			for (let i = 0; i < NX; i++) {
				v[iv(i, 0, k)] = 0;
				v[iv(i, NY, k)] = 0;
			}
		for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) w[iw(i, j, NZ)] = 0;
		// Nothing moves inside what is solid.
		for (let k = 0; k < NZ; k++)
			for (let j = 0; j < NY; j++)
				for (let i = 0; i < NX; i++) {
					if (!this.solid[ic(i, j, k)]) continue;
					u[iu(i, j, k)] = 0;
					u[iu(i + 1, j, k)] = 0;
					v[iv(i, j, k)] = 0;
					v[iv(i, j + 1, k)] = 0;
					w[iw(i, j, k)] = 0;
					w[iw(i, j, k + 1)] = 0;
				}
	}

	private advect(dt: number) {
		const { u, v, w, T, u2, v2, w2, T2 } = this;
		const vel = VEL;
		const at = AT;
		// Each quantity is found where the air now at its point came from.
		const back = (x: number, y: number, z: number) => {
			this.vel(x, y, z, vel);
			at[0] = x - dt * vel[0];
			at[1] = y - dt * vel[1];
			at[2] = z - dt * vel[2];
			return at;
		};
		for (let k = 0; k < NZ; k++)
			for (let j = 0; j < NY; j++)
				for (let i = 0; i <= NX; i++) {
					const a = back(G.x0 + i * DX, (j + 0.5) * DY, G.z0 + (k + 0.5) * DZ);
					const x = a[0];
					const y = a[1];
					const z = a[2];
					u2[iu(i, j, k)] = tri(u, NX + 1, NY, NZ, (x - G.x0) / DX, y / DY - 0.5, (z - G.z0) / DZ - 0.5);
				}
		for (let k = 0; k < NZ; k++)
			for (let j = 0; j <= NY; j++)
				for (let i = 0; i < NX; i++) {
					const a = back(G.x0 + (i + 0.5) * DX, j * DY, G.z0 + (k + 0.5) * DZ);
					const x = a[0];
					const y = a[1];
					const z = a[2];
					v2[iv(i, j, k)] = tri(v, NX, NY + 1, NZ, (x - G.x0) / DX - 0.5, y / DY, (z - G.z0) / DZ - 0.5);
				}
		for (let k = 0; k <= NZ; k++)
			for (let j = 0; j < NY; j++)
				for (let i = 0; i < NX; i++) {
					const a = back(G.x0 + (i + 0.5) * DX, (j + 0.5) * DY, G.z0 + k * DZ);
					const x = a[0];
					const y = a[1];
					const z = a[2];
					w2[iw(i, j, k)] = tri(w, NX, NY, NZ + 1, (x - G.x0) / DX - 0.5, (y / DY) - 0.5, (z - G.z0) / DZ);
				}
		for (let k = 0; k < NZ; k++)
			for (let j = 0; j < NY; j++)
				for (let i = 0; i < NX; i++) {
					const a = back(G.x0 + (i + 0.5) * DX, (j + 0.5) * DY, G.z0 + (k + 0.5) * DZ);
					const x = a[0];
					const y = a[1];
					const z = a[2];
					T2[ic(i, j, k)] = tri(T, NX, NY, NZ, (x - G.x0) / DX - 0.5, y / DY - 0.5, (z - G.z0) / DZ - 0.5);
				}
		this.u.set(u2);
		this.v.set(v2);
		this.w.set(w2);
		this.T.set(T2);
	}

	private forces(dt: number) {
		const { v, T, heat, drag, u, w } = this;
		// Buoyancy on the vertical faces, from the temperature either side.
		for (let k = 0; k < NZ; k++)
			for (let j = 1; j < NY; j++)
				for (let i = 0; i < NX; i++) {
					const t = 0.5 * (T[ic(i, j - 1, k)] + T[ic(i, j, k)]);
					v[iv(i, j, k)] += dt * GB * (t - T_REF);
				}
		const vol = DX * DY * DZ;
		for (let c = 0; c < N; c++) {
			if (heat[c]) T[c] += (dt * heat[c]) / (RCP * vol);
			if (drag[c]) {
				const f = 1 - Math.min(1, drag[c] * dt * 4);
				const i = c % NX;
				const j = ((c / NX) | 0) % NY;
				const k = (c / (NX * NY)) | 0;
				u[iu(i, j, k)] *= f;
				w[iw(i, j, k)] *= f;
			}
		}
		// What comes in through an opening brings its own temperature: outdoor air through the door to
		// the balcony, room air from the open side of the room (upwind, by the flux through the face).
		for (let k = this.gk0; k < this.gk1; k++)
			for (let j = 0; j < this.gj1; j++) {
				const un = u[iu(NX, j, k)];
				if (un < 0) {
					const c = ic(NX - 1, j, k);
					T[c] += (T_OUT - T[c]) * Math.min(1, (-un * dt) / DX);
				}
			}
		for (let j = 0; j < NY; j++)
			for (let i = 0; i < NX; i++) {
				const wn = w[iw(i, j, 0)];
				if (wn > 0) {
					const c = ic(i, j, 0);
					T[c] += (T_IN - T[c]) * Math.min(1, (wn * dt) / DZ);
				}
			}
		// The walls, floor and ceiling hold the air near them toward their own temperatures.
		const rate = 1 - Math.exp(-dt * 0.04);
		for (let k = 0; k < NZ; k++)
			for (let j = 0; j < NY; j++)
				for (let i = 0; i < NX; i++) {
					const c = ic(i, j, k);
					if (j === 0) T[c] += (22.6 - T[c]) * rate;
					if (j === NY - 1) T[c] += (24.2 - T[c]) * rate;
					if (k === NZ - 1 || i === 0) T[c] += (23.4 - T[c]) * rate;
				}
	}

	/** Give back the turning the coarse grid smears away: a force across the eddies, toward where
	 *  they are strongest (vorticity confinement), scaled by the cell size. */
	private confine(dt: number, eps: number) {
		if (eps <= 0) return;
		const { u, v, w, wx, wy, wz, wm, solid } = this;
		const U = (i: number, j: number, k: number) => 0.5 * (u[iu(i, j, k)] + u[iu(i + 1, j, k)]);
		const V = (i: number, j: number, k: number) => 0.5 * (v[iv(i, j, k)] + v[iv(i, j + 1, k)]);
		const W = (i: number, j: number, k: number) => 0.5 * (w[iw(i, j, k)] + w[iw(i, j, k + 1)]);
		for (let k = 1; k < NZ - 1; k++)
			for (let j = 1; j < NY - 1; j++)
				for (let i = 1; i < NX - 1; i++) {
					const c = ic(i, j, k);
					const a = (W(i, j + 1, k) - W(i, j - 1, k)) / (2 * DY) - (V(i, j, k + 1) - V(i, j, k - 1)) / (2 * DZ);
					const b = (U(i, j, k + 1) - U(i, j, k - 1)) / (2 * DZ) - (W(i + 1, j, k) - W(i - 1, j, k)) / (2 * DX);
					const d = (V(i + 1, j, k) - V(i - 1, j, k)) / (2 * DX) - (U(i, j + 1, k) - U(i, j - 1, k)) / (2 * DY);
					wx[c] = a;
					wy[c] = b;
					wz[c] = d;
					wm[c] = Math.sqrt(a * a + b * b + d * d);
				}
		const h = Math.cbrt(DX * DY * DZ);
		for (let k = 2; k < NZ - 2; k++)
			for (let j = 2; j < NY - 2; j++)
				for (let i = 2; i < NX - 2; i++) {
					const c = ic(i, j, k);
					if (solid[c]) continue;
					let nx = (wm[c + 1] - wm[c - 1]) / (2 * DX);
					let ny = (wm[c + NX] - wm[c - NX]) / (2 * DY);
					let nz = (wm[c + NX * NY] - wm[c - NX * NY]) / (2 * DZ);
					const l = Math.sqrt(nx * nx + ny * ny + nz * nz) + 1e-6;
					nx /= l;
					ny /= l;
					nz /= l;
					const f = eps * h * dt;
					const fx = f * (ny * wz[c] - nz * wy[c]);
					const fy = f * (nz * wx[c] - nx * wz[c]);
					const fz = f * (nx * wy[c] - ny * wx[c]);
					u[iu(i, j, k)] += 0.5 * fx;
					u[iu(i + 1, j, k)] += 0.5 * fx;
					v[iv(i, j, k)] += 0.5 * fy;
					v[iv(i, j + 1, k)] += 0.5 * fy;
					w[iw(i, j, k)] += 0.5 * fz;
					w[iw(i, j, k + 1)] += 0.5 * fz;
				}
	}

	/** Whether the window-wall face of a cell next to it is open (the upper part of the opening). */
	private openX(i: number, j: number, k: number) {
		return i === NX - 1 && k >= this.gk0 && k < this.gk1 && j >= this.split && j < this.gj1;
	}

	private project(dt: number, iters: number) {
		const { u, v, w, p, div, solid } = this;
		const ix = 1 / DX;
		const iy = 1 / DY;
		const iz = 1 / DZ;
		for (let k = 0; k < NZ; k++)
			for (let j = 0; j < NY; j++)
				for (let i = 0; i < NX; i++) {
					const c = ic(i, j, k);
					div[c] = solid[c]
						? 0
						: (u[iu(i + 1, j, k)] - u[iu(i, j, k)]) * ix + (v[iv(i, j + 1, k)] - v[iv(i, j, k)]) * iy + (w[iw(i, j, k + 1)] - w[iw(i, j, k)]) * iz;
				}
		const { pbuf, wn, wd } = this;
		const S = NX * NY;
		const ω = 1.75;
		const idt = 1 / dt;
		for (let it = 0; it < iters; it++) {
			for (let c = 0; c < N; c++) {
				const d = wd[c];
				if (d === 0) continue;
				const o = c * 6;
				const q = c + PAD;
				const s =
					wn[o] * pbuf[q - 1] + wn[o + 1] * pbuf[q + 1] + wn[o + 2] * pbuf[q - NX] + wn[o + 3] * pbuf[q + NX] + wn[o + 4] * pbuf[q - S] + wn[o + 5] * pbuf[q + S];
				pbuf[q] += ω * ((s - div[c] * idt) * d - pbuf[q]);
			}
		}
		// Take the pressure's gradient off the faces that are free to move.
		for (let k = 0; k < NZ; k++)
			for (let j = 0; j < NY; j++)
				for (let i = 0; i <= NX; i++) {
					const a = i > 0 ? ic(i - 1, j, k) : -1;
					const b = i < NX ? ic(i, j, k) : -1;
					if (a >= 0 && b >= 0) {
						if (!solid[a] && !solid[b]) u[iu(i, j, k)] -= (dt * (p[b] - p[a])) * ix;
					} else if (i === NX && this.openX(NX - 1, j, k) && !solid[a]) u[iu(i, j, k)] -= (dt * (0 - p[a])) * ix;
				}
		for (let k = 0; k < NZ; k++)
			for (let j = 1; j < NY; j++)
				for (let i = 0; i < NX; i++) {
					const a = ic(i, j - 1, k);
					const b = ic(i, j, k);
					if (!solid[a] && !solid[b]) v[iv(i, j, k)] -= (dt * (p[b] - p[a])) * iy;
				}
		for (let k = 0; k <= NZ; k++)
			for (let j = 0; j < NY; j++)
				for (let i = 0; i < NX; i++) {
					if (k === NZ) continue;
					const b = ic(i, j, k);
					if (k === 0) {
						if (!solid[b]) w[iw(i, j, 0)] -= (dt * (p[b] - 0)) * iz;
						continue;
					}
					const a = ic(i, j, k - 1);
					if (!solid[a] && !solid[b]) w[iw(i, j, k)] -= (dt * (p[b] - p[a])) * iz;
				}
	}

	/** The state, packed small (for a model that starts already running). */
	pack() {
		const q = (f: Float32Array, off: number, sc: number) => Array.from(f, (x) => Math.max(-127, Math.min(127, Math.round((x - off) * sc))));
		const bytes = Int8Array.from([...q(this.u, 0, 80), ...q(this.v, 0, 80), ...q(this.w, 0, 80), ...q(this.T, 21, 20)]);
		let s = '';
		const b = new Uint8Array(bytes.buffer);
		for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i]);
		return btoa(s);
	}
	unpack(b64: string) {
		const s = atob(b64);
		const b = new Int8Array(s.length);
		for (let i = 0; i < s.length; i++) b[i] = (s.charCodeAt(i) << 24) >> 24;
		let o = 0;
		const take = (f: Float32Array, off: number, sc: number) => {
			for (let i = 0; i < f.length; i++) f[i] = b[o++] / sc + off;
		};
		take(this.u, 0, 80);
		take(this.v, 0, 80);
		take(this.w, 0, 80);
		take(this.T, 21, 20);
	}
}
