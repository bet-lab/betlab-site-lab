// 점 무대(three.js). 장면 둘(떠나는 A, 오는 B)의 점을 한 번에 올려 두고, 점마다 A의 자리에서 B의 자리로 옮긴다.
// 자리는 화면의 CSS 픽셀 상자(판)로 받는다 — 판은 DOM의 빈 상자가 정하므로 글과 그림의 자리가 CSS 한 곳에서 맞는다.
// 장면 안의 물리는 점의 역할이 정한다: 1 빠져나가 오름(새는 열 · 실외기 · 연도) 2 내려와 흩어짐(햇빛)
// 3 고여 일렁임(골목의 열) 4 유리를 타고 내려감(찬 공기). 열은 점의 붉은 짙기 하나.
import * as THREE from "three";
import type { Cloud } from "./clouds.js";

export type Rect = { x: number; y: number; w: number; h: number };

export type FrameParams = {
  a: number;
  b: number;
  mix: number;
  rectA: Rect;
  rectB: Rect;
  heatA: number;
  heatB: number;
  /** A의 점이 장면의 물리대로 움직이는 정도 */
  act: number;
  /** 드러냄에서 점이 바탕으로 물러난 정도 */
  recede: number;
  /** 깊이에 따른 시차(px) */
  par: [number, number];
  /** 점 지름의 기준(CSS px) */
  size: number;
  time: number;
  /** 글 상자(CSS px). 그 안의 점은 거의 지운다 */
  quiet: Rect | null;
};

const vertex = /* glsl */ `
attribute vec4 aA;
attribute vec4 aAm;
attribute vec4 aB;
attribute vec4 aBm;
uniform vec2 uView;
uniform float uDpr;
uniform float uSize;
uniform vec4 uRectA;
uniform vec4 uRectB;
uniform float uMix;
uniform float uTime;
uniform float uAct;
uniform float uHeatA;
uniform float uHeatB;
uniform float uRecedeA;
uniform float uRecedeB;
uniform vec2 uPar;
uniform vec4 uQuiet;
uniform vec3 uInk;
uniform vec3 uHot;
varying vec3 vCol;
varying float vAlpha;
varying float vSize;

const float PI = 3.14159265;
float h1(float n) { return fract(sin(n * 12.9898) * 43758.5453); }

// 장면의 물리: 점이 제자리에서 얼마나 비켜나는지, 그동안 얼마나 옅어지는지, 열이 얼마나 남는지
vec2 physics(vec4 m, float act, float w, out float fade, out float heatK) {
	fade = 1.0;
	heatK = 1.0;
	float role = m.y;
	float seed = m.w;
	if (act <= 0.001 || role < 0.5) return vec2(0.0);
	vec2 d = vec2(cos(m.z), -sin(m.z));
	float sp = 0.09 + 0.11 * h1(seed * 91.0);
	if (role < 1.5) {
		// 틈 · 실외기 · 연도에서 빠져나가 흩어지며 오른다
		float f = fract(uTime * sp + seed);
		float L = w * 0.075 * (0.55 + 0.9 * h1(seed * 17.0));
		vec2 wob = vec2(sin(uTime * 1.3 + seed * 40.0), cos(uTime * 1.1 + seed * 30.0)) * w * 0.005 * f;
		fade = mix(1.0, pow(1.0 - f, 1.25), act);
		heatK = mix(1.0, 1.0 - 0.8 * f, act);
		return (d * L * f + wob + vec2(0.0, -1.0) * L * 0.4 * f * f) * act;
	}
	if (role < 2.5) {
		// 햇빛: 위에서 내려와 지붕에 닿고, 쓰이지 않은 채 흩어진다
		float f = fract(uTime * sp * 0.75 + seed);
		float L = w * 0.24;
		vec2 o;
		if (f < 0.68) {
			float g = f / 0.68;
			o = -d * L * (1.0 - g);
			fade = smoothstep(0.0, 0.3, g);
		} else {
			float g = (f - 0.68) / 0.32;
			float an = seed * 31.0;
			o = vec2(cos(an), -abs(sin(an)) * 0.7) * w * 0.03 * g;
			fade = 1.0 - g;
			heatK = 1.0 - g;
		}
		fade = mix(1.0, fade, act);
		heatK = mix(1.0, heatK, act);
		return o * act;
	}
	if (role < 3.5) {
		// 골목에 고인 열: 제자리에서 일렁이고 식지 않는다
		vec2 o = vec2(sin(uTime * 0.9 + seed * 50.0) * 0.7, sin(uTime * 2.1 + seed * 80.0) - 0.5) * w * 0.0032;
		return o * act;
	}
	// 찬 공기: 유리를 타고 천천히 흘러내린다
	float f = fract(uTime * sp * 0.5 + seed);
	float L = w * 0.07;
	fade = mix(1.0, 0.15 + 0.85 * sin(PI * f), act);
	return d * L * f * act;
}

void main() {
	float fadeA;
	float hk;
	vec2 pa = uRectA.xy + aA.xy * uRectA.zw + (aA.z - 0.5) * uPar;
	vec2 pb = uRectB.xy + aB.xy * uRectB.zw + (aB.z - 0.5) * uPar;
	float seed = aAm.w;
	// 왼쪽에서 오른쪽으로 번지는 차례 + 점마다 조금씩 다른 출발
	float s = clamp(0.6 * aA.x + 0.4 * seed, 0.0, 1.0);
	float k = clamp((uMix - s * 0.45) / 0.55, 0.0, 1.0);
	float e = k * k * (3.0 - 2.0 * k);
	pa += physics(aAm, uAct * (1.0 - e), uRectA.z, fadeA, hk);
	vec2 v = pb - pa;
	float len = length(v);
	vec2 perp = len > 0.001 ? vec2(-v.y, v.x) / len : vec2(0.0);
	float bulge = sin(PI * e);
	vec2 loose = vec2(h1(seed * 7.0) - 0.5, h1(seed * 13.0) - 0.5);
	vec2 p = mix(pa, pb, e) + perp * (seed - 0.5) * min(len, 520.0) * 0.16 * bulge + loose * uView.x * 0.012 * bulge;

	float recede = mix(uRecedeA, uRecedeB, e);
	float sz = mix(0.5 + 0.85 * aA.w, 0.5 + 0.85 * aB.w, e) * uSize;
	sz *= 1.0 - 0.12 * bulge;
	sz *= mix(1.0, 0.62, recede);
	float heat = mix(aAm.x * uHeatA * hk, aBm.x * uHeatB, e);
	vCol = mix(uInk, uHot, smoothstep(0.06, 0.92, heat));
	vAlpha = mix(fadeA, 1.0, e) * mix(1.0, 0.34, recede);
	// 글 뒤의 점은 거의 지운다(글 상자 둘레 28px에서 부드럽게) — 글은 그림 위에 얹히지 않는다
	vec2 q = max(uQuiet.xy - p, p - (uQuiet.xy + uQuiet.zw));
	float out_ = max(q.x, q.y);
	vAlpha *= mix(0.08, 1.0, smoothstep(-4.0, 28.0, out_));
	vSize = max(1.0, sz * uDpr);
	gl_PointSize = vSize;
	gl_Position = vec4(p.x / uView.x * 2.0 - 1.0, 1.0 - p.y / uView.y * 2.0, 0.0, 1.0);
}
`;

const fragment = /* glsl */ `
varying vec3 vCol;
varying float vAlpha;
varying float vSize;
void main() {
	vec2 c = gl_PointCoord * 2.0 - 1.0;
	float d = length(c);
	float aa = min(0.5, 1.6 / vSize);
	float a = 1.0 - smoothstep(1.0 - aa, 1.0, d);
	if (a <= 0.0) discard;
	gl_FragColor = vec4(vCol, a * vAlpha);
}
`;

function rgb(hex: string) {
  const c = new THREE.Color(hex);
  return new THREE.Vector3(c.r, c.g, c.b);
}

export class Engine {
  renderer: THREE.WebGLRenderer;
  scene = new THREE.Scene();
  camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  material: THREE.ShaderMaterial;
  geometry = new THREE.BufferGeometry();
  points: THREE.Points;
  clouds: (Cloud | null)[] = [];
  n = 0;
  curA = -1;
  curB = -1;
  attrs: Record<"aA" | "aAm" | "aB" | "aBm", THREE.BufferAttribute> | null =
    null;
  w = 1;
  h = 1;

  constructor(
    canvas: HTMLCanvasElement,
    colors: { paper: string; ink: string; hot: string },
  ) {
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: false,
      alpha: false,
      powerPreference: "high-performance",
    });
    this.renderer.setClearColor(new THREE.Color(colors.paper), 1);
    this.material = new THREE.ShaderMaterial({
      vertexShader: vertex,
      fragmentShader: fragment,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        uView: { value: new THREE.Vector2(1, 1) },
        uDpr: { value: 1 },
        uSize: { value: 2.4 },
        uRectA: { value: new THREE.Vector4() },
        uRectB: { value: new THREE.Vector4() },
        uMix: { value: 0 },
        uTime: { value: 0 },
        uAct: { value: 0 },
        uHeatA: { value: 0 },
        uHeatB: { value: 0 },
        uRecedeA: { value: 0 },
        uRecedeB: { value: 0 },
        uPar: { value: new THREE.Vector2() },
        uQuiet: { value: new THREE.Vector4(-9999, -9999, 0, 0) },
        uInk: { value: rgb(colors.ink) },
        uHot: { value: rgb(colors.hot) },
      },
    });
    this.points = new THREE.Points(this.geometry, this.material);
    this.points.frustumCulled = false;
    this.scene.add(this.points);
  }

  /** 장면별 구름을 둔다. 수가 바뀌면(데스크톱 ↔ 휴대폰) 버퍼를 새로 만든다. */
  setClouds(clouds: (Cloud | null)[]) {
    this.clouds = clouds;
    const first = clouds.find((c) => c);
    if (!first) return;
    if (first.n !== this.n) {
      this.n = first.n;
      const make = () =>
        new THREE.BufferAttribute(new Float32Array(this.n * 4), 4).setUsage(
          THREE.DynamicDrawUsage,
        );
      this.attrs = { aA: make(), aAm: make(), aB: make(), aBm: make() };
      this.geometry.dispose();
      this.geometry = new THREE.BufferGeometry();
      this.geometry.setAttribute(
        "position",
        new THREE.BufferAttribute(new Float32Array(this.n * 3), 3),
      );
      for (const [k, a] of Object.entries(this.attrs))
        this.geometry.setAttribute(k, a);
      this.points.geometry = this.geometry;
    }
    this.curA = this.curB = -1;
  }

  private upload(slot: "A" | "B", cloud: Cloud) {
    if (!this.attrs) return;
    const p = this.attrs[`a${slot}` as "aA" | "aB"];
    const m = this.attrs[`a${slot}m` as "aAm" | "aBm"];
    (p.array as Float32Array).set(cloud.pos);
    (m.array as Float32Array).set(cloud.meta);
    p.needsUpdate = true;
    m.needsUpdate = true;
  }

  resize(w: number, h: number, dpr: number) {
    this.w = w;
    this.h = h;
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);
    this.material.uniforms.uView.value.set(w, h);
    this.material.uniforms.uDpr.value = dpr;
  }

  /** 이 장면 둘이 올라와 있으면 그린다. 그렸으면 true. */
  frame(f: FrameParams) {
    let { a, b, mix } = f;
    if (!this.clouds[a]) return false;
    if (!this.clouds[b]) {
      b = a;
      mix = 0;
    }
    if (a !== this.curA) {
      this.upload("A", this.clouds[a]!);
      this.curA = a;
    }
    if (b !== this.curB) {
      this.upload("B", this.clouds[b]!);
      this.curB = b;
    }
    const u = this.material.uniforms;
    const last = this.clouds.length - 1;
    u.uRectA.value.set(f.rectA.x, f.rectA.y, f.rectA.w, f.rectA.h);
    u.uRectB.value.set(f.rectB.x, f.rectB.y, f.rectB.w, f.rectB.h);
    u.uMix.value = mix;
    u.uTime.value = f.time;
    u.uAct.value = f.act;
    u.uHeatA.value = f.heatA;
    u.uHeatB.value = f.heatB;
    u.uRecedeA.value = a === last ? f.recede : 0;
    u.uRecedeB.value = b === last ? f.recede : 0;
    u.uPar.value.set(f.par[0], f.par[1]);
    u.uSize.value = f.size;
    if (f.quiet) u.uQuiet.value.set(f.quiet.x, f.quiet.y, f.quiet.w, f.quiet.h);
    else u.uQuiet.value.set(-9999, -9999, 0, 0);
    this.renderer.render(this.scene, this.camera);
    return true;
  }

  dispose() {
    this.geometry.dispose();
    this.material.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }
}
