// What each scene looks like apart from what it solves: where its field sits on the screen, the two
// or three colours it is drawn in, how the material is cut, and how it arrives.

import type { Layout, Region, Stage } from './types.js';
import { rise, smooth, squeeze } from './types.js';

export type Kind = 'sources' | 'molecules' | 'heat' | 'inference' | 'learning' | 'control' | 'rest' | 'open';

type Rgb = [number, number, number];

export type Look = {
	/** Body colours from faint to full, above zero and below it. */
	pos: [Rgb, Rgb, Rgb];
	neg: [Rgb, Rgb, Rgb];
	/** The light the grooves catch, above zero and below it. */
	litPos: Rgb;
	litNeg: Rgb;
	/** Grooves per unit of value, how deep they are cut, how glossy the body is, how far it glows. */
	grooves: number;
	cut: number;
	gloss: number;
	glow: number;
	/** Colours of the marks drawn over the field. */
	markPos: string;
	markNeg: string;
};

const hex = (c: string): Rgb => {
	const n = parseInt(c.slice(1), 16);
	return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};
const trio = (a: string, b: string, c: string): [Rgb, Rgb, Rgb] => [hex(a), hex(b), hex(c)];

// Ember and ice: the page's own pair, seen at the start and at the end.
const EMBER: Look = {
	pos: trio('#3a0f1c', '#b3301a', '#f29a3a'),
	neg: trio('#0d1a3d', '#17489f', '#58a8f2'),
	litPos: hex('#ffe0b0'),
	litNeg: hex('#cfe9ff'),
	grooves: 20,
	cut: 1,
	gloss: 0.9,
	glow: 1,
	markPos: '#ffe9c4',
	markNeg: '#d3ecff'
};

export const LOOKS: Record<Kind, Look> = {
	sources: EMBER,
	// Amethyst and glacier: cold, mineral.
	molecules: {
		pos: trio('#22103f', '#6a35c9', '#b99cff'),
		neg: trio('#06222b', '#0b7f93', '#6fe3e6'),
		litPos: hex('#ece2ff'),
		litNeg: hex('#d9fbff'),
		grooves: 9,
		cut: 0.8,
		gloss: 1.3,
		glow: 1.1,
		markPos: '#efe6ff',
		markNeg: '#dcfcff'
	},
	// Coal to gold; what has cooled is a dim slate.
	heat: {
		pos: trio('#3d0a0e', '#d1341a', '#ffc24a'),
		neg: trio('#0c1424', '#1c3050', '#3d5f86'),
		litPos: hex('#fff0c2'),
		litNeg: hex('#9fb8d6'),
		grooves: 13,
		cut: 0.75,
		gloss: 0.55,
		glow: 1.5,
		markPos: '#fff3cf',
		markNeg: '#ffd9a0'
	},
	// Moonlight on deep blue.
	inference: {
		pos: trio('#161f40', '#5673bd', '#c3d2f2'),
		neg: trio('#0a1230', '#1f3fa3', '#5d82ee'),
		litPos: hex('#f4f7ff'),
		litNeg: hex('#cfdcff'),
		grooves: 20,
		cut: 1,
		gloss: 0.7,
		glow: 0.9,
		markPos: '#ffffff',
		markNeg: '#ffffff'
	},
	// Rose and brass.
	learning: {
		pos: trio('#3b0d2a', '#c62a6c', '#ff93b0'),
		neg: trio('#2a1a08', '#96671a', '#f0c867'),
		litPos: hex('#ffe1ea'),
		litNeg: hex('#fff0c9'),
		grooves: 16,
		cut: 0.95,
		gloss: 1,
		glow: 1,
		markPos: '#ffe1ea',
		markNeg: '#fff0c9'
	},
	// Sea glass over deep water.
	control: {
		pos: trio('#06302f', '#0f9a8a', '#8df0d4'),
		neg: trio('#0a1638', '#1c3fa6', '#5f8df2'),
		litPos: hex('#e3fff6'),
		litNeg: hex('#d6e4ff'),
		grooves: 8,
		cut: 0.85,
		gloss: 1.25,
		glow: 0.9,
		markPos: '#eafff8',
		markNeg: '#dfe9ff'
	},
	rest: {
		pos: trio('#06302f', '#0f9a8a', '#8df0d4'),
		neg: trio('#0a1638', '#1c3fa6', '#5f8df2'),
		litPos: hex('#e3fff6'),
		litNeg: hex('#d6e4ff'),
		grooves: 8,
		cut: 0.85,
		gloss: 1.25,
		glow: 0.9,
		markPos: '#eafff8',
		markNeg: '#dfe9ff'
	},
	open: EMBER
};

/** Where a scene's field sits. Fractions of the screen, turned into px. */
export function stageFor(kind: Kind, L: Layout): Stage {
	const { W, H, portrait } = L;
	const f = (cx: number, cy: number, rx: number, ry: number, t0: number, t1: number, dim = 0, gain = 1): Stage => ({
		cx: cx * W,
		cy: cy * H,
		rx: rx * W,
		ry: ry * H,
		t0: t0 * (portrait ? H : W),
		t1: t1 * (portrait ? H : W),
		dim,
		gain
	});
	if (portrait) {
		// Heights follow the text: the picture has the part of the screen under it.
		const g = (cx: number, cy: number, rx: number, ry: number, t0: number, t1: number, dim = 0, gain = 1): Stage => ({
			cx: cx * W,
			cy: rise(L, cy),
			rx: rx * W,
			ry: ry * H * (ry < 1 ? squeeze(L) : 1),
			t0: rise(L, t0),
			t1: rise(L, t1),
			dim,
			gain
		});
		switch (kind) {
			case 'sources':
				return g(0.5, 0.72, 0.95, 0.42, 0.3, 0.44);
			case 'molecules':
				return g(0.5, 0.68, 1.3, 0.5, 0.3, 0.42);
			case 'heat':
				return g(0.5, 0.7, 3, 3, 0.26, 0.42);
			case 'inference':
				return g(0.5, 0.68, 1.15, 0.54, 0.26, 0.4);
			case 'learning':
				return g(0.5, 0.715, 3, 3, 0.27, 0.36);
			case 'control':
				return g(0.5, 0.66, 3, 3, 0.26, 0.4);
			case 'rest':
				// Behind a full column of text: kept low everywhere.
				return f(0.5, 0.7, 3, 3, 0, 0.02, 0, 0.22);
			case 'open':
				return f(0.5, 0.64, 1.4, 0.3, 0.44, 0.54);
		}
	}
	switch (kind) {
		case 'sources':
			return f(0.72, 0.55, 0.43, 0.7, 0.3, 0.5);
		case 'molecules':
			return f(0.74, 0.5, 0.64, 1.15, 0.27, 0.47);
		case 'heat':
			return f(0.5, 0.5, 3, 3, 0.2, 0.5, 0.05);
		case 'inference':
			return f(0.72, 0.5, 0.54, 0.88, 0.24, 0.46);
		case 'learning':
			return f(0.725, 0.615, 3, 3, 0.26, 0.42);
		case 'control':
			return f(0.5, 0.5, 3, 3, 0.2, 0.52, 0.06);
		case 'rest':
			return f(0.5, 0.5, 3, 3, 0.52, 0.84, 0, 0.9);
		case 'open':
			return f(0.5, 0.5, 3, 3, 0.36, 0.62);
	}
}

/** The part of a stage a problem builds in, in cells. */
export function regionFor(kind: Kind, L: Layout): Region {
	const { W, H, h, portrait } = L;
	const s = stageFor(kind, L);
	// Full-bleed stages still need a centre and a size to build around.
	let x0: number, x1: number, y0: number, y1: number;
	if (portrait) {
		x0 = 0;
		x1 = W;
		y0 = Math.max(s.t1 * 0.92, s.cy - s.ry);
		y1 = Math.min(H, s.cy + s.ry);
	} else {
		x0 = Math.max(s.t1 * 0.94, s.cx - s.rx);
		x1 = Math.min(W, s.cx + s.rx);
		y0 = Math.max(0, s.cy - s.ry);
		y1 = Math.min(H, s.cy + s.ry);
	}
	const cx = s.rx > W ? 0.5 * (x0 + x1) : s.cx;
	const cy = s.ry > H ? 0.5 * (y0 + y1) : s.cy;
	const R = 0.5 * Math.min(x1 - x0, y1 - y0);
	return { cx: cx / h, cy: cy / h, R: R / h, x0: x0 / h, x1: x1 / h, y0: y0 / h, y1: y1 / h };
}

/** How much of the field a stage lets through at a point (px). The shader does the same. */
export function maskAt(s: Stage, portrait: boolean, x: number, y: number): number {
	const side = s.dim + (1 - s.dim) * smooth(s.t0, s.t1, portrait ? y : x);
	const qx = (x - s.cx) / s.rx;
	const qy = (y - s.cy) / s.ry;
	return side * (1 - smooth(0.5, 1, qx * qx + qy * qy)) * s.gain;
}

/**
 * How a scene arrives: a front that crosses the screen. `order` says when it reaches a point
 * (0 first, 1 last); the incoming scene replaces the outgoing one behind it.
 */
export type Front =
	| { mode: 'blend' }
	| { mode: 'line'; dx: number; dy: number; soft: number }
	| { mode: 'round'; cx: number; cy: number; soft: number };

export function frontFor(kind: Kind, L: Layout): Front {
	const { W, H, portrait } = L;
	const s = stageFor(kind, L);
	const centre = (soft: number): Front => ({
		mode: 'round',
		cx: Math.min(W, Math.max(0, s.cx)),
		cy: Math.min(H, Math.max(0, s.cy)),
		soft
	});
	switch (kind) {
		case 'molecules':
			return centre(0.3);
		case 'heat':
			// Rises from the floor.
			return { mode: 'line', dx: 0, dy: -1, soft: 0.34 };
		case 'inference':
			// Rolls in like weather.
			return portrait ? { mode: 'line', dx: 0, dy: -1, soft: 0.6 } : { mode: 'line', dx: -1, dy: 0.25, soft: 0.6 };
		case 'learning':
			return centre(0.28);
		case 'control':
			return { mode: 'line', dx: 0.8, dy: 0.6, soft: 0.3 };
		case 'open':
			return portrait ? { mode: 'line', dx: 0, dy: -1, soft: 0.5 } : centre(0.5);
		default:
			return { mode: 'blend' };
	}
}

/** When the front reaches a point (px): 0 first, 1 last. */
export function orderAt(front: Front, L: Layout, x: number, y: number): number {
	if (front.mode === 'blend') return 0;
	if (front.mode === 'line') {
		const n = Math.hypot(front.dx, front.dy);
		const ux = front.dx / n;
		const uy = front.dy / n;
		const span = Math.abs(ux) * L.W + Math.abs(uy) * L.H;
		return ((x - 0.5 * L.W) * ux + (y - 0.5 * L.H) * uy) / span + 0.5;
	}
	const far = Math.hypot(Math.max(front.cx, L.W - front.cx), Math.max(front.cy, L.H - front.cy));
	return Math.hypot(x - front.cx, y - front.cy) / far;
}

/** How far the incoming scene has taken over at a point whose order is `o`, when the transition is at `w`. */
export function taken(front: Front, w: number, o: number): number {
	if (front.mode === 'blend') return w * w * (3 - 2 * w);
	const t = (w * (1 + front.soft) - o) / front.soft;
	const c = t < 0 ? 0 : t > 1 ? 1 : t;
	return c * c * (3 - 2 * c);
}
