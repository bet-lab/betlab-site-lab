// WebGL engine for the direction A ground field. Browser only: imported from onMount.
// Points + glyph atlas + additive blending; a 2D canvas still image when WebGL is missing.
import * as THREE from 'three';
import {
	DESKTOP,
	PHONE,
	KIND,
	GLYPH,
	T_MEAN,
	buildField,
	glslModel,
	groundLoad,
	columnSigma,
	groundT,
	fluidT,
	tempColor,
	seasonAt,
	formatReading,
	COLORS,
	type Field,
	type Layout,
	type ReticleSpec,
	type SeasonState
} from './field.js';
import { makeAtlas, drawGlyph, ATLAS_CELLS } from './glyphs.js';

export type ReticleNode = {
	spec: ReticleSpec;
	el: HTMLElement;
	tag: HTMLElement;
	leader: SVGPathElement;
	/** Last applied placement key and measured label width, kept by the engine. */
	key?: string;
	width?: number;
};
export type SceneMode = 'webgl' | 'fallback';
export type SceneOptions = {
	host: HTMLElement;
	canvas: HTMLCanvasElement;
	reticles: ReticleNode[];
	onSeason: (s: SeasonState) => void;
	onMode?: (m: SceneMode) => void;
	forceFallback?: boolean;
};

const TAU = Math.PI * 2;
const CYCLE_S = 12; // one year of seasons
const PHASE0 = 0.6; // start in August so the capture lands in deep winter
const STILL_PHASE = 0.55; // reduced motion / fallback: peak cooling, early July
const INTRO_S = 1.5;
const INTRO_END = 1.3;
const PULSE_S = 3.2;
const fract = (v: number) => v - Math.floor(v);
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth01 = (v: number) => {
	const t = clamp01(v);
	return t * t * (3 - 2 * t);
};

const VERT = /* glsl */ `
${glslModel()}
uniform float uPhase;
uniform float uL;
uniform float uSigma;
uniform float uIntro;
uniform float uSize;
uniform float uPulse;
uniform float uHalo;
attribute vec4 aInfo;
attribute vec2 aGlyph;
varying vec3 vColor;
varying float vAlpha;
varying float vGlyph;
void main() {
  float r = aInfo.x;
  float dn = aInfo.y;
  float kind = aInfo.z;
  float seed = aInfo.w;
  bool pipe = kind > 3.5 && kind < 4.5;
  float T = pipe ? fluidT(r, dn, uL) : groundT(r, dn, uPhase, uL, uSigma);
  float dT = T - T_MEAN;
  float heat = clamp(abs(dT) / 8.0, 0.0, 1.0);
  vec3 col = tempColor(dT);
  float a = aGlyph.y;
  float size = uSize;
  if (kind < 0.5) { a *= 0.8 + 0.6 * heat; col = mix(C_NEU, col, 0.6); }
  else if (kind < 1.5) { a *= 0.8 + 0.9 * heat; }
  else if (kind < 2.5) { a *= 0.85 + 0.35 * heat; col = mix(col, C_MARK, 0.4); }
  else if (kind < 3.5) { a *= pow(heat, 1.4); }
  else if (kind < 4.5) { a *= 0.3 + 0.7 * heat; size *= 0.9; }
  else if (kind < 5.5) { a *= 0.85 + 0.4 * heat; size *= 0.9; col = mix(C_NEU, col, 0.5); }
  else { col = C_MARK; size *= 1.15; }
  float g = aGlyph.x;
  if (g < -1.5) g = 4.0 + mod(floor(abs(T)), 10.0);
  else if (g < -0.5) g = heat > 0.72 ? 2.0 : (heat > 0.46 ? 1.0 : (heat > 0.24 ? 3.0 : 15.0));
  // Entry: the deep ground lights first, the surface last.
  float thr = (1.0 - dn) * 0.8 + seed * 0.2;
  float reveal = smoothstep(thr, thr + 0.3, uIntro);
  a *= reveal;
  if (kind > 2.5 && kind < 4.5) a *= 0.88 + 0.12 * uPulse;
  if (uHalo > 0.5) {
    a = 0.055 * aGlyph.y * heat * heat * (0.7 + 0.3 * uPulse) * reveal;
    size *= 4.5;
  }
  vColor = col;
  vAlpha = a;
  vGlyph = g;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  gl_PointSize = size;
}
`;

const FRAG = /* glsl */ `
uniform sampler2D uAtlas;
uniform float uHalo;
varying vec3 vColor;
varying float vAlpha;
varying float vGlyph;
void main() {
  float m;
  if (uHalo > 0.5) {
    vec2 c = gl_PointCoord - 0.5;
    m = exp(-dot(c, c) * 12.0) - 0.05;
  } else {
    float gi = floor(vGlyph + 0.5);
    vec2 cell = vec2(mod(gi, ${ATLAS_CELLS}.0), floor(gi / ${ATLAS_CELLS}.0));
    m = texture2D(uAtlas, (cell + gl_PointCoord) / ${ATLAS_CELLS}.0).r;
  }
  float a = clamp(m, 0.0, 1.0) * vAlpha;
  if (a < 0.002) discard;
  gl_FragColor = vec4(vColor, a);
}
`;

function placeCamera(cam: THREE.OrthographicCamera, l: Layout, az: number, el: number) {
	const R = 60;
	const ty = -l.H / 2;
	cam.position.set(Math.sin(az) * Math.cos(el) * R, ty + Math.sin(el) * R, Math.cos(az) * Math.cos(el) * R);
	cam.up.set(0, 1, 0);
	cam.lookAt(0, ty, 0);
	cam.updateMatrixWorld();
}

/** Fit the slab (and the ghost building) into the canvas; returns CSS px per scene unit. */
function fitCamera(cam: THREE.OrthographicCamera, l: Layout, w: number, h: number): number {
	placeCamera(cam, l, l.az, l.el);
	const v = new THREE.Vector3();
	let minX = Infinity;
	let maxX = -Infinity;
	let minY = Infinity;
	let maxY = -Infinity;
	const [fx, fz] = l.footprint.map((n) => n / 2);
	const pts: [number, number, number][] = [];
	for (const sx of [-1, 1])
		for (const sz of [-1, 1]) {
			pts.push([(sx * l.W) / 2, 0, (sz * l.D) / 2], [(sx * l.W) / 2, -l.H, (sz * l.D) / 2]);
			pts.push([sx * fx, l.buildingH, sz * fz]);
		}
	for (const p of pts) {
		v.set(...p).applyMatrix4(cam.matrixWorldInverse);
		minX = Math.min(minX, v.x);
		maxX = Math.max(maxX, v.x);
		minY = Math.min(minY, v.y);
		maxY = Math.max(maxY, v.y);
	}
	const ppu = Math.min((l.fit[0] * w) / (maxX - minX), (l.fit[1] * h) / (maxY - minY));
	const cx = (minX + maxX) / 2;
	const cy = (minY + maxY) / 2;
	cam.left = cx - w / 2 / ppu;
	cam.right = cx + w / 2 / ppu;
	cam.top = cy + (l.centerY * h) / ppu;
	cam.bottom = cam.top - h / ppu;
	cam.near = 0.1;
	cam.far = 200;
	cam.updateProjectionMatrix();
	return ppu;
}

type FrameState = { phase: number; L: number; sigma: number; intro: number; pulse: number };

export function startScene(o: SceneOptions): () => void {
	const { host, canvas } = o;
	let disposed = false;
	const reducedMq = matchMedia('(prefers-reduced-motion: reduce)');
	let still = reducedMq.matches;

	// WebGL2 context with the attributes we want; anything missing → 2D still image.
	let renderer: THREE.WebGLRenderer | null = null;
	if (!o.forceFallback) {
		try {
			const gl = canvas.getContext('webgl2', {
				alpha: true,
				antialias: false,
				premultipliedAlpha: true,
				depth: false,
				stencil: false,
				powerPreference: 'high-performance'
			});
			if (gl)
				renderer = new THREE.WebGLRenderer({
					canvas,
					context: gl,
					alpha: true,
					antialias: false,
					premultipliedAlpha: true,
					depth: false,
					stencil: false
				});
		} catch {
			renderer = null;
		}
	}
	let fallback: HTMLCanvasElement | null = null;
	const useFallback = () => {
		if (fallback) return;
		fallback = document.createElement('canvas');
		fallback.className = canvas.className;
		fallback.setAttribute('aria-hidden', 'true');
		canvas.style.display = 'none';
		canvas.after(fallback); // stays under the reticle overlay
		still = true;
		o.onMode?.('fallback');
	};
	if (!renderer) useFallback();

	const scene = new THREE.Scene();
	const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 200);
	const uniforms = {
		uPhase: { value: 0 },
		uL: { value: 0 },
		uSigma: { value: 0.5 },
		uIntro: { value: 0 },
		uSize: { value: 10 },
		uPulse: { value: 0 },
		uHalo: { value: 0 },
		uAtlas: { value: null as THREE.Texture | null }
	};
	const blend = {
		blending: THREE.CustomBlending,
		blendEquation: THREE.AddEquation,
		blendSrc: THREE.SrcAlphaFactor,
		blendDst: THREE.OneFactor,
		blendSrcAlpha: THREE.OneFactor,
		blendDstAlpha: THREE.OneFactor,
		transparent: true,
		depthTest: false,
		depthWrite: false
	} as const;
	const mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms, ...blend });
	const haloMat = new THREE.ShaderMaterial({
		vertexShader: VERT,
		fragmentShader: FRAG,
		uniforms: { ...uniforms, uHalo: { value: 1 } },
		...blend
	});
	const lineMat = new THREE.LineBasicMaterial({
		color: 0xe2e6e9,
		transparent: true,
		opacity: 0.6,
		depthTest: false,
		depthWrite: false
	});
	const ghostMat = lineMat.clone();
	ghostMat.opacity = 0.16;

	let layout: Layout = DESKTOP;
	let field: Field | null = null;
	let spacing = 0;
	let cw = 1;
	let ch = 1;
	let dpr = 1;
	let tex: THREE.CanvasTexture | null = null;
	const objs: (THREE.Points | THREE.LineSegments)[] = [];

	const geom = (position: Float32Array, info?: Float32Array, glyph?: Float32Array) => {
		const g = new THREE.BufferGeometry();
		g.setAttribute('position', new THREE.BufferAttribute(position, 3));
		if (info) g.setAttribute('aInfo', new THREE.BufferAttribute(info, 4));
		if (glyph) g.setAttribute('aGlyph', new THREE.BufferAttribute(glyph, 2));
		return g;
	};

	function rebuild() {
		for (const ob of objs) {
			scene.remove(ob);
			ob.geometry.dispose();
		}
		objs.length = 0;
		const right: [number, number] = [Math.cos(layout.az), -Math.sin(layout.az)];
		field = buildField(layout, spacing, right);
		const halo = new THREE.Points(geom(field.halo.position, field.halo.info, field.halo.glyph), haloMat);
		const pts = new THREE.Points(geom(field.position, field.info, field.glyph), mat);
		const ghost = new THREE.LineSegments(geom(field.ghost), ghostMat);
		const outline = new THREE.LineSegments(geom(field.lines), lineMat);
		for (const ob of [halo, pts, ghost, outline]) {
			ob.frustumCulled = false;
			scene.add(ob);
			objs.push(ob);
		}
	}

	function resize() {
		const r = host.getBoundingClientRect();
		cw = Math.max(1, Math.round(r.width));
		ch = Math.max(1, Math.round(r.height));
		dpr = Math.min(window.devicePixelRatio || 1, 2);
		const next = cw < 720 ? PHONE : DESKTOP;
		const ppu = fitCamera(cam, next, cw, ch);
		const s = next.gapPx / ppu;
		if (next !== layout || !field || Math.abs(s - spacing) / spacing > 0.12) {
			layout = next;
			spacing = s;
			rebuild();
		}
		uniforms.uSize.value = layout.glyphPx * dpr;
		if (renderer) {
			renderer.setPixelRatio(dpr);
			renderer.setSize(cw, ch, false);
		}
		if (fallback) {
			fallback.width = Math.round(cw * dpr);
			fallback.height = Math.round(ch * dpr);
		}
	}

	function stateAt(t: number): FrameState {
		const phase = still ? STILL_PHASE : fract(PHASE0 + t / CYCLE_S);
		const L = groundLoad(phase);
		return {
			phase,
			L,
			sigma: columnSigma(L),
			intro: still ? INTRO_END : Math.min(INTRO_END, (t / INTRO_S) * INTRO_END),
			pulse: still ? 0.5 : 0.5 - 0.5 * Math.cos((TAU * t) / PULSE_S)
		};
	}

	// Reticles follow model points; their text is re-read from the same model a few times a second.
	const v3 = new THREE.Vector3();
	let lastTag = -Infinity;
	let lastSeason = '';
	function updateOverlay(t: number, st: FrameState) {
		const show = still ? 1 : smooth01((t - 1.2) / 0.8);
		const writeTags = still || t - lastTag > 0.12;
		if (writeTags) lastTag = t;
		const compact = layout.name === 'phone';
		for (const r of o.reticles) {
			const at = r.spec.at(still ? 5 : t, layout);
			v3.set(at.x, -at.dn * layout.H, at.z).project(cam);
			const x = (v3.x * 0.5 + 0.5) * cw;
			const y = (-v3.y * 0.5 + 0.5) * ch;
			r.el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
			r.el.style.opacity = show.toFixed(3);
			if (writeTags) {
				const T = groundT(at.r, at.dn, st.phase, st.L, st.sigma);
				r.tag.textContent = formatReading(r.spec.label, at.dn, T, compact);
				r.width = r.tag.offsetWidth;
			}
			// Label side: the layout's preference, flipped only when it would leave the stage.
			const pl = r.spec.tag[layout.name];
			const w = r.width || 150;
			let side: number = pl.side;
			if (side > 0 && x + pl.len + w > cw - 6) side = -1;
			else if (side < 0 && x - pl.len - w < 6) side = 1;
			const key = `${side}:${pl.dy}:${pl.len}`;
			if (key !== r.key) {
				r.key = key;
				const ady = Math.abs(pl.dy);
				const k = 10.6; // 45° point on the 15px ring
				r.leader.setAttribute(
					'd',
					ady === 0
						? `M${side * 19} 0 H${side * pl.len}`
						: `M${side * k} ${Math.sign(pl.dy) * k} L${side * ady} ${pl.dy} H${side * pl.len}`
				);
				r.el.style.setProperty('--tx', `${side * pl.len}px`);
				r.el.style.setProperty('--ty', `${pl.dy}px`);
				r.el.classList.toggle('left', side < 0);
			}
		}
		const s = seasonAt(st.phase);
		const key = `${s.month}:${s.regime}`;
		if (key !== lastSeason) {
			lastSeason = key;
			o.onSeason(s);
		}
	}

	let scrollP = 0;
	function draw(t: number) {
		if (!field) return;
		const st = stateAt(t);
		const p = still ? 0 : scrollP;
		const sway = still ? 0 : 0.035 * Math.sin((TAU * t) / 24);
		placeCamera(cam, layout, layout.az + sway + 0.3 * p, layout.el + 0.07 * p);
		if (renderer && !fallback) {
			uniforms.uPhase.value = st.phase;
			uniforms.uL.value = st.L;
			uniforms.uSigma.value = st.sigma;
			uniforms.uIntro.value = st.intro;
			uniforms.uPulse.value = st.pulse;
			const lineIn = smooth01((st.intro - 0.9) / 0.4);
			lineMat.opacity = 0.6 * lineIn;
			ghostMat.opacity = 0.16 * lineIn;
			renderer.render(scene, cam);
		} else {
			drawStill(st);
		}
		updateOverlay(t, st);
	}

	/** 2D still image with the same composition, for browsers without WebGL2. */
	function drawStill(st: FrameState) {
		const g = fallback?.getContext('2d');
		if (!g || !field) return;
		g.setTransform(dpr, 0, 0, dpr, 0, 0);
		g.clearRect(0, 0, cw, ch);
		g.globalCompositeOperation = 'lighter';
		const f = field;
		const size = layout.glyphPx;
		const neu = COLORS.neutral;
		for (let i = 0; i < f.count; i++) {
			v3.set(f.position[3 * i], f.position[3 * i + 1], f.position[3 * i + 2]).project(cam);
			const x = (v3.x * 0.5 + 0.5) * cw;
			const y = (-v3.y * 0.5 + 0.5) * ch;
			const r = f.info[4 * i];
			const dn = f.info[4 * i + 1];
			const kind = f.info[4 * i + 2];
			const T = kind === KIND.pipe ? fluidT(r, dn, st.L) : groundT(r, dn, st.phase, st.L, st.sigma);
			const dT = T - T_MEAN;
			const heat = clamp01(Math.abs(dT) / 8);
			let col: readonly number[] = tempColor(dT);
			let a = f.glyph[2 * i + 1];
			const mixc = (b: readonly number[], c: readonly number[], t: number) => b.map((n, k) => n + (c[k] - n) * t);
			if (kind === KIND.top) {
				a *= 0.8 + 0.6 * heat;
				col = mixc(neu, col, 0.6);
			} else if (kind === KIND.face) a *= 0.8 + 0.9 * heat;
			else if (kind === KIND.edge) {
				a *= 0.85 + 0.35 * heat;
				col = mixc(col, COLORS.mark, 0.4);
			} else if (kind === KIND.shell) a *= Math.pow(heat, 1.4);
			else if (kind === KIND.pipe) a *= 0.3 + 0.7 * heat;
			else if (kind === KIND.fringe) {
				a *= 0.85 + 0.4 * heat;
				col = mixc(neu, col, 0.5);
			} else col = COLORS.mark;
			if (a < 0.01) continue;
			let slot = f.glyph[2 * i];
			if (slot === GLYPH.digit) slot = 4 + (Math.floor(Math.abs(T)) % 10);
			else if (slot === GLYPH.heat) slot = heat > 0.72 ? 2 : heat > 0.46 ? 1 : heat > 0.24 ? 3 : 15;
			const [cr, cg, cb] = col.map((n) => Math.round(n * 255));
			g.fillStyle = `rgba(${cr},${cg},${cb},${Math.min(1, a).toFixed(3)})`;
			g.strokeStyle = g.fillStyle;
			drawGlyph(g, slot, x, y, size);
		}
		g.globalCompositeOperation = 'source-over';
		const seg = (arr: Float32Array, alpha: number) => {
			g.strokeStyle = `rgba(226,230,233,${alpha})`;
			g.lineWidth = 1;
			g.beginPath();
			for (let i = 0; i < arr.length; i += 6) {
				v3.set(arr[i], arr[i + 1], arr[i + 2]).project(cam);
				g.moveTo((v3.x * 0.5 + 0.5) * cw, (-v3.y * 0.5 + 0.5) * ch);
				v3.set(arr[i + 3], arr[i + 4], arr[i + 5]).project(cam);
				g.lineTo((v3.x * 0.5 + 0.5) * cw, (-v3.y * 0.5 + 0.5) * ch);
			}
			g.stroke();
		};
		seg(f.ghost, 0.16);
		seg(f.lines, 0.6);
	}

	// Loop: runs only when motion is allowed, the tab is visible and the stage is on screen.
	let ready = false;
	let running = false;
	let raf = 0;
	let last = 0;
	let sim = 0;
	let onscreen = true;
	const tick = (now: number) => {
		const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
		last = now;
		sim += dt;
		draw(sim);
		raf = requestAnimationFrame(tick);
	};
	function update() {
		const should = ready && !disposed && !still && onscreen && document.visibilityState === 'visible';
		if (should && !running) {
			running = true;
			last = performance.now();
			raf = requestAnimationFrame(tick);
		} else if (!should && running) {
			running = false;
			cancelAnimationFrame(raf);
		}
		host.dataset.running = running ? '1' : '0';
		if (!running && ready && !disposed) draw(sim);
	}

	const io = new IntersectionObserver((entries) => {
		onscreen = entries.some((e) => e.isIntersecting);
		update();
	});
	io.observe(host);
	const ro = new ResizeObserver(() => {
		if (!ready) return;
		resize();
		if (!running) draw(sim);
	});
	ro.observe(host);
	const onVisibility = () => update();
	const onScroll = () => {
		scrollP = clamp01(window.scrollY / Math.max(1, window.innerHeight));
	};
	const onMotionPref = () => {
		still = reducedMq.matches || !!fallback;
		update();
	};
	const onLost = (e: Event) => {
		e.preventDefault();
		if (disposed) return;
		useFallback();
		resize();
		update();
	};
	document.addEventListener('visibilitychange', onVisibility);
	window.addEventListener('scroll', onScroll, { passive: true });
	reducedMq.addEventListener('change', onMotionPref);
	canvas.addEventListener('webglcontextlost', onLost);
	onScroll();

	makeAtlas().then((atlas) => {
		if (disposed) return;
		tex = new THREE.CanvasTexture(atlas);
		tex.flipY = false;
		tex.minFilter = THREE.LinearMipmapLinearFilter;
		tex.magFilter = THREE.LinearFilter;
		tex.generateMipmaps = true;
		uniforms.uAtlas.value = tex;
		if (renderer) renderer.setClearColor(0x000000, 0);
		resize();
		ready = true;
		if (renderer && !fallback) o.onMode?.('webgl');
		update();
	});

	return () => {
		disposed = true;
		cancelAnimationFrame(raf);
		io.disconnect();
		ro.disconnect();
		document.removeEventListener('visibilitychange', onVisibility);
		window.removeEventListener('scroll', onScroll);
		reducedMq.removeEventListener('change', onMotionPref);
		canvas.removeEventListener('webglcontextlost', onLost);
		for (const ob of objs) ob.geometry.dispose();
		mat.dispose();
		haloMat.dispose();
		lineMat.dispose();
		ghostMat.dispose();
		tex?.dispose();
		if (renderer) {
			renderer.dispose();
			renderer.forceContextLoss();
		}
		fallback?.remove();
	};
}
