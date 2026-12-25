// The frame put on the canvas: the day of the work, the evening after it coming over that from the right, and in the
// evening every lamp by itself. It knows nothing of time.
import { place, type Box, type Cam } from '../walk/cam.js';
import type { Album } from '../walk/album.js';
import { NEAR, lies, type Cut } from './pictures.js';
import { LAMPS } from './space.js';

export type View = {
	cam: Cam;
	/** The part of the stage the picture fills. */
	box: Box;
	/** How far the evening has come over the day, from the right end of the box to the left. */
	evening: number;
	/** How far each lamp is on, and how far everything that is lit is. */
	lamps: readonly number[];
	all: number;
};
export type Painter = {
	/** Fit the canvas to its box. */
	fit(): void;
	/** False when the picture is not there: the canvas keeps what it showed. */
	draw(v: View): boolean;
	/** The browser let go of the canvas: it is empty until the next drawing. */
	lost(): boolean;
};

/** The page's ground (`--ground`). */
const GROUND = '#0b1420';
/** The shade the evening's edge throws on the day, in px. */
const EDGE = 16;

/** One lamp's light, cut out of the lit evening with soft ends. */
type Light = { of: HTMLCanvasElement; x: number; y: number; w: number; h: number };
function light(img: HTMLImageElement, name: string, i: number): Light | null {
	const r = lies(name);
	const l = LAMPS[i];
	const s = img.naturalWidth / r.w;
	const x = Math.max(l.x, r.x);
	const w = Math.min(l.x + l.w, r.x + r.w) - x;
	if (w <= 0) return null;
	const of = document.createElement('canvas');
	of.width = Math.round(w * s);
	of.height = Math.round(l.h * s);
	const g = of.getContext('2d');
	if (!g) return null;
	g.drawImage(img, (x - r.x) * s, (l.y - r.y) * s, w * s, l.h * s, 0, 0, of.width, of.height);
	g.globalCompositeOperation = 'destination-in';
	const [side, top, foot] = l.soft;
	const fade = (over: CanvasGradient, a: number, b: number) => {
		for (const [at, o] of [[0, 0], [a / 2, 0.5], [a, 1], [1 - b, 1], [1 - b / 2, 0.5], [1, 0]]) over.addColorStop(at, `rgb(0 0 0 / ${o})`);
		g.fillStyle = over;
		g.fillRect(0, 0, of.width, of.height);
	};
	fade(g.createLinearGradient(0, 0, of.width, 0), side / w, side / w);
	fade(g.createLinearGradient(0, 0, 0, of.height), top / l.h, foot / l.h);
	return { of, x, y: l.y, w, h: l.h };
}

export function painter(canvas: HTMLCanvasElement, cut: Cut, album: Album): Painter | null {
	const ctx = canvas.getContext('2d', { alpha: false });
	if (!ctx) return null;
	let ratio = 1;
	const [day, dusk, lit] = [`${cut}/yard`, `${cut}/dusk`, `${cut}/eve`];
	/** Made once, when the lit evening has come. */
	let lights: (Light | null)[] | undefined;

	return {
		fit() {
			ratio = Math.min(2, window.devicePixelRatio || 1);
			const w = Math.round(canvas.clientWidth * ratio);
			const h = Math.round(canvas.clientHeight * ratio);
			if (w && h && (canvas.width !== w || canvas.height !== h)) {
				canvas.width = w;
				canvas.height = h;
			}
		},
		draw({ cam, box, evening, lamps, all }) {
			if (ctx.isContextLost?.()) return false;
			const base = album.get(day);
			if (!base) return false;
			// the edges of a part stand on whole pixels, so no line shows between two of them
			const [x0, y0, x1, y1] = box.map((v) => Math.round(v * ratio) / ratio) as [number, number, number, number];
			const edge = album.get(dusk) ? Math.round((x1 + (x0 - x1) * evening) * ratio) / ratio : x1;
			/** Draw inside a part of the stage. */
			const within = (b: Box, f: (put: (name: string, alpha?: number) => void) => void) => {
				if (b[2] <= b[0] || b[3] <= b[1]) return;
				ctx.save();
				ctx.beginPath();
				ctx.rect(b[0] * ratio, b[1] * ratio, (b[2] - b[0]) * ratio, (b[3] - b[1]) * ratio);
				ctx.clip();
				f((name, alpha = 1) => {
					const img = album.get(name);
					if (img && alpha > 0) place(ctx, ratio, img, lies(name), cam, b, alpha);
				});
				ctx.restore();
			};
			ctx.imageSmoothingQuality = 'high';
			ctx.globalAlpha = 1;
			ctx.fillStyle = GROUND;
			ctx.fillRect(0, 0, canvas.width, canvas.height);
			within([x0, y0, edge, y1], (put) => {
				put(day);
				// the nearer pictures come in as the whole one grows too coarse
				const fine = base.naturalWidth / lies(day).w;
				const near = Math.min(1, Math.max(0, (cam.k * ratio - fine * 0.95) / (fine * 0.3)));
				for (const n of NEAR[cut]) put(n, near);
			});
			within([edge, y0, x1, y1], (put) => {
				put(dusk);
				const img = album.get(lit);
				if (img && all < 1 && lamps.some((v) => v > 0)) {
					lights ??= LAMPS.map((_, i) => light(img, lit, i));
					const s = cam.k * ratio;
					lights.forEach((l, i) => {
						if (!l || lamps[i] <= 0) return;
						ctx.globalAlpha = Math.min(1, lamps[i]);
						ctx.drawImage(l.of, (l.x - cam.x) * s, (l.y - cam.y) * s, l.w * s, l.h * s);
					});
				}
				put(lit, all);
			});
			if (edge > x0 && edge < x1) {
				const g = ctx.createLinearGradient((edge - EDGE) * ratio, 0, edge * ratio, 0);
				g.addColorStop(0, 'rgb(4 7 12 / 0)');
				g.addColorStop(0.55, 'rgb(4 7 12 / 0.1)');
				g.addColorStop(1, 'rgb(4 7 12 / 0.42)');
				ctx.globalAlpha = 1;
				ctx.fillStyle = g;
				ctx.fillRect((edge - EDGE) * ratio, y0 * ratio, EDGE * ratio, (y1 - y0) * ratio);
			}
			ctx.globalAlpha = 1;
			return true;
		},
		lost: () => !!ctx.isContextLost?.()
	};
}
