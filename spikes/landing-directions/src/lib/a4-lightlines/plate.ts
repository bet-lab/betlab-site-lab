// Draws the render plate of A4 on a 2D canvas: five still renders of one district (same form,
// same camera, only the light changes) and the transitions between them.
//
// Desktop plates have a generated clip for each transition, unpacked into WebP frames (binding
// `<video>.currentTime` to scroll stutters in Safari). Frames are fetched as blobs, nearest
// transition first, and only a window around the playhead is kept decoded. At rest the sharp
// 2688-px still is drawn, not a 1912-px frame.
//
// Phone plates have no clips. Their transitions reveal the next still through a mask made of the
// traced lines themselves: the glow of the next state spreads exactly where the code's line has
// already been drawn, then the rest of the picture follows. Desktop uses the same reveal while a
// clip's frames are still on their way.

import { CLIP_FRAMES, media, type Variant } from './scenes.js';
import { clipTime } from './timeline.js';
import { lines, type Line, type Strand } from './paths.js';

export const SEGMENTS = 4;

/** Logical size of each plate; stills and frames are stretched into the same rectangle, so they
 *  register exactly whatever their pixel size. */
export const PLATE: Record<Variant, { w: number; h: number }> = {
	d: { w: 2688, h: 1520 },
	m: { w: 1520, h: 2688 }
};

export type Rect = { x: number; y: number; w: number; h: number };

/** Where the plate sits in a canvas of W×H device pixels (cover). The desktop plate keeps the
 *  district's right edge in view and gives the rest of the crop to the left, where the copy is. */
export function plateRect(variant: Variant, W: number, H: number): Rect {
	const plate = PLATE[variant];
	const s = Math.max(W / plate.w, H / plate.h);
	const w = plate.w * s;
	const h = plate.h * s;
	let ox = 0.5;
	const oy = 0.5;
	if (variant === 'd' && w > W + 1) {
		// rightmost lit edge at 0.925 of the plate; keep it 2% of the width inside
		ox = Math.min(1, Math.max(0, (0.925 * w - W * 0.98) / (w - W)));
	}
	let y = (H - h) * oy;
	if (variant === 'm' && h > H + 1) {
		// the district stands between 0.42 and 0.72 of the plate height: put its plinth at 73–82% of
		// the screen (lower as the window widens and the district grows), which leaves dark sky above
		// for the copy and floor below for the line under the fan
		const at = Math.min(0.82, 0.73 + Math.max(0, W / H - 0.46) * 0.17);
		y = Math.min(0, Math.max(H - h, at * H - 0.72 * h));
	}
	return { w, h, x: (W - w) * ox, y };
}

const AHEAD = 8;
const BEHIND = 4;
const KEEP = 16;
const FETCHES = 6;
/** Share of a clip, at each end, over which the still dissolves into the clip and back. */
const IN = 0.06;
const OUT = 0.14;

const smooth = (a: number, b: number, v: number) => {
	const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
	return t * t * (3 - 2 * t);
};

type Frame = ImageBitmap | HTMLImageElement;

export class Plate {
	readonly variant: Variant;
	rect: Rect = { x: 0, y: 0, w: 0, h: 0 };
	/** True once the canvas has painted at least one full image. */
	painted = false;
	private canvas: HTMLCanvasElement;
	private ctx: CanvasRenderingContext2D | null;
	private stills: (HTMLImageElement | null)[] = Array.from({ length: SEGMENTS + 1 }, () => null);
	private offsets: number[] = [];
	private total = 0;
	private blobs: (Blob | null)[] = [];
	private fetching = new Set<number>();
	private failed = new Set<number>();
	private bitmaps = new Map<number, Frame>();
	private decoding = new Set<number>();
	private abort = new AbortController();
	private dead = false;
	private dirty = true;
	private lastP = -1;
	private dir = 1;
	private centre = 0;
	private started = false;
	private mask: HTMLCanvasElement | null = null;
	private layer: HTMLCanvasElement | null = null;
	private onStill: () => void;

	constructor(canvas: HTMLCanvasElement, variant: Variant, onStill: () => void = () => {}) {
		this.canvas = canvas;
		this.variant = variant;
		this.onStill = onStill;
		this.ctx = canvas.getContext('2d');
		if (variant === 'd') {
			let o = 0;
			for (const n of CLIP_FRAMES) {
				this.offsets.push(o);
				o += n;
			}
			this.total = o;
			this.blobs = Array.from({ length: o }, () => null);
		}
		this.resize();
		this.loadStill(0, () => {
			// Everything else waits for the first still, so the first screen is never held up.
			for (let i = 1; i <= SEGMENTS; i++) this.loadStill(i);
			this.started = true;
			this.pump();
		});
	}

	get ok(): boolean {
		return this.ctx !== null;
	}

	/** Whether the still that opens the page has been drawn from. */
	get firstStill(): boolean {
		return this.stills[0] !== null;
	}

	/** Share of a transition's frames that have arrived (phone plates have none: 1). */
	ready(seg: number): number {
		if (this.variant !== 'd') return 1;
		const n = CLIP_FRAMES[seg];
		let got = 0;
		for (let i = 0; i < n; i++) if (this.blobs[this.offsets[seg] + i]) got++;
		return got / n;
	}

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
			this.mask = null;
			this.layer = null;
		}
		this.rect = plateRect(this.variant, W, H);
		if (this.ctx) {
			this.ctx.imageSmoothingEnabled = true;
			this.ctx.imageSmoothingQuality = 'high';
		}
		this.dirty = true;
		// Resizing a canvas clears it: repaint in the same task so the first still never shows through.
		if (changed && this.lastP >= 0) this.draw(this.lastP);
	}

	/** Paint the plate at playhead `p` (0…4). Cheap to call every frame: it returns early when
	 *  nothing that is drawn has changed. */
	draw(p: number): void {
		const { ctx } = this;
		if (!ctx || this.dead || this.rect.w === 0) return;
		if (p !== this.lastP && this.lastP >= 0) this.dir = p > this.lastP ? 1 : -1;
		const changed = p !== this.lastP;
		this.lastP = p;
		const seg = Math.min(SEGMENTS - 1, Math.max(0, Math.floor(p)));
		const t = Math.min(1, Math.max(0, p - seg));
		if (this.variant === 'd') {
			const n = CLIP_FRAMES[seg];
			this.centre = this.offsets[seg] + Math.round(clipTime(seg, t) * (n - 1));
			this.window();
		}
		if (!this.dirty && !changed) return;

		const from = this.stills[seg];
		const to = this.stills[seg + 1];
		let painted = false;
		if (t <= 0.0005 || t >= 0.9995) {
			const still = this.stills[t < 0.5 ? seg : seg + 1] ?? from;
			if (still) {
				this.paint(still, 1);
				painted = true;
			}
		} else if (this.variant === 'd' && this.paintClip(seg, t, from, to)) {
			painted = true;
		} else if (from && to) {
			this.reveal(seg, t, from, to);
			painted = true;
		} else if (from) {
			this.paint(from, 1);
			painted = true;
		}
		ctx.globalAlpha = 1;
		if (!painted) return;
		this.dirty = false;
		this.painted = true;
	}

	destroy(): void {
		this.dead = true;
		this.abort.abort();
		for (const b of this.bitmaps.values()) if ('close' in b) b.close();
		this.bitmaps.clear();
		this.blobs.fill(null);
	}

	private paint(img: CanvasImageSource, alpha: number, ctx = this.ctx): void {
		const { rect } = this;
		if (!ctx) return;
		ctx.globalAlpha = alpha;
		ctx.drawImage(img, rect.x, rect.y, rect.w, rect.h);
	}

	/** Desktop: the clip's frames, dissolving from the still at its start and into the next. */
	private paintClip(
		seg: number,
		t: number,
		from: HTMLImageElement | null,
		to: HTMLImageElement | null
	): boolean {
		const n = CLIP_FRAMES[seg];
		const f = clipTime(seg, t) * (n - 1);
		const i0 = Math.floor(f);
		const g0 = this.offsets[seg] + i0;
		let a = this.bitmaps.get(g0);
		let exact = true;
		if (!a) {
			a = this.nearest(seg, i0);
			exact = false;
		}
		if (!a) return false;
		this.paint(a, 1);
		const b = exact && i0 + 1 < n ? this.bitmaps.get(g0 + 1) : undefined;
		const mix = f - i0;
		if (b && mix > 0.02) this.paint(b, mix);
		const wIn = 1 - smooth(0, IN, t);
		const wOut = smooth(1 - OUT, 1, t);
		if (from && wIn > 0.004) this.paint(from, wIn);
		if (to && wOut > 0.004) this.paint(to, wOut);
		return true;
	}

	/** Reveal `to` over `from` through a mask drawn from the lines that appear in this transition. */
	private reveal(seg: number, t: number, from: HTMLImageElement, to: HTMLImageElement): void {
		const { ctx, canvas } = this;
		if (!ctx) return;
		this.paint(from, 1);
		if (seg === 3) {
			// the light settles: an even dissolve is what dimming looks like
			this.paint(to, smooth(0, 1, t));
			return;
		}
		const S = 3;
		if (!this.mask) {
			this.mask = document.createElement('canvas');
			this.mask.width = Math.max(1, Math.round(canvas.width / S));
			this.mask.height = Math.max(1, Math.round(canvas.height / S));
		}
		if (!this.layer) {
			this.layer = document.createElement('canvas');
			this.layer.width = canvas.width;
			this.layer.height = canvas.height;
		}
		const m = this.mask.getContext('2d');
		const l = this.layer.getContext('2d');
		if (!m || !l) {
			this.paint(to, smooth(0.2, 1, t));
			return;
		}
		const tau = this.variant === 'd' ? clipTime(seg, t) : t;
		const set = lines[this.variant];
		const list: (Line | Strand)[] = seg === 0 ? set.edges : seg === 1 ? set.arcs : set.fan;
		const r = this.rect;
		m.clearRect(0, 0, this.mask.width, this.mask.height);
		m.lineCap = 'round';
		m.lineJoin = 'round';
		m.strokeStyle = '#fff';
		// widths in device pixels of the plate (the mask is S times smaller)
		const scale = r.w / PLATE[this.variant].w;
		const widths = (seg === 2 ? [60, 30, 14] : [40, 20, 9]).map((v) => (v * scale) / S);
		const alphas = [0.22, 0.45, 1];
		for (const path of list) {
			const [a, b] = path.t;
			const u = Math.min(1, Math.max(0, (tau - a) / (b - a)));
			if (u <= 0) continue;
			const q = partial(path.p, u, PLATE[this.variant].h / PLATE[this.variant].w);
			for (let k = 0; k < widths.length; k++) {
				m.globalAlpha = alphas[k];
				m.lineWidth = Math.max(1, widths[k]);
				m.beginPath();
				m.moveTo((r.x + q[0] * r.w) / S, (r.y + q[1] * r.h) / S);
				for (let i = 2; i < q.length; i += 2)
					m.lineTo((r.x + q[i] * r.w) / S, (r.y + q[i + 1] * r.h) / S);
				m.stroke();
			}
		}
		// everything the lines do not reach (floor reflections, bloom) follows late in the transition
		m.globalAlpha = smooth(0.45, 1, t);
		m.fillStyle = '#fff';
		m.fillRect(0, 0, this.mask.width, this.mask.height);
		m.globalAlpha = 1;

		l.globalCompositeOperation = 'source-over';
		l.globalAlpha = 1;
		l.clearRect(0, 0, this.layer.width, this.layer.height);
		this.paint(to, 1, l);
		l.globalCompositeOperation = 'destination-in';
		l.globalAlpha = 1;
		l.imageSmoothingEnabled = true;
		l.drawImage(this.mask, 0, 0, this.layer.width, this.layer.height);
		l.globalCompositeOperation = 'source-over';
		ctx.globalAlpha = 1;
		ctx.drawImage(this.layer, 0, 0);
	}

	private nearest(seg: number, i: number): Frame | undefined {
		const n = CLIP_FRAMES[seg];
		for (let d = 1; d <= 8; d++) {
			for (const j of [i + d * this.dir, i - d * this.dir]) {
				if (j < 0 || j >= n) continue;
				const hit = this.bitmaps.get(this.offsets[seg] + j);
				if (hit) return hit;
			}
		}
		return undefined;
	}

	/** Keep frames around the playhead decoded, drop the ones far from it. */
	private window(): void {
		const c = this.centre;
		const lo = Math.max(0, c - (this.dir > 0 ? BEHIND : AHEAD));
		const hi = Math.min(this.total - 1, c + (this.dir > 0 ? AHEAD : BEHIND));
		for (let g = lo; g <= hi; g++) this.decode(g);
		if (this.bitmaps.size > KEEP * 2) {
			for (const [g, b] of this.bitmaps) {
				if (Math.abs(g - c) > KEEP) {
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
			if (this.dead || Math.abs(g - this.centre) > KEEP) {
				if ('close' in frame) frame.close();
				return;
			}
			this.bitmaps.set(g, frame);
			if (Math.abs(g - this.centre) <= 2) this.dirty = true;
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
			this.onStill();
			then?.();
		};
		img.onload = () => {
			// decode() keeps the first paint of a 2688-px still off the scroll frame.
			if (typeof img.decode === 'function') img.decode().then(ready, ready);
			else ready();
		};
		img.onerror = () => then?.();
		img.src = media.still(this.variant, i);
	}

	/** Fetch order: every 4th frame, then every 2nd, then the rest; nearest transition first. */
	private next(): number {
		const c = this.centre;
		let seg = 0;
		for (let k = 0; k < SEGMENTS; k++) if (c >= this.offsets[k]) seg = k;
		let best = -1;
		let bestScore = Infinity;
		for (let k = 0; k < SEGMENTS; k++) {
			const n = CLIP_FRAMES[k];
			for (let i = 0; i < n; i++) {
				const g = this.offsets[k] + i;
				if (this.blobs[g] || this.fetching.has(g) || this.failed.has(g)) continue;
				const level = i % 4 === 0 ? 0 : i % 2 === 0 ? 1 : 2;
				const score = level + Math.abs(k - seg) * 1.4 + Math.abs(g - c) / this.total;
				if (score < bestScore) {
					bestScore = score;
					best = g;
				}
			}
		}
		return best;
	}

	private pump(): void {
		if (this.dead || !this.started || this.variant !== 'd') return;
		while (this.fetching.size < FETCHES) {
			const g = this.next();
			if (g < 0) return;
			let seg = 0;
			for (let k = 0; k < SEGMENTS; k++) if (g >= this.offsets[k]) seg = k;
			this.fetching.add(g);
			fetch(media.frame(seg, g - this.offsets[seg]), { signal: this.abort.signal })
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

/** The first fraction `u` (by length) of a flat polyline, as a new flat polyline. `ar` is the
 *  plate's height over its width, so lengths are measured as they look, not in fractions. */
export function partial(p: number[], u: number, ar = 1): number[] {
	if (u >= 1) return p;
	let total = 0;
	for (let i = 2; i < p.length; i += 2)
		total += Math.hypot(p[i] - p[i - 2], (p[i + 1] - p[i - 1]) * ar);
	let left = total * Math.max(0, u);
	const out = [p[0], p[1]];
	for (let i = 2; i < p.length; i += 2) {
		const L = Math.hypot(p[i] - p[i - 2], (p[i + 1] - p[i - 1]) * ar);
		if (L >= left) {
			const k = L > 0 ? left / L : 0;
			out.push(p[i - 2] + (p[i] - p[i - 2]) * k, p[i - 1] + (p[i + 1] - p[i - 1]) * k);
			return out;
		}
		left -= L;
		out.push(p[i], p[i + 1]);
	}
	return out;
}
