// The one fixed A3 v2 stage. Browser only (dynamic import from the page). One line drawing changes
// three times: a district stands in light → its flows switch on → lines rise from every roof and
// spread into many possible paths → the paths gather into one line over the dimmed district.
// Every hand-off grows out of what is already lit, so no moment of the scroll is empty.
import * as THREE from 'three';
import { FillBatch, LineBatch } from './lines.js';
import * as S from './scenes.js';
import * as R from './rise.js';

export type Layout = { T: number[]; H: number[] };
export type Snapshot = { url: string; labels: { x: number; y: number; text: string; dir: 'l' | 'r' | 'u' | 'd'; tone?: string }[] };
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
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

// Desktop views; sx/sy shift the drawing on screen (fraction of width/height).
const VIEWS: View[] = [
	{ t: [1.4, 0.9, 0.6], az: 0.62, el: 0.43, dist: 36, sx: 0.16, sy: -0.02 },
	{ t: [1.0, 0.6, 0.4], az: 0.5, el: 0.6, dist: 32, sx: 0.15, sy: 0.02 },
	{ t: [3.2, 4.6, 0.0], az: 0.36, el: 0.24, dist: 40, sx: 0.12, sy: 0.02 },
	{ t: [3.4, 5.4, 0.0], az: 0.1, el: 0.1, dist: 40, sx: 0.0, sy: -0.21 }
];
// Phone views: the drawing in the upper part, the line of text below.
const PHONE: Partial<View>[] = [
	{ t: [1.6, 0.6, 0.6], dist: 64, sx: 0, sy: -0.2 },
	{ t: [1.2, 0.4, 0.2], dist: 58, sx: 0, sy: -0.18 },
	{ t: [3.6, 4.8, 0.0], dist: 96, sx: 0, sy: -0.16 },
	{ t: [3.4, 6.0, 0.0], dist: 86, sx: 0, sy: -0.14 }
];

export function createStage(opts: {
	canvas: HTMLCanvasElement;
	host: HTMLElement;
	labels: HTMLElement;
	reduced: boolean;
}): StageApi | null {
	const { canvas, host } = opts;
	// Probe first so a browser without WebGL2 gets the plain page without renderer errors.
	const probe = document.createElement('canvas').getContext('webgl2');
	if (!probe) return null;
	probe.getExtension('WEBGL_lose_context')?.loseContext();
	let renderer: THREE.WebGLRenderer;
	try {
		// Opaque canvas: additive light is drawn onto the page colour itself, the same in every engine.
		renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' });
	} catch {
		return null;
	}
	renderer.setClearColor(0x05080b, 1);
	const scene = new THREE.Scene();
	const camera = new THREE.PerspectiveCamera(30, 1, 0.5, 260);

	// --- batches -------------------------------------------------------------------------------
	const district = new LineBatch(S.districtPolys());
	const under = new LineBatch(S.underPolys());
	const netPolys = S.networkPolys();
	const pipesDim = new LineBatch(netPolys.map((p) => ({ ...p, flow: 0 })));
	const pipes = new LineBatch(netPolys);
	const fan = new LineBatch(R.fanPolys(0, 0));
	const mean = new LineBatch(R.meanPolys());
	const fanFill = new FillBatch(600);
	fanFill.write(R.fanFill(0, 0));
	const lines = [district, under, pipesDim, pipes, fan, mean];
	const fills = [fanFill];
	for (const f of fills) scene.add(f.mesh);
	for (const l of lines) scene.add(l.mesh);

	// --- state ---------------------------------------------------------------------------------
	let W = 1,
		Hh = 1,
		px = 1;
	let phone = false;
	let u = 0,
		uTarget = 0;
	let layout: Layout = { T: [0, 1, 2.3, 3.8], H: [1, 1.3, 1.5, 1.4] };
	let lastG = -1,
		lastW = -1;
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
		const { T } = layout;
		// Each change runs over 0.45 screens, ending as its section reaches 0.2 screens from the top.
		const E = (k: number) => (k === 0 ? 1 : smooth(T[k] - 0.65, T[k] - 0.2, uu));
		const e1 = E(1),
			e2 = E(2),
			e3 = E(3);
		const ie = 1 - (1 - intro) ** 3;
		// Gather: starts with the last section and is complete a third of a screen after it pins.
		const g = smooth(T[3] - 0.55, T[3] + 0.3, uu);

		// 1. The district stands; it never goes out, only steps back behind what it gives rise to.
		district.set({ reveal: 1.02 * ie, fade: 1 - 0.62 * e1 - 0.14 * e2 - 0.1 * e3, glow: 0.3 });
		under.set({ reveal: 0.6 * ie, fade: (0.5 + 0.5 * e1) * (1 - 0.75 * e2) * (1 - e3) });
		// 2. Flows: the network draws out from the plant over the dim pipes and keeps its signals.
		pipesDim.set({ reveal: ie, fade: 0.16 * (1 - e1) });
		pipes.set({ reveal: 0.72 * e1 - 0.02, fade: e1 * (1 - 0.72 * e2) * (1 - 0.6 * e3), flow: e1 * (1 - e3) });
		// 3. Rise: lines climb out of every roof (the network's risers, continued) and spread.
		// The spread keeps opening while its section holds, so the scroll always shows progress.
		const w = smooth(T[2] - 0.3, T[3] - 0.6, uu);
		if (Math.abs(g - lastG) > 1e-4 || Math.abs(w - lastW) > 1e-4) {
			fan.write(R.fanPolys(g, w));
			fanFill.write(R.fanFill(g, w));
			lastG = g;
			lastW = w;
		}
		const fr = 1.02 * ease(e2);
		fan.set({ reveal: fr, fade: 1, flow: e2 * (1 - g) });
		fanFill.set(fr, 1);
		// 4. Gather: the paths fold into one; the line they become brightens as they arrive.
		mean.set({ reveal: fr, fade: smooth(0.3, 0.95, g), glow: 0.42 });

		// Camera: walk through the views in order, eased.
		let v = viewFor(0);
		const Es = [1, e1, e2, e3];
		for (let k = 1; k < 4; k++) {
			const n = viewFor(k);
			const t = ease(Es[k]);
			v = {
				t: [lerp(v.t[0], n.t[0], t), lerp(v.t[1], n.t[1], t), lerp(v.t[2], n.t[2], t)],
				az: lerp(v.az, n.az, t),
				el: lerp(v.el, n.el, t),
				dist: lerp(v.dist, n.dist, t),
				sx: lerp(v.sx, n.sx, t),
				sy: lerp(v.sy, n.sy, t)
			};
		}
		// Slow drift, plus a steady turn while each section holds.
		const hold = clamp01(uu) * (1 - e1) * 0.08 + clamp01((uu - T[1]) / 1.0) * (1 - e2) * 0.06 + clamp01((uu - T[2]) / 1.2) * (1 - e3) * 0.08;
		const az = v.az + 0.02 * Math.sin(time * 0.24) + hold;
		const el = v.el + 0.007 * Math.sin(time * 0.17 + 1);
		const ce = Math.cos(el);
		camera.position.set(v.t[0] + v.dist * Math.sin(az) * ce, v.t[1] + v.dist * Math.sin(el), v.t[2] + v.dist * Math.cos(az) * ce);
		camera.lookAt(v.t[0], v.t[1], v.t[2]);
		camera.setViewOffset(W, Hh, centred ? 0 : -v.sx * W, centred ? 0 : -v.sy * Hh, W, Hh);
		camera.updateMatrixWorld();
	}

	function draw(time: number) {
		compose(time, u);
		for (const l of lines) l.frame(time, W, Hh, px);
		renderer.render(scene, camera);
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
			layout = { T: [0, 2, 4, 6], H: [2, 2, 2, 2] };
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
			const uu = k === 0 ? 0 : layout.T[k] + (k === 3 ? 1.0 : k === 2 ? 1.2 : 0.2);
			compose(12, uu);
			for (const l of lines) l.frame(12, w, h, px);
			renderer.render(scene, camera);
			const url = canvas.toDataURL('image/png');
			({ W, Hh, px, phone, u, layout } = keep);
			centred = false;
			return { url, labels: [] };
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
		}
	};
}
