// The warm air that is shut in down in the street (`?env=a`), seen as a thin mist of it would be: the further a line of sight
// runs through it, before it meets a wall or the ground or comes out over the roofs, the warmer the photograph is there. At
// the corners of the two blocks that way is nothing and toward the vanishing point it is longest, so the warmth lies in the
// street and has no edge of its own. It turns slowly on itself, as air does that the wind only passes over: up there with the
// wind, down on the ground against it. And the wind that comes into the street pushes it on, from the mouth to the far end.
import { EYE, FRONT, HALF } from './street-wind-air.js';

/** how high up the air is shut in, m: to about the eaves */
const LID = 17;
/** no line of sight is followed further than this, m */
const END = 170;
/** along so many metres of it, 63 % of its colour is there */
const THICK = 44;
/** its colour, and how much of the photograph that covers at the most */
export const COLOUR = [232, 116, 42] as const;
const MOST = 0.47;
/** it is so much thicker and thinner in places, and those go round once in so many seconds (twice the story's round: two of
 *  each lie across from one another, so half a turn closes it) */
const [UNEVEN, ROUND_IN] = [0.3, 52];
/** where the wind that comes in meets it, over so many metres the one goes over into the other */
const SOFT = 14;
/** of a way that goes on so many metres from where the first of the warm air is left: its length, each metre for as much of that
 *  air as there is */
const behind = (m: number) => (m <= 0 ? 0 : m < SOFT ? (m * m) / (2 * SOFT) : m - SOFT / 2);

/** the mouth of the street, in cells: all lines of sight that go into it */
const [COLS, ROWS] = [56, 136];
type Lines = {
	/** how far off each ends, m; and how much longer it is for not lying straight ahead */
	end: Float32Array;
	slant: Float32Array;
	/** where round the middle of the street it runs, rad, and how much of the unevenness is there */
	turn: Float32Array;
	swing: Float32Array;
	/** how fast the wind that comes in is there, of the street's: quicker in the middle than along the walls and the ground */
	pace: Float32Array;
};
let lines: Lines | undefined;
const linesOf = (): Lines => {
	if (lines) return lines;
	const [end, slant, turn, swing, pace] = Array.from({ length: 5 }, () => new Float32Array(COLS * ROWS));
	for (let j = 0, at = 0; j < ROWS; j++)
		for (let i = 0; i < COLS; i++, at++) {
			/** which way it lies, to the side and down: so much on every metre */
			const x = (((i + 0.5) / COLS) * 2 - 1) * (HALF / FRONT);
			const y = ((j + 0.5) / ROWS) * (LID / FRONT) - (LID - EYE) / FRONT;
			slant[at] = Math.hypot(1, x, y);
			end[at] = Math.min(END, HALF / Math.abs(x), y > 0 ? EYE / y : (LID - EYE) / -y);
			// (about half way through it)
			const z = (FRONT + Math.min(end[at], 46)) / 2;
			const [u, v] = [(x * z) / HALF, (EYE - y * z - LID / 2) / (LID / 2)];
			const r = Math.min(1, Math.hypot(u, v));
			turn[at] = Math.atan2(v, u) * 2 - 3.4 * r;
			swing[at] = UNEVEN * 4 * r * (1 - r);
			pace[at] = 1.25 - 0.6 * Math.min(1, Math.max(Math.abs(u), Math.abs(v))) ** 2;
		}
	return (lines = { end, slant, turn, swing, pace });
};

export type Heat = {
	/** the warmth, on the canvas: the vanishing point and the wide of 1 m that is 1 m away, px; the time, s; how far the wind has
	 *  pushed it, m; and how much of it there is, 0–1 */
	draw(to: CanvasRenderingContext2D, wide: number, cx: number, cy: number, k: number, t: number, way: number, much: number): void;
};
export const makeHeat = (): Heat => {
	const c = document.createElement('canvas');
	[c.width, c.height] = [COLS, ROWS];
	const small = c.getContext('2d');
	const im = small?.createImageData(COLS, ROWS);
	if (im) for (let at = 0; at < COLS * ROWS; at++) im.data.set(COLOUR, at * 4);
	return {
		draw(to, wide, cx, cy, k, t, way, much) {
			if (!small || !im || much <= 0.004) return;
			const { end, slant, turn, swing, pace } = linesOf();
			const now = (t / ROUND_IN) * 4 * Math.PI;
			for (let at = 0; at < COLS * ROWS; at++) {
				// so far into the street the first of it is left on this line (at first before the mouth: all of the line has it)
				const from = way * pace[at] - SOFT;
				const long = behind(end[at] - FRONT - from) - behind(-from);
				im.data[at * 4 + 3] = 255 * MOST * much * (1 - Math.exp(((-long * slant[at]) / THICK) * (1 + swing[at] * Math.sin(turn[at] + now))));
			}
			small.putImageData(im, 0, 0);
			const s = to.canvas.width / wide;
			to.setTransform(s, 0, 0, s, 0, 0);
			to.imageSmoothingEnabled = true;
			to.imageSmoothingQuality = 'high';
			to.drawImage(c, cx - (HALF / FRONT) * k, cy - ((LID - EYE) / FRONT) * k, ((2 * HALF) / FRONT) * k, (LID / FRONT) * k);
		}
	};
};
