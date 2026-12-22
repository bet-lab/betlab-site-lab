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
