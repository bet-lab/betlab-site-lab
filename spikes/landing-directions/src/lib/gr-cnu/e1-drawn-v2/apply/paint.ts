// The stage's pictures put on the canvas: the house and the people as one camera sees them, and from the foot up to where the
// paper has been taken off, the one who was missing too. It knows nothing of time.
import type { Album } from '../walk/album.js';
import { place, type Box, type Cam, type Rect } from '../walk/cam.js';
import { smooth } from '../walk/timeline.js';
import { HOUSE, LIES, NEAR, ONE, type Cut } from './space.js';

/** What lies over the widest picture, each closer up than the one before it. Their edges are soft, so nobody sees where they begin. */
const CLOSER: Record<Cut, (readonly [name: string, at: Rect])[]> = {
	d: [['d/house', HOUSE], ['d/near', NEAR.d]],
	p: [['p/near', NEAR.p]]
};

export type Painter = {
	/** Fit the canvas to its box. */
	fit(): void;
	/** `edge`: how far up the paper is off, in px at the left end and at the right; 'all' when it is gone. False when a picture is missing. */
	draw(cam: Cam, edge: readonly [number, number] | 'all' | null): boolean;
	/** Seen by this camera, the widest picture would be drawn larger than it is. */
	short(cam: Cam): boolean;
	/** The browser let go of the canvas: it is empty until the next drawing. */
	lost(): boolean;
};

export function painter(canvas: HTMLCanvasElement, cut: Cut, album: Album): Painter | null {
	const ctx = canvas.getContext('2d', { alpha: false });
	if (!ctx) return null;
	let ratio = 1;
	const lies = LIES[cut];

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
		draw(cam, edge) {
			if (ctx.isContextLost?.()) return false;
			const all = album.get(`${cut}/wide`);
			if (!all || !album.get(`${cut}/near`)) return false;
			const [w, h] = [canvas.width / ratio, canvas.height / ratio];
			const box: Box = [0, 0, w, h];
			ctx.imageSmoothingQuality = 'high';
			ctx.globalAlpha = 1;
			const [left, right] = [(lies.x - cam.x) * cam.k, (lies.x + lies.w - cam.x) * cam.k];
			if (left > 0.5 || right < w - 0.5) {
				ctx.fillStyle = '#efece5';
				ctx.fillRect(0, 0, canvas.width, canvas.height);
			}
			place(ctx, ratio, all, lies, cam, box);
			// the closer ones, each for as long as what is under it would have to be drawn larger than it is
			let has = all.naturalWidth / lies.w;
			for (const [name, r] of CLOSER[cut]) {
				const need = smooth(0.95, 1.2, (cam.k * ratio) / has);
				const img = need > 0 && album.get(name);
				if (!img) continue;
				place(ctx, ratio, img, r, cam, box, need);
				has = img.naturalWidth / r.w;
			}
			const one = edge && album.get('one');
			if (edge && one) {
				ctx.save();
				if (edge !== 'all') {
					ctx.beginPath();
					ctx.moveTo(0, edge[0] * ratio);
					ctx.lineTo(w * ratio, edge[1] * ratio);
					ctx.lineTo(w * ratio, h * ratio);
					ctx.lineTo(0, h * ratio);
					ctx.closePath();
					ctx.clip();
				}
				place(ctx, ratio, one, ONE, cam, box);
				ctx.restore();
			}
			ctx.globalAlpha = 1;
			// on a stage wider than the photograph, its sides go over into the paper
			if (left > 0.5 || right < w - 0.5) {
				const soft = Math.min(w * 0.16, 3 * Math.max(left, w - right));
				for (const [from, to] of [[left - 1, left + soft], [right + 1, right - soft]]) {
					const v = ctx.createLinearGradient(from * ratio, 0, to * ratio, 0);
					v.addColorStop(0, '#efece5');
					v.addColorStop(1, 'rgb(239 236 229 / 0)');
					ctx.fillStyle = v;
					ctx.fillRect(Math.min(from, to) * ratio, 0, Math.abs(to - from) * ratio, canvas.height);
				}
			}
			return true;
		},
		short(cam) {
			const all = album.get(`${cut}/wide`);
			return !!all && cam.k * ratio * lies.w > all.naturalWidth * 1.05;
		},
		lost: () => !!ctx.isContextLost?.()
	};
}
