// A second plate of a photograph, read by the painters that show the same picture in another light (`?ai=s2`,
// `?ai=t2`): the file fitting the box is fetched once the box is known, a larger one if the box grows, and the
// painter is told when one is in. Until then, and if none comes, the stage's own photograph stands alone.
import { ownMedia, type FrameId, type View } from '../scenes.js';

export type Plate = {
	/** the picture, once it is in */
	img(): HTMLImageElement | undefined;
	/** ask for the file this box needs (none, if a file as large is in or on its way) */
	want(view: View, dpr: number): void;
};

/** `<stem>-<part>-1200|2336.webp` in the wide frame, `<stem>-v-<part>-1080.webp` in the tall one */
export const makePlate = (frame: FrameId, stem: string, part: string, active: () => boolean, ready: () => void): Plate => {
	let have: HTMLImageElement | undefined;
	let size = 0;
	let asked = 0;
	return {
		img: () => have,
		want(view, dpr) {
			if (typeof Image === 'undefined') return;
			const need = frame === 'V' ? 1080 : view.dw * dpr > 1320 ? 2336 : 1200;
			if (need <= asked) return;
			asked = need;
			const im = new Image();
			im.decoding = 'async';
			im.onload = () => {
				if (!active() || need < size || im.naturalWidth < 1) return;
				have = im;
				size = need;
				ready();
			};
			// asked again at the box's next change
			im.onerror = () => {
				if (asked === need) asked = size;
			};
			im.src = ownMedia(frame === 'V' ? `${stem}-v-${part}-1080.webp` : `${stem}-${part}-${need}.webp`);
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
