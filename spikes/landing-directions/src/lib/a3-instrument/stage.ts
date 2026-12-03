// The one fixed A3 stage. Browser only (dynamic import from the page). A single three.js scene
// holds every chapter's line drawing; the scroll position (in screens) decides which drawing is
// lit, how far each one has drawn itself, and where the camera stands. Labels are DOM boxes
// placed on projected 3D anchors.
import * as THREE from 'three';
import { FillBatch, LineBatch } from './lines.js';
import * as S from './scenes.js';
import type { Anchor } from './scenes.js';

export type Layout = { T: number[]; H: number[] };
export type Snapshot = { url: string; labels: { x: number; y: number; text: string; dir: Anchor['dir']; tone?: string }[] };
export type StageApi = {
	setScroll: (u: number, layout: Layout) => void;
	resize: () => void;
	snapshot: (scene: number, w: number, h: number) => Snapshot | null;
	dispose: () => void;
};

type View = { t: [number, number, number]; az: number; el: number; dist: number; sx: number; sy: number };

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (a: number, b: number, v: number) => {
	const t = clamp01((v - a) / (b - a));
	return t * t * (3 - 2 * t);
};
const ramp = (v: number, a: number, b: number) => smooth(a, b, v);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

// Desktop views; sx/sy shift the drawing on screen (fraction of width/height) away from the text.
const VIEWS: View[] = [
	{ t: [1.4, 0.9, 0.6], az: 0.62, el: 0.43, dist: 36, sx: 0.16, sy: -0.02 },
	{ t: [1.2, 0.4, 0.6], az: 0.42, el: 0.82, dist: 38, sx: 0.17, sy: 0.02 },
	{ t: [0.8, 0.4, 0.2], az: 0.52, el: 0.62, dist: 31, sx: 0.17, sy: 0.03 },
	{ t: [0.6, 1.0, -1.8], az: 0.3, el: 0.3, dist: 26, sx: -0.13, sy: 0.04 },
	{ t: [2.2, 1.2, 0.0], az: 0.24, el: 0.6, dist: 33, sx: 0.15, sy: 0.02 },
	{ t: [0.2, -0.8, 0.0], az: 0.14, el: 0.1, dist: 34, sx: -0.13, sy: 0.0 }
];
// Phone views: drawing in the upper part, text card below.
const PHONE: Partial<View>[] = [
	{ t: [1.6, 0.6, 0.6], dist: 64, sx: 0, sy: -0.2 },
	{ t: [1.6, 0.4, 0.6], dist: 64, sx: 0, sy: -0.22 },
	{ t: [1.2, 0.4, 0.2], dist: 56, sx: 0, sy: -0.22 },
	{ t: [0.4, 1.0, -1.8], dist: 50, sx: 0, sy: -0.22 },
	{ t: [2.0, 1.2, 0.0], dist: 76, sx: 0, sy: -0.22 },
	{ t: [0.2, -0.8, 0.0], dist: 74, sx: 0, sy: -0.2 }
];

export function createStage(opts: {
	canvas: HTMLCanvasElement;
	host: HTMLElement;
	labels: HTMLElement;
	reduced: boolean;
}): StageApi | null {
	const { canvas, host, labels } = opts;
	// Probe first so a browser without WebGL2 gets the plain page without renderer errors.
	const probe = document.createElement('canvas').getContext('webgl2');
	if (!probe) return null;
	probe.getExtension('WEBGL_lose_context')?.loseContext();
	let renderer: THREE.WebGLRenderer;
	try {
		renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' });
	} catch {
		return null;
	}
	renderer.setClearColor(0x05080b, 1);
	const scene = new THREE.Scene();
	const camera = new THREE.PerspectiveCamera(30, 1, 0.5, 200);

	// --- batches -------------------------------------------------------------------------------
	const district = new LineBatch(S.districtPolys());
	const under = new LineBatch(S.underPolys());
	const netPolys = S.networkPolys();
	const pipesDim = new LineBatch(netPolys.map((p) => ({ ...p, flow: 0 })));
	const pipes = new LineBatch(netPolys);
	const probAxis = new LineBatch(S.probAxisPolys());
	const probBack = new LineBatch(S.backRidgePolys());
	const probFront = new LineBatch(S.frontPolys(0));
	const probQ = new LineBatch(S.quantilePolys(0));
	const probFill = new FillBatch(400);
	const mlSrc = new LineBatch(S.mlSourcePolys());
	const mlLinks = new LineBatch(S.mlLinkPolys());
	const mlModel = new LineBatch(S.mlModelPolys());
	const mlXfer = new LineBatch(S.mlTransferPolys());
	const mlTgt = new LineBatch(S.mlTargetPolys());
	const fc = S.mlForecast();
	const mlFc = new LineBatch(fc.lines);
	const mlFcFill = new FillBatch(200);
	mlFcFill.write(fc.band);
	const exLines = new LineBatch(S.exergyPolys());
	const exFill = new FillBatch(2400);
	exFill.write(S.exergyFills());
	const lines = [district, under, pipesDim, pipes, probAxis, probBack, probFront, probQ, mlSrc, mlLinks, mlModel, mlXfer, mlTgt, mlFc, exLines];
	const fills = [probFill, mlFcFill, exFill];
	for (const f of fills) scene.add(f.mesh);
	for (const l of lines) scene.add(l.mesh);

	// --- labels --------------------------------------------------------------------------------
	type Lab = { a: Anchor; el: HTMLElement; tag: HTMLElement; op: number; tw: number; nudge: number };
	const labs = new Map<string, Lab>();
	function label(a: Anchor): Lab {
		let l = labs.get(a.key);
		if (!l) {
			const el = document.createElement('div');
			el.className = `lab dir-${a.dir}${a.tone === 'heat' ? ' heat' : ''}`;
			el.innerHTML = '<span class="ret" aria-hidden="true"></span><span class="lead" aria-hidden="true"></span><span class="tag"></span>';
			const tag = el.querySelector('.tag') as HTMLElement;
			labels.appendChild(el);
			l = { a, el, tag, op: 0, tw: -1, nudge: 0 };
			labs.set(a.key, l);
		}
		const txt = phone && a.short ? a.short : a.text;
		if (l.tag.textContent !== txt) {
			l.tag.textContent = txt;
			l.tw = -1;
		}
		l.a = a;
		return l;
	}
	const v3 = new THREE.Vector3();
	function project(p: [number, number, number], w: number, h: number) {
		v3.set(p[0], p[1], p[2]).project(camera);
		return { x: (v3.x * 0.5 + 0.5) * w, y: (-v3.y * 0.5 + 0.5) * h };
	}

	// --- state ---------------------------------------------------------------------------------
	let W = 1,
		Hh = 1,
		px = 1;
	let phone = false;
	let u = 0,
		uTarget = 0;
	let layout: Layout = { T: [0, 1, 2, 3, 4, 5], H: [1, 1, 2, 2, 2, 2] };
	let lastS = -1;
	const t0 = performance.now();
	let intro = opts.reduced ? 1 : 0;
	let raf = 0;
	let running = false;
	let onscreen = true;
	let disposed = false;
	let last = performance.now();
	let centred = false;

	function viewFor(k: number): View {
		const v = VIEWS[k];
		return phone ? { ...v, ...PHONE[k] } : v;
	}

	function compose(time: number, uu: number) {
		const { T, H } = layout;
		const E = (k: number) => (k === 0 ? 1 : smooth(T[k] - 0.72, T[k] - 0.22, uu));
		const L = (k: number) => clamp01((uu - (T[k] - 0.2)) / Math.max(0.3, H[k] - 0.85));
		const e1 = E(1),
			e2 = E(2),
			e3 = E(3),
			e4 = E(4),
			e5 = E(5);
		const ie = 1 - (1 - intro) ** 3;

		// Hand-offs: the outgoing drawing dims in the first half of a transition, the incoming one
		// draws itself in the second half, while the camera moves through the whole of it.
		const In = (e: number) => smooth(0.3, 1, e);
		const Out = (e: number) => 1 - smooth(0, 0.56, e);
		const i2 = In(e2),
			i3 = In(e3),
			i4 = In(e4),
			i5 = In(e5);
		const o3 = Out(e3),
			o4 = Out(e4),
			o5 = Out(e5);

		// District and its plant: drawn on at load, dimmed behind the network, retracted for the ridges.
		district.set({ reveal: 1.02 * ie * (1 - 0.6 * e3), fade: (1 - 0.68 * e2) * o3, glow: 0.3 });
		under.set({ reveal: 0.6 * ie, fade: (0.5 + 0.5 * e2) * o3 });
		pipesDim.set({ reveal: ie, fade: 0.16 * (1 - e2) });
		pipes.set({ reveal: 0.7 * i2 - 0.02, fade: e2 * o3, flow: e2 });

		// Uncertainty.
		const L3 = L(3);
		const s = ramp(L3, 0.02, 0.5);
		if (Math.abs(s - lastS) > 1e-4) {
			probFront.write(S.frontPolys(s));
			probQ.write(S.quantilePolys(s));
			probFill.write(S.frontFill(s));
			lastS = s;
		}
		probAxis.set({ reveal: i3 * 0.5, fade: o4 });
		probFront.set({ reveal: 1.0 * i3, fade: o4 });
		probQ.set({ reveal: ramp(L3, 0.15, 0.4) * 0.25, fade: o4 });
		probFill.set(1, ramp(L3, 0.12, 0.45) * o4);
		probBack.set({ reveal: ramp(L3, 0.45, 0.95) * 1.0, fade: o4 });

		// Transfer learning.
		const L4 = L(4);
		mlSrc.set({ reveal: i4 * 0.95, fade: o5 });
		mlLinks.set({ reveal: ramp(L4, 0.0, 0.32) * 1.01, fade: o5, flow: ramp(L4, 0.1, 0.3) });
		mlModel.set({ reveal: ramp(L4, 0.12, 0.42) * 0.72, fade: o5 });
		mlXfer.set({ reveal: ramp(L4, 0.38, 0.62) * 1.01, fade: o5, flow: ramp(L4, 0.55, 0.65) });
		mlTgt.set({ reveal: i4 * 1.0, fade: o5 * (0.4 + 0.6 * ramp(L4, 0.5, 0.65)) });
		const f = ramp(L4, 0.58, 0.95);
		mlFc.set({ reveal: f * 1.01, fade: o5 });
		mlFcFill.set(f * 1.01, o5);

		// Exergy.
		const L5 = L(5);
		const xr = 0.2 * i5 + 1.0 * ramp(L5, 0.0, 0.78);
		exLines.set({ reveal: xr, fade: 1, flow: 0.55 * e5 });
		exFill.set(xr, 1);

		// Camera: walk through the views in order.
		let v = viewFor(0);
		const Es = [1, e1, e2, e3, e4, e5];
		for (let k = 1; k < 6; k++) {
			const n = viewFor(k);
			const t = Es[k];
			v = {
				t: [lerp(v.t[0], n.t[0], t), lerp(v.t[1], n.t[1], t), lerp(v.t[2], n.t[2], t)],
				az: lerp(v.az, n.az, t),
				el: lerp(v.el, n.el, t),
				dist: lerp(v.dist, n.dist, t),
				sx: lerp(v.sx, n.sx, t),
				sy: lerp(v.sy, n.sy, t)
			};
		}
		// Slow drift and a little scroll parallax inside each chapter.
		const cur = Es.reduce((a, e, k) => (e > 0.5 ? k : a), 0);
		const az = v.az + 0.022 * Math.sin(time * 0.24) + 0.07 * (L(cur) - 0.5) * (cur > 0 ? 1 : 0) + 0.1 * clamp01(uu) * (1 - e1);
		const el = v.el + 0.008 * Math.sin(time * 0.17 + 1);
		const ce = Math.cos(el);
		camera.position.set(v.t[0] + v.dist * Math.sin(az) * ce, v.t[1] + v.dist * Math.sin(el), v.t[2] + v.dist * Math.cos(az) * ce);
		camera.lookAt(v.t[0], v.t[1], v.t[2]);
		camera.setViewOffset(W, Hh, centred ? 0 : -v.sx * W, centred ? 0 : -v.sy * Hh, W, Hh);
		camera.updateMatrixWorld();

		// Which labels are lit.
		const sets: [Anchor[], number][] = [
			[S.MAP_ANCHORS, e1 * Out(e2) * ie],
			[S.NET_ANCHORS, i2 * o3 * ramp(L(2), 0.05, 0.3)],
			[S.probAnchors(s).slice(0, 3), i3 * o4 * ramp(L3, 0.0, 0.15)],
			[S.probAnchors(s).slice(3), o4 * ramp(L3, 0.75, 0.95)],
			[S.mlAnchors().slice(0, 1), i4 * o5 * ramp(L4, 0.0, 0.12)],
			[S.mlAnchors().slice(1, 2), o5 * ramp(L4, 0.3, 0.45)],
			[S.mlAnchors().slice(2, 3), i4 * o5 * ramp(L4, 0.05, 0.2)],
			[S.mlAnchors().slice(3), o5 * ramp(L4, 0.8, 0.95)],
			[S.exergyAnchors().slice(0, 1), i5 * ramp(L5, -0.2, 0.05)],
			[S.exergyAnchors().slice(2, 3), ramp(L5, 0.18, 0.32)],
			[S.exergyAnchors().slice(3, 4), ramp(L5, 0.42, 0.56)],
			[S.exergyAnchors().slice(4, 5), ramp(L5, 0.6, 0.74)],
			[S.exergyAnchors().slice(1, 2), ramp(L5, 0.7, 0.85)]
		];
		const seen = new Set<string>();
		for (const [list, op] of sets)
			for (const a of list) {
				seen.add(a.key);
				const l = label(a);
				l.op = op;
			}
		for (const [k, l] of labs) if (!seen.has(k)) l.op = 0;
	}

	function placeLabels(w: number, h: number) {
		for (const l of labs.values()) {
			if (l.op < 0.01) {
				if (l.el.style.opacity !== '0') l.el.style.opacity = '0';
				continue;
			}
			const p = project(l.a.pos, w, h);
			l.el.style.opacity = String(Math.round(l.op * 100) / 100);
			l.el.style.transform = `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0)`;
			// Keep the tag inside the frame (8px margin) by nudging it sideways; width measured once.
			if (l.tw < 0) l.tw = l.tag.offsetWidth;
			const d = l.a.dir;
			const left = d === 'r' ? p.x + 33 : d === 'l' ? p.x - 33 - l.tw : p.x - l.tw / 2;
			const nudge = left < 8 ? 8 - left : left + l.tw > w - 8 ? w - 8 - (left + l.tw) : 0;
			if (Math.abs(nudge - l.nudge) > 0.5) {
				l.nudge = nudge;
				l.tag.style.translate = `${nudge.toFixed(1)}px 0`;
			}
		}
	}

	function draw(time: number) {
		compose(time, u);
		for (const l of lines) l.frame(time, W, Hh, px);
		renderer.render(scene, camera);
		placeLabels(W, Hh);
	}

	function tick(now: number) {
		raf = 0;
		if (!running) return;
		const dt = Math.min(0.05, (now - last) / 1000);
		last = now;
		const time = (now - t0) / 1000;
		if (intro < 1) intro = Math.min(1, (now - t0) / 2200);
		u += (uTarget - u) * (1 - Math.exp(-dt * 7.5));
		if (Math.abs(uTarget - u) < 1e-4) u = uTarget;
		draw(time);
		raf = requestAnimationFrame(tick);
	}

	function update() {
		const should = !disposed && !opts.reduced && onscreen && document.visibilityState === 'visible';
		if (should && !running) {
			running = true;
			last = performance.now();
			raf = requestAnimationFrame(tick);
		} else if (!should && running) {
			running = false;
			cancelAnimationFrame(raf);
			raf = 0;
		}
		host.dataset.running = String(running);
	}

	function resize() {
		const r = host.getBoundingClientRect();
		W = Math.max(1, Math.round(r.width));
		Hh = Math.max(1, Math.round(r.height));
		px = Math.min(2, window.devicePixelRatio || 1);
		phone = W / Hh < 0.8;
		renderer.setPixelRatio(px);
		renderer.setSize(W, Hh, false);
		camera.aspect = W / Hh;
		camera.updateProjectionMatrix();
		if (!running && !opts.reduced) draw((performance.now() - t0) / 1000);
	}

	const io = new IntersectionObserver((entries) => {
		onscreen = entries.some((e) => e.isIntersecting);
		update();
	});
	io.observe(host);
	const onVis = () => update();
	document.addEventListener('visibilitychange', onVis);
	const onLost = (e: Event) => {
		e.preventDefault();
		running = false;
		host.dataset.mode = 'lost';
	};
	canvas.addEventListener('webglcontextlost', onLost);
	host.dataset.mode = 'webgl';
	resize();
	update();

	return {
		setScroll(nu, lay) {
			uTarget = nu;
			layout = lay;
			if (opts.reduced) u = nu;
		},
		resize,
		snapshot(k, w, h) {
			if (disposed) return null;
			const keep = { W, Hh, px, phone, u, layout };
			layout = { T: [0, 2, 4, 6, 8, 10], H: [2, 2, 2, 2, 2, 2] };
			W = w;
			Hh = h;
			px = Math.min(2, window.devicePixelRatio || 1);
			phone = w / h < 0.8;
			renderer.setPixelRatio(px);
			renderer.setSize(w, h, false);
			camera.aspect = w / h;
			camera.updateProjectionMatrix();
			intro = 1;
			centred = true;
			const uu = k === 0 ? 0 : layout.T[k] + 1.0;
			compose(12, uu);
			for (const l of lines) l.frame(12, w, h, px);
			renderer.render(scene, camera);
			const url = canvas.toDataURL('image/png');
			const out: Snapshot['labels'] = [];
			for (const l of labs.values()) {
				if (l.op < 0.5) continue;
				const p = project(l.a.pos, w, h);
				out.push({ x: Math.min(0.84, Math.max(0.16, p.x / w)), y: p.y / h, text: w < 1200 && l.a.short ? l.a.short : l.a.text, dir: l.a.dir, tone: l.a.tone });
			}
			({ W, Hh, px, phone, u, layout } = keep);
			centred = false;
			for (const l of labs.values()) l.op = 0;
			return { url, labels: out };
		},
		dispose() {
			disposed = true;
			running = false;
			cancelAnimationFrame(raf);
			io.disconnect();
			document.removeEventListener('visibilitychange', onVis);
			canvas.removeEventListener('webglcontextlost', onLost);
			for (const l of lines) l.dispose();
			for (const f of fills) f.dispose();
			renderer.dispose();
			renderer.forceContextLoss();
			labels.replaceChildren();
		}
	};
}
