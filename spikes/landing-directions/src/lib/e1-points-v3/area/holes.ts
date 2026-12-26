// How much has to be drilled for a hospital that is heated from the ground? That hangs on one property of the ground, how
// well it carries heat, and nobody can see it. So one hole is drilled first, and warm water goes round in it for three
// days: the better the ground carries the heat away, the less the water warms.
//
// What fits the measured water best at an hour is the best guess, and around it lies all that can still be believed: a
// hundred grounds that are equally likely, close together where the likelihood is high. Whoever drills for the best guess
// drills too little in up to half of the cases. Whoever drills for 95 or 99 of the hundred is safe, and pays for what is
// not known yet; the longer the test runs, the less that is. How fast they draw together follows the lab's own paper on
// the test (Applied Energy 209, 2018, table 4), which gives the range that holds with 95 of 100 certain; the picture
// shows the span of all hundred, and that is a little wider. That a best guess comes from least squares, and wanders with
// the warmth of the days, is from there too.
import { clamp } from './math.js';

export const HOURS = 72, GROUNDS = 100;
/** how deep a hole is, m; the most of them that one of the grounds takes */
export const DEEP = 150, MOST = 37;
/** what a metre of hole costs with its pipes in it, in ten thousand won: 12.76 million won for one of 200 m */
export const METRE = 1276 / 200;
/** how well the poorest and the best ground carry heat, and the one the test is made in, W/m·K */
export const POOR = 1.2, GOOD = 3.5, OURS = 1.92;
/** The length the hospital takes, in holes, in a ground that carries `k`: the water is still warm enough after twenty
 *  winters. A curve through what has been worked out for 1.2, 1.3 … 3.5, which it meets within a hundredth of a hole. */
const [A, B, C] = [3.71831, -0.61231, 0.0238362];
export const takes = (k: number) => Math.exp(A + Math.log(k) * (B + C * Math.log(k)));
/** and the ground that takes so much */
export const carries = (holes: number) => Math.exp((-B - Math.sqrt(B * B - 4 * C * (A - Math.log(holes)))) / (2 * C));

/** the heat that goes into the hole on a metre of it, W; what a cubic metre of ground takes to warm by a degree, J; how
 *  wide the hole is on either side, m; what stands between the water and the ground, m·K/W; how warm the ground is, °C */
const HEAT = 50, HOLDS = 2.2e6, HALF = 0.075, BETWEEN = 0.12, START = 15;

/** the exponential integral E₁ (Abramowitz and Stegun 5.1.53 and 5.1.56) */
function e1(x: number): number {
	if (x <= 1) return -Math.log(x) - 0.57721566 + x * (0.99999193 + x * (-0.24991055 + x * (0.05519968 + x * (-0.00976004 + x * 0.00107857))));
	return (Math.exp(-x) / x) * ((x * x + 2.334733 * x + 0.250621) / (x * x + 3.330657 * x + 1.681534));
}
const spread = (r: number, h: number, k: number) => e1((r * r * HOLDS) / (4 * k * h * 3600));
/** how much warmer the ground is `r` m from the middle of the hole, `h` hours after the warm water has set out, K */
export const warmer = (r: number, h: number, k = OURS) => (h > 0 ? (HEAT / (4 * Math.PI * k)) * spread(r, h, k) : 0);
/** at first the water and the hole warm themselves: how much of it is there after `h` hours */
const there = (h: number) => 1 - Math.exp(-h / 0.9);
/** the water in the hole after `h` hours in a ground that carries `k`, °C */
export const water = (k: number, h: number) => (h < 1 / 60 ? START : START + (warmer(HALF, h, k) + HEAT * BETWEEN) * there(h));
/** the water as it is measured: the sun on the pipes over the ground makes it a little warmer by day than by night. The
 *  test sets out at eleven at night, as the lab's own did, so that they are warmest fifteen hours later */
export const read = (h: number) => water(OURS, h) + (0.07 * Math.cos((2 * Math.PI * (h - 15)) / 24) + 0.03 * Math.sin(h * 2.4)) * (1 - Math.exp(-h / 6));

/** What fits best what has been measured in `h` hours, by least squares: the slope of the water's warmth over the
 *  exponential integral. The first hours are left out, which tell of the hole and not of the ground. */
function fitted(h: number): number {
	let n = 0, sx = 0, sy = 0, sxx = 0, sxy = 0;
	for (let t = Math.min(14, 0.4 * h); t <= h; t += 0.25) {
		const x = spread(HALF, t, 2), y = (read(t) - START) / there(t);
		n++;
		sx += x;
		sy += y;
		sxx += x * x;
		sxy += x * y;
	}
	return clamp(((HEAT / (4 * Math.PI)) * (n * sxx - sx * sx)) / (n * sxy - sx * sy), POOR, GOOD);
}
/** how far off the best guess may still be, as a share of it, with 95 of 100 certain; and how much what is measured counts
 *  by then: the first hours have little to say of the ground */
const off = (h: number) => 0.025 + 0.665 * Math.exp(-h / 23), counts = (h: number) => 1 - Math.exp(-((h / 8) ** 2));
/** the hour from which on there is a best guess that is worth the name; until then it is the middle of what is possible */
export const GUESSED = 12;

const CELLS = 460, CELL = (GOOD - POOR) / CELLS;
export type Hour = {
	/** how well each of the hundred carries heat, the best first, and the length it takes, in holes */
	k: readonly number[];
	need: readonly number[];
	/** the best guess, W/m·K, the holes it takes, and for how many of the hundred they are enough */
	best: number;
	guess: number;
	half: number;
	/** the smallest number of holes that is enough for at least 95 of them, and for at least 99; and for how many it is */
	drill: readonly [number, number];
	enough: readonly [number, number];
	/** how close the hundred lie at a ground that carries `k`: so many of them to a hole's length; and where they lie closest */
	close: (k: number) => number;
	most: number;
};
export const hours: readonly Hour[] = Array.from({ length: HOURS + 1 }, (_, h) => {
	const fit = h < 4 ? 2 : fitted(h), sure = (1.96 / (fit * off(h))) ** 2 * counts(h), likely = (k: number) => Math.exp(-0.5 * sure * (k - fit) ** 2);
	const cells = Array.from({ length: CELLS }, (_, i) => likely(POOR + (i + 0.5) * CELL)), all = cells.reduce((a, b) => a + b, 0);
	// as many of the hundred in every tenth of what is believed
	let i = 0, past = 0;
	const k = Array.from({ length: GROUNDS }, (_, j) => {
		const want = ((j + 0.5) / GROUNDS) * all;
		while (past + cells[i] < want) past += cells[i++];
		return POOR + (i + (want - past) / cells[i]) * CELL;
	}).reverse();
	const need = k.map(takes), best = h < GUESSED ? (k[GROUNDS / 2 - 1] + k[GROUNDS / 2]) / 2 : fit, guess = Math.ceil(takes(best)), upTo = (n: number) => need.filter((m) => m <= n).length;
	const drill = [Math.ceil(need[94]), Math.ceil(need[98])] as const;
	const close = (k: number) => ((GROUNDS * likely(k)) / (all * CELL)) * (k / (-takes(k) * (B + 2 * C * Math.log(k))));
	return { k, need, best, guess, half: upTo(guess), drill, enough: [upTo(drill[0]), upTo(drill[1])], close, most: Math.max(...cells.map((_, i) => close(POOR + (i + 0.5) * CELL))) };
});
