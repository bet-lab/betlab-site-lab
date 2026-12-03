// The K1 stage: one illustrative miniature city on a plinth, drawn with an orthographic (isometric) camera.
// Faces carry baked flat shading (top light, lit side, shaded side) plus a wall gradient toward the ground; edges
// are 1px ink lines and facade detail is a second, fainter line set, so the whole static city is a handful of draw
// calls and needs no lights. Soft shadows and contact occlusion are baked once into a blurred canvas on the ground.
// Every lens is a set of shader uniforms over the same geometry: wash (buildings recede to line drawing), flatten
// (plan), per-building tint, ensemble outlines and interval bars, cloud, flows.
// Loaded lazily from CityStage; never imported on the server.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
	PLINTH,
	buildings,
	roads,
	field,
	park,
	boreholes,
	trees,
	turbine,
	heatPaths,
	powerArcs,
	learnArcs,
	learnSource,
	learnTargets,
	cloudBuildings,
	parcels,
	substation,
	PLANT,
	type Building
} from './city-data.js';
import { palette, exergyAt, weights, camAt, type Weights } from './lenses.js';

THREE.ColorManagement.enabled = false;

/** Light from the back right: the +x face is lit, the +z face is in shade, shadows fall to the front left. */
const LIGHT = new THREE.Vector3(0.55, 1, -0.35).normalize();
const SHADOW_DIR = new THREE.Vector2(-0.55, 0.35);
const HI_N = 64;
const BASE = 2.84; // plinth depth below ground

export type Layout = { ox: number; oy: number; ox0: number; oy0: number; fit: number; fit0: number };

export type CityHandle = {
	resize(w: number, h: number, dpr: number, layout: Layout): void;
	frame(t: number, time: number): Weights;
	project(p: readonly [number, number, number], plan: number): { x: number; y: number };
	snapshot(t: number, w: number, h: number, layout: Layout): string;
	dispose(): void;
};

type AddOpts = { wash?: number; edge?: boolean; angle?: number; ao?: boolean; spin?: number; fan?: [number, number] };

// ---------------------------------------------------------------- geometry helpers

function paint(src: THREE.BufferGeometry, hex: string, id: number, o: AddOpts = {}): THREE.BufferGeometry {
	const g = src.index ? src.toNonIndexed() : src.clone();
	g.computeVertexNormals();
	const n = g.getAttribute('normal');
	const count = g.getAttribute('position').count;
	const c = new THREE.Color(hex);
	const colors = new Float32Array(count * 3);
	const shade = new Float32Array(count);
	for (let i = 0; i < count; i++) {
		const d = n.getX(i) * LIGHT.x + n.getY(i) * LIGHT.y + n.getZ(i) * LIGHT.z;
		let s = 0.69 + 0.36 * Math.max(0, d);
		if (n.getY(i) > 0.92) s = 1.02;
		colors[i * 3] = Math.min(1, c.r * s);
		colors[i * 3 + 1] = Math.min(1, c.g * s);
		colors[i * 3 + 2] = Math.min(1, c.b * s);
		shade[i] = s;
	}
	const fill = (v: number) => new THREE.BufferAttribute(new Float32Array(count).fill(v), 1);
	g.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
	g.setAttribute('aShade', new THREE.BufferAttribute(shade, 1));
	g.setAttribute('aId', fill(id));
	g.setAttribute('aWash', fill(o.wash ?? 1));
	g.setAttribute('aAO', fill(o.ao ? 1 : 0));
	g.setAttribute('aSpin', fill(o.spin ?? 0));
	const fc = new Float32Array(count * 2);
	if (o.fan) for (let i = 0; i < count; i++) ((fc[i * 2] = o.fan[0]), (fc[i * 2 + 1] = o.fan[1]));
	g.setAttribute('aFanC', new THREE.BufferAttribute(fc, 2));
	g.deleteAttribute('uv');
	g.deleteAttribute('normal');
	g.clearGroups();
	return g;
}

const box = (w: number, h: number, d: number, x: number, y0: number, z: number) =>
	new THREE.BoxGeometry(w, h, d).translate(x, y0 + h / 2, z);

function gable(w: number, d: number, rise: number, x: number, y0: number, z: number) {
	const s = new THREE.Shape();
	s.moveTo(-d / 2 - 0.12, 0);
	s.lineTo(d / 2 + 0.12, 0);
	s.lineTo(0, rise);
	s.closePath();
	const g = new THREE.ExtrudeGeometry(s, { depth: w + 0.2, bevelEnabled: false });
	g.translate(0, 0, -(w + 0.2) / 2);
	g.rotateY(Math.PI / 2);
	g.translate(x, y0, z);
	return g;
}

function hull(pts: [number, number][]): [number, number][] {
	const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
	const cross = (o: number[], a: number[], b: number[]) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
	const lo: [number, number][] = [];
	for (const q of p) {
		while (lo.length >= 2 && cross(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop();
		lo.push(q);
	}
	const up: [number, number][] = [];
	for (let i = p.length - 1; i >= 0; i--) {
		const q = p[i];
		while (up.length >= 2 && cross(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop();
		up.push(q);
	}
	return lo.slice(0, -1).concat(up.slice(0, -1));
}

/** A set of line segments that shares the flatten shader; one draw call per set. */
class Lines {
	pos: number[] = [];
	seg(a: readonly number[], b: readonly number[]) {
		this.pos.push(a[0], a[1], a[2], b[0], b[1], b[2]);
	}
	poly(pts: number[][], closed = false) {
		for (let i = 1; i < pts.length; i++) this.seg(pts[i - 1], pts[i]);
		if (closed) this.seg(pts[pts.length - 1], pts[0]);
	}
	circle(cx: number, y: number, cz: number, r: number, n = 40) {
		const pts: number[][] = [];
		for (let i = 0; i < n; i++) pts.push([cx + r * Math.cos((i / n) * Math.PI * 2), y, cz + r * Math.sin((i / n) * Math.PI * 2)]);
		this.poly(pts, true);
	}
	geometry() {
		const g = new THREE.BufferGeometry();
		g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.pos), 3));
		return g;
	}
}

const colorOf: Record<Building['kind'], string> = {
	office: '#dfe4e7',
	apartment: '#e6e7e1',
	house: '#eef0eb',
	school: '#e3e6ec',
	hospital: '#f4f6f3',
	plant: '#c5cdd2',
	tank: '#d9dfe2'
};
const GLASS = '#6e8598';
const GLASS_LT = '#8ea2b2';
const METAL = '#c3cad0';
const DARK = '#46525c';

// ---------------------------------------------------------------- shaders

const cityVert = /* glsl */ `
attribute vec3 aColor; attribute float aShade; attribute float aId; attribute float aWash;
attribute float aAO; attribute float aSpin; attribute vec2 aFanC;
uniform float uPlan; uniform float uWash; uniform float uTime; uniform vec3 uBg; uniform sampler2D uHi;
varying vec3 vColor;
void main() {
	vec3 p = position;
	if (aSpin != 0.0) {
		vec2 d = p.xz - aFanC;
		float a = uTime * aSpin;
		float c = cos(a); float s = sin(a);
		p.xz = aFanC + vec2(c * d.x - s * d.y, s * d.x + c * d.y);
	}
	float ao = mix(1.0, mix(0.8, 1.0, smoothstep(0.0, 1.8, p.y)), aAO);
	if (p.y > 0.0) p.y *= mix(1.0, 0.06, uPlan);
	vec4 hi = texture2D(uHi, vec2((aId + 0.5) / ${HI_N}.0, 0.5));
	vec3 c = mix(aColor, hi.rgb * (0.52 + 0.48 * aShade), hi.a) * ao;
	c = mix(c, uBg * (0.955 + 0.045 * aShade), uWash * aWash * (1.0 - 0.75 * hi.a));
	vColor = c;
	gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`;
const cityFrag = /* glsl */ `
varying vec3 vColor;
void main() { gl_FragColor = vec4(vColor, 1.0); }`;

const lineVert = /* glsl */ `
uniform float uPlan;
void main() {
	vec3 p = position;
	if (p.y > 0.0) p.y *= mix(1.0, 0.06, uPlan);
	gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`;
const flatFrag = /* glsl */ `
uniform vec3 uColor; uniform float uAlpha;
void main() { gl_FragColor = vec4(uColor, uAlpha); }`;

const shadowVert = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const shadowFrag = /* glsl */ `
uniform sampler2D uTex; uniform float uA; uniform vec3 uColor;
varying vec2 vUv;
void main() { gl_FragColor = vec4(uColor, texture2D(uTex, vUv).a * uA); }`;

const ensVert = /* glsl */ `
attribute float aS; attribute vec2 aO;
uniform float uUnc;
varying float vS;
void main() {
	vec3 p = position;
	p.y *= mix(1.0, aS, uUnc);
	p.xz += aO * uUnc;
	vS = aS;
	gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`;
const ensFrag = /* glsl */ `
uniform vec3 uColor; uniform float uAlpha;
varying float vS;
void main() { gl_FragColor = vec4(uColor, uAlpha * (1.0 - 2.2 * abs(vS - 1.0))); }`;

const barVert = /* glsl */ `
attribute float aM;
uniform float uUnc;
void main() {
	vec3 p = position;
	p.y = aM + (p.y - aM) * smoothstep(0.0, 1.0, uUnc);
	gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`;

const cloudVert = /* glsl */ `
attribute vec3 aG; attribute float aSeed;
uniform float uUnc; uniform float uTime; uniform float uPx;
varying float vA;
void main() {
	float s = smoothstep(0.0, 1.0, uUnc);
	vec3 w = vec3(sin(uTime * 0.9 + aSeed * 6.283), cos(uTime * 0.7 + aSeed * 9.1), sin(uTime * 0.8 + aSeed * 4.7));
	vec3 p = position + aG * s + w * 0.08 * s;
	float r = length(aG / vec3(0.6, 1.0, 0.6));
	vA = exp(-r * r * 0.35);
	gl_PointSize = uPx * (0.55 + 0.6 * aSeed);
	gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`;
const cloudFrag = /* glsl */ `
uniform vec3 uColor; uniform float uAlpha;
varying float vA;
void main() {
	vec2 d = gl_PointCoord - 0.5;
	float r = length(d) * 2.0;
	if (r > 1.0) discard;
	gl_FragColor = vec4(uColor, (1.0 - r * r) * uAlpha * (0.25 + 0.75 * vA));
}`;

const carVert = /* glsl */ `
attribute vec3 aA; attribute vec3 aB; attribute float aSpd; attribute float aPh; attribute vec3 aCol;
uniform float uTime; uniform float uPx;
varying vec3 vC;
void main() {
	float f = fract(aPh + uTime * aSpd);
	vec3 p = mix(aA, aB, f);
	vC = aCol;
	gl_PointSize = uPx;
	gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`;
const carFrag = /* glsl */ `
uniform float uAlpha;
varying vec3 vC;
void main() {
	vec2 q = abs(gl_PointCoord - 0.5);
	if (max(q.x, q.y) > 0.36) discard;
	float edge = step(0.3, max(q.x, q.y));
	gl_FragColor = vec4(mix(vC, vec3(0.12, 0.14, 0.16), edge * 0.45), uAlpha);
}`;

const ringVert = /* glsl */ `
attribute float aPh;
uniform float uTime; uniform vec3 uC;
varying float vF;
void main() {
	float f = fract(uTime * 0.42 + aPh);
	vF = f;
	vec3 p = position;
	p.xz = uC.xz + (p.xz - uC.xz) * (1.0 + f * 2.4);
	gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`;
const ringFrag = /* glsl */ `
uniform vec3 uColor; uniform float uAlpha;
varying float vF;
void main() { gl_FragColor = vec4(uColor, uAlpha * (1.0 - vF)); }`;

const EX3 = /* glsl */ `
uniform vec3 cExHi; uniform vec3 cExMid; uniform vec3 cExLo;
vec3 ex3(float q) { return q < 0.5 ? mix(cExHi, cExMid, q * 2.0) : mix(cExMid, cExLo, (q - 0.5) * 2.0); }`;

const tubeVert = /* glsl */ `
attribute float aLen; attribute float aD0; attribute float aKind; attribute float aOrder;
uniform float uPlan;
varying float vD; varying float vT; varying float vKind; varying float vOrder;
void main() {
	vT = uv.x; vD = aD0 + uv.x * aLen; vKind = aKind; vOrder = aOrder;
	vec3 p = position;
	p.y *= mix(1.0, 0.06, uPlan);
	gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`;
const tubeFrag = /* glsl */ `
uniform float uTime; uniform float uNet; uniform float uEx; uniform float uLearn;
uniform float uRevealHeat; uniform float uRevealPower; uniform float uLearnP; uniform float uMaxD; uniform float uExMix;
uniform vec3 cHeat; uniform vec3 cPower; uniform vec3 cLearn;
${EX3}
varying float vD; varying float vT; varying float vKind; varying float vOrder;
float dash(float x) { float f = fract(x); return smoothstep(0.0, 0.1, f) * (1.0 - smoothstep(0.38, 0.5, f)); }
void main() {
	vec3 c; float a;
	float q = clamp(vD / uMaxD, 0.0, 1.0);
	if (vKind < 0.5) {
		if (vD > uRevealHeat * uMaxD) discard;
		vec3 n = mix(cHeat * 0.86, mix(cHeat, vec3(1.0), 0.55), dash(vD * 0.6 - uTime * 0.8));
		c = mix(n, ex3(q), uExMix);
		a = max(uNet, uEx);
	} else if (vKind < 1.5) {
		if (vT > uRevealPower) discard;
		vec3 n = mix(cPower * 0.9, mix(cPower, vec3(1.0), 0.6), dash(vD * 0.8 - uTime * 1.1));
		c = mix(n, cExHi, uExMix);
		a = max(uNet, uEx);
	} else if (vKind < 2.5) {
		float r = clamp(uLearnP * 2.6 - vOrder * 0.3, 0.0, 1.0);
		if (vT > r) discard;
		float pulse = smoothstep(0.84, 1.0, fract(vT * 2.0 - uTime * 0.55));
		c = mix(cLearn, vec3(1.0), pulse * 0.7);
		a = uLearn;
	} else if (vKind < 3.5) {
		if (vD > uRevealHeat * uMaxD + 0.01) discard;
		c = mix(cHeat * 0.62, ex3(q) * 0.8, uExMix);
		a = max(uNet, uEx);
	} else {
		if (uRevealPower < 0.02) discard;
		c = mix(cPower * 0.6, cExHi * 0.85, uExMix);
		a = max(uNet, uEx);
	}
	if (a < 0.01) discard;
	gl_FragColor = vec4(c, a);
}`;

const exGroundVert = /* glsl */ `
varying vec2 vW;
void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const exGroundFrag = /* glsl */ `
uniform vec2 uSrc; uniform float uEx; uniform vec3 uBg;
${EX3}
varying vec2 vW;
void main() {
	float d = length(vW - uSrc);
	float q = clamp(d / 25.0, 0.0, 0.999);
	float band = floor(q * 6.0) / 5.0;
	vec3 c = mix(ex3(band), uBg, 0.32);
	float edge = abs(fract(q * 6.0) - 0.5) * 2.0;
	float line = smoothstep(0.93, 0.985, edge);
	float a = uEx * (0.42 - 0.22 * band);
	c = mix(c, ex3(band) * 0.7, line * 0.8);
	a = max(a, uEx * 0.7 * line);
	gl_FragColor = vec4(c, a);
}`;

const hatchVert = /* glsl */ `
varying vec2 vUv; varying vec2 vW;
void main() { vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const hatchFrag = /* glsl */ `
uniform float uA; uniform vec3 uColor; uniform vec2 uSize;
varying vec2 vUv; varying vec2 vW;
void main() {
	vec2 e = min(vUv, 1.0 - vUv) * uSize;
	float border = 1.0 - smoothstep(0.04, 0.08, min(e.x, e.y));
	float f = fract((vW.x + vW.y) * 1.6);
	float stripe = smoothstep(0.44, 0.5, f) * (1.0 - smoothstep(0.58, 0.64, f));
	float a = uA * max(border * 0.85, stripe * 0.26 + 0.06);
	gl_FragColor = vec4(uColor, a);
}`;

// ---------------------------------------------------------------- scene

function rng(seed: number) {
	let s = seed >>> 0;
	return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

export function createCity(canvas: HTMLCanvasElement, opts: { preserve?: boolean } = {}): CityHandle {
	const rand = rng(7);
	const gauss = () => {
		const u = Math.max(1e-6, rand());
		const v = rand();
		return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
	};

	const renderer = new THREE.WebGLRenderer({
		canvas,
		antialias: true,
		alpha: false,
		powerPreference: 'high-performance',
		preserveDrawingBuffer: !!opts.preserve
	});
	renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
	const bg = new THREE.Color(palette.paper);
	renderer.setClearColor(bg, 1);

	const scene = new THREE.Scene();
	const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 300);
	const disposables: { dispose(): void }[] = [];
	const track = <T extends { dispose(): void }>(o: T) => (disposables.push(o), o);

	const faces: THREE.BufferGeometry[] = [];
	const edges: THREE.BufferGeometry[] = [];
	const fine = new Lines(); // facade mullions, louvres, railings, strata hatching
	const paintL = new Lines(); // white ground markings, PV cell lines
	const loops = new Lines(); // ground loop in the plinth section
	const ensSrc: { g: THREE.BufferGeometry; b: Building }[] = [];

	const add = (g: THREE.BufferGeometry, hex: string, id: number, o: AddOpts = {}) => {
		faces.push(paint(g, hex, id, o));
		if (o.edge !== false) edges.push(new THREE.EdgesGeometry(g, o.angle ?? 28));
		g.dispose();
	};

	// ---- plinth: ground slab, soil strata in section, dark foot
	const P = PLINTH;
	add(box(P * 2, 0.14, P * 2, 0, -0.14, 0), '#dbe1d9', 0, { wash: 0.55 });
	const strata: [number, string][] = [
		[0.32, '#5e5c55'],
		[0.6, '#7d786c'],
		[0.5, '#959083'],
		[1.0, '#59616a']
	];
	let yTop = -0.14;
	for (const [h, c] of strata) {
		add(box(P * 2, h, P * 2, 0, yTop - h, 0), c, 0, { wash: 0 });
		const y0 = yTop - h;
		// hatching on the two visible section faces
		const n = Math.round(h * 26);
		for (let i = 0; i < n; i++) {
			const y = y0 + 0.06 + rand() * (h - 0.12);
			const u = -P + 0.3 + rand() * (P * 2 - 0.9);
			const l = 0.12 + rand() * 0.35;
			fine.seg([u, y, P + 0.004], [u + l, y, P + 0.004]);
			fine.seg([P + 0.004, y, u], [P + 0.004, y, u + l]);
		}
		yTop = y0;
	}
	add(box(P * 2 + 0.7, 0.3, P * 2 + 0.7, 0, -BASE, 0), '#1f2529', 0, { wash: 0 });
	// ground loop: U-tubes under the park, cut by the front section face
	for (const xb of [-12.6, -11.35, -10.1, -8.85]) {
		const z = P + 0.006;
		const bot = -2.25;
		loops.seg([xb - 0.08, -0.14, z], [xb - 0.08, bot, z]);
		loops.seg([xb + 0.08, -0.14, z], [xb + 0.08, bot, z]);
		loops.poly([
			[xb - 0.08, bot, z],
			[xb - 0.05, bot - 0.06, z],
			[xb + 0.05, bot - 0.06, z],
			[xb + 0.08, bot, z]
		]);
	}
	loops.seg([-12.68, -0.2, P + 0.006], [-8.77, -0.2, P + 0.006]);

	// ---- roads, kerbs, lane marks, crossings
	const ROAD = '#c3cac4';
	const inter: [number, number][] = [
		[0, 0],
		[-7, 0],
		[0, 7.5]
	];
	const nearX = (x: number, z: number) => inter.some(([ix, iz]) => Math.abs(x - ix) < 1.5 && Math.abs(z - iz) < 1.5);
	for (const r of roads) {
		const [x0, z0] = r.from;
		const [x1, z1] = r.to;
		const horiz = z0 === z1;
		const len = Math.abs(horiz ? x1 - x0 : z1 - z0);
		add(horiz ? box(len, 0.02, 1.4, (x0 + x1) / 2, 0, z0) : box(1.4, 0.021, len, x0, 0, (z0 + z1) / 2), ROAD, 0, { wash: 0.7, edge: false });
		for (const side of [-1, 1]) {
			const kerb = horiz ? box(len, 0.04, 0.28, (x0 + x1) / 2, 0, z0 + side * 0.84) : box(0.28, 0.041, len, x0 + side * 0.84, 0, (z0 + z1) / 2);
			add(kerb, '#e8ece6', 0, { wash: 0.7, edge: false });
		}
		for (let s = 0.7; s < len - 0.5; s += 1.3) {
			const x = horiz ? Math.min(x0, x1) + s : x0;
			const z = horiz ? z0 : Math.min(z0, z1) + s;
			if (nearX(x, z)) continue;
			add(horiz ? box(0.6, 0.006, 0.06, x, 0.02, z) : box(0.06, 0.006, 0.6, x, 0.021, z), '#f7f8f4', 0, { wash: 0.8, edge: false });
		}
	}
	const arms: Record<string, [number, number][]> = {
		'0,0': [[1, 0], [-1, 0], [0, 1], [0, -1]],
		'-7,0': [[1, 0], [-1, 0], [0, 1]],
		'0,7.5': [[1, 0], [0, 1], [0, -1]]
	};
	for (const [ix, iz] of inter) {
		for (const [dx, dz] of arms[`${ix},${iz}`]) {
			for (let k = 0; k < 5; k++) {
				const o = 1.05 + k * 0.22;
				const g = dx !== 0 ? box(0.11, 0.006, 1.15, ix + dx * o, 0.021, iz) : box(1.15, 0.006, 0.11, ix, 0.021, iz + dz * o);
				add(g, '#f7f8f4', 0, { wash: 0.8, edge: false });
			}
		}
	}

	// ---- grounds: playing field with track, park, parking
	const fx = (field.x0 + field.x1) / 2;
	const fz = (field.z0 + field.z1) / 2;
	add(box(field.x1 - field.x0, 0.03, field.z1 - field.z0, fx, 0, fz), '#b9cfb0', 0, { wash: 0.85 });
	{
		const stadium = (hw: number, hl: number) => {
			const s = new THREE.Shape();
			s.moveTo(-hw, -hl);
			s.absarc(0, -hl, hw, Math.PI, 0, false);
			s.lineTo(hw, hl);
			s.absarc(0, hl, hw, 0, Math.PI, false);
			s.closePath();
			return s;
		};
		const outer = stadium(2.65, 0.55);
		const inner = stadium(1.95, 0.55);
		outer.holes.push(new THREE.Path(inner.getPoints(24)));
		const g = new THREE.ShapeGeometry(outer, 24);
		g.rotateX(-Math.PI / 2);
		g.translate(fx, 0.034, fz);
		add(g, '#c39b93', 0, { wash: 0.85, edge: false });
		const lane = stadium(2.3, 0.55).getPoints(30).map((p) => [fx + p.x, 0.04, fz - p.y]);
		paintL.poly(lane, true);
		paintL.poly(stadium(1.95, 0.55).getPoints(30).map((p) => [fx + p.x, 0.04, fz - p.y]), true);
		paintL.seg([fx - 1.95, 0.04, fz], [fx + 1.95, 0.04, fz]);
		paintL.circle(fx, 0.04, fz, 0.45, 28);
	}
	add(box(park.x1 - park.x0, 0.025, park.z1 - park.z0, (park.x0 + park.x1) / 2, 0, (park.z0 + park.z1) / 2), '#c8d9c0', 0, { wash: 0.85 });
	for (const [x, z] of boreholes) {
		add(new THREE.CylinderGeometry(0.17, 0.17, 0.12, 12).translate(x, 0.06, z), '#5f6b74', 0, { wash: 0.6, edge: false });
		add(new THREE.CylinderGeometry(0.08, 0.08, 0.05, 10).translate(x, 0.14, z), '#d8435a', 0, { wash: 0.6, edge: false });
	}
	const lot = { x0: 1.6, x1: 12.8, z0: 5.25, z1: 6.75 };
	add(box(lot.x1 - lot.x0, 0.024, lot.z1 - lot.z0, (lot.x0 + lot.x1) / 2, 0, (lot.z0 + lot.z1) / 2), '#cdd3cd', 0, { wash: 0.75, edge: false });
	for (let x = lot.x0 + 0.1; x <= lot.x1; x += 0.93) paintL.seg([x, 0.03, lot.z0 + 0.05], [x, 0.03, lot.z1 - 0.45]);
	const carColors = ['#9aa6b0', '#f1f2ee', '#3f4a54', '#b5aa9c', '#6f8196', '#d9dcd6', '#55626d'];
	[0, 1, 3, 4, 6, 8, 9, 11].forEach((k, i) => {
		const x = lot.x0 + 0.1 + 0.465 + k * 0.93;
		if (x > lot.x1 - 0.3) return;
		const c = carColors[i % carColors.length];
		add(box(0.46, 0.2, 0.82, x, 0.03, lot.z0 + 0.55), c, 0, { wash: 0.9, edge: false });
		add(box(0.4, 0.15, 0.44, x, 0.23, lot.z0 + 0.58), i % 2 ? '#3d4852' : '#4f5c67', 0, { wash: 0.9, edge: false });
	});

	// ---- street furniture: lamps, benches
	const lamps: [number, number, number, number][] = [
		[-12, 0.95, 0, 1],
		[-4, 0.95, 0, 1],
		[4.5, -0.95, 0, -1],
		[10.5, -0.95, 0, -1],
		[0.95, -10.5, 1, 0],
		[0.95, -4.5, 1, 0],
		[-0.95, 4, -1, 0],
		[-0.95, 11.5, -1, 0],
		[4, 8.45, 0, 1],
		[9, 6.55, 0, -1],
		[13, 8.45, 0, 1],
		[-6.05, 4.5, 1, 0],
		[-6.05, 11, 1, 0]
	];
	for (const [x, z, dx, dz] of lamps) {
		add(box(0.05, 1.45, 0.05, x, 0, z), '#68727a', 0, { edge: false });
		add(box(dx ? 0.38 : 0.04, 0.035, dz ? 0.38 : 0.04, x - dx * 0.17, 1.42, z - dz * 0.17), '#68727a', 0, { edge: false });
		add(box(0.13, 0.045, 0.13, x - dx * 0.34, 1.38, z - dz * 0.34), '#59636b', 0, { edge: false });
	}
	for (const [x, z, rot] of [
		[-11.6, 9.0, 0],
		[-9.8, 9.0, 0],
		[2.2, -1.5, 0],
		[1.4, -6.6, 1]
	] as [number, number, number][]) {
		add(rot ? box(0.18, 0.12, 0.62, x, 0.12, z) : box(0.62, 0.12, 0.18, x, 0.12, z), '#a3927c', 0, { edge: false });
		add(rot ? box(0.04, 0.24, 0.62, x - 0.08, 0.24, z) : box(0.62, 0.24, 0.04, x, 0.24, z - 0.08), '#a3927c', 0, { edge: false });
	}

	// ---- buildings
	const ribbons = (b: Building, y0: number, step: number, gh: number, inset: number, mull: number, col: string) => {
		const zf = b.z + b.d / 2;
		const xf = b.x + b.w / 2;
		for (let y = y0; y + gh < b.h - 0.35; y += step) {
			add(box(b.w - 2 * inset, gh, 0.05, b.x, y, zf + 0.012), col, b.id, { edge: false });
			add(box(0.05, gh, b.d - 2 * inset, xf + 0.012, y, b.z), col, b.id, { edge: false });
			for (let u = -b.w / 2 + inset + mull; u < b.w / 2 - inset - 0.05; u += mull) fine.seg([b.x + u, y, zf + 0.04], [b.x + u, y + gh, zf + 0.04]);
			for (let u = -b.d / 2 + inset + mull; u < b.d / 2 - inset - 0.05; u += mull) fine.seg([xf + 0.04, y, b.z + u], [xf + 0.04, y + gh, b.z + u]);
		}
	};
	const punched = (b: Building, y0: number, step: number, ww: number, wh: number, pitch: number, col: string, yMax = b.h - 0.5) => {
		const zf = b.z + b.d / 2;
		const xf = b.x + b.w / 2;
		for (let y = y0; y + wh < yMax; y += step) {
			const nz = Math.floor((b.w - 0.4) / pitch);
			for (let i = 0; i < nz; i++) add(box(ww, wh, 0.04, b.x - ((nz - 1) * pitch) / 2 + i * pitch, y, zf + 0.012), col, b.id, { edge: false });
			const nx = Math.floor((b.d - 0.4) / pitch);
			for (let i = 0; i < nx; i++) add(box(0.04, wh, ww, xf + 0.012, y, b.z - ((nx - 1) * pitch) / 2 + i * pitch), col, b.id, { edge: false });
		}
	};
	const parapet = (b: Building) => {
		const y = b.h;
		const t = 0.07;
		add(box(b.w, 0.2, t, b.x, y, b.z - b.d / 2 + t / 2), colorOf[b.kind], b.id, { edge: false });
		add(box(b.w, 0.2, t, b.x, y, b.z + b.d / 2 - t / 2), colorOf[b.kind], b.id, { edge: false });
		add(box(t, 0.2, b.d - 2 * t, b.x - b.w / 2 + t / 2, y, b.z), colorOf[b.kind], b.id, { edge: false });
		add(box(t, 0.2, b.d - 2 * t, b.x + b.w / 2 - t / 2, y, b.z), colorOf[b.kind], b.id, { edge: false });
		fine.poly(
			[
				[b.x - b.w / 2 + t, y + 0.2, b.z - b.d / 2 + t],
				[b.x + b.w / 2 - t, y + 0.2, b.z - b.d / 2 + t],
				[b.x + b.w / 2 - t, y + 0.2, b.z + b.d / 2 - t],
				[b.x - b.w / 2 + t, y + 0.2, b.z + b.d / 2 - t]
			],
			true
		);
	};
	const acUnit = (x: number, y: number, z: number, id: number) => {
		add(box(0.62, 0.32, 0.5, x, y, z), METAL, id);
		add(new THREE.CylinderGeometry(0.17, 0.17, 0.03, 18).translate(x, y + 0.33, z), '#5b656d', id, { edge: false });
		const spin = 3 + ((x * 7 + z * 3) % 2);
		for (const r of [0, Math.PI / 2]) {
			add(new THREE.BoxGeometry(0.3, 0.02, 0.05).rotateY(r).translate(x, y + 0.36, z), '#dfe4e7', id, { edge: false, spin, fan: [x, z] });
		}
	};
	const pvRows = (b: Building, y: number) => {
		const rows = Math.max(1, Math.floor((b.d - 0.8) / 0.72));
		const cols = Math.max(1, Math.floor((b.w - 0.8) / 0.98));
		const x0 = b.x - ((cols - 1) * 0.98) / 2;
		const z0 = b.z - ((rows - 1) * 0.72) / 2;
		const tilt = -0.42;
		const m = new THREE.Matrix4();
		const v = new THREE.Vector3();
		for (let i = 0; i < cols; i++)
			for (let j = 0; j < rows; j++) {
				if (b.kind === 'plant' && i < 2 && j === 0) continue;
				const cx = x0 + i * 0.98;
				const cz = z0 + j * 0.72;
				m.makeRotationX(tilt).premultiply(new THREE.Matrix4().makeTranslation(cx, y + 0.24, cz));
				add(new THREE.BoxGeometry(0.88, 0.04, 0.5).applyMatrix4(m), '#25324f', b.id, { wash: 0.85 });
				add(box(0.04, 0.22, 0.04, cx - 0.36, y, cz + 0.12), '#7d878f', b.id, { edge: false });
				add(box(0.04, 0.22, 0.04, cx + 0.36, y, cz + 0.12), '#7d878f', b.id, { edge: false });
				const p = (a: number, c: number) => v.set(a, 0.022, c).applyMatrix4(m).toArray();
				for (const a of [-0.22, 0, 0.22]) paintCells.seg(p(a, -0.25), p(a, 0.25));
				paintCells.seg(p(-0.44, 0), p(0.44, 0));
			}
	};
	const paintCells = new Lines();

	for (const b of buildings) {
		if (b.kind === 'tank') {
			const g = new THREE.CylinderGeometry(b.w / 2, b.w / 2, b.h, 28).translate(b.x, b.h / 2, b.z);
			ensSrc.push({ g: g.clone(), b });
			add(g, colorOf.tank, b.id, { angle: 30, ao: true });
			for (const y of [0.8, 1.6, 2.4]) add(new THREE.CylinderGeometry(b.w / 2 + 0.025, b.w / 2 + 0.025, 0.06, 28).translate(b.x, y, b.z), '#b8c1c7', b.id, { angle: 30 });
			add(new THREE.CylinderGeometry(b.w / 2 - 0.2, b.w / 2, 0.22, 28).translate(b.x, b.h + 0.11, b.z), '#cdd4d8', b.id, { angle: 30 });
			// ladder on the lit side
			const lx = b.x + b.w / 2 + 0.03;
			fine.seg([lx, 0, b.z - 0.12], [lx, b.h, b.z - 0.12]);
			fine.seg([lx, 0, b.z + 0.12], [lx, b.h, b.z + 0.12]);
			for (let y = 0.2; y < b.h; y += 0.22) fine.seg([lx, y, b.z - 0.12], [lx, y, b.z + 0.12]);
			continue;
		}
		const body = box(b.w, b.h, b.d, b.x, 0, b.z);
		ensSrc.push({ g: body.clone(), b });
		add(body, colorOf[b.kind], b.id, { ao: true });
		const zf = b.z + b.d / 2;

		if (b.kind === 'office') {
			add(box(b.w + 0.08, 0.9, b.d + 0.08, b.x, 0, b.z), '#cfd6db', b.id, { ao: true });
			ribbons(b, 1.25, 1.0, 0.62, 0.18, 0.42, b.h > 10 ? GLASS : GLASS_LT);
			add(box(1.0, 0.7, 0.04, b.x, 0.02, zf + 0.06), DARK, b.id, { edge: false });
			parapet(b);
			if (!b.pv) {
				add(box(1.0, 0.7, 1.0, b.x - b.w / 4, b.h, b.z - b.d / 4), '#d3d9dd', b.id);
				acUnit(b.x + b.w / 4, b.h, b.z + b.d / 5, b.id);
				acUnit(b.x + b.w / 4, b.h, b.z - b.d / 5, b.id);
			} else pvRows(b, b.h);
		}
		if (b.kind === 'apartment') {
			punched(b, 0.55, 0.95, 0.42, 0.5, 0.62, GLASS_LT);
			for (let y = 0.95; y < b.h - 0.3; y += 0.95) {
				add(box(b.w * 0.86, 0.06, 0.32, b.x, y, zf + 0.16), '#f5f6f3', b.id, { edge: false });
				fine.seg([b.x - b.w * 0.43, y + 0.28, zf + 0.32], [b.x + b.w * 0.43, y + 0.28, zf + 0.32]);
			}
			for (const dx of [-b.w / 4, b.w / 4]) add(box(0.5, 0.75, 0.04, b.x + dx, 0, zf + 0.33), DARK, b.id, { edge: false });
			parapet(b);
			pvRows(b, b.h);
		}
		if (b.kind === 'house') {
			add(gable(b.w, b.d, 1.0, b.x, b.h, b.z), '#7f8d9b', b.id);
			add(box(0.26, 0.7, 0.26, b.x + b.w / 4, b.h + 0.2, b.z - b.d / 4), '#b9a99a', b.id);
			add(box(0.42, 0.78, 0.04, b.x - b.w / 4, 0, zf + 0.012), '#55636e', b.id, { edge: false });
			add(box(0.5, 0.42, 0.04, b.x + b.w / 5, 0.6, zf + 0.012), GLASS_LT, b.id, { edge: false });
			add(box(0.04, 0.42, 0.55, b.x + b.w / 2 + 0.012, 0.6, b.z), GLASS_LT, b.id, { edge: false });
			add(box(0.9, 0.05, 0.6, b.x - b.w / 4, 0, zf + 0.3), '#d6dad3', b.id, { edge: false });
		}
		if (b.kind === 'school') {
			ribbons(b, 0.55, 1.05, 0.55, 0.25, 0.5, GLASS_LT);
			parapet(b);
			if (b.pv) pvRows(b, b.h);
			else acUnit(b.x, b.h, b.z, b.id);
			if (b.w > 5) {
				add(box(1.8, 0.08, 0.8, b.x + 1.5, 1.05, zf + 0.4), '#f2f4f1', b.id);
				add(box(0.06, 1.05, 0.06, b.x + 0.7, 0, zf + 0.75), '#8a949b', b.id, { edge: false });
				add(box(0.06, 1.05, 0.06, b.x + 2.3, 0, zf + 0.75), '#8a949b', b.id, { edge: false });
				add(box(0.9, 0.75, 0.04, b.x + 1.5, 0, zf + 0.012), DARK, b.id, { edge: false });
			}
		}
		if (b.kind === 'hospital') {
			punched(b, 0.6, 0.9, 0.36, 0.42, 0.5, '#8ea4b5');
			parapet(b);
			if (b.h > 4.5) {
				paintL.circle(b.x, b.h + 0.02, b.z - 1.4, 0.62, 36);
				paintL.seg([b.x - 0.22, b.h + 0.02, b.z - 1.7], [b.x - 0.22, b.h + 0.02, b.z - 1.1]);
				paintL.seg([b.x + 0.22, b.h + 0.02, b.z - 1.7], [b.x + 0.22, b.h + 0.02, b.z - 1.1]);
				paintL.seg([b.x - 0.22, b.h + 0.02, b.z - 1.4], [b.x + 0.22, b.h + 0.02, b.z - 1.4]);
				add(box(0.8, 0.04, 0.26, b.x, b.h, b.z + 1.3), '#d8435a', b.id, { edge: false });
				add(box(0.26, 0.04, 0.8, b.x, b.h, b.z + 1.3), '#d8435a', b.id, { edge: false });
				add(box(1.6, 0.08, 0.9, b.x, 1.1, zf + 0.45), '#f6f7f5', b.id);
				for (const dx of [-0.7, 0.7]) add(box(0.06, 1.1, 0.06, b.x + dx, 0, zf + 0.85), '#8a949b', b.id, { edge: false });
				add(box(1.0, 0.85, 0.04, b.x, 0, zf + 0.012), DARK, b.id, { edge: false });
			} else if (b.w > 4.5) {
				acUnit(b.x - 1.4, b.h, b.z, b.id);
				acUnit(b.x + 1.4, b.h, b.z, b.id);
			}
			if (b.pv) pvRows(b, b.h);
		}
		if (b.kind === 'plant') {
			const xf = b.x + b.w / 2;
			for (let y = 0.5; y < b.h - 0.4; y += 0.12) fine.seg([xf + 0.01, y, b.z - 1.1], [xf + 0.01, y, b.z + 0.2]);
			add(box(1.3, 1.5, 0.04, b.x + 0.8, 0, zf + 0.012), '#9aa4ab', b.id);
			for (let y = 0.15; y < 1.5; y += 0.14) fine.seg([b.x + 0.15, y, zf + 0.04], [b.x + 1.45, y, zf + 0.04]);
			for (const dx of [-1.2, -0.2]) add(new THREE.CylinderGeometry(0.2, 0.25, 2.3, 14).translate(b.x + dx, b.h + 1.15, b.z - 0.9), '#aab4ba', b.id, { angle: 40 });
			for (const dx of [-1.2, -0.2]) add(new THREE.CylinderGeometry(0.23, 0.23, 0.12, 14).translate(b.x + dx, b.h + 2.2, b.z - 0.9), '#8e979e', b.id, { angle: 40 });
			acUnit(b.x + 1.2, b.h, b.z - 0.75, b.id);
			acUnit(b.x + 1.95, b.h, b.z - 0.75, b.id);
			// pipe bridge to the tanks
			for (const tx of [-12.4, -10.3]) {
				add(new THREE.CylinderGeometry(0.11, 0.11, 2.2, 10).rotateX(Math.PI / 2).translate(tx, 2.1, b.z + b.d / 2 + 0.9), METAL, b.id, { angle: 40 });
			}
			if (b.pv) pvRows(b, b.h);
		}
	}
	// substation that collects rooftop power
	add(box(0.9, 0.75, 0.7, substation[0], 0, substation[2]), METAL, 0, { ao: true });
	for (const dx of [-0.25, 0.05, 0.35]) add(new THREE.CylinderGeometry(0.05, 0.05, 0.3, 8).translate(substation[0] + dx, 0.9, substation[2]), '#e2e6e8', 0, { edge: false });
	fine.poly(
		[
			[substation[0] - 0.7, 0.55, substation[2] - 0.6],
			[substation[0] + 0.7, 0.55, substation[2] - 0.6],
			[substation[0] + 0.7, 0.55, substation[2] + 0.6],
			[substation[0] - 0.7, 0.55, substation[2] + 0.6]
		],
		true
	);

	const allTrees: [number, number, number][] = [
		...trees,
		[2.4, 1.6, 0.42],
		[5.6, 1.5, 0.42],
		[8.4, 1.5, 0.42],
		[12, 1.5, 0.42],
		[-2.2, -1.5, 0.42],
		[-5, -1.5, 0.42],
		[-1.6, -12.4, 0.45],
		[1.6, 9.6, 0.42],
		[1.6, 11.2, 0.42],
		[-5.5, 1.6, 0.42]
	];
	for (const [x, z, r] of allTrees) {
		add(box(0.1, 0.45, 0.1, x, 0, z), '#7a8076', 0, { edge: false });
		const canopy =
			r > 0.62 ? new THREE.IcosahedronGeometry(r, 1).translate(x, 0.45 + r * 0.8, z) : new THREE.ConeGeometry(r, r * 2.6, 8).translate(x, 0.4 + r * 1.3, z);
		add(canopy, r > 0.62 ? '#a3bc9d' : '#8dac96', 0, { angle: 35 });
	}

	// wind turbine tower (blades are a separate moving mesh)
	add(new THREE.CylinderGeometry(0.09, 0.2, turbine.h, 12).translate(turbine.x, turbine.h / 2, turbine.z), '#eef0ed', 0, { angle: 40 });
	add(box(0.32, 0.32, 0.75, turbine.x, turbine.h - 0.15, turbine.z), '#e3e7e4', 0);

	// ---- merge the static city
	const hiData = new Uint8Array(HI_N * 4);
	const hiTex = track(new THREE.DataTexture(hiData, HI_N, 1, THREE.RGBAFormat));
	hiTex.needsUpdate = true;
	const cityUniforms = {
		uPlan: { value: 0 },
		uWash: { value: 0 },
		uTime: { value: 0 },
		uBg: { value: bg.clone() },
		uHi: { value: hiTex }
	};
	const cityMat = track(new THREE.ShaderMaterial({ vertexShader: cityVert, fragmentShader: cityFrag, uniforms: cityUniforms, side: THREE.DoubleSide }));
	const cityGeo = track(mergeGeometries(faces, false)!);
	faces.forEach((g) => g.dispose());
	scene.add(new THREE.Mesh(cityGeo, cityMat));

	const lineSet = (geo: THREE.BufferGeometry, color: string, alpha: number, order: number) => {
		const u = { uPlan: cityUniforms.uPlan, uColor: { value: new THREE.Color(color) }, uAlpha: { value: alpha } };
		const mat = track(new THREE.ShaderMaterial({ vertexShader: lineVert, fragmentShader: flatFrag, uniforms: u, transparent: true, depthWrite: false }));
		const mesh = new THREE.LineSegments(track(geo), mat);
		mesh.renderOrder = order;
		scene.add(mesh);
		return { mesh, u };
	};
	const edgeGeo = mergeGeometries(edges, false)!;
	edges.forEach((g) => g.dispose());
	const edgeSet = lineSet(edgeGeo, palette.ink, 0.62, 3);
	const fineSet = lineSet(fine.geometry(), palette.ink, 0.26, 3);
	const paintSet = lineSet(paintL.geometry(), '#fbfcf9', 0.9, 2);
	const cellSet = lineSet(paintCells.geometry(), '#c9d3e6', 0.5, 3);
	const loopSet = lineSet(loops.geometry(), palette.heat, 0.75, 3);

	// ---- baked soft shadows + contact occlusion
	const SH = 1024;
	const shCanvas = document.createElement('canvas');
	shCanvas.width = shCanvas.height = SH;
	const ctx = shCanvas.getContext('2d')!;
	const toPx = (x: number, z: number): [number, number] => [((x + P) / (2 * P)) * SH, ((z + P) / (2 * P)) * SH];
	const fillPoly = (pts: [number, number][]) => {
		ctx.beginPath();
		pts.forEach(([x, z], i) => {
			const [px, py] = toPx(x, z);
			if (i) ctx.lineTo(px, py);
			else ctx.moveTo(px, py);
		});
		ctx.closePath();
		ctx.fill();
	};
	const foot = (b: Building, e = 0): [number, number][] => [
		[b.x - b.w / 2 - e, b.z - b.d / 2 - e],
		[b.x + b.w / 2 + e, b.z - b.d / 2 - e],
		[b.x + b.w / 2 + e, b.z + b.d / 2 + e],
		[b.x - b.w / 2 - e, b.z + b.d / 2 + e]
	];
	ctx.filter = 'blur(9px)';
	ctx.fillStyle = 'rgba(0,0,0,0.30)';
	for (const b of buildings) {
		const h = b.h + (b.kind === 'house' ? 1 : 0);
		const s = SHADOW_DIR.clone().multiplyScalar(h * 0.62);
		const f = foot(b);
		fillPoly(hull(f.concat(f.map(([x, z]) => [x + s.x, z + s.y] as [number, number]))));
	}
	for (const [x, z, r] of allTrees) {
		const [px, py] = toPx(x + SHADOW_DIR.x * 0.7, z + SHADOW_DIR.y * 0.7);
		ctx.beginPath();
		ctx.ellipse(px, py, r * 36, r * 30, 0, 0, Math.PI * 2);
		ctx.fill();
	}
	ctx.filter = 'blur(4px)';
	ctx.fillStyle = 'rgba(0,0,0,0.32)';
	for (const b of buildings) fillPoly(foot(b, 0.1));
	const shTex = track(new THREE.CanvasTexture(shCanvas));
	const shUniforms = { uTex: { value: shTex }, uA: { value: 1 }, uColor: { value: new THREE.Color('#1c2a30') } };
	const shGeo = track(new THREE.PlaneGeometry(P * 2, P * 2).rotateX(-Math.PI / 2).translate(0, 0.062, 0));
	const shMat = track(new THREE.ShaderMaterial({ vertexShader: shadowVert, fragmentShader: shadowFrag, uniforms: shUniforms, transparent: true, depthWrite: false }));
	const shMesh = new THREE.Mesh(shGeo, shMat);
	shMesh.renderOrder = 1;
	scene.add(shMesh);

	// ---- turbine blades
	const bladeGeo = track(
		mergeGeometries(
			[0, 1, 2].map((i) => paint(new THREE.BoxGeometry(0.15, 2.6, 0.04).translate(0, 1.3, 0).rotateZ((i * 2 * Math.PI) / 3), '#f4f6f3', 0)),
			false
		)!
	);
	const blades = new THREE.Mesh(bladeGeo, cityMat);
	blades.position.set(turbine.x, turbine.h - 0.1, turbine.z + 0.46);
	scene.add(blades);

	// ---- moving traffic: square points that run along the lanes
	const lanes: { a: number[]; b: number[] }[] = [];
	for (const r of roads) {
		const [x0, z0] = r.from;
		const [x1, z1] = r.to;
		const horiz = z0 === z1;
		const o = 0.36;
		if (horiz) {
			lanes.push({ a: [x0, 0.12, z0 + o], b: [x1, 0.12, z0 + o] }, { a: [x1, 0.12, z0 - o], b: [x0, 0.12, z0 - o] });
		} else {
			lanes.push({ a: [x0 - o, 0.12, z0], b: [x0 - o, 0.12, z1] }, { a: [x0 + o, 0.12, z1], b: [x0 + o, 0.12, z0] });
		}
	}
	const nCars = 30;
	const cA = new Float32Array(nCars * 3);
	const cB = new Float32Array(nCars * 3);
	const cS = new Float32Array(nCars);
	const cP = new Float32Array(nCars);
	const cC = new Float32Array(nCars * 3);
	const tmpC = new THREE.Color();
	for (let i = 0; i < nCars; i++) {
		const l = lanes[i % lanes.length];
		cA.set(l.a, i * 3);
		cB.set(l.b, i * 3);
		const len = Math.hypot(l.b[0] - l.a[0], l.b[2] - l.a[2]);
		cS[i] = (0.7 + rand() * 0.5) / len;
		cP[i] = rand();
		tmpC.set(carColors[i % carColors.length]);
		cC.set([tmpC.r, tmpC.g, tmpC.b], i * 3);
	}
	const carGeo = track(new THREE.BufferGeometry());
	carGeo.setAttribute('position', new THREE.BufferAttribute(cA.slice(), 3));
	carGeo.setAttribute('aA', new THREE.BufferAttribute(cA, 3));
	carGeo.setAttribute('aB', new THREE.BufferAttribute(cB, 3));
	carGeo.setAttribute('aSpd', new THREE.BufferAttribute(cS, 1));
	carGeo.setAttribute('aPh', new THREE.BufferAttribute(cP, 1));
	carGeo.setAttribute('aCol', new THREE.BufferAttribute(cC, 3));
	const carUniforms = { uTime: cityUniforms.uTime, uPx: { value: 6 }, uAlpha: { value: 1 } };
	const carMat = track(new THREE.ShaderMaterial({ vertexShader: carVert, fragmentShader: carFrag, uniforms: carUniforms, transparent: true }));
	const cars = new THREE.Points(carGeo, carMat);
	cars.frustumCulled = false;
	cars.renderOrder = 2;
	scene.add(cars);

	// ---- uncertainty: ensemble outlines (K copies of each building's edges at different heights)
	const K = 9;
	const ensParts: THREE.BufferGeometry[] = [];
	for (const { g, b } of ensSrc) {
		const e = new THREE.EdgesGeometry(g, 28);
		g.dispose();
		const n = e.getAttribute('position').count;
		for (let k = 0; k < K; k++) {
			if (k === (K - 1) / 2) continue;
			const c = e.clone();
			const off = k - (K - 1) / 2;
			const s = 1 + off * 0.07 * (b.h > 4 ? 1 : 1.45);
			const ox = off * 0.035 + (rand() - 0.5) * 0.1;
			const oz = -off * 0.025 + (rand() - 0.5) * 0.1;
			c.setAttribute('aS', new THREE.BufferAttribute(new Float32Array(n).fill(s), 1));
			const o = new Float32Array(n * 2);
			for (let i = 0; i < n; i++) ((o[i * 2] = ox), (o[i * 2 + 1] = oz));
			c.setAttribute('aO', new THREE.BufferAttribute(o, 2));
			ensParts.push(c);
		}
		e.dispose();
	}
	const ensGeo = track(mergeGeometries(ensParts, false)!);
	ensParts.forEach((g) => g.dispose());
	const ensUniforms = { uUnc: { value: 0 }, uColor: { value: new THREE.Color(palette.unc) }, uAlpha: { value: 0 } };
	const ensMat = track(new THREE.ShaderMaterial({ vertexShader: ensVert, fragmentShader: ensFrag, uniforms: ensUniforms, transparent: true, depthWrite: false }));
	const ensMesh = new THREE.LineSegments(ensGeo, ensMat);
	ensMesh.renderOrder = 4;
	scene.add(ensMesh);

	// ---- uncertainty: cloud above roofs (starts as one point = one value) and an interval bar beside it
	const per = 170;
	const nPts = cloudBuildings.length * per;
	const pos = new Float32Array(nPts * 3);
	const gs = new Float32Array(nPts * 3);
	const seed = new Float32Array(nPts);
	const bars = new Lines();
	const barM: number[] = [];
	cloudBuildings.forEach((b, bi) => {
		const top = (b.kind === 'house' ? b.h + 1.0 : b.h) + 1.8;
		const sy = 0.42 + b.h * 0.05;
		for (let i = 0; i < per; i++) {
			const j = bi * per + i;
			pos.set([b.x, top, b.z], j * 3);
			gs.set([gauss() * Math.min(0.5, b.w * 0.16), gauss() * sy, gauss() * Math.min(0.5, b.d * 0.16)], j * 3);
			seed[j] = rand();
		}
		const bx = b.x + Math.min(0.9, b.w * 0.3) + 0.35;
		const bz = b.z + 0.2;
		const lo = top - 2 * sy;
		const hi = top + 2 * sy;
		bars.seg([bx, lo, bz], [bx, hi, bz]);
		for (const y of [lo, hi]) bars.seg([bx - 0.12, y, bz], [bx + 0.12, y, bz]);
		bars.seg([bx - 0.22, top, bz], [bx + 0.22, top, bz]);
		for (const y of [top - sy, top + sy]) bars.seg([bx - 0.07, y, bz], [bx + 0.07, y, bz]);
		for (let i = 0; i < 12; i++) barM.push(top);
	});
	const barGeo = track(bars.geometry());
	barGeo.setAttribute('aM', new THREE.BufferAttribute(new Float32Array(barM), 1));
	const barUniforms = { uUnc: ensUniforms.uUnc, uColor: { value: new THREE.Color('#4b2fb0') }, uAlpha: { value: 0 } };
	const barMat = track(new THREE.ShaderMaterial({ vertexShader: barVert, fragmentShader: flatFrag, uniforms: barUniforms, transparent: true, depthWrite: false }));
	const barMesh = new THREE.LineSegments(barGeo, barMat);
	barMesh.renderOrder = 6;
	scene.add(barMesh);

	const cloudGeo = track(new THREE.BufferGeometry());
	cloudGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
	cloudGeo.setAttribute('aG', new THREE.BufferAttribute(gs, 3));
	cloudGeo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
	const cloudUniforms = { uUnc: ensUniforms.uUnc, uTime: cityUniforms.uTime, uPx: { value: 6 }, uColor: { value: new THREE.Color(palette.unc) }, uAlpha: { value: 0 } };
	const cloudMat = track(new THREE.ShaderMaterial({ vertexShader: cloudVert, fragmentShader: cloudFrag, uniforms: cloudUniforms, transparent: true, depthWrite: false }));
	const cloud = new THREE.Points(cloudGeo, cloudMat);
	cloud.renderOrder = 5;
	cloud.frustumCulled = false;
	scene.add(cloud);

	// ---- flows: heat main with a size hierarchy, valves and connections; rooftop power; learning arcs
	type Seg = { a: number[]; b: number[]; count: number; d0: number };
	const segs = new Map<string, Seg>();
	const nodes = new Map<string, { p: number[]; nb: Set<string>; d: number }>();
	const k3 = (p: readonly number[]) => p.map((v) => v.toFixed(2)).join(',');
	for (const path of heatPaths) {
		let d = 0;
		for (let i = 1; i < path.length; i++) {
			const a = path[i - 1];
			const b = path[i];
			const key = k3(a) + '|' + k3(b);
			const len = Math.hypot(b[0] - a[0], b[2] - a[2]);
			const s = segs.get(key);
			if (s) s.count++;
			else segs.set(key, { a: [...a], b: [...b], count: 1, d0: d });
			for (const [p, q, dp] of [
				[a, b, d],
				[b, a, d + len]
			] as [readonly number[], readonly number[], number][]) {
				const n = nodes.get(k3(p)) ?? { p: [...p], nb: new Set<string>(), d: dp };
				n.nb.add(k3(q));
				nodes.set(k3(p), n);
			}
			d += len;
		}
	}
	const tubes: THREE.BufferGeometry[] = [];
	let maxD = 0;
	const tubeAttr = (g: THREE.BufferGeometry, len: number, d0: number, kind: number, order: number) => {
		const n = g.getAttribute('position').count;
		const f = (v: number) => new THREE.BufferAttribute(new Float32Array(n).fill(v), 1);
		g.setAttribute('aLen', f(len));
		g.setAttribute('aD0', f(d0));
		g.setAttribute('aKind', f(kind));
		g.setAttribute('aOrder', f(order));
		if (!g.getAttribute('uv')) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
		if (g.index) {
			const ng = g.toNonIndexed();
			g.dispose();
			g = ng;
		}
		tubes.push(g);
	};
	for (const s of segs.values()) {
		const len = Math.hypot(s.b[0] - s.a[0], s.b[2] - s.a[2]);
		maxD = Math.max(maxD, s.d0 + len);
		const r = 0.045 + 0.03 * Math.sqrt(s.count);
		const curve = new THREE.LineCurve3(new THREE.Vector3(...s.a), new THREE.Vector3(...s.b));
		tubeAttr(new THREE.TubeGeometry(curve, Math.max(2, Math.ceil(len * 3)), r, 8, false), len, s.d0, 0, 0);
	}
	for (const n of nodes.values()) {
		const [x, y, z] = n.p;
		if (n.nb.size > 2) tubeAttr(new THREE.CylinderGeometry(0.2, 0.2, 0.16, 16).translate(x, y, z), 0, n.d, 3, 0);
		else if (n.nb.size === 1 && n.d > 0.5) tubeAttr(new THREE.BoxGeometry(0.3, 0.3, 0.3).translate(x, y + 0.08, z), 0, n.d, 3, 0);
		else if (n.nb.size === 2) tubeAttr(new THREE.SphereGeometry(0.11, 10, 6).translate(x, y, z), 0, n.d, 3, 0);
	}
	const arc = (from: readonly number[], to: readonly number[], lift: number) => {
		const a = new THREE.Vector3(from[0], from[1], from[2]);
		const b = new THREE.Vector3(to[0], to[1], to[2]);
		const m = a.clone().lerp(b, 0.5);
		m.y = Math.max(a.y, b.y) + lift;
		return new THREE.QuadraticBezierCurve3(a, m, b);
	};
	for (const p of powerArcs) {
		const c = arc(p.from, p.to, 2.2);
		tubeAttr(new THREE.TubeGeometry(c, 48, 0.04, 6, false), c.getLength(), 0, 1, 0);
		tubeAttr(new THREE.BoxGeometry(0.26, 0.2, 0.26).translate(p.from[0], p.from[1] - 0.05, p.from[2]), 0, 0, 4, 0);
	}
	learnArcs.forEach((p, i) => {
		const c = arc(p.from, p.to, 5 + i * 0.6);
		tubeAttr(new THREE.TubeGeometry(c, 72, 0.05, 6, false), c.getLength(), 0, 2, i);
	});
	const tubeGeo = track(mergeGeometries(tubes, false)!);
	tubes.forEach((g) => g.dispose());
	const exCols = {
		cExHi: { value: new THREE.Color(palette.exHi) },
		cExMid: { value: new THREE.Color(palette.exMid) },
		cExLo: { value: new THREE.Color(palette.exLo) }
	};
	const tubeUniforms = {
		uPlan: cityUniforms.uPlan,
		uTime: cityUniforms.uTime,
		uNet: { value: 0 },
		uEx: { value: 0 },
		uLearn: { value: 0 },
		uRevealHeat: { value: 0 },
		uRevealPower: { value: 0 },
		uLearnP: { value: 0 },
		uMaxD: { value: maxD },
		uExMix: { value: 0 },
		cHeat: { value: new THREE.Color(palette.heat) },
		cPower: { value: new THREE.Color(palette.power) },
		cLearn: { value: new THREE.Color(palette.learn) },
		...exCols
	};
	const tubeMat = track(new THREE.ShaderMaterial({ vertexShader: tubeVert, fragmentShader: tubeFrag, uniforms: tubeUniforms, transparent: true }));
	const tubeMesh = new THREE.Mesh(tubeGeo, tubeMat);
	tubeMesh.renderOrder = 7;
	scene.add(tubeMesh);

	// ---- learning: rings that pulse out from the roof where the model was trained
	const src = [learnSource.x, learnSource.h + 0.3, learnSource.z];
	const ring = new Lines();
	ring.circle(src[0], src[1], src[2], 0.9, 56);
	ring.circle(src[0], src[1], src[2], 0.9, 56);
	const ringGeo = track(ring.geometry());
	const nr = ringGeo.getAttribute('position').count;
	const ph = new Float32Array(nr);
	for (let i = nr / 2; i < nr; i++) ph[i] = 0.5;
	ringGeo.setAttribute('aPh', new THREE.BufferAttribute(ph, 1));
	const ringUniforms = { uTime: cityUniforms.uTime, uC: { value: new THREE.Vector3(...src) }, uColor: { value: new THREE.Color(palette.learn) }, uAlpha: { value: 0 } };
	const ringMesh = new THREE.LineSegments(ringGeo, track(new THREE.ShaderMaterial({ vertexShader: ringVert, fragmentShader: ringFrag, uniforms: ringUniforms, transparent: true, depthWrite: false })));
	ringMesh.renderOrder = 8;
	scene.add(ringMesh);

	// ---- exergy: stepped quality map on the ground
	const exUniforms = { uSrc: { value: new THREE.Vector2(PLANT.x, PLANT.z) }, uEx: tubeUniforms.uEx, uBg: cityUniforms.uBg, ...exCols };
	const exGeo = track(new THREE.PlaneGeometry(P * 2, P * 2).rotateX(-Math.PI / 2).translate(0, 0.058, 0));
	const exMat = track(new THREE.ShaderMaterial({ vertexShader: exGroundVert, fragmentShader: exGroundFrag, uniforms: exUniforms, transparent: true, depthWrite: false }));
	const exMesh = new THREE.Mesh(exGeo, exMat);
	exMesh.renderOrder = 1;
	scene.add(exMesh);

	// ---- plan: hatched project parcels (placeholders)
	const parcelA = { value: 0 };
	const parcelMeshes = parcels.map((p) => {
		const w = p.x1 - p.x0;
		const d = p.z1 - p.z0;
		const g = track(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2).translate((p.x0 + p.x1) / 2, 0.08, (p.z0 + p.z1) / 2));
		const m = track(
			new THREE.ShaderMaterial({
				vertexShader: hatchVert,
				fragmentShader: hatchFrag,
				uniforms: { uA: parcelA, uColor: { value: new THREE.Color(palette.ink) }, uSize: { value: new THREE.Vector2(w, d) } },
				transparent: true,
				depthWrite: false
			})
		);
		const mesh = new THREE.Mesh(g, m);
		mesh.renderOrder = 6;
		scene.add(mesh);
		return mesh;
	});

	// ---------------------------------------------------------------- per-frame state

	const cHeat = new THREE.Color(palette.heat);
	const cLearn = new THREE.Color(palette.learn);
	const cLearnLt = new THREE.Color('#62c2b1');
	const tmp = new THREE.Color();
	const exQ = buildings.map((b) => Math.min(1, Math.hypot(b.x - PLANT.x, b.z - PLANT.z) / 25));

	const setHi = (id: number, c: THREE.Color, a: number) => {
		const i = id * 4;
		hiData[i] = Math.round(c.r * 255);
		hiData[i + 1] = Math.round(c.g * 255);
		hiData[i + 2] = Math.round(c.b * 255);
		hiData[i + 3] = Math.round(Math.max(0, Math.min(1, a)) * 255);
	};

	let W = 1;
	let H = 1;
	let layout: Layout = { ox: 0, oy: 0, ox0: 0, oy0: 0, fit: 1, fit0: 1 };
	const target = new THREE.Vector3();

	function applyCamera(t: number, time: number, w: Weights) {
		const c = camAt(t);
		const sway = w.open * Math.sin(time * 0.22) * 0.05;
		const az = c.az + sway;
		const R = 80;
		target.set(c.tx, c.ty, c.tz);
		camera.position.set(c.tx + R * Math.cos(c.el) * Math.sin(az), c.ty + R * Math.sin(c.el), c.tz + R * Math.cos(c.el) * Math.cos(az));
		camera.lookAt(target);
		const fit = layout.fit * (1 - w.open) + layout.fit0 * w.open;
		const halfH = 15.5 / (c.zoom * fit);
		const halfW = halfH * (W / H);
		// While a lens caption is on screen (desktop: left column), slide the city toward the free side.
		const side = 1 - w.open;
		const sx = (layout.ox * side + layout.ox0 * w.open) * halfW;
		const sy = (layout.oy * side + layout.oy0 * w.open) * halfH;
		camera.left = -halfW + sx;
		camera.right = halfW + sx;
		camera.top = halfH + sy;
		camera.bottom = -halfH + sy;
		camera.updateProjectionMatrix();
		const ppu = (H * renderer.getPixelRatio()) / (2 * halfH); // device pixels per world unit
		cloudUniforms.uPx.value = Math.max(2.5, 0.24 * ppu);
		carUniforms.uPx.value = Math.max(3, 0.36 * ppu);
	}

	function applyLenses(w: Weights, time: number) {
		cityUniforms.uTime.value = time;
		cityUniforms.uPlan.value = w.plan;
		const wash = Math.max(0.86 * w.net, 0.52 * w.unc, 0.42 * w.learn, 0.32 * w.ex);
		cityUniforms.uWash.value = wash;
		edgeSet.u.uAlpha.value = 0.62 + 0.28 * w.net - 0.18 * w.plan;
		fineSet.u.uAlpha.value = 0.26 * (1 - 0.55 * wash) * (1 - 0.6 * w.plan);
		paintSet.u.uAlpha.value = 0.9 * (1 - 0.6 * wash);
		cellSet.u.uAlpha.value = 0.5 * (1 - 0.7 * wash);
		loopSet.u.uAlpha.value = 0.55 + 0.45 * Math.max(w.net, w.ex);
		shUniforms.uA.value = (1 - 0.85 * wash) * (1 - 0.75 * w.plan);
		carUniforms.uAlpha.value = (1 - 0.75 * wash) * (1 - w.plan);
		cars.visible = carUniforms.uAlpha.value > 0.01;

		const u = w.unc * (0.2 + 0.8 * Math.min(1, w.pUnc * 2));
		ensUniforms.uUnc.value = u;
		ensUniforms.uAlpha.value = 0.5 * w.unc;
		cloudUniforms.uAlpha.value = 0.7 * w.unc;
		barUniforms.uAlpha.value = 0.9 * w.unc * Math.min(1, w.pUnc * 2.5);
		ensMesh.visible = cloud.visible = barMesh.visible = w.unc > 0.004;

		tubeUniforms.uNet.value = w.net;
		tubeUniforms.uEx.value = w.ex;
		tubeUniforms.uLearn.value = w.learn;
		tubeUniforms.uLearnP.value = w.pLearn;
		tubeUniforms.uRevealHeat.value = w.ex > 0.01 ? 1 : Math.min(1, w.pNet * 2.2);
		tubeUniforms.uRevealPower.value = w.ex > 0.01 ? 1 : Math.max(0, Math.min(1, w.pNet * 2.4 - 0.55));
		tubeUniforms.uExMix.value = w.ex / Math.max(1e-3, w.ex + w.net);
		tubeMesh.visible = w.net + w.ex + w.learn > 0.004;
		exMesh.visible = w.ex > 0.004;
		ringUniforms.uAlpha.value = 0.85 * w.learn * Math.min(1, w.pLearn * 5);
		ringMesh.visible = ringUniforms.uAlpha.value > 0.01;

		parcelA.value = w.plan * (0.35 + 0.65 * Math.min(1, w.pPlan * 2.5));
		for (const m of parcelMeshes) m.visible = w.plan > 0.004;
		blades.visible = w.plan < 0.5;

		hiData.fill(0);
		setHi(PLANT.id, cHeat, 0.5 * w.net);
		if (w.learn > 0.004) {
			const s = w.learn * Math.min(1, w.pLearn * 8);
			setHi(learnSource.id, cLearn, s);
			setHi(buildings[1].id, cLearn, s * 0.8);
			learnTargets.forEach((b, i) => {
				const arrive = (1 + 0.3 * i) / 2.6;
				const f = Math.max(0, Math.min(1, (w.pLearn - arrive) / 0.08));
				setHi(b.id, cLearnLt, w.learn * f * 0.85);
			});
		}
		if (w.ex > 0.004) {
			for (const b of buildings) {
				tmp.set(exergyAt(Math.pow(exQ[b.id - 1], 0.85)));
				setHi(b.id, tmp, w.ex * 0.5);
			}
		}
		hiTex.needsUpdate = true;
	}

	function frame(t: number, time: number) {
		const w = weights(t);
		applyCamera(t, time, w);
		applyLenses(w, time);
		blades.rotation.z = -time * 0.9;
		renderer.render(scene, camera);
		return w;
	}

	const v = new THREE.Vector3();
	function project(p: readonly [number, number, number], plan: number) {
		v.set(p[0], p[1] > 0 ? p[1] * (1 - 0.94 * plan) : p[1], p[2]).project(camera);
		return { x: ((v.x + 1) / 2) * W, y: ((1 - v.y) / 2) * H };
	}

	function resize(w: number, h: number, dpr: number, l: Layout) {
		W = Math.max(1, w);
		H = Math.max(1, h);
		layout = l;
		renderer.setPixelRatio(Math.min(2, dpr));
		renderer.setSize(W, H, false);
	}

	function snapshot(t: number, w: number, h: number, l: Layout) {
		resize(w, h, 1.5, l);
		frame(t, 2.4);
		return renderer.domElement.toDataURL('image/webp', 0.9);
	}

	function dispose() {
		scene.clear();
		for (const d of disposables) d.dispose();
		renderer.dispose();
		renderer.forceContextLoss();
	}

	return { resize, frame, project, snapshot, dispose };
}
