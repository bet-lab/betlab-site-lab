// WebGL engine for the direction A2 city. Browser only: imported from onMount.
// Glyph points + atlas + additive blending, with an invisible depth pre-pass of building boxes so
// buildings hide what stands behind them. A 2D canvas still image when WebGL2 is missing.
import * as THREE from 'three';
import {
	DESKTOP,
	PHONE,
	KIND,
	buildField,
	glslModel,
	lookAt,
	formatReading,
	type Building,
	type Field,
	type Layout
} from './field.js';
import { makeAtlas, drawGlyph, ATLAS_CELLS } from './glyphs.js';

export type ReticleNode = { el: HTMLElement; tag: HTMLElement; leader: SVGPathElement };
export type SceneMode = 'webgl' | 'fallback';
export type SceneOptions = {
	host: HTMLElement;
	canvas: HTMLCanvasElement;
	reticle: ReticleNode;
	onClock: (hour: number) => void;
	onMode?: (m: SceneMode) => void;
	forceFallback?: boolean;
};

const TAU = Math.PI * 2;
const DAY_S = 12; // one day per 12 s
const HOUR0 = 8.6; // start mid-morning so the capture (~5 s in) lands on the evening peak
const STILL_HOUR = 13.2; // reduced motion / fallback: midday, rooftop PV lit
const INTRO_S = 1.5;
const INTRO_END = 1.25;
const PULSE_S = 3.2;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth01 = (v: number) => {
	const t = clamp01(v);
	return t * t * (3 - 2 * t);
};

const VERT = /* glsl */ `
${glslModel()}
uniform float uHour;
uniform float uIntro;
uniform float uSize;
uniform float uPulse;
uniform float uHalo;
uniform float uAz;
attribute vec4 aB;
attribute vec4 aK;
attribute float aO;
varying vec3 vColor;
varying float vAlpha;
varying float vGlyph;
void main() {
  float u = aB.x;
  float use = aB.y;
  float seed = aB.w;
  float kind = aK.x;
  float g = aK.y;
  float base = aK.z;
  float param = aK.w;
  vec3 pos = position;
  float beamU = uHour / 24.0;
  float since = fract(beamU - u);
  float glow = since < TRAIL ? pow(1.0 - since / TRAIL, 1.15) : 0.0;
  float flash = 1.0 - smoothstep(0.0, 0.022, since);
  vec3 col = C_NEU;
  float a = base;
  float size = uSize;
  if (kind > 0.5 && kind < 3.5) {
    float load = loadProfile(use, uHour);
    col = mix(C_NEU, loadColor(load), 0.3 + 0.7 * min(1.0, glow * 1.2 + flash));
    a = base * (0.22 + 0.32 * load + glow * (0.2 + 1.15 * load) + flash * 1.0);
    if (kind < 1.5 && glow * load > 0.45 && fract(seed * 7.0) < 0.3) g = 1.0;
    a *= 0.93 + 0.07 * uPulse;
  } else if (kind < 4.5 && kind > 3.5) {
    float sun = solar(uHour);
    col = mix(C_NEU, C_PV, sun);
    a = base * (0.25 + (0.4 + 0.6 * glow) * sun);
  } else if (kind < 0.5) {
    a = base * (1.0 + 0.8 * glow + 2.4 * flash);
  } else if (kind < 5.5) {
    float th = beamU * TAU - uAz;
    pos = vec3(sin(th) * param, 0.03, -cos(th) * param);
    col = C_MARK;
  } else {
    col = mix(C_NEU, C_MARK, 0.5);
    a = base * (1.0 + 1.8 * flash);
  }
  // Entry: the ground and the lower floors light first, tower tops last.
  a *= smoothstep(aO, aO + 0.25, uIntro);
  if (uHalo > 0.5) {
    a *= 0.065 * (0.75 + 0.25 * uPulse);
    size *= 4.5;
  }
  vColor = col;
  vAlpha = a;
  vGlyph = g;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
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
	const R = 80;
	const ty = l.maxH * 0.16;
	cam.position.set(Math.sin(az) * Math.cos(el) * R, ty + Math.sin(el) * R, Math.cos(az) * Math.cos(el) * R);
	cam.up.set(0, 1, 0);
	cam.lookAt(0, ty, 0);
	cam.updateMatrixWorld();
}

/** Fit the dial and the tallest towers into the canvas; returns CSS px per scene unit. */
function fitCamera(cam: THREE.OrthographicCamera, l: Layout, w: number, h: number): number {
	placeCamera(cam, l, l.az, l.el);
	const v = new THREE.Vector3();
	let minX = Infinity;
	let maxX = -Infinity;
	let minY = Infinity;
	let maxY = -Infinity;
	const rim = l.R * l.dialK + 0.6;
	const pts: [number, number, number][] = [];
	for (let i = 0; i < 32; i++) {
		const th = (i / 32) * TAU;
		pts.push([Math.cos(th) * rim, 0, Math.sin(th) * rim]);
	}
	pts.push([0, l.maxH * 1.05, 0], [l.R * 0.3, l.maxH * 0.8, -l.R * 0.3], [-l.R * 0.3, l.maxH * 0.8, -l.R * 0.3]);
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
	cam.far = 400;
	cam.updateProjectionMatrix();
	return ppu;
}

type FrameState = { hour: number; intro: number; pulse: number };

export function startScene(o: SceneOptions): () => void {
	const { host, canvas } = o;
	let disposed = false;
	const reducedMq = matchMedia('(prefers-reduced-motion: reduce)');
	let still = reducedMq.matches;

	let renderer: THREE.WebGLRenderer | null = null;
	if (!o.forceFallback) {
		try {
			const gl = canvas.getContext('webgl2', {
				alpha: true,
				antialias: false,
				premultipliedAlpha: true,
				depth: true,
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
					depth: true,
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
	const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 400);
	const uniforms = {
		uHour: { value: HOUR0 },
		uIntro: { value: 0 },
		uSize: { value: 10 },
		uPulse: { value: 0 },
		uHalo: { value: 0 },
		uAz: { value: DESKTOP.az },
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
		depthTest: true,
		depthWrite: false
	} as const;
	const mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms, ...blend });
	const haloMat = new THREE.ShaderMaterial({
		vertexShader: VERT,
		fragmentShader: FRAG,
		uniforms: { ...uniforms, uHalo: { value: 1 } },
		...blend
	});
	// Depth only: the buildings' volumes, slightly inset, so glyphs on hidden faces are occluded.
	const boxGeom = new THREE.BoxGeometry(1, 1, 1);
	const boxMat = new THREE.MeshBasicMaterial({ colorWrite: false });

	let layout: Layout = DESKTOP;
	let field: Field | null = null;
	let spacing = 0;
	let cw = 1;
	let ch = 1;
	let dpr = 1;
	let tex: THREE.CanvasTexture | null = null;
	const objs: (THREE.Points | THREE.InstancedMesh)[] = [];

	const geom = (position: Float32Array, b: Float32Array, k: Float32Array, ord: Float32Array) => {
		const g = new THREE.BufferGeometry();
		g.setAttribute('position', new THREE.BufferAttribute(position, 3));
		g.setAttribute('aB', new THREE.BufferAttribute(b, 4));
		g.setAttribute('aK', new THREE.BufferAttribute(k, 4));
		g.setAttribute('aO', new THREE.BufferAttribute(ord, 1));
		return g;
	};

	function rebuild() {
		for (const ob of objs) {
			scene.remove(ob);
			if (ob.geometry !== boxGeom) ob.geometry.dispose();
			if (ob instanceof THREE.InstancedMesh) ob.dispose();
		}
		objs.length = 0;
		field = buildField(layout, spacing);
		const boxes = new THREE.InstancedMesh(boxGeom, boxMat, field.buildings.length);
		const m4 = new THREE.Matrix4();
		const q = new THREE.Quaternion();
		field.buildings.forEach((b, i) => {
			m4.compose(new THREE.Vector3(b.x, (b.h * 0.985) / 2, b.z), q, new THREE.Vector3(b.w * 0.97, b.h * 0.985, b.d * 0.97));
			boxes.setMatrixAt(i, m4);
		});
		boxes.renderOrder = 0;
		const f = field;
		const pts = new THREE.Points(geom(f.position, f.bldg, f.look, f.order), mat);
		const halo = new THREE.Points(geom(f.halo.position, f.halo.bldg, f.halo.look, f.halo.order), haloMat);
		pts.renderOrder = 2;
		halo.renderOrder = 1;
		for (const ob of [boxes, halo, pts]) {
			ob.frustumCulled = false;
			scene.add(ob);
			objs.push(ob);
		}
		uniforms.uAz.value = layout.az;
		ret.b = null;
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
		return {
			hour: still ? STILL_HOUR : (HOUR0 + (t / DAY_S) * 24) % 24,
			intro: still ? INTRO_END : Math.min(INTRO_END, (t / INTRO_S) * INTRO_END),
			pulse: still ? 0.5 : 0.5 - 0.5 * Math.cos((TAU * t) / PULSE_S)
		};
	}

	// One reticle: it settles on a tall building the beam has just lit and reads its load,
	// then glides to the next one once the afterglow there fades.
	const v3 = new THREE.Vector3();
	const ret = {
		b: null as Building | null,
		from: new THREE.Vector3(),
		to: new THREE.Vector3(),
		t0: 0,
		key: '',
		width: 0,
		lastTag: -Infinity,
		picks: -1
	};
	const project = (p: THREE.Vector3) => {
		v3.copy(p).project(cam);
		return [(v3.x * 0.5 + 0.5) * cw, (-v3.y * 0.5 + 0.5) * ch] as const;
	};
	function pickBuilding(hour: number): Building | null {
		if (!field) return null;
		const f = field;
		// Strict first (tall, just lit, upper part of the stage), then relaxed if nothing qualifies.
		const find = (minH: number, maxSince: number, maxY: number) =>
			f.buildings.filter((b) => {
				if (b.h < minH) return false;
				const since = (((hour / 24 - b.u) % 1) + 1) % 1;
				if (since < 0.012 || since > maxSince) return false;
				const [x, y] = project(new THREE.Vector3(b.x, b.h, b.z));
				return x > 40 && x < cw - (cw < 720 ? 160 : 280) && y > 30 && y < ch * maxY;
			});
		let cands = find(layout.maxH * 0.32, 0.07, 0.62);
		if (!cands.length) cands = find(layout.maxH * 0.18, 0.2, 0.78);
		if (!cands.length) return null;
		cands.sort((a, c) => c.h - a.h);
		ret.picks += 1; // rotate among the three tallest, deterministically
		return cands[ret.picks % Math.min(3, cands.length)];
	}
	function updateReticle(t: number, st: FrameState) {
		const r = o.reticle;
		const since = ret.b ? (((st.hour / 24 - ret.b.u) % 1) + 1) % 1 : 1;
		if (!ret.b || since > 0.16) {
			const nb = pickBuilding(st.hour);
			if (nb && nb !== ret.b) {
				ret.from.copy(ret.b ? ret.to : new THREE.Vector3(nb.x, nb.h, nb.z));
				ret.to.set(nb.x, nb.h + 0.05, nb.z);
				ret.t0 = t;
				ret.b = nb;
			}
		}
		const show = still ? 1 : smooth01((t - 1.3) / 0.8);
		if (!ret.b) {
			r.el.style.opacity = '0';
			return;
		}
		const k = still ? 1 : smooth01((t - ret.t0) / 0.9);
		const p = ret.from.clone().lerp(ret.to, k);
		const [x, y] = project(p);
		r.el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
		r.el.style.opacity = show.toFixed(3);
		if (still || t - ret.lastTag > 0.12) {
			ret.lastTag = t;
			r.tag.textContent = formatReading(ret.b, st.hour, layout.name === 'phone');
			ret.width = (r.tag.parentElement ?? r.tag).offsetWidth; // the padded label box
		}
		const phone = layout.name === 'phone';
		const len = phone ? 44 : 56;
		const dy = phone ? -30 : -36;
		// Right of the ring by default; left only when that leaves more room.
		const roomR = cw - 6 - (x + len + ret.width);
		const roomL = x - len - ret.width - 6;
		const side = roomR >= 0 || roomR >= roomL ? 1 : -1;
		const key = `${side}:${dy}:${len}`;
		if (key !== ret.key) {
			ret.key = key;
			const kx = 10.6;
			r.leader.setAttribute('d', `M${side * kx} ${-kx} L${side * Math.abs(dy)} ${dy} H${side * len}`);
			r.el.style.setProperty('--tx', `${side * len}px`);
			r.el.style.setProperty('--ty', `${dy}px`);
			r.el.classList.toggle('left', side < 0);
		}
	}

	let scrollP = 0;
	let lastClock = -1;
	function draw(t: number) {
		if (!field) return;
		const st = stateAt(t);
		const p = still ? 0 : scrollP;
		const sway = still ? 0 : 0.03 * Math.sin((TAU * t) / 26);
		placeCamera(cam, layout, layout.az + sway + 0.26 * p, layout.el + 0.06 * p);
		if (renderer && !fallback) {
			uniforms.uHour.value = st.hour;
			uniforms.uIntro.value = st.intro;
			uniforms.uPulse.value = st.pulse;
			renderer.render(scene, cam);
		} else {
			drawStill(st);
		}
		updateReticle(t, st);
		if (Math.abs(st.hour - lastClock) > 0.01) {
			lastClock = st.hour;
			o.onClock(st.hour);
		}
	}

	/** 2D still image with the same composition, painter's order for the buildings. */
	function drawStill(st: FrameState) {
		const g = fallback?.getContext('2d');
		if (!g || !field) return;
		const f = field;
		g.setTransform(dpr, 0, 0, dpr, 0, 0);
		g.clearRect(0, 0, cw, ch);
		const size = layout.glyphPx;
		const beamTh = (st.hour / 24) * TAU - layout.az;
		const dot = (i: number) => {
			const kind = f.look[4 * i];
			const base = f.look[4 * i + 2];
			const param = f.look[4 * i + 3];
			if (kind === KIND.beam) v3.set(Math.sin(beamTh) * param, 0.03, -Math.cos(beamTh) * param);
			else v3.set(f.position[3 * i], f.position[3 * i + 1], f.position[3 * i + 2]);
			v3.project(cam);
			const x = (v3.x * 0.5 + 0.5) * cw;
			const y = (-v3.y * 0.5 + 0.5) * ch;
			const lk = lookAt(f.bldg[4 * i], f.bldg[4 * i + 1], kind, base, st.hour);
			if (lk.alpha < 0.01) return;
			const [cr, cg, cb] = lk.color.map((n) => Math.round(n * 255));
			g.fillStyle = `rgba(${cr},${cg},${cb},${Math.min(1, lk.alpha).toFixed(3)})`;
			g.strokeStyle = g.fillStyle;
			drawGlyph(g, f.look[4 * i + 1], x, y, size);
		};
		g.globalCompositeOperation = 'lighter';
		for (let i = 0; i < f.groundEnd; i++) dot(i);
		// Buildings back to front: cover what is behind with the box outline, then draw its glyphs.
		const fwd = new THREE.Vector3();
		cam.getWorldDirection(fwd);
		const order = f.buildings.map((b, i) => ({ i, d: fwd.x * b.x + fwd.z * b.z + fwd.y * (b.h / 2) }));
		order.sort((a, c) => c.d - a.d);
		for (const { i } of order) {
			const b = f.buildings[i];
			const hull = boxHull(b);
			g.globalCompositeOperation = 'source-over';
			g.fillStyle = '#05080b';
			g.beginPath();
			hull.forEach(([x, y], k) => (k ? g.lineTo(x, y) : g.moveTo(x, y)));
			g.closePath();
			g.fill();
			g.globalCompositeOperation = 'lighter';
			const [s0, s1] = f.ranges[i];
			for (let k = s0; k < s1; k++) dot(k);
		}
		g.globalCompositeOperation = 'source-over';
	}
	function boxHull(b: Building): [number, number][] {
		const pts: [number, number][] = [];
		for (const sx of [-1, 1])
			for (const sz of [-1, 1])
				for (const y of [0, b.h]) {
					const [x, yy] = project(new THREE.Vector3(b.x + (sx * b.w * 0.97) / 2, y * 0.985, b.z + (sz * b.d * 0.97) / 2));
					pts.push([x, yy]);
				}
		pts.sort((a, c) => a[0] - c[0] || a[1] - c[1]);
		const cross = (o2: number[], a: number[], c: number[]) => (a[0] - o2[0]) * (c[1] - o2[1]) - (a[1] - o2[1]) * (c[0] - o2[0]);
		const lower: [number, number][] = [];
		for (const p of pts) {
			while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) lower.pop();
			lower.push(p);
		}
		const upper: [number, number][] = [];
		for (let i = pts.length - 1; i >= 0; i--) {
			const p = pts[i];
			while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) upper.pop();
			upper.push(p);
		}
		return lower.slice(0, -1).concat(upper.slice(0, -1));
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
		for (const ob of objs) {
			if (ob.geometry !== boxGeom) ob.geometry.dispose();
			if (ob instanceof THREE.InstancedMesh) ob.dispose();
		}
		boxGeom.dispose();
		boxMat.dispose();
		mat.dispose();
		haloMat.dispose();
		tex?.dispose();
		if (renderer) {
			renderer.dispose();
			renderer.forceContextLoss();
		}
		fallback?.remove();
	};
}
