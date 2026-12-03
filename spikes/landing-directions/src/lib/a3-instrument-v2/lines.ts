// Luminous line engine for A3. Browser only (imported from the stage, which loads in onMount).
// Every polyline becomes screen-space quads (one instance per segment): a crisp anti-aliased core
// plus a soft Gaussian halo, added together on a dark canvas. Each vertex carries a "reveal"
// coordinate, so a scene can draw itself on along its lines (with a brighter pen head at the
// drawing front) and retract the same way; lines can also carry a few short signals that run
// along them. Fills (bands, surfaces) use the same additive blending and reveal coordinate.
import * as THREE from 'three';

export type RGB = [number, number, number];
export type V3 = [number, number, number];

export type Poly = {
	pts: V3[];
	/** One colour, or one per point. */
	color: RGB | RGB[];
	/** Intensity multiplier, one value or one per point. */
	alpha?: number | number[];
	/** Core width in CSS px. */
	width?: number;
	/** Reveal coordinate at the first and last point, spread by arc length. */
	d?: [number, number];
	/** Signal speed (world units per second / 10); 0 = no signals. */
	flow?: number;
	/** Offset added to the signal coordinate (keeps signals continuous across split polylines). */
	f0?: number;
};

export const hex = (h: string): RGB => {
	const n = parseInt(h.replace('#', ''), 16);
	return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};
export const mixRGB = (a: RGB, b: RGB, t: number): RGB => [
	a[0] + (b[0] - a[0]) * t,
	a[1] + (b[1] - a[1]) * t,
	a[2] + (b[2] - a[2]) * t
];

const LINE_VERT = /* glsl */ `
uniform vec2 uRes;
uniform float uPx;
uniform float uGlowR;
attribute vec3 aStart;
attribute vec3 aEnd;
attribute vec4 aColS;
attribute vec4 aColE;
attribute vec2 aD;
attribute vec3 aF;
attribute float aW;
varying vec4 vCol;
varying float vD;
varying float vS;
varying float vF;
varying float vSpeed;
varying float vCore;
void main() {
  vec4 cs = projectionMatrix * modelViewMatrix * vec4(aStart, 1.0);
  vec4 ce = projectionMatrix * modelViewMatrix * vec4(aEnd, 1.0);
  vec2 hs = 0.5 * uRes;
  vec2 ss = cs.xy / cs.w * hs;
  vec2 se = ce.xy / ce.w * hs;
  vec2 dir = se - ss;
  float len = length(dir);
  dir = len > 1e-4 ? dir / len : vec2(1.0, 0.0);
  vec2 nrm = vec2(-dir.y, dir.x);
  float core = max(aW * uPx * 0.5, 0.5);
  float halfW = core + uGlowR * uPx * 2.2;
  float along = position.y;
  vec4 c = mix(cs, ce, along);
  vec2 off = nrm * position.x * halfW;
  c.xy += off / hs * c.w;
  gl_Position = c;
  vCol = mix(aColS, aColE, along);
  vD = mix(aD.x, aD.y, along);
  vS = position.x * halfW;
  vCore = core;
  vF = mix(aF.x, aF.y, along);
  vSpeed = aF.z;
}`;

const LINE_FRAG = /* glsl */ `
uniform float uReveal;
uniform float uFade;
uniform float uTime;
uniform float uFlow;
uniform float uHead;
uniform float uGlow;
uniform float uGlowR;
uniform float uPx;
varying vec4 vCol;
varying float vD;
varying float vS;
varying float vF;
varying float vSpeed;
varying float vCore;
void main() {
  float d = abs(vS);
  float coreA = 1.0 - smoothstep(vCore - 0.65, vCore + 0.65, d);
  float g = max(d - vCore, 0.0) / (uGlowR * uPx);
  float glow = exp(-g * g * 1.6) * uGlow;
  float edge = uReveal - vD;
  float vis = smoothstep(-0.003, 0.003, edge);
  float head = exp(-(edge * edge) / 0.0009) * vis * uHead;
  float pulse = 0.0;
  if (vSpeed > 0.0) {
    // A soft comet: quick rise at the head, long fading tail behind it.
    float ph = fract(uTime * vSpeed - vF * 0.16);
    pulse = smoothstep(0.0, 0.012, ph) * exp(-ph * 9.0);
  }
  float boost = 1.0 + head * 2.2 + pulse * uFlow * 3.0;
  float a = (coreA + glow) * vCol.a * vis * uFade * boost;
  if (a < 0.002) discard;
  vec3 col = mix(vCol.rgb, vec3(1.0, 0.96, 0.9), clamp(head * 0.6 + pulse * uFlow * 0.5, 0.0, 0.8));
  gl_FragColor = vec4(col * a, a);
}`;

const FILL_VERT = /* glsl */ `
attribute vec4 aCol;
attribute float aD;
varying vec4 vCol;
varying float vD;
void main() {
  vCol = aCol;
  vD = aD;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const FILL_FRAG = /* glsl */ `
uniform float uReveal;
uniform float uFade;
varying vec4 vCol;
varying float vD;
void main() {
  float vis = smoothstep(-0.004, 0.004, uReveal - vD);
  float a = vCol.a * vis * uFade;
  if (a < 0.002) discard;
  gl_FragColor = vec4(vCol.rgb * a, a);
}`;

function additive(mat: THREE.ShaderMaterial) {
	mat.transparent = true;
	mat.depthTest = false;
	mat.depthWrite = false;
	mat.side = THREE.DoubleSide;
	mat.blending = THREE.CustomBlending;
	mat.blendEquation = THREE.AddEquation;
	mat.blendSrc = THREE.OneFactor;
	mat.blendDst = THREE.OneFactor;
	return mat;
}

/** Count of segments a list of polylines produces (lets dynamic batches keep a fixed size). */
export const segCount = (polys: Poly[]) => polys.reduce((n, p) => n + Math.max(0, p.pts.length - 1), 0);

export type LineUniforms = {
	reveal: number;
	fade: number;
	flow: number;
	head: number;
	glow: number;
};

export class LineBatch {
	mesh: THREE.Mesh;
	mat: THREE.ShaderMaterial;
	geom: THREE.InstancedBufferGeometry;
	private n: number;
	private bufs: Record<string, THREE.InstancedBufferAttribute>;

	constructor(polys: Poly[], glowR = 4.5) {
		this.n = segCount(polys);
		const g = new THREE.InstancedBufferGeometry();
		g.setAttribute(
			'position',
			new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, -1, 1, 0, 1, 1, 0], 3)
		);
		g.setIndex([0, 1, 2, 2, 1, 3]);
		const mk = (size: number) => new THREE.InstancedBufferAttribute(new Float32Array(this.n * size), size);
		this.bufs = {
			aStart: mk(3),
			aEnd: mk(3),
			aColS: mk(4),
			aColE: mk(4),
			aD: mk(2),
			aF: mk(3),
			aW: mk(1)
		};
		for (const [k, b] of Object.entries(this.bufs)) g.setAttribute(k, b);
		g.instanceCount = this.n;
		this.geom = g;
		this.mat = additive(
			new THREE.ShaderMaterial({
				vertexShader: LINE_VERT,
				fragmentShader: LINE_FRAG,
				uniforms: {
					uRes: { value: new THREE.Vector2(1, 1) },
					uPx: { value: 1 },
					uGlowR: { value: glowR },
					uReveal: { value: 0 },
					uFade: { value: 1 },
					uTime: { value: 0 },
					uFlow: { value: 0 },
					uHead: { value: 1 },
					uGlow: { value: 0.32 }
				}
			})
		);
		this.mesh = new THREE.Mesh(g, this.mat);
		this.mesh.frustumCulled = false;
		this.write(polys);
	}

	/** Rewrite every segment (same segment count as at construction). */
	write(polys: Poly[]) {
		const b = this.bufs;
		const S = b.aStart.array as Float32Array,
			E = b.aEnd.array as Float32Array,
			CS = b.aColS.array as Float32Array,
			CE = b.aColE.array as Float32Array,
			D = b.aD.array as Float32Array,
			F = b.aF.array as Float32Array,
			W = b.aW.array as Float32Array;
		let i = 0;
		for (const p of polys) {
			const m = p.pts.length;
			if (m < 2) continue;
			const cum = [0];
			for (let k = 1; k < m; k++) {
				const a = p.pts[k - 1],
					c = p.pts[k];
				cum.push(cum[k - 1] + Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]));
			}
			const total = cum[m - 1] || 1;
			const [d0, d1] = p.d ?? [0, 1];
			const col = (k: number): RGB => (Array.isArray(p.color[0]) ? (p.color as RGB[])[k] : (p.color as RGB));
			const al = (k: number) => (Array.isArray(p.alpha) ? p.alpha[k] : (p.alpha ?? 1));
			const w = p.width ?? 1.2;
			const fl = p.flow ?? 0;
			const f0 = p.f0 ?? 0;
			for (let k = 0; k < m - 1 && i < this.n; k++, i++) {
				const a = p.pts[k],
					c = p.pts[k + 1];
				S.set(a, i * 3);
				E.set(c, i * 3);
				const ca = col(k),
					cc = col(k + 1);
				CS.set([ca[0], ca[1], ca[2], al(k)], i * 4);
				CE.set([cc[0], cc[1], cc[2], al(k + 1)], i * 4);
				D[i * 2] = d0 + ((d1 - d0) * cum[k]) / total;
				D[i * 2 + 1] = d0 + ((d1 - d0) * cum[k + 1]) / total;
				F[i * 3] = f0 + cum[k];
				F[i * 3 + 1] = f0 + cum[k + 1];
				F[i * 3 + 2] = fl;
				W[i] = w;
			}
		}
		for (const a of Object.values(b)) a.needsUpdate = true;
	}

	set(u: Partial<LineUniforms>) {
		const U = this.mat.uniforms;
		if (u.reveal !== undefined) U.uReveal.value = u.reveal;
		if (u.fade !== undefined) U.uFade.value = u.fade;
		if (u.flow !== undefined) U.uFlow.value = u.flow;
		if (u.head !== undefined) U.uHead.value = u.head;
		if (u.glow !== undefined) U.uGlow.value = u.glow;
		this.mesh.visible = (U.uFade.value as number) > 0.002 && (U.uReveal.value as number) > -0.01;
	}

	frame(time: number, w: number, h: number, px: number) {
		const U = this.mat.uniforms;
		U.uTime.value = time;
		(U.uRes.value as THREE.Vector2).set(w * px, h * px);
		U.uPx.value = px;
	}

	dispose() {
		this.geom.dispose();
		this.mat.dispose();
	}
}

export type FillTri = { p: V3[]; c: [number, number, number, number][]; d: number[] };

/** Translucent additive surfaces built from strips: a list of quads between two polylines. */
export class FillBatch {
	mesh: THREE.Mesh;
	mat: THREE.ShaderMaterial;
	geom: THREE.BufferGeometry;
	private pos: THREE.BufferAttribute;
	private col: THREE.BufferAttribute;
	private dd: THREE.BufferAttribute;
	private cap: number;

	constructor(capacityTris: number) {
		this.cap = capacityTris;
		const g = new THREE.BufferGeometry();
		this.pos = new THREE.BufferAttribute(new Float32Array(capacityTris * 9), 3);
		this.col = new THREE.BufferAttribute(new Float32Array(capacityTris * 12), 4);
		this.dd = new THREE.BufferAttribute(new Float32Array(capacityTris * 3), 1);
		g.setAttribute('position', this.pos);
		g.setAttribute('aCol', this.col);
		g.setAttribute('aD', this.dd);
		this.geom = g;
		this.mat = additive(
			new THREE.ShaderMaterial({
				vertexShader: FILL_VERT,
				fragmentShader: FILL_FRAG,
				uniforms: { uReveal: { value: 0 }, uFade: { value: 1 } },
				side: THREE.DoubleSide
			})
		);
		this.mesh = new THREE.Mesh(g, this.mat);
		this.mesh.frustumCulled = false;
	}

	/**
	 * Strips: each strip is two rails of equal length (lower, upper), with a colour+alpha and reveal
	 * coordinate per rail station.
	 */
	write(strips: { lo: V3[]; hi: V3[]; c: [number, number, number, number][]; d: number[] }[]) {
		const P = this.pos.array as Float32Array,
			C = this.col.array as Float32Array,
			D = this.dd.array as Float32Array;
		let t = 0;
		const put = (v: V3, c: [number, number, number, number], d: number) => {
			P.set(v, t * 3);
			C.set(c, t * 4);
			D[t] = d;
			t++;
		};
		for (const s of strips) {
			for (let k = 0; k < s.lo.length - 1; k++) {
				if (t + 6 > this.cap * 3) break;
				put(s.lo[k], s.c[k], s.d[k]);
				put(s.lo[k + 1], s.c[k + 1], s.d[k + 1]);
				put(s.hi[k], s.c[k], s.d[k]);
				put(s.hi[k], s.c[k], s.d[k]);
				put(s.lo[k + 1], s.c[k + 1], s.d[k + 1]);
				put(s.hi[k + 1], s.c[k + 1], s.d[k + 1]);
			}
		}
		this.geom.setDrawRange(0, t);
		this.pos.needsUpdate = true;
		this.col.needsUpdate = true;
		this.dd.needsUpdate = true;
	}

	set(reveal: number, fade: number) {
		this.mat.uniforms.uReveal.value = reveal;
		this.mat.uniforms.uFade.value = fade;
		this.mesh.visible = fade > 0.002;
	}

	dispose() {
		this.geom.dispose();
		this.mat.dispose();
	}
}
