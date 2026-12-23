// Two pictures of one view, let in px by px, each px in its own time (renew-year.ts: the water in the pipes, warm and cool).
//
// Only the px that can light up are worked out. They lie in thin lines all over the view, so they are cut out in runs and put
// close together on one small sheet: it is filled, handed over and laid back over the photograph in every frame, and it is a
// fraction of the view's own size.

export type Sheet = { c: HTMLCanvasElement; x: CanvasRenderingContext2D };

export type Lit = {
	sheet: Sheet;
	px: ImageData;
	/** the runs: where each lies on the sheet, how large it is, and where it goes in the view, px */
	runs: readonly (readonly [number, number, number, number, number, number])[];
	/** of each px: its alpha's place on the sheet, its number in the tables (256 × what it is + how late), and in the swell */
	at: Uint32Array;
	way: Uint16Array;
	swell: Uint8Array;
	/** and what the two pictures have there: the first's colour and alpha, then the second's */
	has: Uint8Array;
};

/** px to a run's height, and between two px of a row that belong to two runs */
export const TALL = 96;
const APART = 24;

/** What each px of a view is, by the map's blue in fifties: 0 where neither picture has anything. The map and the two
 *  pictures come as px of that view. */
export const rolesOf = (map: Uint8ClampedArray, first: Uint8ClampedArray, second: Uint8ClampedArray) => {
	const role = new Uint8Array(map.length / 4);
	for (let i = 0, p = 3; i < role.length; i++, p += 4) if (first[p] > 3 || second[p] > 3) role[i] = (map[p - 1] + 25) / 50;
	return role;
};

/** The px of a view `w` wide whose role is one from `least` to `most`. The map's red is how late each is, its green where in
 *  the swell. */
export const layLit = (
	w: number,
	h: number,
	role: Uint8Array,
	least: number,
	most: number,
	map: Uint8ClampedArray,
	first: Uint8ClampedArray,
	second: Uint8ClampedArray,
	sheetOf: (w: number, h: number) => Sheet | undefined
): Lit | undefined => {
	const runs: [number, number, number, number, number, number][] = [];
	let n = 0;
	let [x, y] = [0, 0];
	const full = new Uint8Array(w);
	for (let top = 0; top < h; top += TALL) {
		const low = Math.min(h, top + TALL);
		full.fill(0);
		for (let j = top; j < low; j++)
			for (let i = 0, p = j * w; i < w; i++, p++)
				if (role[p] >= least && role[p] <= most) {
					full[i] = 1;
					n++;
				}
		for (let i = 0; i < w; i++) {
			if (!full[i]) continue;
			let end = i + 1;
			for (let k = end; k < w && k < end + APART; k++) if (full[k]) end = k + 1;
			if (x + end - i > w) [x, y] = [0, y + TALL];
			runs.push([x, y, end - i, low - top, i, top]);
			x += end - i;
			i = end;
		}
	}
	const sheet = sheetOf(w, y + TALL);
	if (!sheet) return;
	const px = sheet.x.createImageData(w, y + TALL);
	const lit: Lit = { sheet, px, runs, at: new Uint32Array(n), way: new Uint16Array(n), swell: new Uint8Array(n), has: new Uint8Array(8 * n) };
	let k = 0;
	for (const [sx, sy, wide, tall, vx, vy] of runs)
		for (let j = 0; j < tall; j++)
			for (let i = 0, at = (vy + j) * w + vx; i < wide; i++, at++) {
				const is = role[at];
				if (is < least || is > most) continue;
				const p = 4 * at;
				lit.at[k] = 4 * ((sy + j) * w + sx + i) + 3;
				lit.way[k] = 256 * is + map[p];
				lit.swell[k] = map[p + 1];
				for (let c = 0; c < 4; c++) {
					lit.has[8 * k + c] = first[p + c];
					lit.has[8 * k + 4 + c] = second[p + c];
				}
				k++;
			}
	return lit;
};

/** Each px with as much of either picture as the tables give it (by `way`), times the swell where it is: together they are
 *  one light, and where one gives way to the other the two add up. `gleams`, if there are any, is how bright its colour is
 *  against the picture's own, by what the px is and where in the swell (256 × the one + the other). */
export const light = ({ sheet, px: { data }, px, at, way, swell, has }: Lit, first: Float32Array, second: Float32Array, swells: Float32Array, gleams?: Float32Array) => {
	for (let i = 0, p = 0; i < at.length; i++, p += 8) {
		const s = swells[swell[i]];
		const a = Math.min(1, first[way[i]] * s) * has[p + 3];
		const b = Math.min(1, second[way[i]] * s) * has[p + 7];
		const all = a + b;
		const q = at[i];
		data[q] = all;
		if (all < 0.5) continue;
		data[q - 3] = (a * has[p] + b * has[p + 4]) / all;
		data[q - 2] = (a * has[p + 1] + b * has[p + 5]) / all;
		data[q - 1] = (a * has[p + 2] + b * has[p + 6]) / all;
		if (!gleams) continue;
		const g = gleams[(way[i] & 0xff00) + swell[i]];
		data[q - 3] *= g;
		data[q - 2] *= g;
		data[q - 1] *= g;
	}
	sheet.x.putImageData(px, 0, 0);
};

/** the runs back where they belong, the view's own top at `top` px of the canvas */
export const lay = (ctx: CanvasRenderingContext2D, { sheet, runs }: Lit, top: number) => {
	for (const [sx, sy, wide, tall, x, y] of runs) ctx.drawImage(sheet.c, sx, sy, wide, tall, x, top + y, wide, tall);
};
