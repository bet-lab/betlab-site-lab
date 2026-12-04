// WebGL plates: one full-screen quad. A plate is looked up through its depth map (near things run
// ahead of the pan and grow as the camera moves forward) and four sheets of code-drawn fog sit at
// different depths, so haze passes behind the near object and in front of the far ones.
// v2: during a change of scene two plates are drawn at once. The outgoing one sinks into the haze
// far end first, the incoming one surfaces nearest object first, and where both show the nearer
// is in front — one plate goes under while the next comes up, with no moment of fog alone.
import {
	ClampToEdgeWrapping,
	DataTexture,
	LinearFilter,
	LinearMipmapLinearFilter,
	Mesh,
	OrthographicCamera,
	PlaneGeometry,
	RGBAFormat,
	RepeatWrapping,
	Scene,
	ShaderMaterial,
	Texture,
	UnsignedByteType,
	Vector2,
	Vector3,
	Vector4,
	WebGLRenderer
} from 'three';
import { PIVOT, type Cam } from './camera.js';

const VERT = /* glsl */ `
varying vec2 vUv;
void main() {
	vUv = uv;
	gl_Position = vec4(position.xy, 0.0, 1.0);
}`;

const FRAG = /* glsl */ `
precision highp float;
varying vec2 vUv;
// Plate A is the current (or outgoing) plate, plate B the incoming one during a change of scene.
uniform sampler2D uImg;
uniform sampler2D uDepth;
uniform sampler2D uImgB;
uniform sampler2D uDepthB;
uniform sampler2D uNoise;
uniform vec2 uRes;
uniform vec2 uCenter;
uniform vec2 uSpan;
uniform vec2 uPar;
uniform float uDolly;
uniform vec2 uCenterB;
uniform vec2 uSpanB;
uniform vec2 uParB;
uniform float uDollyB;
uniform float uPivot;
uniform float uFog;
uniform float uHaze;
uniform float uClear;
uniform float uTime;
uniform float uTravel;
uniform float uBank;
uniform float uImgOn;
uniform float uImgOnB;
// Depth edges: what is nearer than the edge shows, the rest has gone into the haze. The outgoing
// plate's edge comes forward (far things go first), the incoming plate's edge recedes (near first).
uniform float uEdge;
uniform float uEdgeB;
uniform float uEdgeW;
uniform float uJitter;
uniform float uSlope;
uniform float uSlopeAt;
uniform float uGain;
uniform float uGainB;
uniform float uTextA;
uniform vec4 uText;
uniform vec3 uFogCol;
uniform vec3 uBright;

// Soft cloud value around 0.5, from two looks into a tiling noise texture (the second is warped
// by the first and drifts the other way, so shapes evolve instead of just sliding).
float cloud(vec2 p, float scale, vec2 off, float seed) {
	vec2 a = p * scale + off + seed;
	vec4 n = texture2D(uNoise, a);
	vec4 m = texture2D(uNoise, a * 2.17 + n.gb * 0.16 - off * 0.31 + seed * 2.7);
	return n.r * 0.64 + m.g * 0.36;
}

float hash(vec2 p) {
	return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
}

// Depth for the sinking/rising only: the depth map softened by four taps around the point. The
// generated depth maps have steps where the picture has no edge (a fog bank, a far skyline); a
// threshold on the raw depth would cut those into hard grey silhouettes.
float softDepth(sampler2D depth, vec2 uv, float d) {
	vec2 r = vec2(0.014, 0.026);
	float a = texture2D(depth, vec2(uv.x + r.x, 1.0 - uv.y)).r;
	float b = texture2D(depth, vec2(uv.x - r.x, 1.0 - uv.y)).r;
	float c = texture2D(depth, vec2(uv.x, 1.0 - uv.y - r.y)).r;
	float e = texture2D(depth, vec2(uv.x, 1.0 - uv.y + r.y)).r;
	return d * 0.2 + (a + b + c + e) * 0.2;
}

// Depth-displaced lookup (fixed-point: the depth at the displaced point decides the displacement).
vec2 lookup(sampler2D depth, vec2 q, vec2 center, vec2 span, vec2 par, float dolly, out float d) {
	vec2 uv = center + q * span;
	d = 0.0;
	for (int i = 0; i < 3; i++) {
		d = texture2D(depth, vec2(uv.x, 1.0 - uv.y)).r;
		float k = d - uPivot;
		uv = center + q * span / (1.0 + dolly * k) + k * par;
	}
	uv = clamp(uv, 0.001, 0.999);
	d = texture2D(depth, vec2(uv.x, 1.0 - uv.y)).r;
	return uv;
}

void main() {
	vec2 s = vec2(vUv.x, 1.0 - vUv.y);
	vec2 q = s - 0.5;

	float aspect = uRes.x / uRes.y;
	vec2 p = vec2(s.x * aspect, s.y);
	float tr = uTravel;
	float tm = uTime;

	// Four sheets, far to near. Nearer sheets are larger, sparser and pass faster.
	float n0 = cloud(p, 0.52, vec2(tr * 0.20 + tm * 0.004, 0.0), 0.13);
	float n1 = cloud(p, 0.40, vec2(tr * 0.42 + tm * 0.007, tm * 0.002), 0.47);
	float n2 = cloud(p, 0.29, vec2(tr * 0.80 + tm * 0.011, -tm * 0.003), 0.71);
	float n3 = cloud(p, 0.19, vec2(tr * 1.45 + tm * 0.017, tm * 0.004), 0.29);

	// The fog that swallows a plate: the same drifting billows, a little shaded.
	vec3 base = uFogCol * (0.992 + 0.09 * (n1 - 0.5) + 0.07 * (n2 - 0.5));

	// Where the haze meets a sinking or rising plate: large billows with finer curls at their rim,
	// and lower things go under first (see camera.ts sinkEdge).
	float curl = cloud(p, 1.15, vec2(tr * 1.1 + tm * 0.02, -tm * 0.01), 0.83);
	float rim = (n1 * 0.42 + n2 * 0.3 + curl * 0.28 - 0.5) * 2.0 * uJitter - uSlope * (s.y - uSlopeAt);

	// Plate A. The edge is jittered by the drifting cloud, so the haze takes it in billows.
	float dA = 0.0;
	float vA = 0.0;
	vec3 cA = base;
	if (uImgOn > 0.0) {
		vec2 uvA = lookup(uDepth, q, uCenter, uSpan, uPar, uDolly, dA);
		cA = texture2D(uImg, vec2(uvA.x, 1.0 - uvA.y)).rgb * uGain;
		cA = mix(cA, uFogCol, (1.0 - dA) * (1.0 - dA) * 0.22 * uHaze);
		vA = uImgOn * smoothstep(uEdge - uEdgeW, uEdge + uEdgeW, softDepth(uDepth, uvA, dA) + rim);
	}
	// Plate B, only while a change of scene is under way.
	float dB = 0.0;
	float vB = 0.0;
	vec3 cB = base;
	if (uImgOnB > 0.0) {
		vec2 uvB = lookup(uDepthB, q, uCenterB, uSpanB, uParB, uDollyB, dB);
		cB = texture2D(uImgB, vec2(uvB.x, 1.0 - uvB.y)).rgb * uGainB;
		cB = mix(cB, uFogCol, (1.0 - dB) * (1.0 - dB) * 0.22 * uHaze);
		vB = uImgOnB * smoothstep(uEdgeB - uEdgeW, uEdgeB + uEdgeW, softDepth(uDepthB, uvB, dB) + rim);
	}
	// Both in the same haze: the nearer of the two shows in front, and a tie goes to the incoming
	// plate, so where both show the eye reads one solid thing in front of another, never a double
	// exposure.
	float front = smoothstep(-0.04, 0.04, dA - dB - 0.1);
	vec3 aOverB = mix(mix(base, cB, vB), cA, vA);
	vec3 bOverA = mix(mix(base, cA, vA), cB, vB);
	vec3 col = mix(bOverA, aOverB, front);
	float d = max(dA * vA, dB * vB);

	float f0 = smoothstep(0.0, 0.6, uFog);
	float f1 = smoothstep(0.12, 0.78, uFog);
	float f2 = smoothstep(0.28, 0.92, uFog);
	float f3 = smoothstep(0.42, 1.0, uFog);

	float a0 = smoothstep(mix(0.44, -0.2, f0), mix(0.68, 0.2, f0), n0)
		* mix(1.0 - smoothstep(0.02, 0.24, d), 1.0, f0) * mix(0.62 * uHaze, 1.0, f0);
	col = mix(col, uFogCol * (0.985 + 0.11 * (n0 - 0.5)), a0);

	float a1 = smoothstep(mix(0.46, -0.2, f1), mix(0.70, 0.2, f1), n1)
		* mix(1.0 - smoothstep(0.28, 0.52, d), 1.0, f1) * mix(0.52 * uHaze, 1.0, f1);
	col = mix(col, uFogCol * (1.0 + 0.12 * (n1 - 0.5)), a1);

	float a2 = smoothstep(mix(0.47, -0.2, f2), mix(0.72, 0.2, f2), n2)
		* mix(1.0 - smoothstep(0.60, 0.84, d), 1.0, f2) * mix(0.44 * uHaze, 1.0, f2);
	col = mix(col, uFogCol * (1.01 + 0.13 * (n2 - 0.5)), a2);

	// Ground fog rising from the bottom edge.
	float bank = uBank * smoothstep(0.6, 1.06, s.y + (n1 - 0.5) * 0.3) * (1.0 - uClear);
	col = mix(col, uFogCol * 1.01, bank);

	// Thicker haze along the top edge keeps the navigation readable over any plate.
	col = mix(col, uFogCol * 1.02, 0.62 * (1.0 - smoothstep(0.0, 0.2, s.y)) * (1.0 - uClear));

	// Front wisps cross in front of everything.
	float a3 = smoothstep(mix(0.46, -0.2, f3), mix(0.74, 0.2, f3), n3) * mix(0.27 * uHaze, 1.0, f3);
	col = mix(col, uFogCol * (1.02 + 0.14 * (n3 - 0.5)), a3);

	// The haze thickens a little behind the text island, instead of a panel.
	vec2 e = (s - uText.xy) / uText.zw;
	float ta = uTextA * exp(-dot(e, e));
	col = mix(col, mix(uFogCol * 1.02, uBright, 0.4), ta);

	// Silver rather than lavender: take back part of the blue cast (warm lights are not touched).
	col.b -= max(col.b - max(col.r, col.g), 0.0) * 0.45;

	// The haze lifting: bright air with the faintest wisps and a warm glow high up.
	float wisp = smoothstep(0.40, 0.72, n2) * 0.5 + smoothstep(0.44, 0.76, n3) * 0.5;
	vec3 bright = uBright - vec3(0.020, 0.017, 0.012) * wisp;
	vec2 g = (s - vec2(0.5, 0.12)) * vec2(aspect, 1.0);
	bright += vec3(0.020, 0.014, 0.002) * exp(-dot(g, g) * 1.6);
	col = mix(col, bright, uClear);

	// Dither against banding in the long soft gradients.
	col += (hash(gl_FragCoord.xy + fract(uTime) * 61.0) - 0.5) * (1.6 / 255.0);
	gl_FragColor = vec4(col, 1.0);
}`;

/** Tiling value-noise fBm, a different field in each channel. */
function noiseTexture(size = 256): DataTexture {
	const data = new Uint8Array(size * size * 4);
	const rand = (x: number, y: number, s: number) => {
		const h = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453;
		return h - Math.floor(h);
	};
	for (let c = 0; c < 4; c++) {
		const field = new Float32Array(size * size);
		let amp = 1, total = 0;
		for (let o = 0; o < 5; o++) {
			const cells = 4 << o;
			const step = size / cells;
			for (let y = 0; y < size; y++) {
				const gy = y / step;
				const y0 = Math.floor(gy), fy = gy - y0;
				const sy = fy * fy * (3 - 2 * fy);
				for (let x = 0; x < size; x++) {
					const gx = x / step;
					const x0 = Math.floor(gx), fx = gx - x0;
					const sx = fx * fx * (3 - 2 * fx);
					const x1 = (x0 + 1) % cells, y1 = (y0 + 1) % cells;
					const seed = c * 17 + o * 5;
					const a = rand(x0, y0, seed), b = rand(x1, y0, seed);
					const cc = rand(x0, y1, seed), dd = rand(x1, y1, seed);
					field[y * size + x] += amp * (a + (b - a) * sx + (cc - a) * sy + (a - b - cc + dd) * sx * sy);
				}
			}
			total += amp;
			amp *= 0.5;
		}
		// Stretch around the mean so the field uses most of 0..1.
		for (let i = 0; i < field.length; i++) {
			const v = (field[i] / total - 0.5) * 1.9 + 0.5;
			data[i * 4 + c] = Math.max(0, Math.min(255, Math.round(v * 255)));
		}
	}
	const tex = new DataTexture(data, size, size, RGBAFormat, UnsignedByteType);
	tex.wrapS = tex.wrapT = RepeatWrapping;
	tex.magFilter = LinearFilter;
	tex.minFilter = LinearMipmapLinearFilter;
	tex.generateMipmaps = true;
	tex.needsUpdate = true;
	return tex;
}

export type Plate = {
	img: Texture;
	depth: Texture;
	/** Depth read back on the CPU so thread points can be placed exactly. */
	depthAt: (u: number, v: number) => number;
	dispose: () => void;
};

async function loadImage(url: string): Promise<HTMLImageElement> {
	const img = new Image();
	img.decoding = 'async';
	img.src = url;
	await img.decode();
	return img;
}

export async function loadPlate(imgUrl: string, depthUrl: string, maxAniso: number): Promise<Plate> {
	const [im, dm] = await Promise.all([loadImage(imgUrl), loadImage(depthUrl)]);
	const img = new Texture(im);
	img.wrapS = img.wrapT = ClampToEdgeWrapping;
	img.minFilter = LinearMipmapLinearFilter;
	img.magFilter = LinearFilter;
	img.anisotropy = Math.min(4, maxAniso);
	img.needsUpdate = true;
	const depth = new Texture(dm);
	depth.wrapS = depth.wrapT = ClampToEdgeWrapping;
	depth.minFilter = depth.magFilter = LinearFilter;
	depth.generateMipmaps = false;
	depth.needsUpdate = true;

	const w = Math.min(256, dm.naturalWidth);
	const h = Math.max(1, Math.round((w * dm.naturalHeight) / dm.naturalWidth));
	const c = document.createElement('canvas');
	c.width = w;
	c.height = h;
	const cx = c.getContext('2d', { willReadFrequently: true });
	let px: Uint8ClampedArray | null = null;
	if (cx) {
		cx.drawImage(dm, 0, 0, w, h);
		try {
			px = cx.getImageData(0, 0, w, h).data;
		} catch {
			px = null;
		}
	}
	const depthAt = (u: number, v: number) => {
		if (!px) return 0.5;
		const x = Math.min(w - 1, Math.max(0, Math.round(u * (w - 1))));
		const y = Math.min(h - 1, Math.max(0, Math.round(v * (h - 1))));
		return px[(y * w + x) * 4] / 255;
	};
	return {
		img,
		depth,
		depthAt,
		dispose: () => {
			img.dispose();
			depth.dispose();
		}
	};
}

/** One plate as drawn this frame: its camera, how much of it shows, and its exposure. */
export type Layer = {
	cam: Cam;
	plate: Plate | null;
	/** Depth edge: what is nearer than this shows (see camera.ts sinkEdge / riseEdge). */
	edge: number;
	gain: number;
};

export type Frame = {
	/** The current (or outgoing) plate. */
	a: Layer;
	/** The incoming plate during a change of scene; null otherwise (the shader then skips it). */
	b: Layer | null;
	edgeW: number;
	jitter: number;
	slope: number;
	slopeAt: number;
	fog: number;
	haze: number;
	clear: number;
	bank: number;
	fogCol: [number, number, number];
	bright: [number, number, number];
	time: number;
	travel: number;
	/** Text island in screen fractions: centre x, centre y, radius x, radius y; and its strength. */
	text: [number, number, number, number];
	textA: number;
};

export class HazeGL {
	readonly renderer: WebGLRenderer;
	private scene = new Scene();
	private camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
	private geometry = new PlaneGeometry(2, 2);
	private noise = noiseTexture();
	private blank: DataTexture;
	private material: ShaderMaterial;
	lost = false;

	constructor(canvas: HTMLCanvasElement) {
		// Opaque canvas: nothing is blended with the page, so both engines composite it the same way.
		this.renderer = new WebGLRenderer({ canvas, alpha: false, antialias: false, powerPreference: 'high-performance' });
		this.renderer.setClearColor(0xe6e9f1, 1);
		this.blank = new DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1, RGBAFormat, UnsignedByteType);
		this.blank.needsUpdate = true;
		this.material = new ShaderMaterial({
			vertexShader: VERT,
			fragmentShader: FRAG,
			depthTest: false,
			depthWrite: false,
			uniforms: {
				uImg: { value: this.blank },
				uDepth: { value: this.blank },
				uImgB: { value: this.blank },
				uDepthB: { value: this.blank },
				uNoise: { value: this.noise },
				uRes: { value: new Vector2(1, 1) },
				uCenter: { value: new Vector2(0.5, 0.5) },
				uSpan: { value: new Vector2(1, 1) },
				uPar: { value: new Vector2(0, 0) },
				uDolly: { value: 0 },
				uCenterB: { value: new Vector2(0.5, 0.5) },
				uSpanB: { value: new Vector2(1, 1) },
				uParB: { value: new Vector2(0, 0) },
				uDollyB: { value: 0 },
				uPivot: { value: PIVOT },
				uFog: { value: 0 },
				uHaze: { value: 1 },
				uClear: { value: 0 },
				uTime: { value: 0 },
				uTravel: { value: 0 },
				uBank: { value: 0 },
				uImgOn: { value: 0 },
				uImgOnB: { value: 0 },
				uEdge: { value: -1 },
				uEdgeB: { value: 2 },
				uEdgeW: { value: 0.1 },
				uJitter: { value: 0.16 },
				uSlope: { value: 0.45 },
				uSlopeAt: { value: 0.4 },
				uGain: { value: 1 },
				uGainB: { value: 1 },
				uTextA: { value: 0 },
				uText: { value: new Vector4(0.5, 0.5, 0.2, 0.2) },
				uFogCol: { value: new Vector3(0.9, 0.91, 0.94) },
				uBright: { value: new Vector3(0.96, 0.96, 0.95) }
			}
		});
		this.scene.add(new Mesh(this.geometry, this.material));
		canvas.addEventListener('webglcontextlost', this.onLost);
		canvas.addEventListener('webglcontextrestored', this.onRestored);
	}

	private onLost = (e: Event) => {
		e.preventDefault();
		this.lost = true;
	};
	private onRestored = () => {
		this.lost = false;
	};

	get maxAnisotropy() {
		return this.renderer.capabilities.getMaxAnisotropy();
	}

	/** Upload a plate's textures now (while it is still hidden by fog) instead of on first use. */
	warm(plate: Plate) {
		this.renderer.initTexture(plate.img);
		this.renderer.initTexture(plate.depth);
	}

	setSize(w: number, h: number, dpr: number) {
		this.renderer.setPixelRatio(dpr);
		this.renderer.setSize(w, h, false);
		(this.material.uniforms.uRes.value as Vector2).set(w * dpr, h * dpr);
	}

	render(f: Frame) {
		if (this.lost) return;
		const u = this.material.uniforms;
		const { a, b } = f;
		u.uImg.value = a.plate ? a.plate.img : this.blank;
		u.uDepth.value = a.plate ? a.plate.depth : this.blank;
		u.uImgOn.value = a.plate ? 1 : 0;
		(u.uCenter.value as Vector2).set(a.cam.cx, a.cam.cy);
		(u.uSpan.value as Vector2).set(a.cam.spanX, a.cam.spanY);
		(u.uPar.value as Vector2).set(a.cam.parX, a.cam.parY);
		u.uDolly.value = a.cam.dolly;
		u.uEdge.value = a.edge;
		u.uGain.value = a.gain;
		// The second plate is sampled only while it is on screen (the shader skips it at 0).
		const bOn = b !== null && b.plate !== null;
		u.uImgB.value = bOn ? b.plate!.img : this.blank;
		u.uDepthB.value = bOn ? b.plate!.depth : this.blank;
		u.uImgOnB.value = bOn ? 1 : 0;
		if (b) {
			(u.uCenterB.value as Vector2).set(b.cam.cx, b.cam.cy);
			(u.uSpanB.value as Vector2).set(b.cam.spanX, b.cam.spanY);
			(u.uParB.value as Vector2).set(b.cam.parX, b.cam.parY);
			u.uDollyB.value = b.cam.dolly;
			u.uEdgeB.value = b.edge;
			u.uGainB.value = b.gain;
		}
		u.uEdgeW.value = f.edgeW;
		u.uJitter.value = f.jitter;
		u.uSlope.value = f.slope;
		u.uSlopeAt.value = f.slopeAt;
		u.uFog.value = f.fog;
		u.uHaze.value = f.haze;
		u.uClear.value = f.clear;
		u.uBank.value = f.bank;
		u.uTime.value = f.time;
		u.uTravel.value = f.travel;
		u.uTextA.value = f.textA;
		(u.uText.value as Vector4).set(...f.text);
		(u.uFogCol.value as Vector3).set(...f.fogCol);
		(u.uBright.value as Vector3).set(...f.bright);
		this.renderer.render(this.scene, this.camera);
	}

	dispose() {
		const canvas = this.renderer.domElement;
		canvas.removeEventListener('webglcontextlost', this.onLost);
		canvas.removeEventListener('webglcontextrestored', this.onRestored);
		this.geometry.dispose();
		this.material.dispose();
		this.noise.dispose();
		this.blank.dispose();
		this.renderer.dispose();
		this.renderer.forceContextLoss();
	}
}
