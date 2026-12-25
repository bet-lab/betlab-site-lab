// The stage's pictures put on the canvas: the building as it stands, seen by two cameras, each up to where its sheet of paper
// ends (one picture, while both see the same), and where the paper has been taken up, the building after the work. It
// knows nothing of time.
import { place, type Box, type Cam } from '../walk/cam.js';
import type { Album } from '../walk/album.js';
import { LIES, type Cut } from './space.js';

export type View = {
	/** The two cameras: the left or the upper one, and the other. */
	cams: readonly [Cam, Cam];
	/** The first is seen up to here and the second from here on, in px across the stage, or down an upright one. */
	ends: number;
	begins: number;
	upright: boolean;
	/** How plainly the line between the two is seen, 0 – 1. */
	seam: number;
	/** The paper has been taken up from the foot to here, at the left end and at the right: this camera sees the building mended. */
	up?: { cam: Cam; edge: readonly [number, number] };
};
export type Painter = {
	/** Fit the canvas to its box. */
	fit(): void;
	/** False when the picture is not there: the canvas keeps what it showed. */
	draw(v: View): boolean;
	/** The browser let go of the canvas: it is empty until the next drawing. */
	lost(): boolean;
};

export function painter(canvas: HTMLCanvasElement, cut: Cut, album: Album): Painter | null {
	const ctx = canvas.getContext('2d', { alpha: false });
	if (!ctx) return null;
	let ratio = 1;
	const lies = LIES[cut];

	/** One photograph seen by a camera inside the px box `b`; above its upper edge the sky goes on as it is there. */
	const put = (img: HTMLImageElement, cam: Cam, b: Box, alpha = 1) => {
		const top = (lies.y - cam.y) * cam.k;
		if (top > b[1]) {
			const s = img.naturalWidth / lies.w;
			const x0 = Math.max(lies.x, cam.x + b[0] / cam.k);
			const x1 = Math.min(lies.x + lies.w, cam.x + b[2] / cam.k);
			ctx.globalAlpha = alpha;
			ctx.drawImage(img, (x0 - lies.x) * s, 0, (x1 - x0) * s, 1, (x0 - cam.x) * cam.k * ratio, b[1] * ratio, (x1 - x0) * cam.k * ratio, (Math.min(top, b[3]) - b[1] + 1) * ratio);
		}
		place(ctx, ratio, img, lies, cam, b, alpha);
	};
	const within = (shape: () => void, f: () => void) => {
		ctx.save();
		ctx.beginPath();
		shape();
		ctx.clip();
		f();
		ctx.restore();
	};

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
		draw({ cams: [a, c], ends, begins, upright, seam, up }) {
			if (ctx.isContextLost?.()) return false;
			const old = album.get(`${cut}/old`);
			if (!old) return false;
			const [w, h] = [canvas.width / ratio, canvas.height / ratio];
			/** Whole pixels, so no line shows between two parts. */
			const px = (v: number) => Math.round(v * ratio) / ratio;
			const long = upright ? h : w;
			const box = (from: number, to: number): Box => (upright ? [0, px(from), w, px(to)] : [px(from), 0, px(to), h]);
			const part = (b: Box, f: () => void) => {
				if (b[2] <= b[0] || b[3] <= b[1]) return;
				within(() => ctx.rect(b[0] * ratio, b[1] * ratio, (b[2] - b[0]) * ratio, (b[3] - b[1]) * ratio), f);
			};
			ctx.imageSmoothingQuality = 'high';
			ctx.globalAlpha = 1;

			const same = a.x === c.x && a.y === c.y && a.k === c.k;
			if (same) part([0, 0, w, h], () => put(old, a, [0, 0, w, h]));
			else {
				const [lap, end] = [Math.min(ends, begins), Math.max(ends, begins)];
				const first = box(0, lap);
				const mid = box(lap, end);
				const last = box(end, long);
				part(first, () => put(old, a, first));
				part(mid, () => (put(old, a, mid), put(old, c, mid, 0.5)));
				part(last, () => put(old, c, last));
			}
			if (seam > 0) {
				ctx.globalAlpha = seam;
				ctx.fillStyle = '#f1eee6';
				const at = Math.round(ends * ratio) - ratio;
				if (upright) ctx.fillRect(0, at, canvas.width, 2 * ratio);
				else ctx.fillRect(at, 0, 2 * ratio, canvas.height);
			}
			const mended = up && album.get(`${cut}/new`);
			if (up && mended) {
				const [l, r] = up.edge;
				within(
					() => {
						ctx.moveTo(0, l * ratio);
						ctx.lineTo(w * ratio, r * ratio);
						ctx.lineTo(w * ratio, h * ratio);
						ctx.lineTo(0, h * ratio);
						ctx.closePath();
					},
					() => put(mended, up.cam, [0, Math.max(0, Math.min(l, r)), w, h])
				);
			}
			ctx.globalAlpha = 1;
			return true;
		},
		lost: () => !!ctx.isContextLost?.()
	};
}
