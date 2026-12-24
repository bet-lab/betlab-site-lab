// The opened building when it is asked about tomorrow (the area of decisions under uncertainty): every room is one of the
// mornings that may come. They are the landing's nights (engine/nights.ts), each as cold and as windy as it is there, and
// a room is as warm as its night has left it. The night runs from ten in the evening to eight; with the heating on at the
// usual hour few of the rooms are warm by then. It is run back, the heating comes on earlier, and nearly all of them are.
import { mulberry32 } from '../engine/cloud.js';
import { clamp, mix, smooth, smoother } from '../engine/ease.js';
import { CHOSEN, HOURS, MANY, nights, nightsWith, STEPS, USUAL, WARM } from '../engine/nights.js';
import type { Numbers } from '../dots/field.js';
import { PLANT, ROOMS } from './plan.js';

/** s since the area was lit: the night sets out, it is eight, it is run back, the heating is on earlier, it is eight again,
 *  and (for who stays) the next evening */
export const TALE = { set: 0.4, eight: 3.7, back: 5.2, early: 6.3, again: 6.35, done: 9, round: 15 };
/** the hour it is run back to (h after 22:00) */
const AGO = CHOSEN - 0.35;

const N = ROOMS.length;
/** which room has which night: one of many orders, that leaves the few warm ones spread over the building */
const SEED = 3712;
/** the rooms that have a morning: all but the shaft and the plant */
const those = ROOMS.map((_, i) => i).filter((i) => ROOMS[i][3] !== 2 && i !== PLANT);

const last = (t: Float32Array, i: number) => t[i * STEPS + STEPS - 1];
/** °C in a night at an hour */
const warmth = (t: Float32Array, i: number, hour: number) => {
	const x = clamp(hour / HOURS) * (STEPS - 1), k = Math.min(STEPS - 2, Math.floor(x));
	return mix(t[i * STEPS + k], t[i * STEPS + k + 1], x - k);
};

/** the nights with the heating on at the usual hour, and at the chosen one */
let ran: { usual: Float32Array; chosen: Float32Array; of: number[] } | undefined;
const run = () => {
	if (ran) return ran;
	const usual = nightsWith(USUAL), chosen = nightsWith(CHOSEN);
	// There are fewer rooms than nights: the nights are put in the order of their mornings, and from equal shares of them the
	// middle one is taken, so that as large a part of the rooms is warm as of the hundred. Which room has which says nothing.
	const order = nights.map((_, i) => i).sort((a, b) => last(usual, b) - last(usual, a));
	const some = those.map((_, k) => order[Math.floor(((k + 0.5) / those.length) * MANY)]), rand = mulberry32(SEED);
	for (let i = some.length - 1; i > 0; i--) {
		const j = Math.floor(rand() * (i + 1));
		[some[i], some[j]] = [some[j], some[i]];
	}
	const of = new Array<number>(N).fill(-1);
	those.forEach((room, k) => (of[room] = some[k]));
	return (ran = { usual, chosen, of });
};

/** the hour (h after 22:00) at a time of the tale, and whether the heating is on early in it */
const hourAt = (s: number) =>
	s < TALE.back ? HOURS * smooth(TALE.set, TALE.eight, s) ** 0.9 : s < TALE.again ? mix(HOURS, AGO, smoother(TALE.back, TALE.early, s)) : mix(AGO, HOURS, 1 - (1 - clamp((s - TALE.again) / (TALE.done - TALE.again))) ** 1.5);

/** Two rows of a texel a room for the drawing. */
export class Tomorrow {
	/** how high the warmth stands in it (share of its height; under -1 it has no morning), how much it is warm, how cold it
	 *  is, how much it is looked at · its night: how much snow, how the wind drives it, how fast it falls */
	readonly rows = new Float32Array(N * 8).fill(-2);
	/** how far the day has come (0 night, 1 eight o'clock), and h since the heating came on (below 0: it is off) */
	day = 0;
	fire = -1;
	/** the hour it is, and what stands beside the plant: the hours go by up to the one at which its heating comes on, and there
	 *  it stays (h after 22:00) */
	hour = 0;
	clock = 0;
	/** the hours that have gone by over all of its rounds */
	gone = 0;
	private temp = new Float32Array(N).fill(21);
	private seen = new Float32Array(N);

	constructor() {
		const { of } = run();
		for (const i of those) {
			// (a mild night has no snow, and not every cold one; the wind that cools the room drives what falls)
			const f = nights[of[i]], o = (N + i) * 4, wind = f.wander.reduce((a, b) => a - b, 0) / f.wander.length, wet = (Math.abs(f.wander[0]) * 7.3) % 1;
			this.rows[o] = f.low < 2.5 ? [0, 0.3, 0.75, 1][Math.floor(wet * 4)] : 0;
			this.rows[o + 1] = 0.1 + 2.6 * Math.max(-0.02, wind);
			this.rows[o + 2] = 0.75 + 1.2 * clamp(wind + 0.2);
		}
	}

	/** s since the area was lit; touched: the room under the pointer (-1 none), which runs ahead to its morning */
	step(s: number, dt: number, touched: number, calm: boolean) {
		const { usual, chosen, of } = run(), t = calm ? TALE.done : s % TALE.round, hour = hourAt(t), early = t > TALE.early, start = early ? CHOSEN : USUAL;
		// (who stays sees the day go, and it is evening again)
		const k = calm ? 1 : 1 - Math.exp(-dt / (t < TALE.set + 0.4 ? 0.28 : 0.09));
		this.day += (smooth(8.2, 9.9, hour) - this.day) * k;
		this.hour += (hour - this.hour) * k;
		this.gone += (hour + (calm ? 0 : Math.floor(s / TALE.round) * HOURS) - this.gone) * k;
		this.clock = t < TALE.back ? (hour < USUAL ? Math.floor(hour * 2) / 2 : USUAL) : mix(USUAL, CHOSEN, smoother(TALE.back, TALE.early, t));
		this.fire += ((hour < start ? Math.max(-1, (hour - start) * 2) : hour - start) - this.fire) * k;
		const d = this.rows;
		for (const i of those) {
			const is = touched === i, at = is ? HOURS : hour;
			this.temp[i] += (warmth(early ? chosen : usual, of[i], at) - this.temp[i]) * (is && !calm ? 1 - Math.exp(-dt / 0.3) : k);
			this.seen[i] += ((is ? 1 : 0) - this.seen[i]) * (calm ? 1 : 1 - Math.exp(-dt / 0.14));
			const x = this.temp[i], warm = smooth(WARM - 0.35, WARM + 0.1, x);
			d[i * 4] = mix(mix(-0.35, 0.34, clamp((x - 12) / (WARM - 12))), 1.5, warm);
			d[i * 4 + 1] = warm;
			d[i * 4 + 2] = clamp((WARM - x) / 8);
			d[i * 4 + 3] = this.seen[i];
		}
	}
}
