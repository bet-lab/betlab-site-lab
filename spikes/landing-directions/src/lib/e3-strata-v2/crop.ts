// Cards and tiles crop a scene's photograph so that its subject — the buildings, and the ground
// where the area works in it — fills the card: no strip of empty sky along the top. The crop is
// worked out from the card's own size, so it holds at every width.
import type { Attachment } from 'svelte/attachments';
import { FRAMES, type SceneId } from './scenes.js';

/** the subject's box in the wide photograph [left, top, right, bottom], and where to centre a crop
 *  narrower than the box (cx) or lower than it (cy) */
export const SUBJECT: Record<SceneId, { box: [number, number, number, number]; cx: number; cy: number }> = {
	open: { box: [0, 0.3, 1, 0.88], cx: 0.3, cy: 0.56 },
	prob: { box: [0.07, 0.555, 0.95, 0.9], cx: 0.27, cy: 0.74 },
	ai: { box: [0, 0.375, 1, 1], cx: 0.5, cy: 0.6 },
	// the kitchen from the boiler to the lamp, down to the pipes' end; a strip too low for all of it keeps the height of
	// the gas pipe, the kettle and the toaster, between the boiler's flames and the hob
	exergy: { box: [0, 0.1, 1, 0.76], cx: 0.42, cy: 0.41 },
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
		const [x0, y0, x1, y1] = SUBJECT[id].box;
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
				vy = Math.min(Math.max(SUBJECT[id].cy * PH - vh / 2, y0 * PH), y1 * PH - vh);
			} else {
				// narrower: its full height, centred on the part that matters
				vh = bh;
				vw = bh * a;
				vy = y0 * PH;
				vx = Math.min(Math.max(SUBJECT[id].cx * PW - vw / 2, x0 * PW), x1 * PW - vw);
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
