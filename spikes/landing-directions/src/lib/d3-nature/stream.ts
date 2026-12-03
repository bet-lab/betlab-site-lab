// D3 WebGL stage: the photograph as a fine stipple that lifts off into a 3D stream. One opaque
// canvas, two draws per frame (photo/night base, then the dots). Browser-only module.
import {
	BufferAttribute,
	BufferGeometry,
	LinearFilter,
	LinearMipmapLinearFilter,
	Mesh,
	NoColorSpace,
	NormalBlending,
	OrthographicCamera,
	PlaneGeometry,
	Points,
	Scene,
	ShaderMaterial,
	Texture,
	Vector2,
	Vector3,
	Vector4,
	WebGLRenderer
} from 'three';
import { frame, type Frame } from './photo.js';
import { baseFrag, baseVert, dotsFrag, dotsVert } from './shaders.js';

export type StreamFrame = {
	time: number;
	turn: number;
	lift: number;
	shape: number;
	flow: [number, number, number, number];
	cam: [number, number, number];
	yaw: number;
	zf: number;
};

/** Stipple density: finer than D2 (4.4 px) so the scene stays recognisable. */
export const CELL = { desk: 2.8, phone: 2.3 };
/** Share of dots that stay in the stream (the rest fade as they leave the photo). */
export const KEEP = { desk: 0.55, phone: 0.7 };

function rng(seed: number) {
	let s = seed >>> 0;
	return () => {
		s = (s + 0x6d2b79f5) >>> 0;
		let t = s;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

export class StreamStage {
	private renderer: WebGLRenderer;
	private camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
	private scene = new Scene();
	private quad = new PlaneGeometry(2, 2);
	private dotsMat: ShaderMaterial;
	private baseMat: ShaderMaterial;
	private points: Points | null = null;
	private texture: Texture | null = null;
	private img: HTMLImageElement | null = null;
	private w = 1;
	private h = 1;
	private dpr = 1;
	framing: Frame | null = null;
	pointCount = 0;

	constructor(canvas: HTMLCanvasElement) {
		this.renderer = new WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' });
		this.renderer.setClearColor(0x0b0e14, 1);
		const shared = {
			uRes: { value: new Vector2(1, 1) },
			uTurn: { value: 0 },
			uLift: { value: 0 },
			uFocus: { value: new Vector2() }
		};
		this.dotsMat = new ShaderMaterial({
			vertexShader: dotsVert,
			fragmentShader: dotsFrag,
			uniforms: {
				...shared,
				uDpr: { value: 1 },
				uF: { value: 1000 },
				uTime: { value: 0 },
				uShape: { value: 0 },
				uFlow: { value: new Vector4() },
				uCam: { value: new Vector3() },
				uYaw: { value: 0 },
				uZf: { value: 6 },
				uAperture: { value: 0.07 },
				uZp: { value: 6 },
				uDoor: { value: new Vector2() },
				uPortrait: { value: 0 }
			},
			transparent: true,
			blending: NormalBlending,
			depthTest: false,
			depthWrite: false
		});
		this.baseMat = new ShaderMaterial({
			vertexShader: baseVert,
			fragmentShader: baseFrag,
			uniforms: {
				...shared,
				uImage: { value: null as Texture | null },
				uFrame: { value: new Vector4(0, 0, 1, 1) },
				uSharpLod: { value: 0 },
				uBlurLod: { value: 4 }
			},
			depthTest: false,
			depthWrite: false
		});
		const base = new Mesh(this.quad, this.baseMat);
		base.frustumCulled = false;
		base.renderOrder = 0;
		this.scene.add(base);
	}

	/** Uses the already decoded <img> on the page, so the GL layer shows exactly the same picture. */
	setImage(img: HTMLImageElement) {
		const tex = new Texture(img);
		tex.colorSpace = NoColorSpace;
		tex.generateMipmaps = true;
		tex.minFilter = LinearMipmapLinearFilter;
		tex.magFilter = LinearFilter;
		tex.needsUpdate = true;
		this.texture?.dispose();
		this.texture = tex;
		this.img = img;
		this.baseMat.uniforms.uImage.value = tex;
		if (this.w > 1) this.build();
	}

	resize(w: number, h: number, dpr: number) {
		this.w = Math.max(1, Math.round(w));
		this.h = Math.max(1, Math.round(h));
		this.dpr = Math.min(2, Math.max(1, dpr));
		this.renderer.setPixelRatio(this.dpr);
		this.renderer.setSize(this.w, this.h, false);
		if (this.img) this.build();
	}

	private build() {
		const img = this.img;
		if (!img) return;
		const w = this.w;
		const h = this.h;
		const f = frame(w, h);
		this.framing = f;
		const phone = f.portrait;
		const c = phone ? CELL.phone : CELL.desk;
		const keepShare = phone ? KEEP.phone : KEEP.desk;
		const cols = Math.ceil(w / c);
		const rows = Math.ceil(h / c);
		// one pixel per cell: the browser averages the photo for us
		const cv = document.createElement('canvas');
		cv.width = cols;
		cv.height = rows;
		const ctx = cv.getContext('2d', { willReadFrequently: true });
		if (!ctx) throw new Error('no 2d context');
		ctx.imageSmoothingEnabled = true;
		ctx.imageSmoothingQuality = 'high';
		const iw = img.naturalWidth;
		const ih = img.naturalHeight;
		ctx.drawImage(
			img,
			((0 - f.offX) / f.dispW) * iw,
			((0 - f.offY) / f.dispH) * ih,
			((cols * c) / f.dispW) * iw,
			((rows * c) / f.dispH) * ih,
			0,
			0,
			cols,
			rows
		);
		const px = ctx.getImageData(0, 0, cols, rows).data;
		const lumAt = (i: number, j: number) => {
			const k = (Math.min(rows - 1, Math.max(0, j)) * cols + Math.min(cols - 1, Math.max(0, i))) * 4;
			return (0.299 * px[k] + 0.587 * px[k + 1] + 0.114 * px[k + 2]) / 255;
		};

		const rand = rng(20261203);
		const n = cols * rows;
		const pos = new Float32Array(n * 3);
		const col = new Float32Array(n * 3);
		const size = new Float32Array(n);
		const rnd = new Float32Array(n * 4);
		const lane = new Float32Array(n * 4);
		const keep = new Float32Array(n);
		const big = phone ? 3.0 : 3.4;
		const small = phone ? 1.5 : 1.7;
		let k = 0;
		for (let j = 0; j < rows; j++) {
			for (let i = 0; i < cols; i++) {
				const x = (i + 0.5 + (rand() - 0.5) * 0.55) * c;
				const y = (j + 0.5 + (rand() - 0.5) * 0.55) * c;
				const o = (j * cols + i) * 4;
				const tone = 0.97 + (rand() - 0.5) * 0.06;
				const r = Math.min(1, (px[o] / 255) * tone);
				const g = Math.min(1, (px[o + 1] / 255) * tone);
				const b = Math.min(1, (px[o + 2] / 255) * tone);
				const l = 0.299 * r + 0.587 * g + 0.114 * b;
				// small dots on edges and lights, larger in the sky and the water
				const edge = Math.min(
					1,
					(Math.abs(lumAt(i + 1, j) - lumAt(i - 1, j)) + Math.abs(lumAt(i, j + 1) - lumAt(i, j - 1))) * 2.2
				);
				const litv = Math.min(1, Math.max(0, (l - 0.42) / 0.38));
				const detail = Math.max(edge, litv * 0.8);
				pos[k * 3] = x;
				pos[k * 3 + 1] = y;
				col[k * 3] = r;
				col[k * 3 + 1] = g;
				col[k * 3 + 2] = b;
				size[k] = (big + (small - big) * Math.pow(detail, 0.7)) * (0.86 + 0.28 * rand());
				rnd.set([rand(), rand(), rand(), rand()], k * 4);
				lane.set([rand(), rand() * Math.PI * 2, Math.pow(rand(), 0.8), Math.floor(rand() * 3)], k * 4);
				// lights stay in the stream more often than dust
				keep[k] = rand() < keepShare * (litv > 0.3 ? 1.8 : 1) ? 1 : 0;
				k++;
			}
		}
		const g = new BufferGeometry();
		g.setAttribute('position', new BufferAttribute(pos, 3));
		g.setAttribute('aColor', new BufferAttribute(col, 3));
		g.setAttribute('aSize', new BufferAttribute(size, 1));
		g.setAttribute('aRand', new BufferAttribute(rnd, 4));
		g.setAttribute('aLane', new BufferAttribute(lane, 4));
		g.setAttribute('aKeep', new BufferAttribute(keep, 1));
		if (this.points) {
			this.points.geometry.dispose();
			this.scene.remove(this.points);
		}
		const pts = new Points(g, this.dotsMat);
		pts.frustumCulled = false;
		pts.renderOrder = 1;
		this.scene.add(pts);
		this.points = pts;
		this.pointCount = n;

		const u = this.dotsMat.uniforms;
		u.uRes.value.set(w, h);
		u.uDpr.value = this.dpr;
		u.uF.value = phone ? h * 1.1 : h * 1.1;
		u.uPortrait.value = phone ? 1 : 0;
		u.uFocus.value.set(f.offX + (phone ? 0.6 : 0.52) * f.dispW, f.offY + (phone ? 0.5 : 0.52) * f.dispH);
		u.uDoor.value.set(w * 0.5, h * (phone ? 0.46 : 0.5));
		const b = this.baseMat.uniforms;
		b.uFrame.value.set(f.offX, f.offY, f.dispW, f.dispH);
		const texelsPerPx = iw / f.dispW;
		b.uSharpLod.value = Math.max(0, Math.log2(texelsPerPx / this.dpr));
		b.uBlurLod.value = Math.max(1, Math.log2(texelsPerPx * c * 5));
	}

	render(s: StreamFrame) {
		if (!this.points) return;
		const u = this.dotsMat.uniforms;
		u.uTime.value = s.time;
		u.uTurn.value = s.turn;
		u.uLift.value = s.lift;
		u.uShape.value = s.shape;
		u.uFlow.value.set(...s.flow);
		u.uCam.value.set(...s.cam);
		u.uYaw.value = s.yaw;
		u.uZf.value = s.zf;
		this.renderer.render(this.scene, this.camera);
	}

	isLost() {
		return this.renderer.getContext().isContextLost();
	}

	dispose(loseContext = true) {
		this.points?.geometry.dispose();
		this.quad.dispose();
		this.dotsMat.dispose();
		this.baseMat.dispose();
		this.texture?.dispose();
		this.renderer.dispose();
		if (loseContext) this.renderer.forceContextLoss();
	}
}
