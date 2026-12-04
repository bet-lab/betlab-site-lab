// Scroll choreography for W1: given the stage size and the scroll position `s` (in stage heights),
// where every photograph, the loom, the fabric and each thread sits. Pure functions, no DOM.

import { photos, BANDS, FACADE_BANDS, type PhotoId } from './content.js';

export type Rect = { x: number; y: number; w: number; h: number };

/** Timeline in stage heights. */
export const T = {
	shrink: [0.02, 0.46] as const,
	loomIn: [0.1, 0.5] as const,
	threadsA: { start: 0.24, step: 0.055, travel: 0.3 },
	weaveA: [0.92, 2.05] as const,
	salon: [2.05, 2.5] as const,
	threadsB: { start: 2.26, step: 0.06, travel: 0.3 },
	weaveB: [2.6, 3.24] as const,
	expand: [3.24, 3.72] as const,
	doors: [3.6, 4.02] as const,
	/** Length of the pinned track after the first screen. */
	pin: 4.3
};

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const seg = (s: number, [a, b]: readonly [number, number]) => clamp((s - a) / (b - a));
export const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerpRect = (a: Rect, b: Rect, t: number): Rect => ({
	x: lerp(a.x, b.x, t),
	y: lerp(a.y, b.y, t),
	w: lerp(a.w, b.w, t),
	h: lerp(a.h, b.h, t)
});

export type Geometry = {
	portrait: boolean;
	vw: number;
	vh: number;
	/** Outer margin and the line under the loom where scene lines sit. */
	margin: number;
	lineY: number;
	frameW: number;
	/** Loom frame in its resting place and the fabric inside it. */
	loom: Rect;
	fabric: Rect;
	pitch: number;
	cols: number;
	rows: number;
	ppb: number;
	/** Fabric scaled to cover the stage (end of the expansion). */
	cover: Rect;
	/** Opening photograph as a framed print, and the four prints of the salon hang. */
	print: Rect;
	printPos: [number, number];
	salon: Record<PhotoId, Rect>;
};

export function geometry(vw: number, vh: number): Geometry {
	// The phone layout stacks the print over the loom, which needs height. A phone held sideways
	// (wide but under 560px tall) therefore takes the side-by-side layout, in its short form below.
	// Keep in step with the media queries in Stage.svelte and the route's styles.
	const portrait = (vw < 900 && vh >= 560) || vw / vh < 1.02;
	if (!portrait) {
		const margin = clamp(vw * 0.055, 40, 104);
		// A short landscape screen (a phone on its side) gets tighter furniture, so the loom and the
		// caption under it still fit: with the regular minimum of 320 the caption fell below the fold.
		const short = vh < 560;
		const top = short ? 64 : 72 + clamp(vh * 0.06, 24, 64);
		const bottom = short ? 64 : clamp(vh * 0.15, 96, 150);
		const h = Math.max(short ? 200 : 320, vh - top - bottom);
		const w = Math.min(Math.round(h * 0.8), vw * 0.38);
		const loom = { x: vw - margin - w, y: top, w, h };
		const inset = 22;
		const ppb = 8;
		const rows = BANDS * ppb;
		const pitch = (h - inset * 2) / rows;
		const cols = Math.floor((w - inset * 2) / pitch);
		const fw = cols * pitch;
		const fabric = { x: loom.x + (w - fw) / 2, y: loom.y + inset, w: fw, h: rows * pitch };
		const ph = h - 24;
		const pw = Math.min(ph * 0.82, loom.x - margin - 230);
		const print = { x: margin, y: top + 12, w: pw, h: ph };
		// Salon hang in the zone left of the threads.
		const zw = Math.min(loom.x - 220 - margin, pw * 1.12);
		const gap = 22;
		const fw1 = zw * 0.47;
		const salon: Record<PhotoId, Rect> = {
			facade: { x: margin, y: top, w: fw1, h: fw1 * 1.24 },
			interior: { x: margin + fw1 + gap, y: top + h * 0.05, w: zw - fw1 - gap, h: (zw - fw1 - gap) * 0.75 },
			street: { x: margin + zw * 0.08, y: top + fw1 * 1.24 + gap, w: fw1 * 0.82, h: fw1 * 0.82 * 1.25 },
			plant: { x: margin + fw1 + gap - zw * 0.04, y: top + h * 0.05 + (zw - fw1 - gap) * 0.75 + gap, w: zw - fw1 - gap + zw * 0.04, h: (zw - fw1 - gap + zw * 0.04) / 1.5 }
		};
		return {
			portrait,
			vw,
			vh,
			margin,
			lineY: top + h + clamp(vh * 0.05, 28, 48),
			frameW: 7,
			loom,
			fabric,
			pitch,
			cols,
			rows,
			ppb,
			cover: coverRect(fabric, vw, vh),
			print,
			printPos: [0.4, 0.5],
			salon
		};
	}
	// Phone and narrow screens: print on top, loom below with a left margin the threads come down.
	const margin = 20;
	const top = 76;
	const pw = Math.min(vw * 0.6, 320);
	const ph = Math.min(pw * 1.26, vh * 0.36);
	const print = { x: margin, y: top, w: pw, h: ph };
	const loomX = margin + Math.min(48, vw * 0.12);
	const loomY = top + ph + clamp(vh * 0.045, 26, 48);
	const lineSpace = 64;
	const loom = { x: loomX, y: loomY, w: vw - loomX - margin, h: Math.max(220, vh - loomY - lineSpace - 24) };
	const inset = 13;
	const ppb = 6;
	const rows = BANDS * ppb;
	const pitch = (loom.h - inset * 2) / rows;
	const cols = Math.floor((loom.w - inset * 2) / pitch);
	const fw = cols * pitch;
	const fabric = { x: loom.x + (loom.w - fw) / 2, y: loom.y + inset, w: fw, h: rows * pitch };
	const cw = (vw - margin * 2 - 10) / 2;
	const chh = (ph - 10) / 2;
	const salon: Record<PhotoId, Rect> = {
		facade: { x: margin, y: top, w: cw, h: chh },
		interior: { x: margin + cw + 10, y: top, w: cw, h: chh },
		street: { x: margin, y: top + chh + 10, w: cw, h: chh },
		plant: { x: margin + cw + 10, y: top + chh + 10, w: cw, h: chh }
	};
	return {
		portrait,
		vw,
		vh,
		margin,
		lineY: loom.y + loom.h + 22,
		frameW: 5,
		loom,
		fabric,
		pitch,
		cols,
		rows,
		ppb,
		cover: coverRect(fabric, vw, vh),
		print,
		printPos: [0.5, 0.42],
		salon
	};
}

function coverRect(f: Rect, vw: number, vh: number): Rect {
	const k = Math.max(vw / f.w, vh / f.h) * 1.02;
	const w = f.w * k;
	const h = f.h * k;
	return { x: (vw - w) / 2, y: (vh - h) * 0.4, w, h };
}

export type PhotoState = {
	id: PhotoId;
	rect: Rect;
	frame: number;
	pos: [number, number];
	opacity: number;
	tall: boolean;
};

export type State = {
	g: Geometry;
	photos: PhotoState[];
	loom: Rect;
	loomOpacity: number;
	fabric: Rect;
	/** Picks woven in the facade bands and in the other bands (each with its own front). */
	wovenA: number;
	wovenB: number;
	lag: number;
	/** Per band: how much of its thread has travelled (0..1). */
	threadQ: number[];
	threadAlpha: number;
	tone: 'photo' | 'wall' | 'paper';
	hero: number;
	lines: number[];
	caption: number;
	doors: [number, number];
};

const bandLaunch = (b: number) =>
	b < FACADE_BANDS
		? T.threadsA.start + b * T.threadsA.step
		: T.threadsB.start + (b - FACADE_BANDS) * T.threadsB.step;
const bandTravel = (b: number) => (b < FACADE_BANDS ? T.threadsA.travel : T.threadsB.travel);

/** Fade window: rises over `f` after `a`, falls over `f` before `b`. */
const win = (s: number, a: number, b: number, f = 0.08) =>
	Math.min(clamp((s - a) / f), clamp((b - s) / f));

export function state(g: Geometry, s: number): State {
	const { vw, vh } = g;
	const tShrink = ease(seg(s, T.shrink));
	const tSalon = ease(seg(s, T.salon));
	const tExp = ease(seg(s, T.expand));
	const out = -tExp * vw * 0.75;

	const full: Rect = { x: 0, y: 0, w: vw, h: vh };
	const ps: PhotoState[] = [];
	for (const p of photos) {
		if (p.id === 'facade') {
			let rect = lerpRect(full, g.print, tShrink);
			let pos: [number, number] = [
				lerp(0.5, g.printPos[0], tShrink),
				lerp(g.portrait ? 0.5 : 0.5, g.printPos[1], tShrink)
			];
			if (tSalon > 0) {
				rect = lerpRect(rect, g.salon.facade, tSalon);
				pos = [lerp(pos[0], 0.42, tSalon), lerp(pos[1], 0.5, tSalon)];
			}
			rect = { ...rect, x: rect.x + out };
			ps.push({
				id: p.id,
				rect,
				frame: g.frameW * tShrink,
				pos,
				opacity: 1 - clamp((tExp - 0.35) / 0.4),
				tall: g.portrait
			});
		} else {
			const order = ['interior', 'plant', 'street'].indexOf(p.id);
			const t = easeOut(seg(s, [T.salon[0] + 0.12 + order * 0.07, T.salon[1] + order * 0.07]));
			const r = g.salon[p.id];
			ps.push({
				id: p.id,
				rect: { x: r.x + out, y: r.y + (1 - t) * 36, w: r.w, h: r.h },
				frame: g.frameW,
				pos: [0.5, 0.5],
				opacity: t * (1 - clamp((tExp - 0.35) / 0.4)),
				tall: false
			});
		}
	}

	// Loom slides in from the right, then grows until the fabric covers the stage.
	const tLoom = ease(seg(s, T.loomIn));
	let fabric: Rect = { ...g.fabric, x: g.fabric.x + (1 - tLoom) * (vw - g.loom.x + 40) };
	if (tExp > 0) {
		// Drift slowly downwards over the cloth while the doors come up (keeps the last screen alive).
		const drift = clamp((s - T.expand[1]) / (T.pin - T.expand[1]));
		const c = g.cover;
		const target = { ...c, y: c.y - drift * (c.h - vh) * 0.5 };
		// A push-in that starts softly and covers the wall early, then settles.
		fabric = lerpRect(fabric, target, easeOut(Math.pow(seg(s, T.expand), 1.3)));
	}
	const k = fabric.w / g.fabric.w;
	const loom: Rect = {
		x: fabric.x - (g.fabric.x - g.loom.x) * k,
		y: fabric.y - (g.fabric.y - g.loom.y) * k,
		w: g.loom.w * k,
		h: g.loom.h * k
	};

	// Weaving: slow at first so the first band reads pick by pick, then quicker.
	const rowsA = FACADE_BANDS * g.ppb;
	const rowsB = (BANDS - FACADE_BANDS) * g.ppb;
	const lag = 2.5;
	const wovenA = Math.pow(seg(s, T.weaveA), 1.5) * (rowsA + lag);
	const wovenB = Math.pow(seg(s, T.weaveB), 1.25) * (rowsB + lag);

	const threadQ: number[] = [];
	for (let b = 0; b < BANDS; b++) {
		threadQ.push(easeOut(clamp((s - bandLaunch(b)) / bandTravel(b))));
	}

	const lines = [win(s, 0.34, 0.98), win(s, 0.98, 2.06), win(s, 2.1, 3.3)];
	// Paper bar as soon as the cloth reaches under the menu.
	const tone = s < 0.16 ? 'photo' : tExp > 0 && fabric.y < 80 ? 'paper' : 'wall';

	return {
		g,
		photos: ps,
		loom,
		loomOpacity: tLoom,
		fabric,
		wovenA,
		wovenB,
		lag,
		threadQ,
		threadAlpha: 1 - clamp(tExp / 0.55),
		tone,
		hero: 1 - clamp((s - 0.02) / 0.2),
		lines,
		caption: tLoom * (1 - clamp(tExp / 0.3)),
		doors: [easeOut(seg(s, [T.doors[0], T.doors[1] - 0.06])), easeOut(seg(s, [T.doors[0] + 0.06, T.doors[1]]))]
	};
}

/** Where a photograph's file is drawn inside its (cover-cropped) rect. */
export function coverDraw(rect: Rect, fw: number, fh: number, pos: [number, number]) {
	const k = Math.max(rect.w / fw, rect.h / fh);
	const dw = fw * k;
	const dh = fh * k;
	return { x: rect.x + (rect.w - dw) * pos[0], y: rect.y + (rect.h - dh) * pos[1], w: dw, h: dh };
}
