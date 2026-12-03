// The K1 stage: one illustrative miniature city on a plinth, drawn with an orthographic (isometric) camera.
// Faces carry baked flat shading (top light, front mid, side dark) and 1px ink edges, so the whole static city is
// two draw calls and needs no lights. Every lens is a set of shader uniforms over the same geometry:
// wash (buildings recede to line drawing), flatten (plan), per-building tint, ensemble outlines, cloud, flows.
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
	PLANT,
	type Building
} from './city-data.js';
import { palette, weights, camAt, type Weights } from './lenses.js';

THREE.ColorManagement.enabled = false;

const LIGHT = new THREE.Vector3(0.25, 1, 0.6).normalize();
const HI_N = 64;

type Layout = { ox: number; oy: number; ox0: number; oy0: number; fit: number };

export type CityHandle = {
	resize(w: number, h: number, dpr: number, layout: Layout): void;
	frame(t: number, time: number): Weights;
	project(p: readonly [number, number, number], plan: number): { x: number; y: number };
	snapshot(t: number, w: number, h: number, layout: Layout): string;
	dispose(): void;
};

// ---------------------------------------------------------------- geometry helpers

function paint(src: THREE.BufferGeometry, hex: string, id: number, wash = 1): THREE.BufferGeometry {
	const g = src.index ? src.toNonIndexed() : src.clone();
	g.computeVertexNormals();
	const n = g.getAttribute('normal');
	const count = g.getAttribute('position').count;
	const c = new THREE.Color(hex);
	const colors = new Float32Array(count * 3);
	const shade = new Float32Array(count);
	for (let i = 0; i < count; i++) {
		const nx = n.getX(i);
		const ny = n.getY(i);
		const nz = n.getZ(i);
		let s = 0.6 + 0.42 * Math.max(0, nx * LIGHT.x + ny * LIGHT.y + nz * LIGHT.z);
		if (ny > 0.92) s = 1.02;
		colors[i * 3] = Math.min(1, c.r * s);
		colors[i * 3 + 1] = Math.min(1, c.g * s);
		colors[i * 3 + 2] = Math.min(1, c.b * s);
		shade[i] = s;
	}
	g.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
	g.setAttribute('aShade', new THREE.BufferAttribute(shade, 1));
	g.setAttribute('aId', new THREE.BufferAttribute(new Float32Array(count).fill(id), 1));
	g.setAttribute('aWash', new THREE.BufferAttribute(new Float32Array(count).fill(wash), 1));
	g.deleteAttribute('uv');
	g.deleteAttribute('normal');
	g.clearGroups();
	return g;
}

function edgesOf(src: THREE.BufferGeometry, id: number, angle = 28): THREE.BufferGeometry {
	const e = new THREE.EdgesGeometry(src, angle);
	const count = e.getAttribute('position').count;
	e.setAttribute('aId', new THREE.BufferAttribute(new Float32Array(count).fill(id), 1));
	return e;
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
	const cross = (o: number[], a: number[], b: number[]) =>
		(a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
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

/** Flat contact shadow: the footprint swept away from the light. */
function shadow(b: Building) {
	const k = 0.42;
	const sx = -LIGHT.x * b.h * k * 1.6;
	const sz = -LIGHT.z * b.h * k * 1.6;
	const fp: [number, number][] = [
		[b.x - b.w / 2, b.z - b.d / 2],
		[b.x + b.w / 2, b.z - b.d / 2],
		[b.x + b.w / 2, b.z + b.d / 2],
		[b.x - b.w / 2, b.z + b.d / 2]
	];
	const all = fp.concat(fp.map(([x, z]) => [x + sx, z + sz] as [number, number]));
	const h = hull(all).map(([x, z]) => {
		const cx = Math.max(-PLINTH, Math.min(PLINTH, x));
		const cz = Math.max(-PLINTH, Math.min(PLINTH, z));
		return new THREE.Vector2(cx, -cz);
	});
	const g = new THREE.ShapeGeometry(new THREE.Shape(h));
	g.rotateX(-Math.PI / 2);
	g.translate(0, 0.028, 0);
	return g;
}

const colorOf: Record<Building['kind'], string> = {
	office: '#dde3e7',
	apartment: '#e6e8e3',
	house: '#eceee9',
	school: '#e2e5ec',
	hospital: '#f3f5f2',
	plant: '#c9d0d5',
	tank: '#d7dde0'
};

// ---------------------------------------------------------------- shaders

const cityVert = /* glsl */ `
attribute vec3 aColor; attribute float aShade; attribute float aId; attribute float aWash;
uniform float uPlan; uniform float uWash; uniform vec3 uBg; uniform sampler2D uHi;
varying vec3 vColor;
void main() {
	vec3 p = position;
	if (p.y > 0.0) p.y *= mix(1.0, 0.06, uPlan);
	vec4 hi = texture2D(uHi, vec2((aId + 0.5) / ${HI_N}.0, 0.5));
	vec3 c = mix(aColor, hi.rgb * (0.5 + 0.5 * aShade), hi.a);
	c = mix(c, uBg * (0.955 + 0.045 * aShade), uWash * aWash * (1.0 - 0.75 * hi.a));
	vColor = c;
	gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`;
const cityFrag = /* glsl */ `
varying vec3 vColor;
void main() { gl_FragColor = vec4(vColor, 1.0); }`;

const edgeVert = /* glsl */ `
uniform float uPlan;
void main() {
	vec3 p = position;
	if (p.y > 0.0) p.y *= mix(1.0, 0.06, uPlan);
	gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`;
const flatFrag = /* glsl */ `
uniform vec3 uColor; uniform float uAlpha;
void main() { gl_FragColor = vec4(uColor, uAlpha); }`;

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
void main() { gl_FragColor = vec4(uColor, uAlpha * (1.0 - 0.6 * abs(vS - 1.0))); }`;

const cloudVert = /* glsl */ `
attribute vec3 aG; attribute float aSeed;
uniform float uUnc; uniform float uTime; uniform float uPx;
varying float vA;
void main() {
	float s = smoothstep(0.0, 1.0, uUnc);
	vec3 w = vec3(sin(uTime * 0.9 + aSeed * 6.283), cos(uTime * 0.7 + aSeed * 9.1), sin(uTime * 0.8 + aSeed * 4.7));
	vec3 p = position + aG * s + w * 0.12 * s;
	vA = 0.35 + 0.65 * (1.0 - min(1.0, length(aG) / 2.2));
	gl_PointSize = uPx * (0.65 + 0.7 * aSeed);
	gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`;
const cloudFrag = /* glsl */ `
uniform vec3 uColor; uniform float uAlpha;
varying float vA;
void main() {
	vec2 d = gl_PointCoord - 0.5;
	float r = length(d) * 2.0;
	if (r > 1.0) discard;
	gl_FragColor = vec4(uColor, (1.0 - r * r) * uAlpha * vA);
}`;

const tubeVert = /* glsl */ `
attribute float aLen; attribute float aKind; attribute float aOrder;
uniform float uPlan;
varying float vD; varying float vT; varying float vKind; varying float vOrder;
void main() {
	vT = uv.x; vD = uv.x * aLen; vKind = aKind; vOrder = aOrder;
	vec3 p = position;
	p.y *= mix(1.0, 0.06, uPlan);
	gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`;
const tubeFrag = /* glsl */ `
uniform float uTime; uniform float uNet; uniform float uEx; uniform float uLearn;
uniform float uRevealHeat; uniform float uRevealPower; uniform float uLearnP; uniform float uMaxD; uniform float uExMix;
uniform vec3 cHeat; uniform vec3 cPower; uniform vec3 cLearn; uniform vec3 cExHi; uniform vec3 cExLo;
varying float vD; varying float vT; varying float vKind; varying float vOrder;
float dash(float x) { float f = fract(x); return smoothstep(0.0, 0.12, f) * (1.0 - smoothstep(0.42, 0.56, f)); }
void main() {
	vec3 c; float a;
	if (vKind < 0.5) {
		if (vD > uRevealHeat * uMaxD) discard;
		float q = pow(clamp(vD / uMaxD, 0.0, 1.0), 0.75);
		vec3 n = mix(cHeat * 0.82, mix(cHeat, vec3(1.0), 0.5), dash(vD * 0.55 - uTime * 0.9));
		vec3 e = mix(cExHi, cExLo, q);
		c = mix(n, e, uExMix);
		a = max(uNet, uEx);
	} else if (vKind < 1.5) {
		if (vT > uRevealPower) discard;
		vec3 n = mix(cPower * 0.85, mix(cPower, vec3(1.0), 0.55), dash(vD * 0.7 - uTime * 1.1));
		c = mix(n, cExHi, uExMix);
		a = max(uNet, uEx);
	} else {
		float r = clamp(uLearnP * 2.6 - vOrder * 0.3, 0.0, 1.0);
		if (vT > r) discard;
		float pulse = smoothstep(0.82, 1.0, fract(vT * 2.0 - uTime * 0.55));
		c = mix(cLearn, vec3(1.0), pulse * 0.65);
		a = uLearn;
	}
	if (a < 0.01) discard;
	gl_FragColor = vec4(c, a);
}`;

const exGroundVert = /* glsl */ `
varying vec2 vW;
void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const exGroundFrag = /* glsl */ `
uniform vec2 uSrc; uniform float uEx; uniform vec3 cExHi; uniform vec3 cExLo; uniform vec3 uBg;
varying vec2 vW;
void main() {
	float d = length(vW - uSrc);
	float q = clamp(d / 24.0, 0.0, 1.0);
	vec3 c = mix(cExHi, cExLo, pow(q, 0.7));
	float iso = 1.0 - smoothstep(0.0, 0.06, abs(fract(d / 2.2) - 0.5) * 2.0 - 0.9);
	float a = uEx * (0.34 * (1.0 - q) + 0.08);
	c = mix(c, uBg, 0.2);
	a = max(a, uEx * 0.38 * iso * (1.0 - q * 0.5));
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
	float border = 1.0 - smoothstep(0.05, 0.11, min(e.x, e.y));
	float stripe = smoothstep(0.42, 0.5, fract((vW.x + vW.y) * 1.4)) * (1.0 - smoothstep(0.62, 0.7, fract((vW.x + vW.y) * 1.4)));
	float a = uA * max(border * 0.9, stripe * 0.32 + 0.1);
	gl_FragColor = vec4(uColor, a);
}`;

// ---------------------------------------------------------------- scene

function gauss() {
	let u = 0;
	let v = 0;
	while (u === 0) u = Math.random();
	while (v === 0) v = Math.random();
	return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

export function createCity(canvas: HTMLCanvasElement, opts: { preserve?: boolean } = {}): CityHandle {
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

	// ---- static city: faces + edges
	const faces: THREE.BufferGeometry[] = [];
	const lines: THREE.BufferGeometry[] = [];
	const ensSrc: { g: THREE.BufferGeometry; b: Building }[] = [];
	const add = (g: THREE.BufferGeometry, hex: string, id: number, wash = 1, edge = true, angle = 28) => {
		faces.push(paint(g, hex, id, wash));
		if (edge) lines.push(edgesOf(g, id, angle));
		g.dispose();
	};

	// plinth: thin ground slab on a dark body and a slightly wider foot
	add(box(PLINTH * 2, 0.14, PLINTH * 2, 0, -0.14, 0), '#dce2da', 0, 0.55);
	add(box(PLINTH * 2, 0.95, PLINTH * 2, 0, -1.09, 0), '#3b444a', 0, 0);
	add(box(PLINTH * 2 + 0.9, 0.3, PLINTH * 2 + 0.9, 0, -1.39, 0), '#2a3136', 0, 0);

	for (const r of roads) {
		const [x0, z0] = r.from;
		const [x1, z1] = r.to;
		const horiz = z0 === z1;
		const len = Math.abs(horiz ? x1 - x0 : z1 - z0);
		const g = horiz
			? box(len, 0.02, 1.4, (x0 + x1) / 2, 0, z0)
			: box(1.4, 0.021, len, x0, 0, (z0 + z1) / 2);
		add(g, '#c9d1ca', 0, 0.75, false);
	}
	add(box(field.x1 - field.x0, 0.03, field.z1 - field.z0, (field.x0 + field.x1) / 2, 0, (field.z0 + field.z1) / 2), '#bcd0b4', 0, 0.85);
	add(box(park.x1 - park.x0, 0.025, park.z1 - park.z0, (park.x0 + park.x1) / 2, 0, (park.z0 + park.z1) / 2), '#cadac3', 0, 0.85);
	for (const [x, z] of boreholes) add(new THREE.CylinderGeometry(0.17, 0.17, 0.14, 10).translate(x, 0.07, z), '#64707a', 0, 0.6, false);

	for (const b of buildings) {
		faces.push(paint(shadow(b), '#c4ccc3', 0, 1));
		if (b.kind === 'tank') {
			const g = new THREE.CylinderGeometry(b.w / 2, b.w / 2, b.h, 22).translate(b.x, b.h / 2, b.z);
			ensSrc.push({ g: g.clone(), b });
			add(g, colorOf.tank, b.id, 1, true, 30);
			for (const y of [0.9, 2.0]) {
				add(new THREE.CylinderGeometry(b.w / 2 + 0.03, b.w / 2 + 0.03, 0.08, 22).translate(b.x, y, b.z), '#b9c2c7', b.id, 1, true, 30);
			}
			continue;
		}
		const body = box(b.w, b.h, b.d, b.x, 0, b.z);
		ensSrc.push({ g: body.clone(), b });
		add(body, colorOf[b.kind], b.id);
		if (b.kind === 'house') {
			add(gable(b.w, b.d, 1.0, b.x, b.h, b.z), '#8d9aa7', b.id);
			add(box(0.5, 0.06, 0.04, b.x, 0.55, b.z + b.d / 2 + 0.02), '#5b6670', b.id, 1, false);
		}
		if (b.kind === 'office' || b.kind === 'apartment') {
			const step = b.kind === 'office' ? 1.5 : 1.25;
			for (let y = 1.1; y < b.h - 0.6; y += step) {
				add(box(b.w + 0.04, 0.5, b.d + 0.04, b.x, y, b.z), b.kind === 'office' ? '#b9c5cd' : '#d3d8d1', b.id, 1, false);
			}
		}
		if (b.kind === 'hospital' && b.h > 4.5) {
			add(box(0.9, 0.04, 0.3, b.x, b.h, b.z), '#d8435a', b.id, 1, false);
			add(box(0.3, 0.04, 0.9, b.x, b.h, b.z), '#d8435a', b.id, 1, false);
		}
		if (b.kind === 'plant') {
			for (const dx of [-1.2, -0.2]) add(new THREE.CylinderGeometry(0.22, 0.26, 2.2, 10).translate(b.x + dx, b.h + 1.1, b.z - 0.9), '#aab4ba', b.id, 1, true, 40);
			for (const dx of [1.0, 1.9]) add(box(0.7, 0.55, 0.8, b.x + dx, b.h, b.z - 0.7), '#b5bec4', b.id);
		}
		if (b.pv) {
			const rows = Math.max(1, Math.floor((b.d - 0.8) / 0.75));
			const cols = Math.max(1, Math.floor((b.w - 0.8) / 1.0));
			const x0 = b.x - ((cols - 1) * 1.0) / 2;
			const z0 = b.z - ((rows - 1) * 0.75) / 2;
			for (let i = 0; i < cols; i++)
				for (let j = 0; j < rows; j++) {
					if (b.kind === 'plant' && i < 2 && j === 0) continue;
					const g = new THREE.BoxGeometry(0.86, 0.05, 0.5).rotateX(-0.42).translate(x0 + i, b.h + 0.22, z0 + j * 0.75);
					add(g, '#2c3b5e', b.id, 0.85, true);
				}
		}
	}

	for (const [x, z, r] of trees) {
		add(box(0.12, 0.45, 0.12, x, 0, z), '#7d8379', 0, 1, false);
		const canopy =
			r > 0.62
				? new THREE.IcosahedronGeometry(r, 0).translate(x, 0.45 + r * 0.8, z)
				: new THREE.ConeGeometry(r, r * 2.6, 7).translate(x, 0.4 + r * 1.3, z);
		add(canopy, r > 0.62 ? '#a5bd9f' : '#90ae98', 0, 1, true, 20);
	}

	// wind turbine tower (blades are a separate moving mesh)
	add(new THREE.CylinderGeometry(0.1, 0.2, turbine.h, 10).translate(turbine.x, turbine.h / 2, turbine.z), '#eef0ed', 0, 1, true, 40);
	add(box(0.35, 0.35, 0.7, turbine.x, turbine.h - 0.15, turbine.z), '#e3e7e4', 0);

	const hiData = new Uint8Array(HI_N * 4);
	const hiTex = track(new THREE.DataTexture(hiData, HI_N, 1, THREE.RGBAFormat));
	hiTex.needsUpdate = true;

	const cityUniforms = {
		uPlan: { value: 0 },
		uWash: { value: 0 },
		uBg: { value: bg.clone() },
		uHi: { value: hiTex }
	};
	const cityMat = track(new THREE.ShaderMaterial({ vertexShader: cityVert, fragmentShader: cityFrag, uniforms: cityUniforms }));
	const cityGeo = track(mergeGeometries(faces, false)!);
	faces.forEach((g) => g.dispose());
	scene.add(new THREE.Mesh(cityGeo, cityMat));

	const edgeUniforms = { uPlan: cityUniforms.uPlan, uColor: { value: new THREE.Color(palette.ink) }, uAlpha: { value: 0.6 } };
	const edgeMat = track(new THREE.ShaderMaterial({ vertexShader: edgeVert, fragmentShader: flatFrag, uniforms: edgeUniforms, transparent: true, depthWrite: false }));
	const edgeGeo = track(mergeGeometries(lines, false)!);
	lines.forEach((g) => g.dispose());
	const edgeMesh = new THREE.LineSegments(edgeGeo, edgeMat);
	edgeMesh.renderOrder = 2;
	scene.add(edgeMesh);

	// blades
	const bladeGeo = track(
		mergeGeometries(
			[0, 1, 2].map((i) => paint(new THREE.BoxGeometry(0.16, 2.6, 0.04).translate(0, 1.3, 0).rotateZ((i * 2 * Math.PI) / 3), '#f4f6f3', 0, 1)),
			false
		)!
	);
	const blades = new THREE.Mesh(bladeGeo, cityMat);
	blades.position.set(turbine.x, turbine.h - 0.1, turbine.z + 0.42);
	scene.add(blades);

	// ---- uncertainty: ensemble outlines (K copies of each building edge set)
	const K = 6;
	const ensParts: THREE.BufferGeometry[] = [];
	for (const { g, b } of ensSrc) {
		const e = new THREE.EdgesGeometry(g, 28);
		g.dispose();
		const n = e.getAttribute('position').count;
		for (let k = 0; k < K; k++) {
			const c = e.clone();
			const s = 1 + (k - (K - 1) / 2) * 0.11 * (b.h > 4 ? 1 : 1.5);
			const ox = (Math.random() - 0.5) * 0.25;
			const oz = (Math.random() - 0.5) * 0.25;
			c.setAttribute('aS', new THREE.BufferAttribute(new Float32Array(n).fill(s), 1));
			const o = new Float32Array(n * 2);
			for (let i = 0; i < n; i++) {
				o[i * 2] = ox;
				o[i * 2 + 1] = oz;
			}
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
	ensMesh.renderOrder = 3;
	scene.add(ensMesh);

	// ---- uncertainty: cloud above roofs (starts as one point = one value, spreads into a distribution)
	const per = 150;
	const nPts = cloudBuildings.length * per;
	const pos = new Float32Array(nPts * 3);
	const gs = new Float32Array(nPts * 3);
	const seed = new Float32Array(nPts);
	cloudBuildings.forEach((b, bi) => {
		const top = b.kind === 'house' ? b.h + 1.0 : b.h;
		for (let i = 0; i < per; i++) {
			const j = bi * per + i;
			pos[j * 3] = b.x;
			pos[j * 3 + 1] = top + 1.7;
			pos[j * 3 + 2] = b.z;
			gs[j * 3] = gauss() * Math.min(0.55, b.w * 0.18);
			gs[j * 3 + 1] = gauss() * (0.45 + b.h * 0.05);
			gs[j * 3 + 2] = gauss() * Math.min(0.55, b.d * 0.18);
			seed[j] = Math.random();
		}
	});
	const cloudGeo = track(new THREE.BufferGeometry());
	cloudGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
	cloudGeo.setAttribute('aG', new THREE.BufferAttribute(gs, 3));
	cloudGeo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
	const cloudUniforms = {
		uUnc: ensUniforms.uUnc,
		uTime: { value: 0 },
		uPx: { value: 6 },
		uColor: { value: new THREE.Color(palette.unc) },
		uAlpha: { value: 0 }
	};
	const cloudMat = track(new THREE.ShaderMaterial({ vertexShader: cloudVert, fragmentShader: cloudFrag, uniforms: cloudUniforms, transparent: true, depthWrite: false }));
	const cloud = new THREE.Points(cloudGeo, cloudMat);
	cloud.renderOrder = 4;
	cloud.frustumCulled = false;
	scene.add(cloud);

	// ---- flows: heat pipes (kind 0), rooftop power arcs (kind 1), learning arcs (kind 2)
	const tubes: THREE.BufferGeometry[] = [];
	let maxD = 0;
	const tubeAttr = (g: THREE.TubeGeometry, len: number, kind: number, order: number) => {
		const n = g.getAttribute('position').count;
		g.setAttribute('aLen', new THREE.BufferAttribute(new Float32Array(n).fill(len), 1));
		g.setAttribute('aKind', new THREE.BufferAttribute(new Float32Array(n).fill(kind), 1));
		g.setAttribute('aOrder', new THREE.BufferAttribute(new Float32Array(n).fill(order), 1));
		tubes.push(g);
	};
	for (const path of heatPaths) {
		const cp = new THREE.CurvePath<THREE.Vector3>();
		for (let i = 1; i < path.length; i++) cp.add(new THREE.LineCurve3(new THREE.Vector3(...path[i - 1]), new THREE.Vector3(...path[i])));
		const len = cp.getLength();
		maxD = Math.max(maxD, len);
		tubeAttr(new THREE.TubeGeometry(cp, Math.ceil(len * 3), 0.11, 6, false), len, 0, 0);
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
		const len = c.getLength();
		tubeAttr(new THREE.TubeGeometry(c, 48, 0.06, 5, false), len, 1, 0);
	}
	learnArcs.forEach((p, i) => {
		const c = arc(p.from, p.to, 5 + i * 0.6);
		tubeAttr(new THREE.TubeGeometry(c, 64, 0.075, 6, false), c.getLength(), 2, i);
	});
	const tubeGeo = track(mergeGeometries(tubes, false)!);
	tubes.forEach((g) => g.dispose());
	const tubeUniforms = {
		uPlan: cityUniforms.uPlan,
		uTime: cloudUniforms.uTime,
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
		cExHi: { value: new THREE.Color(palette.exHi) },
		cExLo: { value: new THREE.Color(palette.exLo) }
	};
	const tubeMat = track(new THREE.ShaderMaterial({ vertexShader: tubeVert, fragmentShader: tubeFrag, uniforms: tubeUniforms, transparent: true }));
	const tubeMesh = new THREE.Mesh(tubeGeo, tubeMat);
	tubeMesh.renderOrder = 5;
	scene.add(tubeMesh);

	// ---- exergy: quality map on the ground
	const exUniforms = {
		uSrc: { value: new THREE.Vector2(PLANT.x, PLANT.z) },
		uEx: tubeUniforms.uEx,
		cExHi: tubeUniforms.cExHi,
		cExLo: tubeUniforms.cExLo,
		uBg: cityUniforms.uBg
	};
	const exGeo = track(new THREE.PlaneGeometry(PLINTH * 2, PLINTH * 2).rotateX(-Math.PI / 2).translate(0, 0.04, 0));
	const exMat = track(new THREE.ShaderMaterial({ vertexShader: exGroundVert, fragmentShader: exGroundFrag, uniforms: exUniforms, transparent: true, depthWrite: false }));
	const exMesh = new THREE.Mesh(exGeo, exMat);
	exMesh.renderOrder = 1;
	scene.add(exMesh);

	// ---- plan: hatched project parcels (placeholders)
	const parcelA = { value: 0 };
	const parcelMeshes = parcels.map((p) => {
		const w = p.x1 - p.x0;
		const d = p.z1 - p.z0;
		const g = track(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2).translate((p.x0 + p.x1) / 2, 0.06, (p.z0 + p.z1) / 2));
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
	const cLearnLt = new THREE.Color('#5fbfae');
	const cExHi = new THREE.Color(palette.exHi);
	const cExLo = new THREE.Color(palette.exLo);
	const tmp = new THREE.Color();
	const exQ = buildings.map((b) => Math.min(1, Math.hypot(b.x - PLANT.x, b.z - PLANT.z) / 24));

	const setHi = (id: number, c: THREE.Color, a: number) => {
		const i = id * 4;
		hiData[i] = Math.round(c.r * 255);
		hiData[i + 1] = Math.round(c.g * 255);
		hiData[i + 2] = Math.round(c.b * 255);
		hiData[i + 3] = Math.round(Math.max(0, Math.min(1, a)) * 255);
	};

	let W = 1;
	let H = 1;
	let layout: Layout = { ox: 0, oy: 0, ox0: 0, oy0: 0, fit: 1 };
	const target = new THREE.Vector3();

	function applyCamera(t: number, time: number, w: Weights) {
		const c = camAt(t);
		const sway = w.open * Math.sin(time * 0.22) * 0.05;
		const az = c.az + sway;
		const R = 80;
		target.set(c.tx, c.ty, c.tz);
		camera.position.set(
			c.tx + R * Math.cos(c.el) * Math.sin(az),
			c.ty + R * Math.sin(c.el),
			c.tz + R * Math.cos(c.el) * Math.cos(az)
		);
		camera.lookAt(target);
		const halfH = 15.5 / (c.zoom * layout.fit);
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
		cloudUniforms.uPx.value = Math.max(2.5, 5.2 * c.zoom * layout.fit * renderer.getPixelRatio() * (H / 900));
	}

	function applyLenses(w: Weights, time: number) {
		cloudUniforms.uTime.value = time;
		cityUniforms.uPlan.value = w.plan;
		cityUniforms.uWash.value = Math.max(0.84 * w.net, 0.5 * w.unc, 0.42 * w.learn, 0.3 * w.ex);
		edgeUniforms.uAlpha.value = 0.58 + 0.3 * w.net - 0.15 * w.plan;

		ensUniforms.uUnc.value = w.unc * (0.25 + 0.75 * Math.min(1, w.pUnc * 2.2));
		ensUniforms.uAlpha.value = 0.55 * w.unc;
		cloudUniforms.uAlpha.value = 0.5 * w.unc;
		ensMesh.visible = cloud.visible = w.unc > 0.004;

		tubeUniforms.uNet.value = w.net;
		tubeUniforms.uEx.value = w.ex;
		tubeUniforms.uLearn.value = w.learn;
		tubeUniforms.uLearnP.value = w.pLearn;
		tubeUniforms.uRevealHeat.value = w.ex > 0.01 ? 1 : Math.min(1, w.pNet * 2.4);
		tubeUniforms.uRevealPower.value = w.ex > 0.01 ? 1 : Math.max(0, Math.min(1, w.pNet * 2.4 - 0.5));
		tubeUniforms.uExMix.value = w.ex / Math.max(1e-3, w.ex + w.net);
		tubeMesh.visible = w.net + w.ex + w.learn > 0.004;
		exMesh.visible = w.ex > 0.004;

		parcelA.value = w.plan * (0.35 + 0.65 * Math.min(1, w.pPlan * 2.5));
		for (const m of parcelMeshes) m.visible = w.plan > 0.004;
		blades.visible = w.plan < 0.5;

		hiData.fill(0);
		setHi(PLANT.id, cHeat, 0.55 * w.net);
		if (w.learn > 0.004) {
			setHi(learnSource.id, cLearn, w.learn * Math.min(1, w.pLearn * 8));
			setHi(buildings[1].id, cLearn, w.learn * Math.min(1, w.pLearn * 8) * 0.8);
			learnTargets.forEach((b, i) => {
				const arrive = (1 + 0.3 * i) / 2.6;
				const f = Math.max(0, Math.min(1, (w.pLearn - arrive) / 0.08));
				setHi(b.id, cLearnLt, w.learn * f * 0.85);
			});
		}
		if (w.ex > 0.004) {
			for (const b of buildings) {
				tmp.copy(cExHi).lerp(cExLo, Math.pow(exQ[b.id - 1], 0.75));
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
