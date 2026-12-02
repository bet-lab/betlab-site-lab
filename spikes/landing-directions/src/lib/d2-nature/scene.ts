// Direction D2 scene: a dusk city photographed from above, redrawn as an irregular dot cloud
// over a blurred copy of itself. Scrolling raises a "front" with a fluted-glass band; the dots
// below it lift off and gather into one flow of light. Browser-only module.
import {
	BufferAttribute,
	BufferGeometry,
	LinearFilter,
	LinearMipmapLinearFilter,
	Mesh,
	NoColorSpace,
	OrthographicCamera,
	PlaneGeometry,
	Points,
	Scene,
	ShaderMaterial,
	Texture,
	TextureLoader,
	Vector2,
	WebGLRenderTarget,
	WebGLRenderer
} from 'three';
import { frame, screenToTex, type Framing } from './framing.js';
import { baseFrag, baseVert, pointsFrag, pointsVert, postFrag, postVert } from './shaders.js';

export type SceneState = {
	time: number;
	/** opening mask: 0 dark .. ~1.2 fully open */
	open: number;
	/** smoothed scroll progress over the first screen, 0..1 */
	progress: number;
};

const ease = (t: number) => {
	const x = Math.min(1, Math.max(0, t));
	return x * x * (3 - 2 * x);
};
const sstep = (a: number, b: number, x: number) => ease((x - a) / (b - a));

// Deterministic random so every load draws the same cloud.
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

export class CityScene {
	private renderer: WebGLRenderer;
	private camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
	private scene = new Scene();
	private postScene = new Scene();
	private rt: WebGLRenderTarget;
	private texture: Texture | null = null;
	private texW = 2400;
	private points: Points | null = null;
	private pointsMat: ShaderMaterial;
	private baseMat: ShaderMaterial;
	private postMat: ShaderMaterial;
	private quad: PlaneGeometry;
	private w = 1;
	private h = 1;
	private dpr = 1;
	private framing: Framing | null = null;
	private flowT = 0;
	private lastTime = 0;
	pointCount = 0;

	constructor(canvas: HTMLCanvasElement) {
		this.renderer = new WebGLRenderer({
			canvas,
			antialias: false,
			alpha: false,
			powerPreference: 'high-performance',
			preserveDrawingBuffer: false
		});
		this.renderer.setClearColor(0x0a0e16, 1);
		this.rt = new WebGLRenderTarget(2, 2, { depthBuffer: false });
		const shared = {
			uRes: { value: new Vector2(1, 1) },
			uTime: { value: 0 },
			uOpen: { value: 0 },
			uFocus: { value: new Vector2() },
			uZoom: { value: 1 },
			uZoomTo: { value: new Vector2() },
			uFront: { value: 99999 },
			uFrontW: { value: 80 },
			uFlowO: { value: new Vector2() },
			uFlowD: { value: new Vector2(1, 0) },
			uFlowLen: { value: 1 },
			uFlowMargin: { value: 0 },
			uSpread: { value: new Vector2() },
			uJit: { value: new Vector2() },
			uWave: { value: 0 },
			uConv: { value: new Vector2(0.1, 0.8) },
			uImage: { value: null as Texture | null }
		};
		this.pointsMat = new ShaderMaterial({
			vertexShader: pointsVert,
			fragmentShader: pointsFrag,
			uniforms: {
				...shared,
				uDpr: { value: 1 },
				uLod: { value: 2 },
				uDot: { value: 1 },
				uFlowT: { value: 0 }
			},
			transparent: true,
			depthTest: false,
			depthWrite: false
		});
		this.baseMat = new ShaderMaterial({
			vertexShader: baseVert,
			fragmentShader: baseFrag,
			uniforms: { ...shared, uFrame: { value: new Float32Array(4) }, uBlurLod: { value: 4.5 } },
			depthTest: false,
			depthWrite: false
		});
		this.postMat = new ShaderMaterial({
			vertexShader: postVert,
			fragmentShader: postFrag,
			uniforms: {
				uScene: { value: this.rt.texture },
				uRes: shared.uRes,
				uTime: shared.uTime,
				uFront: shared.uFront,
				uBandH: { value: 120 },
				uBand: { value: 0 },
				uRib: { value: 26 },
				uGrain: { value: 0.045 }
			},
			depthTest: false,
			depthWrite: false
		});
		this.quad = new PlaneGeometry(2, 2);
		const base = new Mesh(this.quad, this.baseMat);
		base.frustumCulled = false;
		base.renderOrder = 0;
		this.scene.add(base);
		const post = new Mesh(this.quad, this.postMat);
		post.frustumCulled = false;
		this.postScene.add(post);
	}

	async load(url: string) {
		const tex = await new TextureLoader().loadAsync(url);
		tex.colorSpace = NoColorSpace;
		tex.generateMipmaps = true;
		tex.minFilter = LinearMipmapLinearFilter;
		tex.magFilter = LinearFilter;
		this.texture = tex;
		this.pointsMat.uniforms.uImage.value = tex;
		this.baseMat.uniforms.uImage.value = tex;
		this.texW = (tex.image as { width: number }).width;
		if (this.w > 1) this.build();
	}

	resize(w: number, h: number, dpr: number) {
		this.w = Math.max(1, Math.round(w));
		this.h = Math.max(1, Math.round(h));
		this.dpr = Math.min(2, Math.max(1, dpr));
		this.renderer.setPixelRatio(this.dpr);
		this.renderer.setSize(this.w, this.h, false);
		this.rt.setSize(Math.round(this.w * this.dpr), Math.round(this.h * this.dpr));
		if (this.texture) this.build();
	}

	/** (Re)build the dot cloud for the current viewport. */
	private build() {
		const w = this.w;
		const h = this.h;
		const f = frame(w, h);
		this.framing = f;
		const fl = f.flow;
		const nx = -fl.dir.y;
		const ny = fl.dir.x;
		const rand = rng(20261203);
		const c = f.cell;
		const margin = c * 3;
		const cols = Math.ceil((w + margin * 2) / c);
		const rows = Math.ceil((h + margin * 2) / c);
		const n = cols * rows;
		const pos = new Float32Array(n * 3);
		const uv = new Float32Array(n * 2);
		const size = new Float32Array(n);
		const rnd = new Float32Array(n * 4);
		const flow = new Float32Array(n * 4);
		let k = 0;
		for (let j = 0; j < rows; j++) {
			for (let i = 0; i < cols; i++) {
				const x = -margin + (i + 0.5 + (rand() - 0.5) * 0.95) * c;
				const y = -margin + (j + 0.5 + (rand() - 0.5) * 0.95) * c;
				pos[k * 3] = x;
				pos[k * 3 + 1] = y;
				const [tu, tv] = screenToTex(f, x, y);
				uv[k * 2] = tu;
				uv[k * 2 + 1] = tv;
				// 3–8 px dots, most of them small
				size[k] = (3 + Math.pow(rand(), 1.6) * 5) * f.dot;
				rnd[k * 4] = rand();
				rnd[k * 4 + 1] = rand();
				rnd[k * 4 + 2] = rand();
				rnd[k * 4 + 3] = rand();
				// where along the flow this dot starts (its own position, projected), which lane it
				// joins (the lane on its side of the flow), how far it strays, how fast it moves
				const rx = x - fl.origin.x;
				const ry = y - fl.origin.y;
				const along = rx * fl.dir.x + ry * fl.dir.y;
				const across = rx * nx + ry * ny;
				const side = Math.max(-1, Math.min(1, across / (fl.spread0 * 1.6) + (rand() - 0.5) * 0.9));
				const lane = Math.round(side * 2) / 2;
				const g = Math.sqrt(-2 * Math.log(Math.max(1e-6, rand()))) * Math.cos(6.2832 * rand());
				flow[k * 4] = Math.max(-fl.margin * 0.5, Math.min(fl.len + fl.margin * 0.5, along));
				flow[k * 4 + 1] = Math.max(-2.5, Math.min(2.5, g));
				flow[k * 4 + 2] = lane;
				flow[k * 4 + 3] = 26 + 46 * rand();
				k++;
			}
		}
		const g = new BufferGeometry();
		g.setAttribute('position', new BufferAttribute(pos, 3));
		g.setAttribute('aUv', new BufferAttribute(uv, 2));
		g.setAttribute('aSize', new BufferAttribute(size, 1));
		g.setAttribute('aRand', new BufferAttribute(rnd, 4));
		g.setAttribute('aFlow', new BufferAttribute(flow, 4));
		if (this.points) {
			this.points.geometry.dispose();
			this.scene.remove(this.points);
		}
		const pts = new Points(g, this.pointsMat);
		pts.frustumCulled = false;
		pts.renderOrder = 1;
		this.scene.add(pts);
		this.points = pts;
		this.pointCount = n;

		const u = this.pointsMat.uniforms;
		u.uRes.value.set(w, h);
		u.uFocus.value.set(f.focus.x, f.focus.y);
		u.uZoomTo.value.set(f.focus.x, f.focus.y);
		u.uDpr.value = this.dpr;
		u.uDot.value = f.dot;
		const texelsPerPx = this.texW / f.dispW;
		u.uLod.value = Math.max(0, Math.log2(texelsPerPx * c));
		u.uFrontW.value = h * 0.12;
		u.uFlowO.value.set(fl.origin.x, fl.origin.y);
		u.uFlowD.value.set(fl.dir.x, fl.dir.y);
		u.uFlowLen.value = fl.len;
		u.uFlowMargin.value = fl.margin;
		u.uSpread.value.set(fl.spread0, fl.spread1);
		u.uJit.value.set(fl.jit0, fl.jit1);
		u.uWave.value = fl.wave;
		u.uConv.value.set(fl.convA, fl.convB);
		const fr = this.baseMat.uniforms.uFrame.value as Float32Array;
		fr.set([f.offX, f.offY, f.dispW, f.dispH]);
		this.baseMat.uniforms.uBlurLod.value = Math.max(2, Math.log2(texelsPerPx * 22));
		this.postMat.uniforms.uRib.value = f.portrait ? 17 : 26;
		this.postMat.uniforms.uBandH.value = h * (f.portrait ? 0.13 : 0.15);
	}

	render(s: SceneState) {
		if (!this.points || !this.framing) return;
		const u = this.pointsMat.uniforms;
		const p = s.progress;
		const h = this.h;
		const dt = Math.min(0.1, Math.max(0, s.time - this.lastTime));
		this.lastTime = s.time;
		// the flow's clock only runs once lights have started to gather
		this.flowT += dt * sstep(0.12, 0.45, p);
		u.uFlowT.value = this.flowT;
		u.uTime.value = s.time;
		u.uOpen.value = s.open;
		// a slow drift in toward the city
		u.uZoom.value = 1 + 0.16 * sstep(0, 0.6, p);
		// the front rises from below the screen (p 0.12) to well above it (p 1), so every dot,
		// even from the top row, has joined the flow by the end of the first scroll
		u.uFront.value = h * (1.14 - 1.75 * Math.max(0, p - 0.12));
		this.postMat.uniforms.uBand.value = sstep(0.12, 0.26, p) * (1 - sstep(0.9, 1.0, p));

		this.renderer.setRenderTarget(this.rt);
		this.renderer.render(this.scene, this.camera);
		this.renderer.setRenderTarget(null);
		this.renderer.render(this.postScene, this.camera);
	}

	dispose() {
		this.points?.geometry.dispose();
		this.quad.dispose();
		this.pointsMat.dispose();
		this.baseMat.dispose();
		this.postMat.dispose();
		this.texture?.dispose();
		this.rt.dispose();
		this.renderer.dispose();
		this.renderer.forceContextLoss();
	}
}
