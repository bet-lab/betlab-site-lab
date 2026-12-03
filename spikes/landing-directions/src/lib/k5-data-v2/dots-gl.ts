// The K5 stage renderer: one THREE.Points cloud whose seven layouts live in vertex attributes.
// `uP` (0..7, the stage step) picks two neighbouring layouts; each point leaves late by its own
// seed, bursts outward mid-way and lands (Until Labs' regroup). Colours follow palette.ts.
import {
	BufferAttribute,
	BufferGeometry,
	NormalBlending,
	PerspectiveCamera,
	Points,
	Scene,
	ShaderMaterial,
	Vector3,
	WebGLRenderer
} from 'three';
import { CAM_Z, type LayoutSet } from './layouts.js';

const vert = /* glsl */ `
attribute vec4 a0; attribute vec4 a1; attribute vec4 a2; attribute vec4 a3;
attribute vec4 a4; attribute vec4 a5; attribute vec4 a6;
attribute vec3 aSeed;
uniform float uP, uTime, uPx, uSize, uSink, uW;
uniform vec3 uXfer;
varying vec4 vCol;
varying float vSoft;

const vec3 CHALK = vec3(0.925, 0.91, 0.863);
const vec3 HEAT = vec3(1.0, 0.353, 0.165);
const vec3 AMBER = vec3(1.0, 0.69, 0.0);
const vec3 SLATE = vec3(0.365, 0.42, 0.51);

vec4 lay(int s) {
  if (s <= 0) return a0;
  if (s == 1) return a1;
  if (s == 2) return a2;
  if (s == 3) return a3;
  if (s == 4) return a4;
  if (s <= 6) return a5;
  return a6;
}

vec3 exergy(float q) {
  if (q < 0.33) return mix(HEAT, AMBER, q / 0.33);
  if (q < 0.66) return mix(AMBER, CHALK, (q - 0.33) / 0.33);
  return mix(CHALK, SLATE, (q - 0.66) / 0.34);
}

// rgb, alpha in .a; size multiplier returned through sz. Mirrors palette.ts dotStyle().
vec4 style(int s, float w, float seed, out float sz) {
  float t = floor(w); float p = w - t; sz = 1.0;
  if (s == 0) { sz = 1.3; return vec4(CHALK, 0.72 + 0.28 * (0.5 + 0.5 * sin(uTime * 1.3 + seed * 40.0)) * p); }
  if (s == 1) {
    if (t == 1.0) { sz = 2.2; return vec4(HEAT, 1.0); }
    if (seed > 0.94) { sz = 1.6; return vec4(HEAT, 0.95); }
    return vec4(CHALK, 0.72);
  }
  if (s == 2) { if (t == 1.0) { sz = 1.05; return vec4(AMBER, 0.95); } sz = 0.9; return vec4(CHALK, 0.55); }
  if (s == 3) {
    if (t == 2.0) { sz = 1.25; return vec4(HEAT, 1.0); }
    if (t == 3.0) { sz = 0.95; return vec4(SLATE, 0.75); }
    if (p < 0.5) return vec4(CHALK, 0.95);
    if (p < 0.9) return vec4(AMBER, 0.9);
    return vec4(HEAT, 0.95);
  }
  if (s == 4) {
    if (t == 0.0) return vec4(CHALK, 0.95);
    if (t == 1.0) return vec4(AMBER, 1.0 - p * 0.72);
    float pulse = 0.5 + 0.5 * sin(uTime * 2.4 + seed * 31.0);
    if (t == 2.0) { if (p > 0.86) { sz = 1.5; return vec4(HEAT, 0.55 + 0.45 * pulse); } sz = 0.9; return vec4(CHALK, 0.5); }
    if (t == 3.0) { if (p > 0.86) { sz = 1.4; return vec4(AMBER, 0.5 + 0.4 * pulse); } sz = 0.9; return vec4(SLATE, 0.6); }
    sz = 1.3; return vec4(AMBER, 1.0);
  }
  if (s == 5) {
    if (t == 0.0) { sz = 0.9; return vec4(CHALK, 0.5); }
    if (t == 1.0) return vec4(CHALK, 0.95);
    if (t == 2.0) { sz = 0.95; return vec4(SLATE, 0.85); }
    if (t == 3.0) { sz = 1.1; return vec4(CHALK, 0.95); }
    sz = 0.8; return vec4(CHALK, 0.38);
  }
  if (s == 6) {
    if (t == 0.0) {
      // A bright wave travels outward along the pipes.
      float wave = pow(0.5 + 0.5 * sin(p * 26.0 - uTime * 3.2), 6.0);
      sz = 1.05 + wave * 0.9; return vec4(exergy(p), 0.75 + 0.25 * wave);
    }
    if (t == 1.0) return vec4(mix(CHALK, SLATE, 0.55), 0.85);
    if (t == 2.0) { sz = 0.95; return vec4(SLATE, 0.8); }
    if (t == 3.0) { sz = 1.2; return vec4(HEAT, 1.0); }
    sz = 0.8; return vec4(SLATE, 0.55);
  }
  if (t == 0.0) { sz = 1.1; return vec4(AMBER, 0.95); }
  sz = 0.9; return vec4(SLATE, 0.7);
}

void main() {
  float P = clamp(uP, 0.0, 7.0);
  int k = int(min(floor(P), 6.0));
  float f = P - float(k);
  vec4 A = lay(k);
  vec4 B = lay(k + 1);
  // A left-to-right sweep with a little per-point jitter: the change reads like a scan.
  float sweep = clamp((A.x / max(uW, 0.4) + 1.0) * 0.5, 0.0, 1.0);
  float d = sweep * 0.3 + aSeed.x * 0.16;
  float ff = clamp((f - d) / 0.54, 0.0, 1.0);
  ff = ff * ff * ff * (ff * (ff * 6.0 - 15.0) + 10.0);
  vec3 pos = mix(A.xyz, B.xyz, ff);
  // Curved trajectories: each point bends to one side of its straight path and dips back in depth,
  // so the cloud defocuses mid-flight and comes back into focus when it lands. Steps that share a
  // layout (network → exergy) do not move.
  float same = (k == 5) ? 0.0 : 1.0;
  float arc = sin(3.14159 * ff) * same;
  vec2 path = B.xy - A.xy;
  vec2 perp = length(path) > 1e-4 ? normalize(vec2(-path.y, path.x)) : vec2(0.0, 1.0);
  pos.xy += perp * arc * (aSeed.y - 0.5) * 0.34;
  pos.z -= arc * (0.25 + 0.9 * aSeed.z);

  // Step 4 travellers: carried from the source lattice to the front one (transfer learning).
  float w4 = (k == 4) ? 1.0 - ff : ((k == 3) ? ff : 0.0);
  if (A.w >= 4.0 && k == 4 || B.w >= 4.0 && k == 3) {
    float tr = fract(uTime * 0.11 + aSeed.x);
    float e = smoothstep(0.0, 1.0, tr);
    pos += (uXfer * e + vec3(0.0, sin(3.14159 * e) * 0.22, 0.0)) * w4;
  }
  // Gentle life in the scatter step only (measurements arriving), small enough to keep the shape.
  float w1 = (k == 1) ? 1.0 - ff : ((k == 0) ? ff : 0.0);
  pos += vec3(sin(uTime * 0.6 + aSeed.y * 30.0), cos(uTime * 0.5 + aSeed.z * 30.0), 0.0) * 0.012 * w1;
  pos.y -= uSink * (0.5 + aSeed.y * 0.9);

  float szA; float szB;
  vec4 cA = style(k, A.w, aSeed.y, szA);
  vec4 cB = style(k + 1, B.w, aSeed.y, szB);
  vCol = mix(cA, cB, ff);
  vCol.a *= 1.0 - uSink;
  float sz = mix(szA, szB, ff);
  // Fine grain: each point keeps its own size and brightness, within a narrow range.
  sz *= 0.72 + 0.56 * aSeed.z;
  vCol.a *= 0.82 + 0.18 * fract(aSeed.x * 13.7);
  // Depth of field around z = 0: out-of-focus points grow, soften and fade.
  float blur = clamp(abs(pos.z) * 0.42, 0.0, 1.4);
  vSoft = blur;
  vCol.a /= 1.0 + blur * 2.2;
  sz *= 1.0 + blur * 1.3;

  vec4 mv = modelViewMatrix * vec4(pos, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = uSize * sz * uPx * (${CAM_Z.toFixed(1)} / -mv.z);
}
`;

const frag = /* glsl */ `
varying vec4 vCol;
varying float vSoft;
void main() {
  vec2 c = gl_PointCoord - 0.5;
  float d = length(c);
  float edge = 0.4 - min(vSoft, 1.0) * 0.34;
  float a = smoothstep(0.5, edge, d) * vCol.a;
  if (a < 0.01) discard;
  gl_FragColor = vec4(vCol.rgb * a, a);
}
`;

export type Dots = {
	setLayouts(set: LayoutSet & { xfer: [number, number, number] }): void;
	resize(w: number, h: number): void;
	render(p: number, sink: number, time: number): void;
	dispose(): void;
};

export function webglAvailable() {
	try {
		const c = document.createElement('canvas');
		return !!(c.getContext('webgl2') || c.getContext('webgl'));
	} catch {
		return false;
	}
}

export function createDots(canvas: HTMLCanvasElement, pointSize: number): Dots {
	const renderer = new WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: 'high-performance' });
	renderer.setClearColor(0x000000, 0);
	const dpr = Math.min(window.devicePixelRatio || 1, 2);
	renderer.setPixelRatio(dpr);
	const scene = new Scene();
	const camera = new PerspectiveCamera((2 * Math.atan(1 / CAM_Z) * 180) / Math.PI, 1, 0.1, 40);
	camera.position.set(0, 0, CAM_Z);
	const geometry = new BufferGeometry();
	const material = new ShaderMaterial({
		vertexShader: vert,
		fragmentShader: frag,
		transparent: true,
		depthWrite: false,
		depthTest: false,
		// The fragment shader writes premultiplied colour.
		blending: NormalBlending,
		premultipliedAlpha: true,
		uniforms: {
			uP: { value: 0 },
			uTime: { value: 0 },
			uPx: { value: dpr },
			uSize: { value: pointSize },
			uSink: { value: 0 },
			uW: { value: 1.6 },
			uXfer: { value: new Vector3() }
		}
	});
	const points = new Points(geometry, material);
	points.frustumCulled = false;
	scene.add(points);

	return {
		setLayouts(set) {
			set.layouts.forEach((a, i) => geometry.setAttribute(`a${i}`, new BufferAttribute(a, 4)));
			const seed = new Float32Array(set.N * 3);
			let s = 12345;
			for (let i = 0; i < seed.length; i++) {
				s = (s * 16807) % 2147483647;
				seed[i] = s / 2147483647;
			}
			geometry.setAttribute('aSeed', new BufferAttribute(seed, 3));
			// `position` is required by three for draw count; a0 doubles as it.
			geometry.setAttribute('position', new BufferAttribute(set.layouts[0], 4));
			geometry.setDrawRange(0, set.N);
			material.uniforms.uXfer.value.set(...set.xfer);
		},
		resize(w, h) {
			renderer.setSize(w, h, false);
			camera.aspect = w / h;
			material.uniforms.uW.value = w / h;
			camera.updateProjectionMatrix();
		},
		render(p, sink, time) {
			material.uniforms.uP.value = p;
			material.uniforms.uSink.value = sink;
			material.uniforms.uTime.value = time;
			renderer.render(scene, camera);
		},
		dispose() {
			geometry.dispose();
			material.dispose();
			renderer.dispose();
			renderer.forceContextLoss();
		}
	};
}
