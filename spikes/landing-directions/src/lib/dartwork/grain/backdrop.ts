// The ground behind a stage that does not fill the screen: the field's own footage, soft and dark.
//
// It is made once, small, from the first frame of the footage, and the browser stretches it over the
// screen. A blur left to the stylesheet is worked out again on every frame of the film above it in
// one engine, and on every frame of its own layer in another; a picture that is already soft costs
// nothing to show.

const W = 128;
const H = 72;
/** A five-wide mean, three times each way: once stretched, about a fiftieth of the picture's width. */
const REACH = 2;
const PASSES = 3;
/** How far the ground is held back from the footage: its light, and its colour. */
const LIGHT = 0.6;
const COLOUR = 0.85;

const made = new WeakSet<HTMLCanvasElement>();

function mean(from: Float32Array, to: Float32Array, across: boolean) {
	const span = 2 * REACH + 1;
	for (let y = 0; y < H; y++) {
		for (let x = 0; x < W; x++) {
			let r = 0,
				g = 0,
				b = 0;
			for (let d = -REACH; d <= REACH; d++) {
				// Past an edge the edge itself is read again, so the ground does not darken toward it.
				const xx = across ? Math.min(W - 1, Math.max(0, x + d)) : x;
				const yy = across ? y : Math.min(H - 1, Math.max(0, y + d));
				const k = 3 * (yy * W + xx);
				r += from[k];
				g += from[k + 1];
				b += from[k + 2];
			}
			const k = 3 * (y * W + x);
			to[k] = r / span;
			to[k + 1] = g / span;
			to[k + 2] = b / span;
		}
	}
}

function draw(canvas: HTMLCanvasElement, picture: HTMLImageElement) {
	canvas.width = W;
	canvas.height = H;
	const g = canvas.getContext('2d', { willReadFrequently: true });
	if (!g || !picture.naturalWidth) return false;

	// Down by halves, so that every pixel of the picture is in the small one.
	let from: CanvasImageSource = picture,
		w = picture.naturalWidth,
		h = picture.naturalHeight;
	while (w > 2 * W) {
		w = Math.ceil(w / 2);
		h = Math.ceil(h / 2);
		const half = document.createElement('canvas');
		half.width = w;
		half.height = h;
		half.getContext('2d')?.drawImage(from, 0, 0, w, h);
		from = half;
	}
	g.drawImage(from, 0, 0, W, H);

	const px = g.getImageData(0, 0, W, H);
	const d = px.data;
	let a = new Float32Array(3 * W * H),
		b = new Float32Array(3 * W * H);
	for (let i = 0; i < W * H; i++) {
		a[3 * i] = d[4 * i];
		a[3 * i + 1] = d[4 * i + 1];
		a[3 * i + 2] = d[4 * i + 2];
	}
	for (let pass = 0; pass < PASSES; pass++) {
		mean(a, b, true);
		mean(b, a, false);
	}
	const s = COLOUR;
	for (let i = 0; i < W * H; i++) {
		const r = LIGHT * a[3 * i],
			gr = LIGHT * a[3 * i + 1],
			bl = LIGHT * a[3 * i + 2];
		d[4 * i] = (0.213 + 0.787 * s) * r + (0.715 - 0.715 * s) * gr + (0.072 - 0.072 * s) * bl;
		d[4 * i + 1] = (0.213 - 0.213 * s) * r + (0.715 + 0.285 * s) * gr + (0.072 - 0.072 * s) * bl;
		d[4 * i + 2] = (0.213 - 0.213 * s) * r + (0.715 - 0.715 * s) * gr + (0.072 + 0.928 * s) * bl;
		d[4 * i + 3] = 255;
	}
	g.putImageData(px, 0, 0);
	return true;
}

/** Make the ground on `canvas` from the picture at `src`, once, and bring it up when it is there. */
export function soften(canvas: HTMLCanvasElement, src: string) {
	if (made.has(canvas)) return;
	made.add(canvas);
	const picture = new Image();
	picture.decoding = 'async';
	picture.onload = () => {
		if (draw(canvas, picture)) canvas.style.opacity = '1';
	};
	picture.onerror = () => made.delete(canvas);
	picture.src = src;
}
