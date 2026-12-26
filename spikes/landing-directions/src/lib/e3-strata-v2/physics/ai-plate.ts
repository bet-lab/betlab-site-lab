// A second plate of a photograph, read by the painters that show the same picture in another light (`?ai=s2`, `?ai=t2`, `?ai=t3`),
// weather (`?prob=a`) or season (renew-one.ts): the file fitting the box is fetched once the box is known, a larger one if
// the box grows, and the painter is told when one is in. Until then, and if none comes, the stage's own photograph stands
// alone.
import { ownMedia, type FrameId, type View } from '../scenes.js';

export type Plate = {
	/** the picture, once it is in */
	img(): HTMLImageElement | undefined;
	/** ask for the file this box needs (none, if a file as large is in or on its way) */
	want(view: View, dpr: number): void;
	/** none of its files was to be had, the last time it was asked for */
	lost(): boolean;
	/** a file did not come, and this box has none as large as it needs: `want` would ask for it again */
	missed(view: View, dpr: number): boolean;
};

/** The pictures that are in, for as long as something still holds them: the page a scene's link leads to shows the same
 *  ones, and finds them at hand. */
const IN = new Map<string, WeakRef<HTMLImageElement>>();

/** a picture by its address: `got` is told at once if it is at hand, else when it has come; `lost`, if it does not */
export const picture = (src: string, got: (im: HTMLImageElement) => void, lost: () => void) => {
	const near = IN.get(src)?.deref();
	if (near) return got(near);
	const im = new Image();
	im.decoding = 'async';
	im.onload = () => {
		if (im.naturalWidth < 1) return;
		IN.set(src, new WeakRef(im));
		got(im);
	};
	im.onerror = lost;
	im.src = src;
};

/** `<stem>-<part>-1200|2336.webp` in the wide frame, `<stem>-v-<part>-1080.webp` in the tall one, and there a larger
 *  one as well (`<stem>-v-<part>-<big>.webp`) where the photograph has it */
export const makePlate = (frame: FrameId, stem: string, part: string, active: () => boolean, ready: () => void, big = 1080): Plate => {
	let have: HTMLImageElement | undefined;
	let size = 0;
	let asked = 0;
	let none = false;
	/** the size of the largest file that did not come, until one is asked for again */
	let failed = 0;
	const file = (px: number) => ownMedia(`${stem}${frame === 'V' ? '-v' : ''}-${part}-${px}.webp`);
	const take = (im: HTMLImageElement, px: number) => {
		if (!active() || px < size) return;
		have = im;
		size = px;
		ready();
	};
	const least = frame === 'V' ? 1080 : 1200;
	const needs = (view: View, dpr: number) => (frame === 'V' ? (view.dw * dpr > 1250 ? big : least) : view.dw * dpr > 1320 ? 2336 : least);
	const load = (need: number) => {
		asked = need;
		none = false;
		failed = 0;
		picture(
			file(need),
			(im) => take(im, need),
			// the smallest file in its place, if there is none yet; the larger one is asked for again at the box's next change
			() => {
				if (asked !== need) return;
				asked = size;
				if (need > least && !size && active()) load(least);
				else none = !size;
				failed = need;
			}
		);
	};
	return {
		img: () => have,
		lost: () => none,
		missed: (view, dpr) => failed > 0 && needs(view, dpr) > size,
		want(view, dpr) {
			if (typeof Image === 'undefined') return;
			const most = frame === 'V' ? big : 2336;
			const need = needs(view, dpr);
			// one that is at hand stands at once, whichever it is
			if (!asked)
				for (const px of [most, least]) {
					const im = IN.get(file(px))?.deref();
					if (!im) continue;
					asked = px;
					take(im, px);
					break;
				}
			if (need > asked) load(need);
		}
	};
};

/** the wait for a canvas's photograph: a new painter on the same canvas ends the one before it */
const LISTENING = new WeakMap<HTMLCanvasElement, AbortController>();

/** whether the stage shows its own photograph (`stem`) yet, without which a lit window would hang in the air; `ready` is
 *  told when it comes in, and nothing is listened to after that */
export const stagePhoto = (canvas: HTMLCanvasElement, frame: FrameId, stem: string, active: () => boolean, ready: () => void) => {
	const im = canvas.parentElement?.querySelector<HTMLImageElement>(`img.${frame}`) ?? null;
	// once in, it stays in view while a larger file for the same picture is on its way
	let seen = false;
	const shown = () => {
		if (!im) return true;
		if (!im.currentSrc.includes(`/${stem}-`)) seen = false;
		else if (im.complete) seen = im.naturalWidth > 0;
		return seen && im.naturalWidth > 0;
	};
	LISTENING.get(canvas)?.abort();
	LISTENING.delete(canvas);
	if (im && !shown()) {
		const stop = new AbortController();
		LISTENING.set(canvas, stop);
		const loaded = () => {
			if (active()) ready();
			if (!active() || shown()) stop.abort();
		};
		for (const e of ['load', 'error']) im.addEventListener(e, loaded, { signal: stop.signal });
	}
	return shown;
};

/** the canvas's px to a CSS px, as the stage has it now (it may change without a new painter) */
export const scaleOf = (canvas: HTMLCanvasElement, view: View) => canvas.width / view.W;
