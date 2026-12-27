// Cards and tiles crop a scene's photograph so that its subject — the buildings, and the ground
// where the area works in it — fills the card: no strip of empty sky along the top. The crop is
// worked out from the card's own size, so it holds at every width.
import type { Attachment } from 'svelte/attachments';
import { FRAMES, type SceneId } from './scenes.js';

/** the subject's box in the wide photograph [left, top, right, bottom], and where to centre a crop
 *  narrower than the box (cx) or lower than it (cy). `whole`: a thing, from `y[0]` to `y[1]` down the
 *  photograph, that the top edge of a low crop does not cut: it is in the crop where everything down to
 *  `with` goes in below it, and left out above it where not. `across`: the least of the photograph's width a
 *  narrow crop keeps; where the box's own height would leave less, more of the photograph's height goes in. */
type Subject = { box: [number, number, number, number]; cx: number; cy: number; whole?: { y: [number, number]; with: number }; across?: number };
export const SUBJECT: Record<SceneId, Subject> = {
	open: { box: [0, 0.3, 1, 0.88], cx: 0.3, cy: 0.56 },
	// the yard in front of the library, a hundred futures over one another: the rows of panels, clear to faint, and the heat
	// pumps are both in a strip too low for the building over them, and a narrow one steps back until they are both in it
	prob: { box: [0.05, 0.3, 0.98, 0.97], cx: 0.55, cy: 0.78, across: 0.78 },
	// the building and its reflection; a strip too low for both keeps the water line in its middle, the lit windows over it
	// and the warm ones under it, and a narrow one some of the end in use and some of the other
	ai: { box: [0, 0.24, 1, 0.94], cx: 0.5, cy: 0.59 },
	// the kitchen from the boiler to the lamp, down to the pipes' end; a strip too low for all of it keeps the height of
	// the gas pipe, the kettle and the toaster, down to the hob; one still lower leaves the lamp out, and a narrow one
	// steps back until the boiler and the lamp are both in it
	exergy: { box: [0, 0.1, 1, 0.76], cx: 0.42, cy: 0.41, whole: { y: [0.215, 0.366], with: 0.525 }, across: 0.78 },
	// the building from its roof's panels to the basement's floor; a strip too low for all of it keeps the plant room
	// and the pipes in the ground beside it (of a strip more than some 2,000 px wide, as much of the room as goes in)
	renew: { box: [0, 0.155, 1, 0.87], cx: 0.49, cy: 0.74 },
	env: { box: [0, 0.3, 1, 1], cx: 0.47, cy: 0.56 }
};

/** On a box holding <img>s of the wide photograph (the whole picture, or its layers): place them
 *  so the subject fills the box. */
export const fill =
	(id: SceneId): Attachment<HTMLElement> =>
	(node) => {
		const imgs = [...node.querySelectorAll('img')];
		if (!imgs.length) return;
		const { w: PW, h: PH } = FRAMES.L;
		const { box, cx, cy, whole, across = 0 } = SUBJECT[id];
		const [x0, y0, x1, y1] = box;
		const place = () => {
			const W = node.clientWidth;
			const H = node.clientHeight;
			if (!W || !H) return;
			const a = W / H;
			const bw = (x1 - x0) * PW;
			const bh = (y1 - y0) * PH;
			let vw: number;
			let vh: number;
			let vx: number;
			let vy: number;
			if (a > bw / bh) {
				// wider than the subject: its full width, a strip of it around the part that matters
				vw = bw;
				vh = bw / a;
				vx = x0 * PW;
				vy = Math.min(Math.max(cy * PH - vh / 2, y0 * PH), y1 * PH - vh);
				if (whole && vy > whole.y[0] * PH && vy < whole.y[1] * PH) vy = whole.y[vh < (whole.with - whole.y[0]) * PH ? 1 : 0] * PH;
			} else {
				// narrower: its full height, centred on the part that matters
				vh = Math.min(Math.max(bh, (across * PW) / a), PH);
				vw = vh * a;
				vy = Math.min(Math.max(y0 * PH - (vh - bh) / 2, 0), PH - vh);
				vx = Math.min(Math.max(cx * PW - vw / 2, x0 * PW), x1 * PW - vw);
			}
			for (const img of imgs) {
				img.style.position = 'absolute';
				img.style.maxWidth = 'none';
				img.style.objectFit = 'fill';
				img.style.width = `${(PW / vw) * 100}%`;
				img.style.height = `${(PH / vh) * 100}%`;
				img.style.left = `${(-vx / vw) * 100}%`;
				img.style.top = `${(-vy / vh) * 100}%`;
			}
		};
		place();
		const ro = new ResizeObserver(place);
		ro.observe(node);
		return () => ro.disconnect();
	};
