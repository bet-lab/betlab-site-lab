// Draws the one object of M1 on a 2D canvas: five still renders and, between each pair, a
// transition clip unpacked into 61 frames. A scroll-driven playhead picks what to show.
//
// Why a canvas and frame files: binding `<video>.currentTime` to scroll stutters in Safari.
// Frames are fetched as blobs (coarse steps first, nearest transition first) and only a small
// window around what is on screen is kept decoded as ImageBitmaps, so memory stays bounded. Until
// a transition's frames arrive, the two stills around it cross-fade instead.
//
// A material at rest is not frozen. Each clip idles for about a second at both ends; scroll skips
// those parts (RANGE) and they are played by the clock instead, back and forth over the sharp
// still (BREATH): the glow in the glass swells, the strands of light keep flowing.

import { media } from './scenes.js';

export type Variant = 'd' | 'm';
export const FRAMES = 61;
export const SEGMENTS = 4;
const TOTAL = FRAMES * SEGMENTS;

/** Logical plate of each variant: stills and frames are stretched into the same rectangle, so
 *  they register exactly whatever their pixel size. `oy` is the vertical anchor (object-position). */
const PLATE: Record<Variant, { w: number; h: number; oy: number }> = {
	d: { w: 1912, h: 1080, oy: 0.5 },
	m: { w: 720, h: 1558, oy: 0.46 }
};

/** First and last frame used from each clip. The generated clips idle for up to a second at both
 *  ends; playing those parts would leave ~0.3 screens of scroll where nothing visibly changes. */
const RANGE: [number, number][] = [
	[12, 46],
	[16, 48],
	[9, 49],
	[12, 50]
];

/** What a material does while it rests, as a span of global frame numbers (clip × 61 + frame)
 *  around the still at `at`. The frame wanders lo → hi → lo once per `period` seconds and is laid
 *  over the still, fully (`amp` 1) or in part; near `at` the frame equals the still, so only the
 *  sharper still shows there. */
const BREATH: { lo: number; hi: number; at: number; amp: number; period: number }[] = [
	{ lo: 0, hi: 17, at: 0, amp: 0.75, period: 8 },
	{ lo: 47, hi: 61 + 15, at: 60.5, amp: 1, period: 9 },
	{ lo: 61 + 49, hi: 122 + 13, at: 121.5, amp: 0.9, period: 9 },
	{ lo: 122 + 50, hi: 183 + 12, at: 182.5, amp: 1, period: 8 },
	{ lo: 183 + 50, hi: 243, at: 243, amp: 0.85, period: 7 }
];
/** Seconds after load before the first material starts to breathe (the entry settles first). */
const BREATH_DELAY = 2.6;

const AHEAD = 8;
const BEHIND = 4;
const KEEP = 16;
const FETCHES = 6;
/** Share of a clip, at each end, over which the resting material dissolves into the clip. */
const EDGE = 0.1;

const smooth = (a: number, b: number, v: number) => {
	const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
	return t * t * (3 - 2 * t);
};

type Frame = ImageBitmap | HTMLImageElement;

export class Player {
	readonly variant: Variant;
	private canvas: HTMLCanvasElement;
	private ctx: CanvasRenderingContext2D | null;
	private stills: (HTMLImageElement | null)[] = Array.from({ length: SEGMENTS + 1 }, () => null);
	private blobs: (Blob | null)[] = Array.from({ length: TOTAL }, () => null);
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
	private rect = { x: 0, y: 0, w: 0, h: 0 };
	private started = false;

	constructor(canvas: HTMLCanvasElement, variant: Variant) {
		this.canvas = canvas;
		this.variant = variant;
		this.ctx = canvas.getContext('2d');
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
		const plate = PLATE[this.variant];
		const s = Math.max(W / plate.w, H / plate.h);
		this.rect = {
			w: plate.w * s,
			h: plate.h * s,
			x: (W - plate.w * s) / 2,
			y: (H - plate.h * s) * plate.oy
		};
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
		if (!ctx || this.dead || this.rect.w === 0) return;
		const seg = Math.min(SEGMENTS - 1, Math.max(0, Math.floor(p)));
		const t = Math.min(1, Math.max(0, p - seg));
		const [first, lastFrame] = RANGE[seg];
		const f = first + t * (lastFrame - first);
		const i0 = Math.floor(f);
		const g0 = seg * FRAMES + i0;
		if (p !== this.lastP) this.dir = p > this.lastP ? 1 : -1;
		this.lastP = p;
		this.lastTime = time;

		// The material at rest (nearest still + its breathing frame) and how much of it shows.
		const scene = t < 0.5 ? seg : seg + 1;
		const rest = t < 0.5 ? 1 - smooth(0, EDGE, t) : smooth(1 - EDGE, 1, t);
		const moving = t > 0 && t < 1 && rest < 0.996;
		let gb = 0;
		let lay = 0;
		if (rest > 0.004) {
			const b = BREATH[scene];
			const phase = Math.max(0, time - BREATH_DELAY) / b.period;
			gb = b.lo + (0.5 - 0.5 * Math.cos(2 * Math.PI * phase)) * (b.hi - b.lo);
			lay = b.amp * Math.min(1, Math.abs(gb - b.at) / 5);
		}
		const breathing = lay > 0.01;

		this.centres = [];
		if (moving) this.centres.push(g0);
		if (rest > 0.004) this.centres.push(Math.floor(gb));
		this.window();

		const key = `${p.toFixed(4)}:${breathing ? gb.toFixed(2) : ''}`;
		if (!this.dirty && key === this.lastKey) return;

		const from = this.stills[seg];
		const to = this.stills[seg + 1];
		let painted = false;
		if (moving) {
			const a = this.bitmaps.get(g0);
			if (a) {
				this.paint(a, 1);
				const b = i0 + 1 < FRAMES ? this.bitmaps.get(g0 + 1) : undefined;
				const mix = f - i0;
				if (b && mix > 0.02) this.paint(b, mix);
				painted = true;
			} else {
				const near = this.nearest(seg, i0);
				if (near) {
					this.paint(near, 1);
					painted = true;
				} else if (from && to) {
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
			}
			if (breathing) {
				const k = Math.floor(gb);
				const a = this.bitmaps.get(k);
				const b = this.bitmaps.get(k + 1);
				const mix = gb - k;
				if (a && (still || painted)) {
					this.paint(a, weight * lay);
					if (b && mix > 0.02) this.paint(b, weight * lay * mix);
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
	}

	private paint(img: Frame, alpha: number): void {
		const { ctx, rect } = this;
		if (!ctx) return;
		ctx.globalAlpha = alpha;
		ctx.drawImage(img, rect.x, rect.y, rect.w, rect.h);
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

	private distance(g: number): number {
		let d = Infinity;
		for (const c of this.centres) d = Math.min(d, Math.abs(g - c));
		return d;
	}

	/** Keep frames around what is on screen decoded, drop the ones far from it. */
	private window(): void {
		for (const c of this.centres) {
			const lo = Math.max(0, c - (this.dir > 0 ? BEHIND : AHEAD));
			const hi = Math.min(TOTAL - 1, c + (this.dir > 0 ? AHEAD : BEHIND));
			for (let g = lo; g <= hi; g++) this.decode(g);
		}
		if (this.bitmaps.size > KEEP * 3) {
			for (const [g, b] of this.bitmaps) {
				if (this.distance(g) > KEEP) {
					if ('close' in b) b.close();
					this.bitmaps.delete(g);
				}
			}
		}
	}

	private decode(g: number): void {
		const blob = this.blobs[g];
		if (!blob || this.bitmaps.has(g) || this.decoding.has(g)) return;
		this.decoding.add(g);
		const done = (frame: Frame | null) => {
			this.decoding.delete(g);
			if (!frame) return;
			if (this.dead || this.distance(g) > KEEP) {
				if ('close' in frame) frame.close();
				return;
			}
			this.bitmaps.set(g, frame);
			if (this.distance(g) <= 2) this.dirty = true;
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

	/** Fetch order: every 4th frame, then every 2nd, then the rest; nearest transition first. */
	private next(): number {
		const centre = this.centres[0] ?? 0;
		const seg = Math.min(SEGMENTS - 1, Math.floor(centre / FRAMES));
		let best = -1;
		let bestScore = Infinity;
		for (let g = 0; g < TOTAL; g++) {
			if (this.blobs[g] || this.fetching.has(g) || this.failed.has(g)) continue;
			const i = g % FRAMES;
			const level = i % 4 === 0 ? 0 : i % 2 === 0 ? 1 : 2;
			const far = Math.abs(Math.floor(g / FRAMES) - seg);
			const score = level + far * 1.4 + Math.abs(g - centre) / TOTAL;
			if (score < bestScore) {
				bestScore = score;
				best = g;
			}
		}
		return best;
	}

	private pump(): void {
		if (this.dead || !this.started) return;
		while (this.fetching.size < FETCHES) {
			const g = this.next();
			if (g < 0) return;
			this.fetching.add(g);
			fetch(media.frame(this.variant, Math.floor(g / FRAMES), g % FRAMES), {
				signal: this.abort.signal
			})
				.then((r) => (r.ok ? r.blob() : Promise.reject(new Error(String(r.status)))))
				.then((blob) => {
					this.blobs[g] = blob;
				})
				.catch(() => {
					this.failed.add(g);
				})
				.finally(() => {
					this.fetching.delete(g);
					this.pump();
				});
		}
	}
}
