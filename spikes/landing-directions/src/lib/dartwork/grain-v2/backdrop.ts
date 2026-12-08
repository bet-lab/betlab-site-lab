// The ground round a stage that does not fill the screen: the field's own footage, carried on past
// the edge of the stage, soft, and darker the further it is from it.
//
// It is the first frame of the footage laid where the stage is, mirrored outward on every side, and
// softened. At the edge of the stage it is therefore the same picture at the same light, and the
// stage melts into it (Stage.svelte) without a line where one ends and the other begins.
//
// It is made small, once for a shape of screen, and the browser stretches it over the screen. A
// blur left to the stylesheet is worked out again on every frame of the film above it in one
// engine, and on every frame of its own layer in another; a picture that is already soft costs
// nothing to show.

/** The stage in the small picture. One of its pixels is ten of the stage's. */
const SW = 160;
const SH = 90;
/** An eleven-wide mean, three times each way: about fifty-five stage px of softness. */
const REACH = 5;
const PASSES = 3;
/** The light left at `FAR` stage px from the stage and beyond, and the colour. */
const LIGHT = 0.46;
const COLOUR = 0.8;
const FAR = 380;

type Made = { key: string; tile?: HTMLCanvasElement; loading?: boolean };
const made = new WeakMap<HTMLCanvasElement, Made>();

const smooth = (x: number) => {
	const t = Math.min(1, Math.max(0, x));
	return t * t * (3 - 2 * t);
};

function mean(from: Float32Array, to: Float32Array, w: number, h: number, across: boolean) {
	const span = 2 * REACH + 1;
	for (let y = 0; y < h; y++) {
		for (let x = 0; x < w; x++) {
			let r = 0,
				g = 0,
				b = 0;
			for (let d = -REACH; d <= REACH; d++) {
				// Past an edge the edge itself is read again, so the ground does not darken toward it.
				const xx = across ? Math.min(w - 1, Math.max(0, x + d)) : x;
				const yy = across ? y : Math.min(h - 1, Math.max(0, y + d));
				const k = 3 * (yy * w + xx);
				r += from[k];
				g += from[k + 1];
				b += from[k + 2];
			}
			const k = 3 * (y * w + x);
			to[k] = r / span;
			to[k + 1] = g / span;
			to[k + 2] = b / span;
		}
	}
}

/** The first frame at the stage's small size, under the same shade the stage lays over its film. */
function tile(picture: HTMLImageElement) {
	// Down by halves, so that every pixel of the picture is in the small one.
	let from: CanvasImageSource = picture,
		w = picture.naturalWidth,
		h = picture.naturalHeight;
	while (w > 2 * SW) {
		w = Math.ceil(w / 2);
		h = Math.ceil(h / 2);
		const half = document.createElement('canvas');
		half.width = w;
		half.height = h;
		half.getContext('2d')?.drawImage(from, 0, 0, w, h);
		from = half;
	}
	const out = document.createElement('canvas');
	out.width = SW;
	out.height = SH;
	const g = out.getContext('2d');
	if (!g) return null;
	g.drawImage(from, 0, 0, SW, SH);
	const shade = g.createLinearGradient(0, 0, 0, SH);
	shade.addColorStop(0, 'rgba(8,12,20,0.26)');
	shade.addColorStop(0.46, 'rgba(8,12,20,0.1)');
	shade.addColorStop(0.7, 'rgba(6,9,14,0.1)');
	shade.addColorStop(1, 'rgba(5,8,12,0.78)');
	g.fillStyle = shade;
	g.fillRect(0, 0, SW, SH);
	return out;
}

function draw(canvas: HTMLCanvasElement, from: HTMLCanvasElement, w: number, h: number) {
	canvas.width = w;
	canvas.height = h;
	const g = canvas.getContext('2d', { willReadFrequently: true });
	if (!g) return false;
	// The stage sits in the middle; the same picture is turned over across each of its edges.
	const x0 = (w - SW) / 2,
		y0 = (h - SH) / 2;
	for (let j = -1; j <= 1; j++) {
		for (let i = -1; i <= 1; i++) {
			g.setTransform(i ? -1 : 1, 0, 0, j ? -1 : 1, x0 + (i ? (i < 0 ? 0 : 2 * SW) : 0), y0 + (j ? (j < 0 ? 0 : 2 * SH) : 0));
			g.drawImage(from, 0, 0);
		}
	}
	g.setTransform(1, 0, 0, 1, 0, 0);

	const px = g.getImageData(0, 0, w, h);
	const d = px.data;
	const a = new Float32Array(3 * w * h),
		b = new Float32Array(3 * w * h);
	for (let i = 0; i < w * h; i++) {
		a[3 * i] = d[4 * i];
		a[3 * i + 1] = d[4 * i + 1];
		a[3 * i + 2] = d[4 * i + 2];
	}
	for (let pass = 0; pass < PASSES; pass++) {
		mean(a, b, w, h, true);
		mean(b, a, w, h, false);
	}
	const unit = 1600 / SW;
	for (let y = 0; y < h; y++) {
		for (let x = 0; x < w; x++) {
			const i = y * w + x;
			// How far outside the stage this is, in stage px: nothing is held back at its edge.
			const dx = Math.max(0, x0 - (x + 0.5), x + 0.5 - (x0 + SW)),
				dy = Math.max(0, y0 - (y + 0.5), y + 0.5 - (y0 + SH));
			const away = smooth((Math.hypot(dx, dy) * unit) / FAR);
			const light = 1 - (1 - LIGHT) * away,
				s = 1 - (1 - COLOUR) * away;
			const r = light * a[3 * i],
				gr = light * a[3 * i + 1],
				bl = light * a[3 * i + 2];
			d[4 * i] = (0.213 + 0.787 * s) * r + (0.715 - 0.715 * s) * gr + (0.072 - 0.072 * s) * bl;
			d[4 * i + 1] = (0.213 - 0.213 * s) * r + (0.715 + 0.285 * s) * gr + (0.072 - 0.072 * s) * bl;
			d[4 * i + 2] = (0.213 - 0.213 * s) * r + (0.715 - 0.715 * s) * gr + (0.072 + 0.928 * s) * bl;
			d[4 * i + 3] = 255;
		}
	}
	g.putImageData(px, 0, 0);
	return true;
}

/**
 * Make the ground on `canvas` from the picture at `src`, for a screen of `vw` × `vh` CSS px with the
 * stage fitted into it, and bring it up when it is there. Asked again for the same shape of screen
 * it does nothing; a screen the stage fills needs none.
 */
export function soften(canvas: HTMLCanvasElement, src: string, vw: number, vh: number) {
	const s = Math.min(vw / 1600, vh / 900);
	if (!(s > 0)) return;
	const w = Math.max(SW, Math.round((vw / (1600 * s)) * SW)),
		h = Math.max(SH, Math.round((vh / (900 * s)) * SH));
	const key = `${w}x${h}`;
	const had = made.get(canvas);
	if (had?.key === key) return;
	const now: Made = { key, tile: had?.tile, loading: had?.loading };
	made.set(canvas, now);
	const put = () => {
		const at = made.get(canvas);
		if (!at?.tile) return;
		const [cw, ch] = at.key.split('x').map(Number);
		if (cw === SW && ch === SH) {
			// The stage fills the screen: there is nothing round it to show.
			canvas.width = canvas.height = 0;
			canvas.style.opacity = '';
			return;
		}
		if (draw(canvas, at.tile, cw, ch)) canvas.style.opacity = '1';
	};
	if (now.tile) return put();
	if (now.loading) return;
	now.loading = true;
	const picture = new Image();
	picture.decoding = 'async';
	picture.onload = () => {
		const at = made.get(canvas);
		if (!at) return;
		at.loading = false;
		at.tile = (picture.naturalWidth && tile(picture)) || undefined;
		put();
	};
	picture.onerror = () => made.delete(canvas);
	picture.src = src;
}
