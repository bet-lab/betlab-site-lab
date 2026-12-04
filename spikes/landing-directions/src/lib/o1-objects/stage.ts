// WebGL stage for the specimen room. Every specimen is one camera-facing quad that samples three
// versions of the same cut-out (sharp, soft, very soft) and mixes them by distance from the focal
// plane. The canvas is opaque: the studio backdrop is drawn in the shader, so nothing depends on
// how a browser composites a transparent WebGL canvas.

import * as THREE from 'three';
import type { Frame } from './layout.js';
import { explode, specimens, sprite as spriteUrl } from './specimens.js';

const VERT = /* glsl */ `
varying vec2 vUv;
void main() {
	vUv = uv;
	gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

/** Studio backdrop: a soft pool of light, darker towards the corners, dithered against banding. */
const BACKDROP = /* glsl */ `
uniform vec2 uRes;
vec3 backdrop(vec2 frag) {
	vec2 uv = frag / uRes;
	float r = distance(uv * vec2(1.0, uRes.y / uRes.x) * 1.15, vec2(0.56, 0.52 * uRes.y / uRes.x) * 1.15);
	vec3 c = mix(vec3(0.838, 0.838, 0.832), vec3(0.690, 0.690, 0.686), smoothstep(0.04, 0.82, r));
	float n = fract(sin(dot(frag, vec2(12.9898, 78.233))) * 43758.5453);
	return c + (n - 0.5) / 255.0;
}`;

const FRAG_BG = /* glsl */ `
precision highp float;
${BACKDROP}
void main() {
	gl_FragColor = vec4(backdrop(gl_FragCoord.xy), 1.0);
}`;

const FRAG_SPRITE = /* glsl */ `
precision highp float;
#define GAMMA 1.18
varying vec2 vUv;
uniform sampler2D t0;
uniform sampler2D t1;
uniform sampler2D t2;
uniform float uBlur;
uniform float uAlpha;
uniform float uFog;
uniform float uScan;
${BACKDROP}
void main() {
	// Textures are premultiplied on upload.
	vec4 a = texture2D(t0, vUv);
	vec4 b = texture2D(t1, vUv);
	vec4 c = texture2D(t2, vUv);
	vec4 col = uBlur < 1.0 ? mix(a, b, uBlur) : mix(b, c, clamp(uBlur - 1.0, 0.0, 1.0));
	vec3 stage = backdrop(gl_FragCoord.xy);
	// A slightly steeper tone curve gives the white models more modelling against the grey.
	col.rgb = col.a > 0.001 ? pow(col.rgb / col.a, vec3(GAMMA)) * col.a : col.rgb;
	col.rgb = mix(col.rgb, stage * col.a, uFog);
	if (uScan >= 0.0) {
		float d = vUv.y - uScan;
		float line = smoothstep(0.0035, 0.0, abs(d));
		float trail = smoothstep(0.09, 0.0, -d) * step(d, 0.0) * 0.16;
		col.rgb = mix(col.rgb, vec3(0.94, 0.66, 0.12) * col.a, line * 0.95);
		col.rgb += vec3(1.0, 0.98, 0.94) * col.a * trail;
	}
	gl_FragColor = col * uAlpha;
}`;

const FRAG_SHADOW = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform float uAlpha;
void main() {
	vec2 q = (vUv - 0.5) * 2.0;
	float a = exp(-dot(q, q) * 3.2) * uAlpha;
	gl_FragColor = vec4(0.0, 0.0, 0.0, a);
}`;

/** Exploded-view frames: only the difference from the clip's backdrop is laid over the stage. */
const FRAG_PLANE = /* glsl */ `
precision highp float;
#define GAMMA 1.18
varying vec2 vUv;
uniform sampler2D tFrame;
uniform sampler2D tEnd;
uniform float uEnd;
uniform float uAlpha;
uniform vec3 uBack;
${BACKDROP}
void main() {
	vec3 f = mix(texture2D(tFrame, vUv).rgb, texture2D(tEnd, vUv).rgb, uEnd);
	vec2 e = min(vUv, 1.0 - vUv);
	float m = smoothstep(0.0, 0.07, min(e.x, e.y)) * uAlpha;
	gl_FragColor = vec4((backdrop(gl_FragCoord.xy) + pow(f, vec3(GAMMA)) - pow(uBack, vec3(GAMMA))) * m, m);
}`;

export type Stage = {
	resize: (w: number, h: number) => void;
	render: (f: Frame) => void;
	/** Resolves when every specimen has at least its soft version on the GPU. */
	ready: Promise<void>;
	/** Resolves when every sharp cut-out has arrived. */
	sharp: Promise<void>;
	/** Start fetching the exploded-view frames (call when the reader is on the way there). */
	preloadFrames: () => void;
	dispose: () => void;
};

export function createStage(canvas: HTMLCanvasElement): Stage | null {
	let renderer: THREE.WebGLRenderer;
	try {
		renderer = new THREE.WebGLRenderer({ canvas, alpha: false, antialias: false, powerPreference: 'high-performance' });
	} catch {
		return null;
	}
	renderer.outputColorSpace = THREE.LinearSRGBColorSpace; // pass sRGB texels straight through
	renderer.setClearColor(0xcdcdcc, 1);
	const res = new THREE.Vector2(1, 1);
	const scene = new THREE.Scene();
	const camera = new THREE.OrthographicCamera(0, 1, 0, 1, -100, 100);
	const quad = new THREE.PlaneGeometry(1, 1);
	const premult = {
		transparent: true,
		depthTest: false,
		depthWrite: false,
		side: THREE.DoubleSide,
		blending: THREE.CustomBlending,
		blendEquation: THREE.AddEquation,
		blendSrc: THREE.OneFactor,
		blendDst: THREE.OneMinusSrcAlphaFactor,
		blendSrcAlpha: THREE.OneFactor,
		blendDstAlpha: THREE.OneMinusSrcAlphaFactor
	} as const;

	const bg = new THREE.Mesh(
		quad,
		new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG_BG, uniforms: { uRes: { value: res } }, depthTest: false, depthWrite: false, side: THREE.DoubleSide })
	);
	bg.renderOrder = -1000;
	scene.add(bg);

	let disposed = false;
	const textures: THREE.Texture[] = [];
	const blank = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1);
	blank.needsUpdate = true;
	const loader = new THREE.TextureLoader();
	const load = (url: string, mip: boolean) =>
		new Promise<THREE.Texture | null>((resolve) => {
			loader.load(
				url,
				(tx) => {
					if (disposed) {
						tx.dispose();
						return resolve(null);
					}
					tx.premultiplyAlpha = true;
					tx.generateMipmaps = mip;
					tx.minFilter = mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter;
					tx.magFilter = THREE.LinearFilter;
					tx.needsUpdate = true;
					textures.push(tx);
					resolve(tx);
				},
				undefined,
				() => resolve(null)
			);
		});

	const items = specimens.map((s) => {
		const mat = new THREE.ShaderMaterial({
			vertexShader: VERT,
			fragmentShader: FRAG_SPRITE,
			uniforms: {
				t0: { value: blank },
				t1: { value: blank },
				t2: { value: blank },
				uBlur: { value: 0 },
				uAlpha: { value: 0 },
				uFog: { value: 0 },
				uScan: { value: -1 },
				uRes: { value: res }
			},
			...premult
		});
		const mesh = new THREE.Mesh(quad, mat);
		const shadowMat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG_SHADOW, uniforms: { uAlpha: { value: 0 } }, ...premult });
		const shadow = new THREE.Mesh(quad, shadowMat);
		scene.add(shadow, mesh);
		// Sharpest level that has arrived: 3 = nothing yet.
		return { spec: s, mesh, mat, shadow, shadowMat, have: 3 };
	});

	// Soft versions first (a few KB each), then the sharp cut-outs.
	const sharpDone: Promise<void>[] = [];
	const ready = Promise.all(
		items.map(async (it) => {
			const [b2, b1] = await Promise.all([load(spriteUrl(it.spec.id, 2), false), load(spriteUrl(it.spec.id, 1), true)]);
			if (b2) it.mat.uniforms.t2.value = b2;
			if (b1) it.mat.uniforms.t1.value = b1;
			if (b1 || b2) it.have = b1 ? 1 : 2;
			if (!b1 && b2) it.mat.uniforms.t1.value = b2;
			// the visitor left while the soft versions were loading: ask for nothing more
			if (disposed) return;
			sharpDone.push(
				load(spriteUrl(it.spec.id, 0), true).then((t0) => {
					if (!t0) return;
					it.mat.uniforms.t0.value = t0;
					it.have = 0;
				})
			);
		})
	).then(() => undefined);
	const sharp = ready.then(() => Promise.all(sharpDone)).then(() => undefined);

	// Exploded view.
	const frameTex = new THREE.Texture();
	frameTex.minFilter = THREE.LinearFilter;
	frameTex.magFilter = THREE.LinearFilter;
	frameTex.generateMipmaps = false;
	const planeMat = new THREE.ShaderMaterial({
		vertexShader: VERT,
		fragmentShader: FRAG_PLANE,
		uniforms: {
			tFrame: { value: blank },
			tEnd: { value: blank },
			uEnd: { value: 0 },
			uAlpha: { value: 0 },
			uBack: { value: new THREE.Vector3(...explode.backdrop.map((c) => c / 255)) },
			uRes: { value: res }
		},
		...premult
	});
	const plane = new THREE.Mesh(quad, planeMat);
	plane.renderOrder = 900;
	plane.visible = false;
	scene.add(plane);

	const frames: (HTMLImageElement | null)[] = Array.from({ length: explode.frames }, () => null);
	let framesStarted = false;
	let shown = -1;
	let endLoaded = false;
	const loadFrame = (i: number) =>
		new Promise<void>((resolve) => {
			const img = new Image();
			img.decoding = 'async';
			img.onload = () => {
				const done = () => {
					if (!disposed) frames[i] = img;
					resolve();
				};
				if (img.decode) img.decode().then(done, done);
				else done();
			};
			img.onerror = () => resolve();
			img.src = explode.frame(i);
		});
	async function preloadFrames() {
		if (framesStarted || disposed) return;
		framesStarted = true;
		// Ends first, then a coarse pass, then the rest: any scroll position has a near frame early.
		await Promise.all([loadFrame(0), loadFrame(explode.frames - 1)]);
		void load(explode.end, false).then((tx) => {
			if (!tx) return;
			planeMat.uniforms.tEnd.value = tx;
			endLoaded = true;
		});
		const order: number[] = [];
		for (const stride of [8, 4, 2, 1]) for (let i = 0; i < explode.frames; i += stride) if (!order.includes(i)) order.push(i);
		const queue = order.filter((i) => i !== 0 && i !== explode.frames - 1);
		const worker = async () => {
			while (queue.length && !disposed) await loadFrame(queue.shift() as number);
		};
		await Promise.all([worker(), worker(), worker(), worker()]);
	}
	const nearest = (i: number) => {
		for (let k = 0; k < explode.frames; k++) {
			if (i - k >= 0 && frames[i - k]) return i - k;
			if (i + k < explode.frames && frames[i + k]) return i + k;
		}
		return -1;
	};

	let width = 1;
	let height = 1;
	function resize(w: number, h: number) {
		width = w;
		height = h;
		const dpr = Math.min(window.devicePixelRatio || 1, 2);
		renderer.setPixelRatio(dpr);
		renderer.setSize(w, h, false);
		res.set(w * dpr, h * dpr);
		camera.right = w;
		camera.bottom = h;
		camera.updateProjectionMatrix();
		bg.position.set(w / 2, h / 2, 0);
		bg.scale.set(w, -h, 1);
	}

	function render(f: Frame) {
		if (disposed) return;
		for (let i = 0; i < items.length; i++) {
			const it = items[i];
			const s = f.sprites[i];
			const margin = s.size * 0.6;
			const on = s.alpha > 0.004 && it.have < 3 && s.x > -margin && s.x < width + margin && s.y > -margin && s.y < height + margin;
			it.mesh.visible = on;
			it.shadow.visible = on && s.shadow > 0.01;
			if (!on) continue;
			it.mesh.position.set(s.x, s.y, 0);
			it.mesh.scale.set(s.size, -s.size, 1);
			it.mesh.rotation.z = s.rot;
			it.mesh.renderOrder = 100 + s.z * 10;
			const u = it.mat.uniforms;
			u.uBlur.value = Math.max(s.blur, it.have);
			u.uAlpha.value = s.alpha;
			u.uFog.value = s.fog;
			u.uScan.value = s.scan;
			const a = it.spec.aspect;
			const bw = s.size * 0.88 * (a >= 1 ? 1 : a);
			const bh = s.size * 0.88 * (a >= 1 ? 1 / a : 1);
			it.shadow.position.set(s.x, s.y + bh / 2 + s.size * 0.075, 0);
			it.shadow.scale.set(bw * 1.25, -s.size * 0.16, 1);
			it.shadow.renderOrder = it.mesh.renderOrder - 0.5;
			it.shadowMat.uniforms.uAlpha.value = 0.2 * s.shadow * s.alpha * (1 - s.fog) * (1 - Math.min(1, s.blur) * 0.45);
		}
		const o = f.open;
		plane.visible = o.alpha > 0.003;
		if (plane.visible) {
			const want = Math.round(o.frame);
			const have = nearest(want);
			if (have >= 0 && have !== shown) {
				frameTex.image = frames[have] as HTMLImageElement;
				frameTex.needsUpdate = true;
				planeMat.uniforms.tFrame.value = frameTex;
				shown = have;
			}
			plane.visible = shown >= 0;
			plane.position.set(o.plane.x + o.plane.w / 2, o.plane.y + o.plane.h / 2, 0);
			plane.scale.set(o.plane.w, -o.plane.h, 1);
			planeMat.uniforms.uAlpha.value = o.alpha;
			planeMat.uniforms.uEnd.value = endLoaded ? o.end : 0;
		}
		renderer.render(scene, camera);
	}

	function dispose() {
		disposed = true;
		for (const it of items) {
			it.mat.dispose();
			it.shadowMat.dispose();
		}
		planeMat.dispose();
		(bg.material as THREE.Material).dispose();
		for (const tx of textures) tx.dispose();
		frameTex.dispose();
		blank.dispose();
		quad.dispose();
		frames.fill(null);
		renderer.dispose();
	}

	return { resize, render, ready, sharp, preloadFrames, dispose };
}
