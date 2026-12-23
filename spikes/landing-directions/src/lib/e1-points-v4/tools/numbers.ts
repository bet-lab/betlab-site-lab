// The tools' answers (data.ts) as sheets of numbers the pictures read, and the state of the heat pump at a moment.
import type { Numbers } from '../dots/field.js';
import { CYCLE, DAYS, FIELD, HOMES, NEWCOMER, POLES, POLES_AT } from './data.js';

const bytes = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

/** Hourly values drawn as a smooth line: `per` readings an hour, through every value (Catmull–Rom), round and round. */
const smooth = (from: Uint8Array, per: number): Float32Array => {
	const n = from.length, out = new Float32Array(n * per);
	const at = (i: number) => from[(i + n) % n] / 255;
	for (let i = 0; i < n; i++) {
		const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
		for (let k = 0; k < per; k++) {
			const u = k / per;
			out[i * per + k] = 0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u * u * u);
		}
	}
	return out;
};

const pair = (a: Float32Array, b: Float32Array, w: number): Numbers => {
	const data = new Float32Array(a.length * 2);
	for (let i = 0; i < a.length; i++) {
		data[i * 2] = a[i];
		data[i * 2 + 1] = b[i];
	}
	return { w, h: a.length / w, data, per: 2 };
};

/** a day a row, 96 readings: what happened, what was forecast */
export const days = () => pair(smooth(bytes(DAYS.real), 4), smooth(bytes(DAYS.ahead), 4), 96);

/** a building a row, 672 readings over two weeks; the ninth and tenth are the new building, real and forecast */
export const homes = (): Numbers => {
	const all = bytes(HOMES), rows = Array.from({ length: 8 }, (_, i) => all.subarray(i * 336, (i + 1) * 336));
	const lines = [...rows, bytes(NEWCOMER.real), bytes(NEWCOMER.ahead)].map((r) => smooth(r, 2));
	const data = new Float32Array(672 * lines.length);
	lines.forEach((l, i) => data.set(l, i * 672));
	return { w: 672, h: lines.length, data, per: 1 };
};

/** The temperature as a height: what differs across the room is drawn larger than the swing of the day, which lifts it
 *  all at once. The field and the sensors go through the same. */
const lift = (data: Uint8Array, places: number): Uint8Array => {
	const room = bytes(FIELD), out = new Uint8Array(data.length);
	for (let h = 0; h < 24; h++) {
		const mean = room.subarray(h * 625, (h + 1) * 625).reduce((n, x) => n + x, 0) / 625;
		for (let i = h * places; i < (h + 1) * places; i++) out[i] = Math.min(255, Math.max(0, 135 + 0.42 * (mean - 128) + 1.75 * (data[i] - mean)));
	}
	return out;
};

/** an hour a row, 625 places */
export const field = (): Numbers => ({ w: 625, h: 24, data: lift(bytes(FIELD), 625), per: 1 });

/** the eight sensors: a row an hour */
export const poles = (): Numbers => ({ w: 8, h: 24, data: lift(bytes(POLES), 8), per: 1 });
export const polesAt = new Float32Array(POLES_AT.flat());

/** The heat pump at an outdoor temperature (°C): the columns of CYCLE. */
export const cycle = (out: number): number[] => {
	const i = Math.min(CYCLE.length - 2, Math.max(0, Math.floor((out - CYCLE[0][0]) / 4)));
	const u = (out - CYCLE[i][0]) / 4;
	return CYCLE[i].map((x, k) => x + (CYCLE[i + 1][k] - x) * u);
};
