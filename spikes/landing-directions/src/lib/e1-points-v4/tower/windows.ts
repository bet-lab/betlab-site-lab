// The windows of the building that writes the years: which of them are lit, and how. A year is four digits of 5 × 7
// windows with a dark column between two of them. Around it stand a few windows where somebody is still at work, each
// lit for a while and dark again. A window does not switch as a sign does: each has its own moment, some lamps stutter
// as they come on, and all overshoot a little before they settle.

/** windows across a year, and down it */
export const YEAR = { w: 23, h: 7 } as const;

const DIGITS = [
	'01110 10001 10001 10001 10001 10001 01110',
	'00100 01100 00100 00100 00100 00100 01110',
	'01110 10001 00001 00010 00100 01000 11111',
	'01110 10001 00001 00110 00001 10001 01110',
	'00010 00110 01010 10010 11111 00010 00010',
	'11111 10000 11110 00001 00001 10001 01110',
	'00110 01000 10000 11110 10001 10001 01110',
	'11111 00001 00010 00100 00100 01000 01000',
	'01110 10001 10001 01110 10001 10001 01110',
	'01110 10001 10001 01111 00001 00010 01100'
].map((d) => d.split(' '));

/** Whether the window in this column (0…22) and row (0…6) of a year is one of its lit ones (year 0: none is). */
export const writes = (year: number, x: number, y: number): boolean => {
	if (!year || x < 0 || y < 0 || x >= YEAR.w || y >= YEAR.h || x % 6 === 5) return false;
	const digit = Math.floor(year / 10 ** (3 - Math.floor(x / 6))) % 10;
	return DIGITS[digit][y][x % 6] === '1';
};

/** a number of a window's own, 0…1, the same on every visit */
export const own = (x: number, y: number, k = 0): number => {
	let h = Math.imul(x + 101, 374761393) ^ Math.imul(y + 5003, 668265263) ^ Math.imul(k + 17, 2147483629);
	h = Math.imul(h ^ (h >>> 13), 1274126177);
	h = Math.imul(h ^ (h >>> 16), 2246822519);
	return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
};

/** The storeys are kept in a ring: a storey and the one this many above it share a place, and are never seen at once. */
export const RING = 256;
export const slot = (y: number) => ((y % RING) + RING) % RING;

// The photograph of the facade is ten bays wide and six storeys high over its ground floor: which of its windows are
// lit, and which are dark (bay, storey).
const LIT = '00 30 50 60 21 41 81 02 22 52 92 13 63 83 24 44 94 05 35 65'.split(' ');
const DARK = '10 20 40 70 80 90 01 11 31 51 61 71 91 12 32 62 82 03 23 53 73 93 04 34 54 64 74 15 25 75 85 95'.split(' ');
const code = (at: string) => +at[0] + 16 * +at[1];

/** For every window: the lit and the dark room of the photograph it shows, its tone, and how it is hung
 *  (1 turned left to right; from 2 on, how far a blind is drawn, 0…7). Four numbers a window. */
export const rooms = (cols: number): Uint8Array => {
	const out = new Uint8Array(cols * RING * 4);
	for (let y = 0; y < RING; y++)
		for (let x = 0; x < cols; x++) {
			const i = (y * cols + x) * 4;
			// never the room of the window beside it or below it
			const from = (of: string[], k: number, c: number) => {
				let n = Math.floor(own(x, y, k) * of.length);
				const near = [x ? out[i - 4 + c] : -1, y ? out[i - cols * 4 + c] : -1];
				for (let t = 0; t < 4 && near.includes(code(of[n])); t++) n = (n + 7) % of.length;
				return code(of[n]);
			};
			out[i] = from(LIT, 1, 0);
			out[i + 1] = from(DARK, 2, 1);
			out[i + 2] = Math.floor(own(x, y, 3) * 256);
			const blind = own(x, y, 5) < 0.3 ? 1 + Math.floor(own(x, y, 6) * 5) : 0;
			out[i + 3] = (own(x, y, 4) < 0.5 ? 1 : 0) + blind * 2;
		}
	return out;
};

/** The light of a lamp `t` s after its switch was pressed; `k`: the lamp's own number. */
const rise = (t: number, k: number): number => {
	if (t <= 0) return 0;
	// four in ten stutter: a flash, dark again, then on
	if (k < 0.4) {
		const gap = 0.09 + k * 0.3;
		if (t < 0.045) return 0.55;
		if (t < 0.045 + gap) return 0.08;
		t -= 0.045 + gap;
	}
	// on in a twelfth of a second, a little brighter than it stays
	return Math.min(1, t / 0.08) * (1 + 0.24 * Math.exp(-t / 0.22));
};
/** … and of one that was switched off: at once, but for its afterglow. */
const fall = (t: number): number => (t <= 0 ? 1 : 0.55 * Math.exp(-t / 0.05) + 0.45 * Math.exp(-t / 0.22));

/** level 1 as it is written into the texture */
export const FULL = 180;

/** The lamps of the storeys in sight, as the wall reads them (one number a window, `FULL` for a lit one). */
export class Lamps {
	readonly data: Uint8Array;
	private want: Float32Array;
	private from: Float32Array;
	private at: Float32Array;
	/** the storey that has each place of the ring now */
	private who = new Int32Array(RING).fill(-1e9);
	/** some lamp was still changing when last looked at */
	moving = true;

	constructor(readonly cols: number) {
		this.data = new Uint8Array(cols * RING);
		this.want = new Float32Array(cols * RING);
		this.from = new Float32Array(cols * RING);
		this.at = new Float32Array(cols * RING);
	}

	private level(i: number, x: number, y: number, time: number): number {
		const to = this.want[i], from = this.from[i], t = time - this.at[i];
		if (t > 1.6) return to;
		return to > from ? from + (to - from) * rise(t, own(x, y, 9)) : to + (from - to) * fall(t);
	}

	/**
	 * Looks at the storeys from `top` to `end`: `aim` says how bright each window should be (0…1), `wait` how long
	 * a change of it holds back (s). A storey that has just come into sight stands as it should be. `calm`: every
	 * change is at once. Answers whether anything is not as it was.
	 */
	look(top: number, end: number, time: number, aim: (x: number, y: number) => number, wait: (x: number, y: number, on: boolean) => number, calm = false): boolean {
		const { cols, want, from, at, who, data } = this;
		let changed = false;
		this.moving = false;
		for (let y = Math.floor(top); y <= end; y++) {
			const s = slot(y), fresh = who[s] !== y || calm;
			who[s] = y;
			for (let x = 0; x < cols; x++) {
				// as the list of what is wanted keeps it, or no level but 0 and 1 would ever be the one it was
				const i = s * cols + x, to = Math.fround(aim(x, y));
				if (fresh) {
					want[i] = from[i] = to;
					at[i] = -10;
				} else if (to !== want[i]) {
					from[i] = this.level(i, x, y, time);
					want[i] = to;
					at[i] = time + wait(x, y, to > from[i]);
				}
				const v = Math.min(255, Math.round(this.level(i, x, y, time) * FULL));
				if (time - at[i] < 1.6) this.moving = true;
				if (data[i] !== v) {
					data[i] = v;
					changed = true;
				}
			}
		}
		return changed;
	}

	/** Every storey is new again (a picture that starts over). */
	clear() {
		this.who.fill(-1e9);
	}
}

/** How bright a window is where somebody is still at work (0: dark). Each is lit for a while, twelve to thirty
 *  seconds long, and only a few at a time. */
export const late = (x: number, y: number, time: number, share = 0.03): number => {
	const turn = Math.floor(time / (12 + 18 * own(x, y, 7)) + own(x, y, 8) * 9);
	return own(x, y, 40 + (turn % 60)) < share ? 0.5 + 0.3 * own(x, y, 10) : 0;
};
