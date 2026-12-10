// Runs S2 in the browser: loads the photo, builds the swarm and its shapes from the page layout,
// maps scroll to "which shape, how far into the change", and drives the GL canvas, the vector
// layers (CSS variables) and the nav tone. With reduced motion or without WebGL2 it draws one
// Canvas 2D still per chapter instead and the chapters stop pinning.
import Lenis from 'lenis';
import { Engine } from './engine.js';
import type { Vec } from './figure.js';
import {
	drift,
	exergy,
	ml,
	network,
	papers,
	probabilistic,
	work,
	type Marker,
	type Rect,
	type View
} from './formations.js';
import { clamp, sstep } from './geom.js';
import { samplePhoto, type PhotoData } from './photo.js';
import { FigShape, PhotoShape, Swarm, type Seg, type Shape } from './swarm.js';
import { drawPhoto, drawShape, prepCanvas } from './draw2d.js';

export type Els = {
	opening: HTMLElement;
	openFrame: HTMLElement;
	topicSecs: HTMLElement[];
	topicFrames: HTMLElement[];
	workSec: HTMLElement;
	workFrame: HTMLElement;
	cards: HTMLElement[];
	projects: HTMLElement[];
	paperSec: HTMLElement;
	marks: HTMLElement[];
	joinSec: HTMLElement;
	joinFrame: HTMLElement;
	joinPhoto: HTMLElement;
	stills: HTMLCanvasElement[];
	openStill: HTMLCanvasElement;
	joinStill: HTMLCanvasElement;
	paperStill: HTMLCanvasElement;
};

export type StageOpts = {
	reduced: boolean;
	canvas: HTMLCanvasElement;
	els: () => Els;
	setMode: (m: 'live' | 'static') => void;
	setVecs: (v: Vec[], w: number, h: number) => void;
	setNav: (compact: boolean, light: boolean) => void;
};

type Sec = { T: number; H: number; frame: HTMLElement };

function webgl2(): boolean {
	try {
		return !!document.createElement('canvas').getContext('webgl2');
	} catch {
		return false;
	}
}

function loadImage(url: string): Promise<HTMLImageElement> {
	return new Promise((res, rej) => {
		const img = new Image();
		img.decoding = 'async';
		img.onload = () => res(img);
		img.onerror = () => rej(new Error('image ' + url));
		img.src = url;
	});
}

/** v2 scroll ranges inside the opening, in viewport heights from the top of the page */
export const TURN: [number, number] = [0.04, 0.84];
export const RELEASE: [number, number] = [0.94, 1.6];

const raf = () => new Promise<void>((r) => requestAnimationFrame(() => r()));

/** the opening's organic mask over time since load (same curve as D/D2) */
function openAt(t: number) {
	if (t < 0.45) return 0;
	if (t < 1.6) {
		const x = (t - 0.45) / 1.15;
		return 0.4 * (1 - Math.pow(1 - x, 3));
	}
	const x = Math.min(1, (t - 1.6) / 1.4);
	return 0.4 + 0.85 * (x * x * (3 - 2 * x));
}

export async function startStage(o: StageOpts): Promise<() => void> {
	const live = !o.reduced && webgl2();
	let disposed = false;
	let engine: Engine | null = null;
	let lenis: Lenis | null = null;
	let rafId = 0;
	const cleanups: (() => void)[] = [];

	// v2: the opening is a sharp photograph now, so phones get the 2400 px file too (a 390 px
	// phone at DPR 2 shows ~2700 device px of the framed photo; 1400 px looked soft)
	const url = '/sites/betlab/s2-swarm/media/copenhagen-dusk-2400.webp';
	let img: HTMLImageElement;
	try {
		img = await loadImage(url);
	} catch (e) {
		console.warn('S2: photo unavailable', e);
		o.setMode('static');
		return () => {};
	}
	if (live) {
		try {
			engine = new Engine(o.canvas);
			engine.setTexture(img);
		} catch (e) {
			console.warn('S2: WebGL2 failed, using stills', e);
			engine = null;
		}
	}
	o.setMode(engine ? 'live' : 'static');
	await raf();
	await document.fonts?.ready;
	await raf();
	if (disposed) return () => {};

	// ---------------------------------------------------------------- build
	let W = 1;
	let H = 1;
	let photo: PhotoData;
	let sw: Swarm;
	let shapes: Shape[] = [];
	let segs: Seg[] = [];
	let open: Sec;
	let topicS: Sec[] = [];
	let workS: Sec;
	let paperT = 0;
	let joinS: Sec;
	let joinRel: Rect = { x: 0, y: 0, w: 1, h: 1 };
	let photoOpen: PhotoShape;
	let photoJoin: PhotoShape;
	const t0 = performance.now();
	let building = false;

	const docTop = (el: HTMLElement) => el.getBoundingClientRect().top + window.scrollY;
	const relTo = (el: HTMLElement, frame: HTMLElement): Rect => {
		const a = el.getBoundingClientRect();
		const f = frame.getBoundingClientRect();
		return { x: a.left - f.left, y: a.top - f.top, w: a.width, h: a.height };
	};

	async function build() {
		building = true;
		const e = o.els();
		W = window.innerWidth;
		H = window.innerHeight;
		const view: View = { w: W, h: H, portrait: W / H < 0.9 };
		const N = W < 700 ? 4200 : 8000;
		photo = await samplePhoto(img, W, H, N);
		if (disposed) return;
		sw = new Swarm(photo);
		engine?.resize(W, H, window.devicePixelRatio || 1);
		engine?.setPhoto(photo);

		const sec = (el: HTMLElement, frame: HTMLElement): Sec => ({ T: docTop(el), H: el.offsetHeight, frame });
		open = sec(e.opening, e.openFrame);
		topicS = e.topicSecs.map((s, i) => sec(s, e.topicFrames[i]));
		workS = sec(e.workSec, e.workFrame);
		paperT = docTop(e.paperSec);
		joinS = sec(e.joinSec, e.joinFrame);
		joinRel = relTo(e.joinPhoto, e.joinFrame);

		const n = sw.n;
		const built = [network(view, n), probabilistic(view, n), ml(view, n), exergy(view, n)];
		const cards = e.cards.map((c) => relTo(c, e.workFrame));
		const projs = e.projects.map((c) => relTo(c, e.workFrame));
		const wk = work(view, n, cards, projs);
		const marks: Marker[] = e.marks.map((m) => {
			const r = m.getBoundingClientRect();
			return { x: r.left, y: r.top + window.scrollY, w: r.width, h: r.height, topic: m.dataset.topic ?? 'network' };
		});
		const pp = papers(view, n, marks);
		photoOpen = new PhotoShape(sw, false);
		photoJoin = new PhotoShape(sw, true);
		shapes = [
			photoOpen,
			new FigShape(drift(view, n).fig),
			...built.map((b) => new FigShape(b.fig)),
			new FigShape(wk.fig),
			new FigShape(pp.fig),
			photoJoin
		];
		o.setVecs([...built.map((b) => b.vec), wk.vec], W, H);

		// v2: the photograph turns into dots first (TURN), then the release to cream starts
		segs = [
			{
				a: 0,
				b: 1,
				y0: open.T + RELEASE[0] * H,
				y1: open.T + RELEASE[1] * H,
				sweep: sw.sweep('y'),
				span: 0.55
			}
		];
		const pinned = [...topicS, workS];
		pinned.forEach((s, i) => {
			segs.push({
				a: i + 1,
				b: i + 2,
				y0: s.T - 0.85 * H,
				y1: s.T + 0.12 * (s.H - H),
				sweep: sw.sweep(i % 2 ? '-x' : 'x'),
				span: 0.5
			});
		});
		segs.push({ a: 6, b: 7, y0: paperT - 0.95 * H, y1: paperT - 0.05 * H, sweep: sw.sweep('x'), span: 0.5 });
		segs.push({ a: 7, b: 8, y0: joinS.T - 0.85 * H, y1: joinS.T + 0.3 * (joinS.H - H), sweep: sw.sweep('r'), span: 0.45 });
		sw.resetVelocity();
		building = false;
		if (!engine) drawStills(e, view);
	}

	function joinMap(top: number): [number, number, number] {
		const r = joinRel;
		const s = Math.max(r.w / W, r.h / H);
		return [r.x + (r.w - W * s) / 2, r.y + top + (r.h - H * s) / 2, s];
	}

	function drawStills(e: Els, view: View) {
		void view;
		// v2: the static opening is the photograph itself, framed like the live one
		const oc = prepCanvas(e.openStill, W, e.openFrame.offsetHeight || H);
		if (oc) {
			const f = photo.f;
			oc.fillStyle = '#0b0f17';
			oc.fillRect(0, 0, W, H);
			oc.filter = 'saturate(1.12) contrast(1.08) brightness(0.9)';
			oc.drawImage(img, f.offX, f.offY, f.dispW, f.dispH);
			oc.filter = 'none';
		}
		[0, 1, 2, 3, 4].forEach((k) => {
			const cv = e.stills[k];
			if (!cv) return;
			const ctx = prepCanvas(cv, W, H);
			if (!ctx) return;
			const s = shapes[k + 2];
			s.place(0, 1, 0, 0);
			drawShape(ctx, sw, s);
		});
		const ph = e.paperSec.offsetHeight;
		const pc = prepCanvas(e.paperStill, W, ph);
		if (pc) {
			shapes[7].place(0, 1, 0, -paperT);
			drawShape(pc, sw, shapes[7]);
		}
		const jr = e.joinPhoto.getBoundingClientRect();
		const jc = prepCanvas(e.joinStill, jr.width, jr.height);
		if (jc) {
			const s = Math.max(jr.width / W, jr.height / H);
			drawPhoto(jc, photo, [(jr.width - W * s) / 2, (jr.height - H * s) / 2, s]);
		}
	}

	await build();
	if (disposed) return () => {};
	e0().openFrame.style.setProperty('--ready', '1');

	function e0() {
		return o.els();
	}

	// ---------------------------------------------------------------- static path
	if (!engine) {
		let tm = 0;
		const onResize = () => {
			clearTimeout(tm);
			tm = window.setTimeout(() => void build(), 200);
		};
		const onScroll = () => {
			const y = window.scrollY;
			o.setNav(y > H * 0.05, y > o.els().openFrame.offsetHeight - 70);
		};
		onScroll();
		window.addEventListener('resize', onResize);
		window.addEventListener('scroll', onScroll, { passive: true });
		return () => {
			disposed = true;
			clearTimeout(tm);
			window.removeEventListener('resize', onResize);
			window.removeEventListener('scroll', onScroll);
		};
	}

	// ---------------------------------------------------------------- live path
	lenis = new Lenis({ lerp: 0.11, anchors: true, wheelMultiplier: 1 });
	// The board's flow view is about to scroll the page itself: the glide gives way (it would carry the
	// page back).
	const giveWay = () => lenis?.reset();
	window.addEventListener('flow:scroll', giveWay);
	cleanups.push(() => window.removeEventListener('flow:scroll', giveWay));
	const frameTop = (s: Sec, y: number) => {
		if (y < s.T) return s.T - y;
		const end = s.T + s.H - H;
		if (y > end) return end - y;
		return 0;
	};
	const qOf = (s: Sec, y: number) => (y - s.T) / Math.max(1, s.H - H);
	let lastNav = '';

	const step = (now: number) => {
		rafId = 0;
		if (disposed || document.hidden) return;
		lenis?.raf(now);
		if (!building && engine) {
			const y = window.scrollY;
			const time = (now - t0) / 1000;
			const ev = Swarm.evaluate(segs, y);
			const seg = ev.t > 0 ? (segs.find((s) => s.a === ev.a && s.b === ev.b) ?? null) : null;

			// chapter variables
			const e = o.els();
			const release = clamp((y - segs[0].y0) / (segs[0].y1 - segs[0].y0));
			const turn = clamp((y - open.T - TURN[0] * H) / ((TURN[1] - TURN[0]) * H));
			e.openFrame.style.setProperty('--turn', turn.toFixed(4));
			e.openFrame.style.setProperty('--rel', release.toFixed(4));
			e.openFrame.style.setProperty('--stm', sstep(0.58, 0.95, release).toFixed(4));
			const focus: number[] = [];
			[...topicS, workS].forEach((s) => {
				const q = qOf(s, y);
				const draw = sstep(0.1, 0.55, q);
				const out = 1 - sstep(0.88, 1.02, q);
				focus.push(draw * out);
				s.frame.style.setProperty('--in', sstep(-0.62, 0.04, q).toFixed(4));
				s.frame.style.setProperty('--draw', draw.toFixed(4));
				s.frame.style.setProperty('--out', out.toFixed(4));
				s.frame.style.setProperty('--fill', sstep(0.38, 0.62, q).toFixed(4));
			});
			const jq = qOf(joinS, y);
			joinS.frame.style.setProperty('--in', sstep(-0.55, 0.2, jq).toFixed(4));
			const joinSeg = segs[segs.length - 1];
			const jt = clamp((y - joinSeg.y0) / (joinSeg.y1 - joinSeg.y0));

			// shapes in play
			const place = (k: number) => {
				const s = shapes[k];
				if (k === 0) {
					photoOpen.time = time;
					photoOpen.open = openAt(time);
					photoOpen.zoom = 1 + 0.14 * sstep(open.T, open.T + RELEASE[0] * H, y);
					photoOpen.turn = turn;
					s.place(time, 0, 0, 0);
				} else if (k === 1) s.place(time, 0, 0, frameTop(open, y));
				else if (k >= 2 && k <= 6) {
					const sec = k === 6 ? workS : topicS[k - 2];
					s.place(time, focus[k - 2], 0, frameTop(sec, y));
				} else if (k === 7) s.place(time, 0.6, 0, -y);
				else {
					photoJoin.map = joinMap(frameTop(joinS, y));
					photoJoin.clip = [joinRel.x, joinRel.y + frameTop(joinS, y), joinRel.w, joinRel.h];
					s.place(time, 0, 0, 0);
				}
			};
			place(ev.a);
			if (ev.b !== ev.a && ev.t > 0) place(ev.b);
			sw.blend(shapes[ev.a], ev.t > 0 ? shapes[ev.b] : shapes[ev.a], ev.t, seg);
			engine.uploadSwarm(sw.buf);
			const map = joinMap(frameTop(joinS, y));
			const jr = joinRel;
			const front = H * (1.05 - (release / (0.72 * segs[0].span)) * 1.1);
			engine.render({
				time,
				open: openAt(time),
				zoom: photoOpen.zoom,
				release,
				releaseSpan: segs[0].span,
				turn,
				front,
				joinRect: [jr.x, jr.y + frameTop(joinS, y), jr.w, jr.h],
				joinR: W < 700 ? 24 : 32,
				joinReveal: sstep(0.55, 1, jt),
				joinMap: map,
				showBase: release < 1 || jt > 0.55,
				showPhoto: release < 1 || jt > 0.55,
				swarmCount: sw.n
			});
			const nav = `${y > H * 0.05 ? 1 : 0}${front < 70 ? 1 : 0}`;
			if (nav !== lastNav) {
				lastNav = nav;
				o.setNav(nav[0] === '1', nav[1] === '1');
			}
		}
		rafId = requestAnimationFrame(step);
	};
	const kick = () => {
		if (!rafId && !disposed && !document.hidden) rafId = requestAnimationFrame(step);
	};
	kick();

	let tm = 0;
	const onResize = () => {
		clearTimeout(tm);
		tm = window.setTimeout(() => void build(), 180);
	};
	const onVis = () => kick();
	window.addEventListener('resize', onResize);
	document.addEventListener('visibilitychange', onVis);
	cleanups.push(() => {
		window.removeEventListener('resize', onResize);
		document.removeEventListener('visibilitychange', onVis);
		clearTimeout(tm);
	});

	return () => {
		disposed = true;
		cancelAnimationFrame(rafId);
		cleanups.forEach((f) => f());
		lenis?.destroy();
		engine?.dispose();
		engine = null;
	};
}

