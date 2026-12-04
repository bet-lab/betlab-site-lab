// Draws the one object of M1 on a 2D canvas: five still renders and, between each pair, a
// transition clip unpacked into 61 frames. A scroll-driven playhead picks what to show.
//
// Why a canvas and frame files: binding `<video>.currentTime` to scroll stutters in Safari.
// Files are fetched as blobs (coarse steps first, nearest transition first) and only a small
// window around what is on screen is kept decoded as ImageBitmaps, so memory stays bounded. Until
// a transition's frames arrive, the two stills around it cross-fade instead.
//
// A material at rest is not frozen, and it is never soft either. Each clip idles for about a
// second at both ends; scroll skips those parts (RANGE) and the clock plays them instead, back and
// forth (BREATH). They are not drawn as pictures: a clip frame is 1912 px wide and would blur the
// 2560-px still under it. Each one is stored as what it changes — light added and light taken
// away, against the clip's own resting frame — and that is added to and multiplied into the
// still. The still's detail is all there at every moment; only its light moves.

import { media } from './scenes.js';
import { PLATE, landscape, portrait } from './layout.js';

export type Variant = 'd' | 'm';
export const FRAMES = 61;
export const SEGMENTS = 4;
const TOTAL = FRAMES * SEGMENTS;

/** The plate element is this much larger than the pin on a phone (2.5% on every side), so the
 *  drift and the settle never show an edge. Stage.svelte sets the same box. */
const OVER = 1.05;

/** First and last frame used from each clip. The generated clips idle for up to a second at both
 *  ends; playing those parts would leave ~0.3 screens of scroll where nothing visibly changes. */
const RANGE: [number, number][] = [
	[12, 46],
	[16, 48],
	[9, 49],
	[12, 50]
];

/** What a material does while it rests: a span of global frame numbers (clip × 61 + frame) that
 *  the clock wanders lo → hi → lo once per `period` seconds, at strength `amp`. `gain` is how
 *  much the stored "light added" half was amplified (see MEDIA.md); every frame lo…hi + 1 has an
 *  overlay file.
 *  The strands of light flow one way in both clips, so there-and-back would run them backwards
 *  half the time. With `loop` (frames) the span is only ever played forwards, once per `period`:
 *  over its last `loop` frames the first `loop` frames fade in, and it starts again from there.
 *  `dim` (default 1) scales how much light is taken away: dimming a strand of the still lowers
 *  its contrast, so the strands keep most of theirs and the moving light is mostly added. */
const BREATH: {
	lo: number;
	hi: number;
	amp: number;
	period: number;
	gain: number;
	loop?: number;
	dim?: number;
}[] = [
	{ lo: 0, hi: 17, amp: 0.75, period: 8, gain: 2 },
	{ lo: 47, hi: 61 + 15, amp: 1, period: 9, gain: 2 },
	{ lo: 61 + 49, hi: 122 + 13, amp: 0.9, period: 9, gain: 2 },
	{ lo: 122 + 50, hi: 183 + 12, amp: 1, period: 4, gain: 3, loop: 8, dim: 0.3 },
	{ lo: 183 + 50, hi: 242, amp: 0.85, period: 7, gain: 1 }
];
/** The clips came back a shade darker than the stills they were made from (about 1%). This is
 *  what each clip lacks at its first and its last frame, in 8-bit levels of red, green and blue,
 *  measured over the object; it is added back to the clip frames, sliding from one to the other,
 *  so the dissolve between a clip and a resting still no longer shifts the light. */
const LIFT: [number[], number[]][] = [
	[
		[2.7, 2.0, 2.5],
		[0.4, 0.9, 2.1]
	],
	[
		[2.6, 2.2, 2.9],
		[0.8, 2.1, 2.8]
	],
	[
		[2.7, 2.4, 2.9],
		[1.2, 1.2, 1.7]
	],
	[
		[2.8, 2.4, 3.2],
		[2.3, 2.3, 2.2]
	]
];
/** Seconds after load before the first material starts to breathe (the entry settles first). */
const BREATH_DELAY = 2.6;
/** Rows between the two halves of an overlay file. */
const GUTTER = 4;
/** Seconds over which the breath comes in once its overlays are decoded. */
const GATE = 0.5;

const AHEAD = 8;
const BEHIND = 4;
const KEEP = 16;
/** Overlays are held in a tighter window: each is two plate-sized halves. */
const KEEP_OVER = 5;
const FETCHES = 6;
/** Share of a clip, at each end, over which the resting material dissolves into the clip. */
const EDGE = 0.1;
/** Outer share of the picture that is stretched over whatever the picture does not reach. */
const STRIP = 0.06;

const smooth = (a: number, b: number, v: number) => {
	const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
	return t * t * (3 - 2 * t);
};

type Frame = ImageBitmap | HTMLImageElement;
/** Two neighbouring breath overlays (`id` and `id + 1`), blended by `mix`, at weight `w`. */
type Layer = { id: number; a: Frame; b: Frame; mix: number; w: number };
/** A run of the picture (0…1 of its width or height) and the canvas pixels it is drawn over. */
type Slice = { s0: number; s1: number; d0: number; d1: number };

/** Split one axis: the picture spans `at … at + size` on a canvas `full` px long. Where it falls
 *  short, its outer strip is stretched to the edge. */
function slices(at: number, size: number, full: number): Slice[] {
	const short0 = at > 0.5;
	const short1 = at + size < full - 0.5;
	if (!short0 && !short1) return [{ s0: 0, s1: 1, d0: at, d1: at + size }];
	const a = short0 ? Math.round(at + size * STRIP) : at;
	const b = short1 ? Math.round(at + size * (1 - STRIP)) : at + size;
	const out: Slice[] = [];
	if (short0) out.push({ s0: 0, s1: STRIP, d0: 0, d1: a });
	out.push({ s0: short0 ? STRIP : 0, s1: short1 ? 1 - STRIP : 1, d0: a, d1: b });
	if (short1) out.push({ s0: 1 - STRIP, s1: 1, d0: b, d1: full });
	return out;
}

export class Player {
	readonly variant: Variant;
	private canvas: HTMLCanvasElement;
	private ctx: CanvasRenderingContext2D | null;
	/** Scratch canvas where two neighbouring overlays are blended before they touch the picture. */
	private mix: HTMLCanvasElement | null = null;
	private mctx: CanvasRenderingContext2D | null = null;
	/** False where the canvas cannot add and multiply: the material then rests on its still. */
	private blend = false;
	private stills: (HTMLImageElement | null)[] = Array.from({ length: SEGMENTS + 1 }, () => null);
	/** Ids 0…243 are clip frames, 244…487 the breath overlay of the same frame. */
	private blobs: (Blob | null)[] = Array.from({ length: TOTAL * 2 }, () => null);
	private fetching = new Set<number>();
	private failed = new Set<number>();
	private bitmaps = new Map<number, Frame>();
	private decoding = new Set<number>();
	private abort = new AbortController();
	private dead = false;
	private dirty = true;
	private lastP = 0;
	private lastTime = 0;
	private lastKey = '';
	private centres: number[] = [0];
	private dir = 1;
	private gate = 0;
	private held: { scene: number; layers: Layer[] } | null = null;
	private cols: Slice[] = [];
	private rows: Slice[] = [];
	private started = false;

	constructor(canvas: HTMLCanvasElement, variant: Variant) {
		this.canvas = canvas;
		this.variant = variant;
		this.ctx = canvas.getContext('2d');
		if (this.ctx) {
			const { ctx } = this;
			ctx.globalCompositeOperation = 'multiply';
			const multiply = ctx.globalCompositeOperation === 'multiply';
			ctx.globalCompositeOperation = 'lighter';
			this.blend = multiply && ctx.globalCompositeOperation === 'lighter';
			ctx.globalCompositeOperation = 'source-over';
		}
		if (this.blend) {
			this.mix = document.createElement('canvas');
			this.mctx = this.mix.getContext('2d');
			if (!this.mctx) this.blend = false;
		}
		this.resize();
		this.loadStill(0, () => {
			// Everything else waits for the first still, so the first screen is never held up.
			for (let i = 1; i <= SEGMENTS; i++) this.loadStill(i);
			this.started = true;
			this.pump();
		});
	}

	/** True once the canvas has painted at least one full image. */
	painted = false;

	resize(): void {
		const { canvas } = this;
		const cw = canvas.clientWidth;
		const ch = canvas.clientHeight;
		if (!cw || !ch) return;
		const dpr = Math.min(window.devicePixelRatio || 1, 2);
		const W = Math.round(cw * dpr);
		const H = Math.round(ch * dpr);
		const changed = canvas.width !== W || canvas.height !== H;
		if (changed) {
			canvas.width = W;
			canvas.height = H;
		}
		let box;
		if (this.variant === 'm') {
			const pw = cw / OVER;
			const ph = ch / OVER;
			box = portrait(pw, ph);
			box.x += (cw - pw) / 2;
			box.y += (ch - ph) / 2;
		} else {
			box = landscape(cw, ch);
		}
		this.cols = slices(box.x * dpr, box.w * dpr, W);
		this.rows = slices(box.y * dpr, box.h * dpr, H);
		if (this.ctx) {
			this.ctx.imageSmoothingEnabled = true;
			this.ctx.imageSmoothingQuality = 'high';
		}
		this.dirty = true;
		// Resizing a canvas clears it: repaint in the same task so the first still never shows through.
		if (changed) this.draw(this.lastP, this.lastTime);
	}

	/** Paint the object at playhead `p` (0…4) and clock `time` (seconds). Cheap to call every
	 *  frame: it returns early when nothing that is drawn has changed. */
	draw(p: number, time: number): void {
		const { ctx } = this;
		if (!ctx || this.dead || !this.cols.length) return;
		const seg = Math.min(SEGMENTS - 1, Math.max(0, Math.floor(p)));
		const t = Math.min(1, Math.max(0, p - seg));
		const [first, lastFrame] = RANGE[seg];
		const f = first + t * (lastFrame - first);
		const i0 = Math.floor(f);
		const g0 = seg * FRAMES + i0;
		if (p !== this.lastP) this.dir = p > this.lastP ? 1 : -1;
		const dt = Math.min(0.1, Math.max(0, time - this.lastTime));
		this.lastP = p;
		this.lastTime = time;

		// The material at rest (nearest still + its breath) and how much of it shows.
		const scene = t < 0.5 ? seg : seg + 1;
		const rest = t < 0.5 ? 1 - smooth(0, EDGE, t) : smooth(1 - EDGE, 1, t);
		const moving = t > 0 && t < 1 && rest < 0.996;
		const breath = BREATH[scene];
		/** Positions on the breath span that are on screen now, and the weight of each. */
		const want: { g: number; w: number }[] = [];
		if (rest > 0.004 && this.blend) {
			const phase = Math.max(0, time - BREATH_DELAY) / breath.period;
			if (breath.loop) {
				const x = breath.loop;
				const g = breath.lo + x + (phase % 1) * (breath.hi - breath.lo - x);
				const w = smooth(breath.hi - x, breath.hi, g);
				want.push({ g, w: 1 - w });
				if (w > 0) want.push({ g: g - (breath.hi - breath.lo - x), w });
			} else {
				const g = breath.lo + (0.5 - 0.5 * Math.cos(2 * Math.PI * phase)) * (breath.hi - breath.lo);
				want.push({ g, w: 1 });
			}
		}

		this.centres = [];
		if (moving) this.centres.push(g0);
		for (const q of want) this.centres.push(TOTAL + Math.min(breath.hi, Math.floor(q.g)));
		this.window();

		// The breath comes in over half a second once its overlays are there, never in one step;
		// if the next overlay is late, the last set stays on screen instead of dropping out.
		const layers: Layer[] = [];
		for (const q of want) {
			const k = Math.min(breath.hi, Math.floor(q.g));
			const fa = this.bitmaps.get(TOTAL + k);
			const fb = this.bitmaps.get(TOTAL + k + 1);
			if (fa && fb) layers.push({ id: TOTAL + k, a: fa, b: fb, mix: q.g - k, w: q.w });
		}
		if (want.length && layers.length === want.length) this.held = { scene, layers };
		else if (
			this.held &&
			(!want.length ||
				this.held.scene !== scene ||
				this.held.layers.some((l) => this.bitmaps.get(l.id) !== l.a || this.bitmaps.get(l.id + 1) !== l.b))
		) {
			this.held = null;
		}
		const held = this.held;
		this.gate = held ? this.gate + (1 - this.gate) * (1 - Math.exp(-dt / GATE)) : 0;

		const stamp = held ? held.layers.map((l) => (l.id + l.mix).toFixed(2)).join('+') : '';
		const key = `${p.toFixed(4)}:${stamp}:${held ? this.gate.toFixed(3) : ''}`;
		if (!this.dirty && key === this.lastKey) return;

		const from = this.stills[seg];
		const to = this.stills[seg + 1];
		let painted = false;
		if (moving) {
			const fa = this.bitmaps.get(g0);
			const near = fa ? undefined : this.nearest(seg, i0);
			if (fa) {
				this.paint(fa, 1);
				const fb = i0 + 1 < FRAMES ? this.bitmaps.get(g0 + 1) : undefined;
				const mix = f - i0;
				if (fb && mix > 0.02) this.paint(fb, mix);
				painted = true;
			} else if (near) {
				this.paint(near, 1);
				painted = true;
			}
			if (painted && this.blend) {
				const [l0, l1] = LIFT[seg];
				const u = f / (FRAMES - 1);
				const c = l0.map((v, n) => Math.round((v + (l1[n] - v) * u) * 10));
				ctx.globalCompositeOperation = 'lighter';
				ctx.globalAlpha = 0.1;
				ctx.fillStyle = `rgb(${c[0]}, ${c[1]}, ${c[2]})`;
				ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
				ctx.globalCompositeOperation = 'source-over';
			}
			if (!painted) {
				if (from && to) {
					// No frame for this spot yet: the two stills carry the transition.
					this.paint(from, 1);
					this.paint(to, smooth(0.25, 0.75, t));
					painted = true;
				}
			}
		}
		if (rest > 0.004 || !painted) {
			const still = this.stills[scene] ?? from ?? to;
			const weight = painted ? rest : 1;
			if (still) {
				this.paint(still, weight);
				painted = true;
				if (held && this.gate > 0 && still === this.stills[scene]) {
					this.light(held.layers, weight * breath.amp * this.gate, breath.gain, breath.dim ?? 1);
				}
			}
		}
		ctx.globalAlpha = 1;
		if (!painted) return;
		this.dirty = false;
		this.lastKey = key;
		this.painted = true;
	}

	destroy(): void {
		this.dead = true;
		this.abort.abort();
		for (const b of this.bitmaps.values()) if ('close' in b) b.close();
		this.bitmaps.clear();
		this.blobs.fill(null);
		if (this.mix) this.mix.width = this.mix.height = 0;
	}

	/** Draw `img` (or the rows `top … top + height` of it) over the plate at `alpha`. Where the
	 *  plate does not reach the canvas edge its outer strip is stretched over the gap. */
	private paint(img: CanvasImageSource & { width: number; height: number }, alpha: number, top = 0, height = img.height): void {
		const { ctx } = this;
		if (!ctx) return;
		ctx.globalAlpha = alpha;
		const iw = img.width;
		for (const r of this.rows) {
			for (const c of this.cols) {
				ctx.drawImage(
					img,
					c.s0 * iw,
					top + r.s0 * height,
					(c.s1 - c.s0) * iw,
					(r.s1 - r.s0) * height,
					c.d0,
					r.d0,
					c.d1 - c.d0,
					r.d1 - r.d0
				);
			}
		}
	}

	/** Lay the breath over the still already on the canvas: the overlays of `layers` blended by
	 *  their weights, the upper half added (÷ gain) at `strength` and the lower half multiplied
	 *  in at `strength × dim`. */
	private light(layers: Layer[], strength: number, gain: number, dim: number): void {
		const { ctx, mctx, mix: scratch } = this;
		const { a } = layers[0];
		if (!ctx || !mctx || !scratch) return;
		if (scratch.width !== a.width || scratch.height !== a.height) {
			scratch.width = a.width;
			scratch.height = a.height;
		}
		// The weights add up to 1, so the blend is opaque: first one copied, the rest added.
		mctx.globalCompositeOperation = 'copy';
		for (const l of layers) {
			for (const [img, w] of [
				[l.a, l.w * (1 - l.mix)],
				[l.b, l.w * l.mix]
			] as const) {
				if (w <= 0 && mctx.globalCompositeOperation !== 'copy') continue;
				mctx.globalAlpha = w;
				mctx.drawImage(img, 0, 0);
				mctx.globalCompositeOperation = 'lighter';
			}
		}
		const half = (a.height - GUTTER * 2) / 2;
		ctx.globalCompositeOperation = 'lighter';
		this.paint(scratch, strength / gain, 0, half);
		ctx.globalCompositeOperation = 'multiply';
		this.paint(scratch, strength * dim, half + GUTTER * 2, half);
		ctx.globalCompositeOperation = 'source-over';
	}

	private nearest(seg: number, i: number): Frame | undefined {
		for (let d = 1; d <= 12; d++) {
			for (const j of [i + d * this.dir, i - d * this.dir]) {
				if (j < 0 || j >= FRAMES) continue;
				const hit = this.bitmaps.get(seg * FRAMES + j);
				if (hit) return hit;
			}
		}
		return undefined;
	}

	/** Distance, in frames, from what is on screen. Frames and overlays never count for each other. */
	private distance(id: number): number {
		let d = Infinity;
		for (const c of this.centres) if ((c < TOTAL) === (id < TOTAL)) d = Math.min(d, Math.abs(id - c));
		return d;
	}

	/** Keep files around what is on screen decoded, drop the ones far from it. */
	private window(): void {
		for (const c of this.centres) {
			const over = c >= TOTAL;
			const lo = over ? Math.max(TOTAL, c - 2) : Math.max(0, c - (this.dir > 0 ? BEHIND : AHEAD));
			const hi = over ? c + 3 : Math.min(TOTAL - 1, c + (this.dir > 0 ? AHEAD : BEHIND));
			for (let id = lo; id <= hi; id++) this.decode(id);
		}
		if (this.bitmaps.size > KEEP * 2) {
			for (const [id, b] of this.bitmaps) {
				if (this.distance(id) > (id < TOTAL ? KEEP : KEEP_OVER)) {
					if ('close' in b) b.close();
					this.bitmaps.delete(id);
				}
			}
		}
	}

	private decode(id: number): void {
		const blob = this.blobs[id];
		if (!blob || this.bitmaps.has(id) || this.decoding.has(id)) return;
		this.decoding.add(id);
		const done = (frame: Frame | null) => {
			this.decoding.delete(id);
			if (!frame) return;
			if (this.dead || this.distance(id) > (id < TOTAL ? KEEP : KEEP_OVER)) {
				if ('close' in frame) frame.close();
				return;
			}
			this.bitmaps.set(id, frame);
			if (this.distance(id) <= 2) this.dirty = true;
		};
		if (typeof createImageBitmap === 'function') {
			createImageBitmap(blob).then(done, () => done(null));
		} else {
			const img = new Image();
			const url = URL.createObjectURL(blob);
			img.onload = () => {
				URL.revokeObjectURL(url);
				done(img);
			};
			img.onerror = () => {
				URL.revokeObjectURL(url);
				done(null);
			};
			img.src = url;
		}
	}

	private loadStill(i: number, then?: () => void): void {
		const img = new Image();
		img.decoding = 'async';
		const ready = () => {
			if (this.dead) return;
			this.stills[i] = img;
			this.dirty = true;
			then?.();
		};
		img.onload = () => {
			// decode() keeps the first paint of a 2560-px still off the scroll frame.
			if (typeof img.decode === 'function') img.decode().then(ready, ready);
			else ready();
		};
		img.onerror = () => then?.();
		img.src = media.still(this.variant, i);
	}

	/** Fetch order. Frames: every 4th, then every 2nd, then the rest; nearest transition first.
	 *  The breath of the material nearest the playhead comes right after its coarse frames. */
	private next(): number {
		const centre = this.lastP * FRAMES;
		const seg = Math.min(SEGMENTS - 1, Math.floor(this.lastP));
		let best = -1;
		let bestScore = Infinity;
		const consider = (id: number, score: number) => {
			if (score >= bestScore || this.blobs[id] || this.fetching.has(id) || this.failed.has(id)) return;
			bestScore = score;
			best = id;
		};
		for (let g = 0; g < TOTAL; g++) {
			const i = g % FRAMES;
			const level = i % 4 === 0 ? 0 : i % 2 === 0 ? 1 : 2;
			const far = Math.abs(Math.floor(g / FRAMES) - seg);
			consider(g, level + far * 1.4 + Math.abs(g - centre) / TOTAL);
		}
		if (this.blend) {
			for (let s = 0; s < BREATH.length; s++) {
				const far = Math.abs(s - this.lastP);
				for (let g = BREATH[s].lo; g <= Math.min(TOTAL - 1, BREATH[s].hi + 1); g++) {
					consider(TOTAL + g, 0.5 + far * 1.4 + (g - BREATH[s].lo) / TOTAL);
				}
			}
		}
		return best;
	}

	private pump(): void {
		if (this.dead || !this.started) return;
		while (this.fetching.size < FETCHES) {
			const id = this.next();
			if (id < 0) return;
			this.fetching.add(id);
			const url =
				id < TOTAL
					? media.frame(this.variant, Math.floor(id / FRAMES), id % FRAMES)
					: media.breath(this.variant, id - TOTAL);
			fetch(url, { signal: this.abort.signal })
				.then((r) => (r.ok ? r.blob() : Promise.reject(new Error(String(r.status)))))
				.then((blob) => {
					this.blobs[id] = blob;
				})
				.catch(() => {
					this.failed.add(id);
				})
				.finally(() => {
					this.fetching.delete(id);
					this.pump();
				});
		}
	}
}
