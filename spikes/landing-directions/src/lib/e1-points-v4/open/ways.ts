// The ways the dots of the air take on the research page (media open-air.bin).
//
// Their motion is not drawn by hand. A flow solver ran beforehand on the section the photograph shows: wind from the left
// that swells and drops, windows in both end walls, warm floors and people at their desks, and a void over each storey's
// ceiling through which its air is drawn to the riser in the middle and out over the roof. Dots were then followed through
// that field, and their ways written into a small file. The field comes round again after `period` seconds, and each dot
// is let go at a moment of its own: all that is seen at one moment is moved by the same air.
import type { Numbers } from '../dots/field.js';

/** the part of the picture the ways are written over; the same numbers are in the script that writes them */
const X = [-160, 2080], Y = [-340, 876];
/** ways side by side in a line of the sheet */
const LINE = 64;

export type Ways = {
	/** for each way two texels of what it is (start in s, life in s, share of its life it takes to appear, share at which it
	 *  starts to go; random, size: 2 more for a slow one), then its samples: x, y (units of the picture), speed (1: the wind
	 *  at the roof), 0 gone · 2 + its warmth outdoors · 4 + its warmth in the building */
	sheet: Numbers;
	/** ways, texels a way takes, ways in a line, s after which the field comes again */
	of: [number, number, number, number];
	/** s between the dots of a trail */
	gap: number;
};

export const NO_WAYS: Ways = { sheet: { w: 1, h: 1, data: new Float32Array(4), per: 4 }, of: [0, 3, LINE, 1], gap: 0.02 };

/** reads the file; throws where it is not one */
export const readWays = (buf: ArrayBuffer): Ways => {
	const [all, steps, period, gap] = buf.byteLength < 16 ? [0, 0, 0, 0] : new Float32Array(buf, 0, 4);
	const whole = (n: number) => Number.isInteger(n) && n > 0;
	if (!whole(all) || !whole(steps) || !(period > 0) || !(gap > 0) || buf.byteLength < 16 + all * (24 + steps * 6)) throw new Error('ways');
	const meta = new Float32Array(buf, 16, all * 6), xy = new Uint16Array(buf, 16 + all * 24, all * steps * 2), qs = new Uint8Array(buf, 16 + all * (24 + steps * 4), all * steps * 2);
	const per = steps + 2, w = LINE * per, h = Math.ceil(all / LINE), data = new Float32Array(w * h * 4);
	for (let n = 0; n < all; n++) {
		let o = (Math.floor(n / LINE) * w + (n % LINE) * per) * 4;
		data.set(meta.subarray(n * 4, n * 4 + 4), o);
		data[o + 4] = meta[all * 4 + n];
		data[o + 5] = meta[all * 5 + n];
		o += 8;
		for (let i = n * steps; i < (n + 1) * steps; i++, o += 4) {
			const c = qs[i * 2 + 1];
			data[o] = X[0] + (xy[i * 2] / 65535) * (X[1] - X[0]);
			data[o + 1] = Y[0] + (xy[i * 2 + 1] / 65535) * (Y[1] - Y[0]);
			data[o + 2] = (qs[i * 2] / 255) * 1.6;
			data[o + 3] = c === 0 ? 0 : c < 128 ? 2 + (c - 1) / 126 : 4 + (c - 128) / 127;
		}
	}
	return { sheet: { w, h, data, per: 4 }, of: [all, per, LINE, period], gap };
};
