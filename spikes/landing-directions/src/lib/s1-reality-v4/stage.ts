// The S1 dot stage: a photo redrawn as an irregular dot cloud over a blurred copy of itself,
// whose dots can leave for a figure (paths they ride, points they settle on). One instance per
// section, created only near the viewport and disposed when it leaves. Browser-only module.
import {
	BufferAttribute,
	BufferGeometry,
	DataTexture,
	FloatType,
	LinearFilter,
	LinearMipmapLinearFilter,
	Mesh,
	NearestFilter,
	NoColorSpace,
	NormalBlending,
	OrthographicCamera,
	PlaneGeometry,
	Points,
	RGBAFormat,
	Scene,
	ShaderMaterial,
	Texture,
	Vector2,
	Vector3,
	Vector4,
	WebGLRenderer
} from 'three';
import { SAMPLES, clamp, hex, resample, rng } from './geom.js';
import { baseFrag, baseVert, dotsFrag, dotsVert } from './shaders.js';
import type { DotIn, Figure, FigureBuilder } from './types.js';

export type StageFrame = {
	time: number;
	reveal: number;
	morph: number;
	hold: number;
	zoom: number;
	/** seconds to advance the flow clock by */
	flowDt: number;
};

export type StageOptions = {
	background: string;
	revealMode: 'blob' | 'sweep';
	/** brightness of the blurred photo under the dots */
	dim: number;
	seed: number;
};

export class DotStage {
	private renderer: WebGLRenderer;
	private camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
	private scene = new Scene();
	private image: HTMLImageElement | null = null;
	private texture: Texture | null = null;
	private pathTex: DataTexture | null = null;
	private points: Points | null = null;
	private dotsMat: ShaderMaterial;
	private baseMat: ShaderMaterial;
	private quad = new PlaneGeometry(2, 2);
	private w = 1;
	private h = 1;
	private dpr = 1;
	private flow = 0;
	figure: Figure | null = null;
	pointCount = 0;

	constructor(
		canvas: HTMLCanvasElement,
		private builder: FigureBuilder,
		private opts: StageOptions
	) {
		this.renderer = new WebGLRenderer({
			canvas,
			antialias: false,
			alpha: false,
			powerPreference: 'high-performance'
		});
		const bg = hex(opts.background);
		this.renderer.setClearColor((bg[0] * 255) << 16 | (bg[1] * 255) << 8 | (bg[2] * 255), 1);
		const shared = {
			uRes: { value: new Vector2(1, 1) },
			uTime: { value: 0 },
			uReveal: { value: 0 },
			uRevealMode: { value: opts.revealMode === 'blob' ? 0 : 1 },
			uFocus: { value: new Vector2() },
			uPhoto: { value: new Vector4(0, 0, 1, 1) },
			uZoom: { value: 1 },
			uZoomTo: { value: new Vector2() },
			uMorph: { value: 0 },
			uSweep: { value: new Vector2(1, 0) }
		};
		this.dotsMat = new ShaderMaterial({
			vertexShader: dotsVert,
			fragmentShader: dotsFrag,
			uniforms: {
				...shared,
				uDpr: { value: 1 },
				uFlow: { value: 0 },
				uHold: { value: 1 },
				uPaths: { value: null as DataTexture | null },
				uSamples: { value: SAMPLES },
				uRampA: { value: new Vector3(0.5, 0.5, 0.5) },
				uRampB: { value: new Vector3(0.5, 0.5, 0.5) },
				uRampC: { value: new Vector3(0.5, 0.5, 0.5) }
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
				uRadius: { value: 0 },
				uBlurLod: { value: 4 },
				uAlpha: { value: 1 },
				uDim: { value: opts.dim }
			},
			transparent: true,
			depthTest: false,
			depthWrite: false
		});
		const base = new Mesh(this.quad, this.baseMat);
		base.frustumCulled = false;
		base.renderOrder = 0;
		this.scene.add(base);
	}

	async load(url: string) {
		const img = new Image();
		img.decoding = 'async';
		img.src = url;
		await img.decode();
		const tex = new Texture(img);
		tex.colorSpace = NoColorSpace;
		tex.generateMipmaps = true;
		tex.minFilter = LinearMipmapLinearFilter;
		tex.magFilter = LinearFilter;
		tex.needsUpdate = true;
		this.image = img;
		this.texture = tex;
		this.baseMat.uniforms.uImage.value = tex;
		if (this.w > 1) this.build();
	}

	resize(w: number, h: number, dpr: number) {
		this.w = Math.max(1, Math.round(w));
		this.h = Math.max(1, Math.round(h));
		this.dpr = Math.min(2, Math.max(1, dpr));
		this.renderer.setPixelRatio(this.dpr);
		this.renderer.setSize(this.w, this.h, false);
		if (this.image) this.build();
	}

	private build() {
		const img = this.image;
		if (!img) return;
		const w = this.w;
		const h = this.h;
		const f = this.builder(w, h);
		this.figure = f;
		const R = f.photo;
		const iw = img.naturalWidth;
		const ih = img.naturalHeight;
		const aspect = iw / ih;

		// cover the frame with a little to spare, keeping the focal point near the middle
		let dispW = Math.max(R.w, R.h * aspect) * 1.04;
		let dispH = dispW / aspect;
		if (dispH < R.h * 1.04) {
			dispH = R.h * 1.04;
			dispW = dispH * aspect;
		}
		const offX = clamp(R.x + R.w / 2 - f.focus.u * dispW, R.x + R.w - dispW, R.x);
		const offY = clamp(R.y + R.h / 2 - f.focus.v * dispH, R.y + R.h - dispH, R.y);

		// one pixel per cell: the browser averages the photo for us
		const c = f.cell;
		const cols = Math.ceil(R.w / c);
		const rows = Math.ceil(R.h / c);
		const cv = document.createElement('canvas');
		cv.width = cols;
		cv.height = rows;
		const ctx = cv.getContext('2d', { willReadFrequently: true });
		if (!ctx) throw new Error('no 2d context');
		ctx.imageSmoothingEnabled = true;
		ctx.imageSmoothingQuality = 'high';
		const sx = ((R.x - offX) / dispW) * iw;
		const sy = ((R.y - offY) / dispH) * ih;
		const sw = ((cols * c) / dispW) * iw;
		const sh = ((rows * c) / dispH) * ih;
		ctx.drawImage(img, sx, sy, sw, sh, 0, 0, cols, rows);
		const px = ctx.getImageData(0, 0, cols, rows).data;

		const rand = rng(this.opts.seed);
		const dots: DotIn[] = [];
		const sizes: number[] = [];
		const posJit = f.jitter ?? 0.95;
		const colJit = f.toneJitter ?? 0.14;
		const lumAt = (i: number, j: number) => {
			const ii = Math.min(cols - 1, Math.max(0, i));
			const jj = Math.min(rows - 1, Math.max(0, j));
			const k = (jj * cols + ii) * 4;
			return (0.299 * px[k] + 0.587 * px[k + 1] + 0.114 * px[k + 2]) / 255;
		};
		for (let j = 0; j < rows; j++) {
			for (let i = 0; i < cols; i++) {
				const x = R.x + (i + 0.5 + (rand() - 0.5) * posJit) * c;
				const y = R.y + (j + 0.5 + (rand() - 0.5) * posJit) * c;
				if (x > R.x + R.w || y > R.y + R.h) continue;
				const k = (j * cols + i) * 4;
				const r = px[k] / 255;
				const g = px[k + 1] / 255;
				const b = px[k + 2] / 255;
				const jit = 0.95 + (rand() - 0.5) * colJit;
				const col: [number, number, number] = [
					Math.min(1, r * jit),
					Math.min(1, g * jit),
					Math.min(1, b * jit)
				];
				dots.push({
					x,
					y,
					c: col,
					lum: 0.299 * r + 0.587 * g + 0.114 * b,
					warm: r - b,
					r: [rand(), rand(), rand(), rand()],
					// local detail: luminance gradient over the neighbouring cells
					edge: Math.min(
						1,
						(Math.abs(lumAt(i + 1, j) - lumAt(i - 1, j)) + Math.abs(lumAt(i, j + 1) - lumAt(i, j - 1))) * 2.2
					)
				});
				const sr = rand();
				sizes.push(f.sizeOf ? f.sizeOf(dots[dots.length - 1], sr) : (3 + Math.pow(sr, 1.6) * 5) * f.dot);
			}
		}
		const outs = f.assign(dots);
		const n = dots.length;
		const pos = new Float32Array(n * 3);
		const color = new Float32Array(n * 3);
		const size = new Float32Array(n);
		const rnd = new Float32Array(n * 4);
		const tgt = new Float32Array(n * 4);
		const end = new Float32Array(n * 4);
		const endC = new Float32Array(n * 4);
		const delay = new Float32Array(n);
		for (let k = 0; k < n; k++) {
			const d = dots[k];
			const o = outs[k];
			pos.set([d.x, d.y, 0], k * 3);
			color.set(d.c, k * 3);
			size[k] = sizes[k];
			rnd.set(d.r, k * 4);
			tgt.set([o.path, o.s, o.off, o.speed], k * 4);
			end.set([o.x, o.y, o.size, o.alpha], k * 4);
			endC.set([o.color[0], o.color[1], o.color[2], o.ramp ? 1 : 0], k * 4);
			delay[k] = o.delay ?? 0;
		}
		const g = new BufferGeometry();
		g.setAttribute('position', new BufferAttribute(pos, 3));
		g.setAttribute('aColor', new BufferAttribute(color, 3));
		g.setAttribute('aSize', new BufferAttribute(size, 1));
		g.setAttribute('aRand', new BufferAttribute(rnd, 4));
		g.setAttribute('aTgt', new BufferAttribute(tgt, 4));
		g.setAttribute('aEnd', new BufferAttribute(end, 4));
		g.setAttribute('aEndC', new BufferAttribute(endC, 4));
		g.setAttribute('aDelay', new BufferAttribute(delay, 1));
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

		// paths -> float texture (x, y, half width, quality)
		const prow = Math.max(1, f.paths.length);
		const data = new Float32Array(SAMPLES * prow * 4);
		f.paths.forEach((p, r) => {
			const rs = p.pts.length === SAMPLES ? p.pts : resample(p.pts, SAMPLES);
			for (let i = 0; i < SAMPLES; i++) {
				const o = (r * SAMPLES + i) * 4;
				data[o] = rs[i].x;
				data[o + 1] = rs[i].y;
				data[o + 2] = Array.isArray(p.hw) ? p.hw[i] : (p.hw ?? 1);
				data[o + 3] = Array.isArray(p.q) ? p.q[i] : (p.q ?? 0);
			}
		});
		this.pathTex?.dispose();
		const pt = new DataTexture(data, SAMPLES, prow, RGBAFormat, FloatType);
		pt.minFilter = NearestFilter;
		pt.magFilter = NearestFilter;
		pt.needsUpdate = true;
		this.pathTex = pt;

		const u = this.dotsMat.uniforms;
		u.uPaths.value = pt;
		u.uRes.value.set(w, h);
		u.uDpr.value = this.dpr;
		u.uPhoto.value.set(R.x, R.y, R.w, R.h);
		u.uFocus.value.set(offX + f.focus.u * dispW, offY + f.focus.v * dispH);
		u.uZoomTo.value.set(R.x + R.w / 2, R.y + R.h / 2);
		const sweep = f.sweep ?? [1, 0];
		u.uSweep.value.set(sweep[0], sweep[1]);
		if (f.ramp) {
			u.uRampA.value.set(...hex(f.ramp[0]));
			u.uRampB.value.set(...hex(f.ramp[1]));
			u.uRampC.value.set(...hex(f.ramp[2]));
		}
		const b = this.baseMat.uniforms;
		b.uFrame.value.set(offX, offY, dispW, dispH);
		b.uRadius.value = f.radius;
		const texelsPerPx = iw / dispW;
		b.uBlurLod.value = Math.max(1, Math.log2(texelsPerPx * (f.underlay?.blur ?? 20)));
		b.uDim.value = f.underlay?.dim ?? this.opts.dim;
	}

	render(s: StageFrame) {
		if (!this.points) return;
		this.flow += s.flowDt;
		const u = this.dotsMat.uniforms;
		u.uTime.value = s.time;
		u.uReveal.value = s.reveal;
		u.uMorph.value = s.morph;
		u.uHold.value = s.hold;
		u.uZoom.value = s.zoom;
		u.uFlow.value = this.flow;
		this.baseMat.uniforms.uAlpha.value = 1;
		this.renderer.render(this.scene, this.camera);
	}

	dispose() {
		this.points?.geometry.dispose();
		this.quad.dispose();
		this.dotsMat.dispose();
		this.baseMat.dispose();
		this.texture?.dispose();
		this.pathTex?.dispose();
		this.renderer.dispose();
		this.renderer.forceContextLoss();
	}
}
