// The stage's pictures put on the canvas. What is seen at a moment is a few pieces — parts of the screen, each with its
// own look at the building and its own camera — laid one over another; this draws them and knows nothing of time.
import { ENDS, WALL, shownBy, type Cam, type Rect } from './space.js';
import { LAYERS, TOWN, lies, type Album, type Cut, type Look } from './pictures.js';

/** A place on the screen, in px. */
export type Pt = readonly [number, number];
export type Piece = {
	look: Look;
	cam: Cam;
	/** The part of the screen it fills, in px: left, top, right, foot. */
	box: readonly [number, number, number, number];
	/** Cut to this shape besides. */
	shape?: readonly Pt[];
	/** How much it stands out over what lies on its left: its edge throws a small shade there. */
	shade?: number;
	/** A nearer picture over it, and how much of that is there. */
	over?: { name: string; alpha: number };
};

/** The page's ground (`--ground`). */
const GROUND = '#0b1420';
/** What is seen where a look's own pictures have not come. */
const INSTEAD: Partial<Record<Look, Look>> = { new: 'done', done: 'old', mesh: 'wool', wool: 'win', win: 'old', heat: 'old', cool: 'heat' };

export type Painter = {
	/** Fit the canvas to its box. */
	fit(): void;
	/** Draw the pieces, the first at the bottom, on the ground's colour where they leave some of it (`bare`). False when none of their pictures is there: the canvas keeps what it showed. */
	draw(pieces: readonly Piece[], bare?: boolean): boolean;
	/** The browser let go of the canvas: it is empty until the next drawing. */
	lost(): boolean;
};

export function painter(canvas: HTMLCanvasElement, cut: Cut, album: Album): Painter | null {
	const ctx = canvas.getContext('2d', { alpha: false });
	if (!ctx) return null;
	let ratio = 1;

	/**
	 * One picture, where it lies, seen by a camera, inside the px box `b`. Only the part that is seen is taken out of
	 * it: some browsers draw nothing for a source reaching outside the picture, and all of them are slower for more.
	 */
	const put = (name: string, cam: Cam, b: Piece['box'], alpha = 1): boolean => {
		const img = album.get(name);
		if (!img || alpha <= 0) return false;
		const r = lies(name);
		const x0 = Math.max(r.x, cam.x + (b[0] - 1) / cam.k);
		const y0 = Math.max(r.y, cam.y + (b[1] - 1) / cam.k);
		const x1 = Math.min(r.x + r.w, cam.x + (b[2] + 1) / cam.k);
		const y1 = Math.min(r.y + r.h, cam.y + (b[3] + 1) / cam.k);
		if (x1 <= x0 || y1 <= y0) return true;
		const kx = img.naturalWidth / r.w;
		const ky = img.naturalHeight / r.h;
		const s = cam.k * ratio;
		ctx.globalAlpha = Math.min(1, alpha);
		ctx.drawImage(img, (x0 - r.x) * kx, (y0 - r.y) * ky, (x1 - x0) * kx, (y1 - y0) * ky, (x0 - cam.x) * s, (y0 - cam.y) * s, (x1 - x0) * s, (y1 - y0) * s);
		return true;
	};

	const whole = (r: Rect, v: Rect) => v.x >= r.x + 24 && v.y >= r.y + 22 && v.x + v.w <= r.x + r.w - 24 && v.y + v.h <= r.y + r.h - 24;

	const piece = (p: Piece): boolean => {
		// the edges of a piece stand on whole pixels, so no line of what lies under it shows between two of them
		const [x0, y0, x1, y1] = p.box.map((v) => Math.round(v * ratio) / ratio) as [number, number, number, number];
		if (x1 <= x0 || y1 <= y0) return false;
		let look: Look | undefined = p.look;
		while (look && !LAYERS[cut][look].every((n) => album.get(n))) look = INSTEAD[look];
		if (!look) return false;
		ctx.save();
		ctx.beginPath();
		if (p.shape) p.shape.forEach(([x, y], n) => ctx[n ? 'lineTo' : 'moveTo'](x * ratio, y * ratio));
		else ctx.rect(x0 * ratio, y0 * ratio, (x1 - x0) * ratio, (y1 - y0) * ratio);
		ctx.clip();
		const box = [x0, y0, x1, y1] as const;
		const [first, ...near] = LAYERS[cut][look];
		// the neighbourhood round the photograph, wherever that does not reach to the edges of the piece
		const v = shownBy({ ...p.cam, x: p.cam.x + x0 / p.cam.k, y: p.cam.y + y0 / p.cam.k }, x1 - x0, y1 - y0);
		if (look !== 'heat' && look !== 'cool' && near.length && !whole(lies(first), v) && !put(TOWN, p.cam, box)) {
			// not come yet: the ground, and not what was drawn there the last time
			ctx.globalAlpha = 1;
			ctx.fillStyle = GROUND;
			ctx.fillRect(x0 * ratio, y0 * ratio, (x1 - x0) * ratio, (y1 - y0) * ratio);
		}
		put(first, p.cam, box);
		for (const n of near) put(n, p.cam, box);
		if (p.over) put(p.over.name, p.cam, box, p.over.alpha);
		ctx.restore();
		if (p.shade) {
			// as high as the wall is, and only as far as the wall goes
			const { cam } = p;
			const at = Math.min(x0, (ENDS.right - cam.x) * cam.k);
			const top = Math.max(0, (WALL.top - cam.y) * cam.k);
			const foot = (WALL.foot - cam.y) * cam.k;
			const g = ctx.createLinearGradient((at - 16) * ratio, 0, at * ratio, 0);
			g.addColorStop(0, 'rgb(4 7 12 / 0)');
			g.addColorStop(0.55, `rgb(4 7 12 / ${(p.shade * 0.2).toFixed(3)})`);
			g.addColorStop(1, `rgb(4 7 12 / ${p.shade.toFixed(3)})`);
			ctx.globalAlpha = 1;
			ctx.fillStyle = g;
			ctx.fillRect((at - 16) * ratio, top * ratio, 16 * ratio, (foot - top) * ratio);
		}
		return true;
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
		draw(pieces, bare = false) {
			if (ctx.isContextLost?.()) return false;
			ctx.imageSmoothingQuality = 'high';
			if (bare) {
				ctx.fillStyle = GROUND;
				ctx.fillRect(0, 0, canvas.width, canvas.height);
			}
			let any = false;
			for (const p of pieces) any = piece(p) || any;
			ctx.globalAlpha = 1;
			return any;
		},
		lost: () => !!ctx.isContextLost?.()
	};
}
