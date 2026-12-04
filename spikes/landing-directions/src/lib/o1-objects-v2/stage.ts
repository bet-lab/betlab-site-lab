// WebGL stage for the specimen room. Every specimen is one camera-facing quad that samples three
// versions of the same cut-out (sharp, soft, very soft) and mixes them by distance from the focal
// plane. The canvas is opaque: the studio backdrop is drawn in the shader, so nothing depends on
// how a browser composites a transparent WebGL canvas.

import * as THREE from 'three';
import type { Frame } from './layout.js';
import { FRAME, explode, hd, inspected, opened, openedFrame, specimens, sprite as spriteUrl } from './specimens.js';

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

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

const FRAG_SHADOW = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform float uAlpha;
void main() {
	vec2 q = (vUv - 0.5) * 2.0;
	float a = exp(-dot(q, q) * 3.2) * uAlpha;
	gl_FragColor = vec4(0.0, 0.0, 0.0, a);
}`;

/** One part of the opened specimen: a cut-out with the same tone curve as the specimens. */
const FRAG_PIECE = /* glsl */ `
precision highp float;
#define GAMMA 1.18
varying vec2 vUv;
uniform sampler2D tMap;
void main() {
	// Premultiplied on upload.
	vec4 col = texture2D(tMap, vUv);
	col.rgb = col.a > 0.001 ? pow(col.rgb / col.a, vec3(GAMMA)) * col.a : col.rgb;
	gl_FragColor = col;
}`;

/** Quintic ease: zero velocity and acceleration at both ends. */
const ease = (t: number) => {
	const x = Math.min(1, Math.max(0, t));
	return x * x * x * (x * (x * 6 - 15) + 10);
};

export type Stage = {
	resize: (w: number, h: number) => void;
	render: (f: Frame) => void;
	/** Resolves when every specimen has at least its soft version on the GPU. */
	ready: Promise<void>;
	/** Resolves when every sharp cut-out has arrived. */
	sharp: Promise<void>;
	/** Start fetching the parts of the opened specimen (call when the reader is on the way there). */
	preloadParts: () => void;
	/** True once all the parts have arrived; until then the unit stays closed and takes no part names. */
	partsReady: () => boolean;
	/** Fetch the larger versions of the measured specimens (large, dense screens only). */
	upgrade: () => void;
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

	// Larger cut-outs of the four measured specimens, swapped in when they arrive.
	let upgraded = false;
	function upgrade() {
		if (upgraded || disposed) return;
		upgraded = true;
		void sharp.then(() => {
			for (const i of inspected) {
				const it = items[i];
				void load(hd(it.spec.id), true).then((tx) => {
					if (tx && it.have === 0) it.mat.uniforms.t0.value = tx;
				});
			}
		});
	}

	// Opened specimen: six rigid cut-outs, back to front, and two ground shadows.
	const pieces = explode.pieces.map((pc, k) => {
		const mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG_PIECE, uniforms: { tMap: { value: blank } }, ...premult });
		const mesh = new THREE.Mesh(quad, mat);
		mesh.renderOrder = 900 + k;
		mesh.visible = false;
		scene.add(mesh);
		const shadowMat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG_SHADOW, uniforms: { uAlpha: { value: 0 } }, ...premult });
		const shadow = new THREE.Mesh(quad, shadowMat);
		shadow.renderOrder = 890 + k;
		shadow.visible = false;
		scene.add(shadow);
		// Closed pose as one scale-and-shift of frame px: p -> k0 * p + (tx0, ty0).
		const { z, px, py } = explode.zoom;
		const [dx, dy, sc] = pc.from;
		const k0 = z * sc;
		const tx0 = z * (pc.centre[0] - sc * pc.centre[0] + dx - px) + px;
		const ty0 = z * (pc.centre[1] - sc * pc.centre[1] + dy - py) + py;
		return { pc, mesh, mat, shadow, shadowMat, k0, tx0, ty0, ready: false };
	});
	let partsStarted = false;
	let partsReady = false;
	let partsTries = 0;
	function preloadParts() {
		if (partsStarted || partsReady || disposed) return;
		partsStarted = true;
		partsTries++;
		void Promise.all(
			pieces.map(async (pc) => {
				if (pc.ready) return true;
				const tx = await load(explode.piece(pc.pc.id), true);
				if (!tx) return false;
				pc.mat.uniforms.tMap.value = tx;
				pc.ready = true;
				return true;
			})
		).then((ok) => {
			partsReady = ok.every(Boolean);
			// A part that failed is asked for again on a later call (three rounds at most); the ones
			// that arrived are kept.
			if (!partsReady && partsTries < 3) partsStarted = false;
		});
	}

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
			let s = f.sprites[i];
			// The closed specimen stays whole until its parts have arrived to take over.
			const melting = i === opened && f.open.alpha > 0;
			if (melting && !partsReady) s = { ...s, alpha: 1 };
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
			// The shadow lies where the specimen would rest: a lifted one leaves it behind, wider and fainter.
			const up = Math.min(1, s.lift / (s.size * 0.12));
			it.shadow.position.set(s.x, s.y + s.lift + bh / 2 + s.size * 0.075, 0);
			it.shadow.scale.set(bw * (1.25 + up * 0.12), -s.size * (0.16 + up * 0.03), 1);
			it.shadow.renderOrder = it.mesh.renderOrder - 0.5;
			it.shadowMat.uniforms.uAlpha.value = 0.2 * s.shadow * s.alpha * (1 - s.fog) * (1 - Math.min(1, s.blur) * 0.45) * (1 - up * 0.3);
			if (melting) {
				// it fades out over its own parts, which are already standing underneath
				it.mesh.renderOrder = 950;
				it.shadow.renderOrder = 880;
			}
		}
		// Opened specimen: the parts stand closed under the specimen while it dissolves, then open.
		const o = f.open;
		const showParts = partsReady && o.alpha > 0;
		const unit = o.plane.w / FRAME;
		// Ground shadow of the closed unit (the sprite's own shadow, continued).
		const os = openedFrame.s * o.plane.w;
		const ocx = o.plane.x + (openedFrame.x + openedFrame.s / 2) * o.plane.w;
		const ocy = o.plane.y + (openedFrame.y + openedFrame.s / 2) * o.plane.h;
		const oa = specimens[opened].aspect;
		const obw = os * 0.88 * (oa >= 1 ? 1 : oa);
		const obh = os * 0.88 * (oa >= 1 ? 1 / oa : 1);
		for (const pc of pieces) {
			pc.mesh.visible = showParts;
			pc.shadow.visible = showParts && pc.pc.shadow > 0;
			if (!showParts) continue;
			const [a, b] = pc.pc.span;
			const u = ease((o.q - a) / (b - a));
			// Straight blend between the closed pose and the place in the render: every point of the
			// part moves along a straight line.
			const k = pc.k0 + (1 - pc.k0) * u;
			const tx = pc.tx0 * (1 - u);
			const ty = pc.ty0 * (1 - u);
			const [bx, by, bw, bh] = pc.pc.box;
			const w = k * bw * unit;
			const h = k * bh * unit;
			const x = o.plane.x + (k * (bx + bw / 2) + tx) * unit;
			const y = o.plane.y + (k * (by + bh / 2) + ty) * unit;
			pc.mesh.position.set(x, y, 0);
			pc.mesh.scale.set(w, -h, 1);
			if (pc.shadow.visible) {
				if (pc.pc.id === 'base') {
					// from the closed unit's shadow to the one under the base plate
					pc.shadow.position.set(lerp(ocx, x, u), lerp(ocy + obh / 2 + os * 0.075, y + h * 0.5 + w * 0.05, u), 0);
					pc.shadow.scale.set(lerp(obw * 1.25, w * 1.05, u), -lerp(os * 0.16, w * 0.14, u), 1);
					pc.shadowMat.uniforms.uAlpha.value = lerp(0.16, 0.15, u) * o.alpha;
				} else {
					pc.shadow.position.set(x, y + h * 0.5 + w * 0.085, 0);
					pc.shadow.scale.set(w * 1.02, -w * 0.15, 1);
					pc.shadowMat.uniforms.uAlpha.value = 0.14 * pc.pc.shadow * u;
				}
			}
		}
		renderer.render(scene, camera);
	}

	function dispose() {
		disposed = true;
		for (const it of items) {
			it.mat.dispose();
			it.shadowMat.dispose();
		}
		for (const pc of pieces) {
			pc.mat.dispose();
			pc.shadowMat.dispose();
		}
		(bg.material as THREE.Material).dispose();
		for (const tx of textures) tx.dispose();
		blank.dispose();
		quad.dispose();
		renderer.dispose();
	}

	return { resize, render, ready, sharp, preloadParts, partsReady: () => partsReady, upgrade, dispose };
}
