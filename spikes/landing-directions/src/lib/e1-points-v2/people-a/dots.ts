// A name written in dots: the type is drawn once off screen and read back on a jittered hexagonal
// grid, so every name is made of the same grain whatever its length. A dot keeps where it sits in
// the type (box coordinates, CSS px, origin at the top left of the name's line box), its size, its
// strength, how far it rises when the name is lit, and which light it takes then: the warm light of
// a window, or the colour of one of the person's research areas (none: a cool neutral light).
import { areasOf, type Person } from '#lib/site/people.js';
import { topics, type TopicId } from '#lib/site/topics.js';

export type RGB = readonly [number, number, number];

export const FAMILY = '"Onest Variable", "Pretendard Variable", system-ui, sans-serif';
/** the weight the dots are read from: a little fuller than the site's display type, so a stroke holds three dots */
export const WEIGHT = 520;

/** the dots at rest: the site's ink */
export const REST: RGB = [235, 230, 220];
/** the warm light every lit name has */
const WARM: RGB = [250, 234, 204];
/** the second light of a name without research areas: cool, like the street lamps of the landing */
const COOL: RGB = [196, 220, 238];

const hsl = (h: number, s: number, l: number): RGB => {
	const a = s * Math.min(l, 1 - l);
	const f = (n: number) => {
		const k = (n + h / 30) % 12;
		return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))));
	};
	return [f(0), f(8), f(4)];
};

/** The colour an area's dots take: its hue, light enough to read on the night ground. */
export const areaLight = (id: TopicId): RGB => hsl(topics.find((t) => t.id === id)!.hue, 0.72, 0.71);

/** The lights of a person's name: [warm, …one per research area] or [warm, cool]. */
export const lightsOf = (p: Person): { colors: RGB[]; areas: TopicId[] } => {
	const areas = areasOf(p);
	return { colors: [WARM, ...(areas.length ? areas.map(areaLight) : [COOL])], areas };
};

export type Dots = {
	n: number;
	/** font size (CSS px) */
	s: number;
	/** advance width and line box height of the name (CSS px) */
	w: number;
	h: number;
	x: Float32Array;
	y: Float32Array;
	r: Float32Array;
	b: Float32Array;
	z: Float32Array;
	ph: Float32Array;
	tw: Uint8Array;
	k: Uint8Array;
};

/** A small seeded random source (mulberry32), so a name always has the same dots. */
export const random = (seed: number) => () => {
	seed = (seed + 0x6d2b79f5) | 0;
	let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
	t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
	return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
export const hash = (text: string) => {
	let h = 2166136261;
	for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
	return h >>> 0;
};

/** The distance between two dots for a font size: finer in small names, never under two pixels. */
export const pitchFor = (s: number) => Math.min(3.6, Math.max(2.2, 1.55 + 0.0115 * s));

/**
 * Whether the pixels read back can be the type: some of the box is covered, and the margin
 * before the first letter is empty. A browser that blanks, fills or scrambles what a canvas
 * gives back (a privacy setting) fails one of the two.
 */
const readable = (alpha: Uint8ClampedArray, cw: number, ch: number, margin: number) => {
	let covered = 0;
	let edge = 0;
	let edgeAll = 0;
	for (let j = 0; j < ch; j++)
		for (let i = 0; i < cw; i++) {
			const on = alpha[(j * cw + i) * 4 + 3] > 127;
			if (on) covered++;
			if (i < margin) {
				edgeAll++;
				if (on) edge++;
			}
		}
	return covered > 0.02 * cw * ch && edge <= 0.02 * edgeAll;
};

/**
 * Reads a name into dots. `lights` is how many lights the name has (warm plus the person's own).
 * The line box is `s` high (line-height 1), as the element that holds the name.
 * Null when the browser does not give the type back: the name then stays in its letters.
 */
export const sample = (text: string, s: number, lights: number, seed: number): Dots | null => {
	const font = `${WEIGHT} ${s}px ${FAMILY}`;
	const probe = document.createElement('canvas').getContext('2d');
	if (!probe) return null;
	probe.font = font;
	const m = probe.measureText(text);
	const w = m.width;
	const fa = m.fontBoundingBoxAscent || 0.97 * s;
	const fd = m.fontBoundingBoxDescent || 0.3 * s;
	const base = (s - (fa + fd)) / 2 + fa;

	// the type, at twice the CSS size, over a little more than the line box
	const Q = 2;
	const x0 = -0.08 * s;
	const y0 = base - 0.86 * s;
	const x1 = w + 0.08 * s;
	const y1 = base + 0.3 * s;
	const cw = Math.ceil((x1 - x0) * Q);
	const ch = Math.ceil((y1 - y0) * Q);
	const c = document.createElement('canvas');
	c.width = cw;
	c.height = ch;
	const g = c.getContext('2d', { willReadFrequently: true });
	if (!g || !cw || !ch) return null;
	g.scale(Q, Q);
	g.font = font;
	g.fillStyle = '#fff';
	g.textBaseline = 'alphabetic';
	g.fillText(text, -x0, base - y0);
	let alpha: Uint8ClampedArray;
	try {
		alpha = g.getImageData(0, 0, cw, ch).data;
	} catch {
		return null;
	} finally {
		c.width = c.height = 0;
	}
	// the type starts 0.08 s in; the first 0.05 s is empty
	if (!readable(alpha, cw, ch, Math.floor(0.05 * s * Q))) return null;
	const at = (x: number, y: number) => {
		const i = Math.round((x - x0) * Q);
		const j = Math.round((y - y0) * Q);
		if (i < 0 || j < 0 || i >= cw || j >= ch) return 0;
		return alpha[(j * cw + i) * 4 + 3] / 255;
	};

	const rand = random(seed);
	const p = pitchFor(s);
	const row = p * 0.866;
	const tap = p * 0.24;

	// where the lights gather: a few patches along the name, each one light
	const patches: [number, number, number][] = [];
	if (lights > 1) {
		const count = Math.max(lights - 1, Math.round(w / (0.5 * s))) + 1;
		const order = Array.from({ length: count }, (_, i) => 1 + (i % (lights - 1)));
		for (let i = order.length - 1; i > 0; i--) {
			const j = Math.floor(rand() * (i + 1));
			[order[i], order[j]] = [order[j], order[i]];
		}
		for (let i = 0; i < count; i++) patches.push([((i + 0.2 + rand() * 0.6) / count) * w, base - (0.15 + rand() * 0.55) * s, order[i]]);
	}

	const xs: number[] = [];
	const ys: number[] = [];
	const rs: number[] = [];
	const bs: number[] = [];
	const ks: number[] = [];
	for (let j = 0; y0 + (j + 0.5) * row < y1; j++) {
		const off = j % 2 ? p / 2 : 0;
		for (let i = 0; x0 + (i + 0.5) * p + off < x1; i++) {
			const x = x0 + (i + 0.5) * p + off + (rand() - 0.5) * 0.3 * p;
			const y = y0 + (j + 0.5) * row + (rand() - 0.5) * 0.28 * p;
			const cov = (at(x, y) * 2 + at(x - tap, y) + at(x + tap, y) + at(x, y - tap) + at(x, y + tap)) / 6;
			const keep = Math.min(1, Math.max(0, (cov - 0.14) / 0.56));
			if (rand() >= keep * keep * (3 - 2 * keep)) continue;
			xs.push(x);
			ys.push(y);
			rs.push(p * 0.36 * (0.88 + rand() * 0.24));
			bs.push((0.78 + rand() * 0.22) * (0.84 + 0.16 * Math.min(1, cov / 0.8)));
			let k = 0;
			if (patches.length && rand() < 0.5) {
				let best = Infinity;
				for (const [px, py, pk] of patches) {
					const d = Math.hypot(x - px, (y - py) * 1.4) + rand() * 0.3 * s;
					if (d < best) {
						best = d;
						k = pk;
					}
				}
			}
			ks.push(k);
		}
	}
	const n = xs.length;
	if (!n) return null;
	const dots: Dots = {
		n,
		s,
		w,
		h: s,
		x: Float32Array.from(xs),
		y: Float32Array.from(ys),
		r: Float32Array.from(rs),
		b: Float32Array.from(bs),
		z: new Float32Array(n),
		ph: new Float32Array(n),
		tw: new Uint8Array(n),
		k: Uint8Array.from(ks)
	};
	for (let i = 0; i < n; i++) {
		dots.z[i] = rand();
		dots.ph[i] = rand() * Math.PI * 2;
		dots.tw[i] = rand() < 0.2 ? 1 : 0;
	}
	return dots;
};

/** How a name is shown at a moment. */
export type Look = {
	/** 0 at rest, 1 lit */
	lit: number;
	/** how far lit dots rise out of the letters: all the way in a list, a little in a page's head,
	    where the name stays lit and must keep its letters clean */
	rise: number;
	/** 1, or 0 when motion is reduced: then the dots keep their places and sizes, only their light changes */
	move: number;
	/** the pointer over the name (box coordinates) and how much it counts (0..1) */
	lensX: number;
	lensY: number;
	lens: number;
	/** the light brought forward (1.., an area of the person) and how far */
	emph: number;
	emphA: number;
	/** how far the name steps back while another one is lit (0..1) */
	dim: number;
	/** clock (s) and how much the dots flicker (0 when motion is reduced) */
	t: number;
	flicker: number;
};

export const still = (lit: number): Look => ({ lit, rise: 1, move: 1, lensX: 0, lensY: 0, lens: 0, emph: 0, emphA: 0, dim: 0, t: 0, flicker: 0 });

/** One dot as drawn: position (box coordinates), radius, colour and alpha. */
export type Drawn = { x: number; y: number; r: number; c: [number, number, number]; a: number };

const mix = (a: RGB, b: RGB, t: number, out: [number, number, number]) => {
	out[0] = a[0] + (b[0] - a[0]) * t;
	out[1] = a[1] + (b[1] - a[1]) * t;
	out[2] = a[2] + (b[2] - a[2]) * t;
	return out;
};

/** Where dot `i` is and how it shines in `look`. The palette is the name's lights. */
export const dotAt = (d: Dots, i: number, look: Look, palette: readonly RGB[], out: Drawn): Drawn => {
	const up = look.lit * d.z[i] * look.move;
	const lift = up * look.rise;
	let x = d.x[i] + (d.x[i] - d.w / 2) * 0.016 * lift;
	let y = d.y[i] - 0.05 * d.s * lift;
	let lens = 0;
	if (look.lens > 0) {
		const dx = x - look.lensX;
		const dy = y - look.lensY;
		const R = 0.42 * d.s;
		lens = look.lens * Math.exp(-(dx * dx + dy * dy) / (2 * R * R));
		// the dots under the pointer lean a little toward it
		x -= dx * 0.05 * lens * look.move;
		y -= dy * 0.05 * lens * look.move;
	}
	let r = d.r[i] * (1 + 0.34 * up + 0.3 * lens * look.move);
	let a = d.b[i] * (0.95 + 0.05 * look.lit + 0.3 * lens) * (1 - 0.42 * look.dim);
	if (look.flicker > 0 && d.tw[i]) a *= 1 - look.flicker * 0.42 * (0.5 + 0.5 * Math.sin(look.t * (0.55 + 0.6 * d.z[i]) + d.ph[i]));
	const k = d.k[i];
	mix(REST, palette[k] ?? palette[0], look.lit, out.c);
	if (look.emphA > 0) {
		if (k === look.emph) {
			r *= 1 + 0.22 * look.emphA;
			a *= 1 + 0.3 * look.emphA;
		} else {
			a *= 1 - 0.5 * look.emphA;
			mix(out.c, REST, 0.6 * look.emphA, out.c);
		}
	}
	out.x = x;
	out.y = y;
	out.r = r;
	out.a = Math.min(1, a);
	return out;
};

const LEVELS = 16;

/**
 * Paints the dots of a name in a 2D canvas whose origin is (ox, oy) in box coordinates. Dots are
 * gathered by colour and strength (a few dozen fills a frame, not one per dot).
 */
export const paint = (g: CanvasRenderingContext2D, d: Dots, look: Look, palette: readonly RGB[], ox: number, oy: number, scratch: Scratch) => {
	const { px, py, pr, bucket, order, counts } = scratch.fit(d.n, palette.length * LEVELS);
	const out: Drawn = { x: 0, y: 0, r: 0, c: [0, 0, 0], a: 0 };
	const colors: string[][] = palette.map(() => []);
	counts.fill(0);
	for (let i = 0; i < d.n; i++) {
		dotAt(d, i, look, palette, out);
		px[i] = out.x - ox;
		py[i] = out.y - oy;
		pr[i] = out.r;
		const q = Math.min(LEVELS - 1, Math.round(out.a * (LEVELS - 1)));
		const k = d.k[i];
		const id = k * LEVELS + q;
		bucket[i] = id;
		counts[id]++;
		if (!colors[k][q]) colors[k][q] = `rgb(${out.c[0] | 0} ${out.c[1] | 0} ${out.c[2] | 0} / ${(q / (LEVELS - 1)).toFixed(3)})`;
	}
	// counting sort by bucket
	let sum = 0;
	for (let id = 0; id < counts.length; id++) {
		const c = counts[id];
		counts[id] = sum;
		sum += c;
	}
	const starts = counts.slice();
	for (let i = 0; i < d.n; i++) order[counts[bucket[i]]++] = i;
	for (let id = 0; id < starts.length; id++) {
		const from = starts[id];
		const to = id + 1 < starts.length ? starts[id + 1] : d.n;
		if (to <= from || id % LEVELS === 0) continue;
		const k = Math.floor(id / LEVELS);
		const q = id % LEVELS;
		g.fillStyle = colors[k][q];
		g.beginPath();
		for (let o = from; o < to; o++) {
			const i = order[o];
			g.moveTo(px[i] + pr[i], py[i]);
			g.arc(px[i], py[i], pr[i], 0, Math.PI * 2);
		}
		g.fill();
	}
};

/** Arrays a painter reuses from frame to frame. */
export class Scratch {
	px = new Float32Array(0);
	py = new Float32Array(0);
	pr = new Float32Array(0);
	bucket = new Uint16Array(0);
	order = new Uint32Array(0);
	counts = new Uint32Array(0);
	fit(n: number, buckets: number) {
		if (this.px.length < n) {
			this.px = new Float32Array(n);
			this.py = new Float32Array(n);
			this.pr = new Float32Array(n);
			this.bucket = new Uint16Array(n);
			this.order = new Uint32Array(n);
		}
		if (this.counts.length !== buckets) this.counts = new Uint32Array(buckets);
		return this;
	}
}

// ---- one clock for every name on the page ----
type Tick = (t: number, dt: number) => void;
const ticks = new Set<Tick>();
let frame = 0;
let last = 0;
/** inside a frame: a name that starts ticking now is picked up by the request at the frame's end */
let inFrame = false;
const loop = (now: number) => {
	frame = 0;
	inFrame = true;
	const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
	last = now;
	try {
		for (const fn of [...ticks]) fn(now / 1000, dt);
	} finally {
		inFrame = false;
	}
	if (ticks.size) frame = requestAnimationFrame(loop);
	else last = 0;
};
/** Calls `fn` every frame until the returned function is called. */
export const onTick = (fn: Tick) => {
	ticks.add(fn);
	if (!frame && !inFrame) frame = requestAnimationFrame(loop);
	return () => {
		ticks.delete(fn);
		if (!ticks.size && frame) {
			cancelAnimationFrame(frame);
			frame = 0;
			last = 0;
		}
	};
};
export const clock = () => performance.now() / 1000;

export const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
