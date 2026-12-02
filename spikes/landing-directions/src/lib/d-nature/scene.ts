// Direction D scene: an overhead winter photo redrawn as an irregular dot cloud over a blurred
// copy of itself. Scrolling zooms into the dots, passes a fluted-glass band, and regroups the
// dots into soil layers warmed around boreholes (illustrative). Browser-only module.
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
	Vector4,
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

export class GroundScene {
	private renderer: WebGLRenderer;
	private camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
	private scene = new Scene();
	private postScene = new Scene();
	private rt: WebGLRenderTarget;
	private texture: Texture | null = null;
	private points: Points | null = null;
	private pointsMat: ShaderMaterial;
	private baseMat: ShaderMaterial;
	private postMat: ShaderMaterial;
	private quad: PlaneGeometry;
	private w = 1;
	private h = 1;
	private dpr = 1;
	private framing: Framing | null = null;
	pointCount = 0;

	constructor(canvas: HTMLCanvasElement) {
		this.renderer = new WebGLRenderer({
			canvas,
			antialias: false,
			alpha: false,
			powerPreference: 'high-performance',
			preserveDrawingBuffer: false
		});
		this.renderer.setClearColor(0x0c0f12, 1);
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
			uHeat: { value: 0 },
			uBores: { value: new Vector4(-9, -9, -9, -9) },
			uSigma: { value: 40 },
			uImage: { value: null as Texture | null }
		};
		this.pointsMat = new ShaderMaterial({
			vertexShader: pointsVert,
			fragmentShader: pointsFrag,
			uniforms: { ...shared, uDpr: { value: 1 }, uLod: { value: 2 }, uLodDetail: { value: 1 } },
			transparent: true,
			depthTest: false,
			depthWrite: false
		});
		this.baseMat = new ShaderMaterial({
			vertexShader: baseVert,
			fragmentShader: baseFrag,
			uniforms: {
				...shared,
				uFrame: { value: new Vector4() },
				uRot: { value: 0 },
				uBlurLod: { value: 4.5 }
			},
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
				uBores: shared.uBores,
				uPipes: { value: 0 },
				uGrain: { value: 0.05 }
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
		tex.anisotropy = 1;
		this.texture = tex;
		this.pointsMat.uniforms.uImage.value = tex;
		this.baseMat.uniforms.uImage.value = tex;
		this.texW = (tex.image as { width: number }).width;
		if (this.w > 1) this.build();
	}
	private texW = 2400;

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
		const rand = rng(20261203);
		const c = f.cell;
		const margin = c * 3;
		const cols = Math.ceil((w + margin * 2) / c);
		const rows = Math.ceil((h + margin * 2) / c);
		const pos: number[] = [];
		const uv: number[] = [];
		const size: number[] = [];
		const rnd: number[] = [];
		const strata: number[] = [];
		const detail: number[] = [];
		const rowGap = c * 1.4;
		const add = (x: number, y: number, s: number, d: number) => {
			pos.push(x, y, 0);
			const [tu, tv] = screenToTex(f, x, y);
			uv.push(tu, tv);
			size.push(s);
			rnd.push(rand(), rand(), rand(), rand());
			// strata: settle onto horizontal rows, with a little sideways drift
			strata.push(x + (rand() - 0.5) * c * 0.8, Math.round(y / rowGap) * rowGap + (rand() - 0.5) * 0.8);
			detail.push(d);
		};
		for (let j = 0; j < rows; j++) {
			for (let i = 0; i < cols; i++) {
				const x = -margin + (i + 0.5 + (rand() - 0.5) * 0.95) * c;
				const y = -margin + (j + 0.5 + (rand() - 0.5) * 0.95) * c;
				// 3–8 px dots, most of them small; a little larger toward the edges, a shallow
				// depth of field around the building
				const far = Math.hypot(x - f.house.x, y - f.house.y) / Math.hypot(w, h);
				const dof = 1 + 0.4 * ease((far - 0.22) / 0.5);
				add(x, y, (3 + Math.pow(rand(), 1.6) * 5) * dof * f.dot, 0);
			}
		}
		// finer 2–4 px dots over the building so the subject stays recognisable (Until keeps
		// its people sharp while the foliage around them dissolves into larger dots)
		const R = f.houseR * 0.85;
		const dc = c * 0.62;
		for (let y = f.house.y - R; y < f.house.y + R; y += dc) {
			for (let x = f.house.x - R; x < f.house.x + R; x += dc) {
				const jx = x + (rand() - 0.5) * dc;
				const jy = y + (rand() - 0.5) * dc;
				const d = Math.hypot(jx - f.house.x, (jy - f.house.y) * 1.1) / R;
				if (rand() > Math.min(1, Math.max(0, (1 - d) / 0.45))) continue;
				add(jx, jy, (2 + Math.pow(rand(), 1.4) * 2.4) * f.dot, 1);
			}
		}
		const n = size.length;
		const g = new BufferGeometry();
		g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
		g.setAttribute('aUv', new BufferAttribute(new Float32Array(uv), 2));
		g.setAttribute('aSize', new BufferAttribute(new Float32Array(size), 1));
		g.setAttribute('aRand', new BufferAttribute(new Float32Array(rnd), 4));
		g.setAttribute('aStrata', new BufferAttribute(new Float32Array(strata), 2));
		g.setAttribute('aDetail', new BufferAttribute(new Float32Array(detail), 1));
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
		u.uZoomTo.value.set(f.house.x, f.house.y);
		u.uDpr.value = this.dpr;
		// texels under one dot -> mip level, so each dot carries a local average colour
		const texelsPerPx = this.texW / (f.rot ? f.dispH : f.dispW);
		u.uLod.value = Math.max(0, Math.log2(texelsPerPx * c));
		u.uLodDetail.value = Math.max(0, Math.log2(texelsPerPx * c * 0.55));
		const bores = [-9, -9, -9, -9];
		f.bores.forEach((b, i) => (bores[i] = b * w));
		u.uBores.value.set(bores[0], bores[1], bores[2], bores[3]);
		u.uFrontW.value = h * 0.12;
		this.baseMat.uniforms.uFrame.value.set(f.offX, f.offY, f.dispW, f.dispH);
		this.baseMat.uniforms.uRot.value = f.rot;
		this.baseMat.uniforms.uBlurLod.value = Math.max(2, Math.log2(texelsPerPx * 22));
		this.postMat.uniforms.uRib.value = f.portrait ? 17 : 26;
		this.postMat.uniforms.uBandH.value = h * (f.portrait ? 0.13 : 0.15);
		this.postMat.uniforms.uGrain.value = 0.05;
	}

	get boreholes(): number[] {
		return this.framing?.bores ?? [];
	}

	render(s: SceneState) {
		if (!this.points || !this.framing) return;
		const u = this.pointsMat.uniforms;
		const p = s.progress;
		const h = this.h;
		u.uTime.value = s.time;
		u.uOpen.value = s.open;
		// 1) camera sinks into the dots, toward the building
		u.uZoom.value = 1 + 1.55 * sstep(0, 0.62, p);
		// 2) the front (photo above, ground below) rises from below the screen to above it
		const ft = Math.min(1, Math.max(0, (p - 0.15) / 0.75));
		u.uFront.value = h * (1.14 - 1.3 * (0.5 * ft + 0.5 * ease(ft)));
		// 3) heat spreads from the boreholes
		u.uHeat.value = sstep(0.3, 0.85, p);
		// halos widen with the story, but stay narrower than the gap between boreholes
		const b = this.framing.bores;
		const gap = b.length > 1 ? (b[1] - b[0]) * this.w : this.w;
		u.uSigma.value = Math.min(h * (0.028 + 0.04 * sstep(0.3, 0.95, p)), gap * 0.2);
		this.postMat.uniforms.uBand.value = sstep(0.14, 0.28, p) * (1 - sstep(0.93, 1.0, p));
		this.postMat.uniforms.uPipes.value = sstep(0.3, 0.55, p);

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
