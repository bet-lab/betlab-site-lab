// Two references set in dots: as somebody typed them, with one figure wrong, and as the public record has them. The
// type is the site's own; it is drawn on a canvas once and read back as places for the dots.
import type { Numbers } from '../dots/field.js';

/** papers of the lab (site/works.ts, and their DOIs in the public record); `typed` is a test input */
const papers = [
	{
		title: ['Exergy analysis of a hybrid', 'ground-source heat pump system'],
		tall: ['Exergy analysis of', 'a hybrid ground-source', 'heat pump system'],
		venue: 'Applied Energy',
		year: '2017',
		typed: '2019',
		doi: '10.1016/j.apenergy.2017.06.076'
	},
	{
		title: ['Exergy analysis for', 'unsteady-state heat conduction'],
		tall: ['Exergy analysis for', 'unsteady-state', 'heat conduction'],
		venue: 'Int. J. Heat and Mass Transfer',
		year: '2018',
		typed: '2013',
		doi: '10.1016/j.ijheatmasstransfer.2017.09.057'
	}
];

/** dots a row and rows a paper of the sheet */
const W = 256, ROWS = 128;
export type Type = {
	sheet: Numbers;
	/** where the wrong figures stand (x of the first paper's, of the second's) and half the width of the block, in the world's units */
	slip: [number, number, number];
	/** a dot's diameter (CSS px) */
	dot: number;
};

type At = [x: number, y: number];

/** Lays both papers out for a picture whose shorter side is 2 · unit px, for `count` dots. `band`: wide and low. */
export const setType = (face: string, count: number, unit: number, halfWidth: number, band: boolean, tall: boolean): Type | null => {
	const cv = document.createElement('canvas'), g = cv.getContext('2d', { willReadFrequently: true });
	if (!g) return null;
	// the block's half width and height, and a canvas that holds it, two of its pixels to one of the page's
	const wide = band ? Math.min(1.3, halfWidth * 0.44) : Math.min(0.84, halfWidth - (tall ? 0.15 : 0.1)), high = 0.86, z = 2;
	cv.width = Math.ceil(wide * 2.16 * unit * z);
	cv.height = Math.ceil(high * 2 * unit * z);
	const X = (px: number) => px / z / unit - wide * 1.08, Y = (px: number) => high - px / z / unit;
	const font = (weight: number, size: number) => `${weight} ${size * unit * z}px ${face}`;

	const pitch = Math.max(1.1, Math.min(1.5, unit / 275));
	/** the places the ink of a drawing holds, on a close lattice */
	const read = (draw: () => void): At[] => {
		g.clearRect(0, 0, cv.width, cv.height);
		draw();
		const px = g.getImageData(0, 0, cv.width, cv.height).data, out: At[] = [];
		const sx = pitch * z, sy = sx * 0.866;
		for (let j = 0, y = 0; y < cv.height; j++, y = j * sy)
			for (let x = (j % 2) * sx * 0.5; x < cv.width; x += sx)
				if (px[(Math.floor(y) * cv.width + Math.floor(x)) * 4 + 3] > 118) out.push([X(x), Y(y)]);
		return out;
	};

	const data = new Float32Array(W * ROWS * 2 * 4), slip: [number, number, number] = [0, 0, wide];
	const slots = Math.min(Math.floor(count / 2), (W * ROWS) / 2);
	g.fillStyle = '#fff';
	papers.forEach((p, k) => {
		const lines = tall ? p.tall : p.title;
		g.textBaseline = 'alphabetic';
		/** the size at which a line fills this width */
		const fit = (text: string[], weight: number, width: number, most: number) => {
			g.font = font(weight, 0.1);
			return Math.min(most, (0.1 * width * unit * z) / Math.max(...text.map((l) => g.measureText(l).width)));
		};
		const left = wide * 0.08 * unit * z, at = (y: number) => (high - y) * unit * z;
		const title = fit(lines, 480, wide * 2, band ? 0.2 : 0.15), venue = fit([p.venue], 460, wide * 2, band ? 0.13 : 0.098);
		const figure = band ? 0.52 : tall ? 0.36 : 0.47, doi = fit([p.doi], 500, wide * 2, band ? 0.092 : 0.070);
		const start = band ? 0.66 : tall ? 0.70 : 0.62, lead = title * 1.2;
		const under = start - lead * (lines.length - 1), venueAt = under - venue * 1.75, yearAt = venueAt - figure * 1.0, doiAt = yearAt - doi * 2.1;
		const fixed = p.year.slice(0, -1);
		const yearFont = font(400, figure);
		g.font = yearFont;
		const digit = left + g.measureText(fixed).width, digitWide = g.measureText(p.year.slice(-1)).width;
		slip[k] = X(digit + digitWide / 2);

		const same = read(() => {
			g.font = font(480, title);
			lines.forEach((l, i) => g.fillText(l, left, at(start - lead * i)));
			g.font = font(460, venue);
			g.fillText(p.venue, left, at(venueAt));
			g.font = yearFont;
			g.fillText(fixed, left, at(yearAt));
			g.font = font(500, doi);
			g.fillText(p.doi, left, at(doiAt));
		});
		const figureOf = (s: string) =>
			read(() => {
				g.font = yearFont;
				g.fillText(s, digit, at(yearAt));
			});
		const typed = figureOf(p.typed.slice(-1)), true_ = figureOf(p.year.slice(-1));
		// ours: a place, and the one it has on record; the record: its place, and whether ours is wrong there
		const ours: [number, number, number, number][] = same.map(([x, y]) => [x, y, x, y]);
		for (let i = 0; i < Math.max(typed.length, true_.length); i++) {
			const a = typed[Math.floor((i * typed.length) / Math.max(typed.length, true_.length))];
			const b = true_[Math.floor((i * true_.length) / Math.max(typed.length, true_.length))];
			ours.push([a[0], a[1], b[0], b[1]]);
		}
		const record: [number, number, number, number][] = [
			...same.map(([x, y]): [number, number, number, number] => [x, y, 0, 0]),
			...true_.map(([x, y]): [number, number, number, number] => [x, y, 1, 0])
		];
		for (const list of [ours, record]) list.sort((a, b) => a[0] - b[0]);
		for (let i = 0; i < slots; i++) {
			data.set(ours[Math.floor((i * ours.length) / slots)], (k * W * ROWS + i * 2) * 4);
			data.set(record[Math.floor((i * record.length) / slots)], (k * W * ROWS + i * 2 + 1) * 4);
		}
	});
	return { sheet: { w: W, h: ROWS * 2, data, per: 4 }, slip, dot: pitch * 1.22 };
};

/** the sheet before the type has been set: every dot at the middle */
export const blank = (): Numbers => ({ w: 1, h: 1, data: new Float32Array(4), per: 4 });
