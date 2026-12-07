// The one photograph of D3 and how it is framed. The <img> under the canvas and the WebGL layer use
// the same `frame()` numbers, so the GL layer can fade in over the photo without a visible seam.

export const PHOTO = {
	large: '/sites/betlab/s1-reality/media/city-2400.webp',
	small: '/sites/betlab/s1-reality/media/city-1400.webp',
	aspect: 2400 / 1598,
	credit: 'K. Trolle, CC BY 4.0, modified'
} as const;

/** 32×21 WebP of the same photo (368 bytes), painted before anything else so entry is never black. */
export const PLACEHOLDER =
	'data:image/webp;base64,UklGRgwBAABXRUJQVlA4IAABAABQBgCdASogABUAPslSn0unpKKhsAwA8BkJagCxHyPYBtgFuArnJCmhMvm8KUkj2OWQi1OwFrf71976qADKMJbnWBte/2oKlppAQkSEfN1mj9sStv2/H3JvrwqnDc7BkXbNvq5zTuNKiQVYrXqsQK3vW3oSPwW0lbm1a504KJz409YSee31q0Mv6PRP5MY40QE1Y9yNKk/FtxKntuY150BMzvhdPP8Wf3cJp971BcXFmJNMQ/+v2ZVHr+/entu+O0tew3y6etuMxOERFbdROvfWzkAZMzzncjjTrj6UvZ/tjw6H6ZQnHnou33ndhy4J8zWMNndXFqXfY/bObGRT+IAA';

export type Frame = { offX: number; offY: number; dispW: number; dispH: number; portrait: boolean };

const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));

/** Cover the viewport, keeping the lit offices and the bridge near the middle. */
export function frame(w: number, h: number): Frame {
	const portrait = w / h < 0.9;
	let dispW = Math.max(w, h * PHOTO.aspect) * (portrait ? 1.05 : 1.08);
	let dispH = dispW / PHOTO.aspect;
	if (dispH < h) {
		dispH = h * 1.05;
		dispW = dispH * PHOTO.aspect;
	}
	const focus = portrait ? { u: 0.6, v: 0.5 } : { u: 0.52, v: 0.52 };
	const offX = clamp(w * 0.5 - focus.u * dispW, w - dispW, 0);
	const offY = clamp(h * (portrait ? 0.47 : 0.5) - focus.v * dispH, h - dispH, 0);
	return { offX, offY, dispW, dispH, portrait };
}
