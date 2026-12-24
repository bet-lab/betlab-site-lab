// A hundred ways the night may go, from ten in the evening to eight: how cold it gets outside, how the wind blows, how fast
// the building cools and how fast its heating warms it. How warm the room is in each of them comes from one small model.
// (Here by itself, for what needs the nights and not the picture of the first place.)
import { mulberry32 } from './cloud.js';
import { clamp, mix, smooth } from './ease.js';

/** how many nights, at how many moments each is kept, and how long it is (h, from 22:00 to 08:00) */
export const MANY = 100, STEPS = 96, HOURS = 10;
/** what the thermostat keeps, and from where on a room counts as warm (°C) */
export const SET = 21, WARM = 20;
/** when the heating comes on, in hours after 22:00: as it always did, and as it is chosen — the latest quarter of an
 *  hour, and so the least heat, that leaves `ENOUGH` of the nights with a warm morning */
export const USUAL = 8.5, CHOSEN = 7, ENOUGH = 95;
/** how far a reader can move it */
export const REACH: [number, number] = [5.5, 9.25];

type Night = { low: number; tau: number; pow: number; set: number; wander: number[] };
export const nights: Night[] = (() => {
	const rand = mulberry32(53), gauss = () => Math.sqrt(-2 * Math.log(Math.max(rand(), 1e-9))) * Math.cos(2 * Math.PI * rand());
	return Array.from({ length: MANY }, () => ({
		// the coldest it gets outside · how slowly the building cools (h) · how fast the heating warms it (°C an hour) · where
		// its thermostat really stops · what people and the wind add and take
		low: Math.max(-16, Math.min(8, -4 + 7 * gauss())),
		tau: 30 * Math.exp(0.06 * gauss()),
		pow: 3.6 * Math.exp(0.06 * gauss()),
		set: SET + 0.3 * (rand() - 0.5),
		wander: Array.from({ length: 18 }, gauss)
	}));
})();

/** steps of the model between two that are kept */
const SUB = 4;
/** The room's temperature through every one of the nights if the heating comes on at `start` (h after 22:00). */
export function nightsWith(start: number, out: Float32Array = new Float32Array(MANY * STEPS)): Float32Array {
	const dt = HOURS / (STEPS - 1) / SUB, warmUp = 1 - Math.exp(-dt / 0.3);
	nights.forEach((f, i) => {
		let x = SET, heat = 0;
		out[i * STEPS] = x;
		for (let k = 1; k <= (STEPS - 1) * SUB; k++) {
			const t = k * dt, cold = 3 + (f.low - 3) * smooth(0, 5, t), q = t * 1.6, a = Math.floor(q);
			// the radiators take their time to get hot, and the valve closes as the room comes near what is asked
			const want = t > start ? clamp((f.set + 0.12 - x) / 0.7) : 0;
			heat += (want - heat) * warmUp;
			x += dt * ((cold - x) / f.tau + f.pow * heat + 0.55 * mix(f.wander[a], f.wander[a + 1], q - a) * (1 - 0.45 * heat));
			if (k % SUB === 0) out[i * STEPS + k / SUB] = x;
		}
	});
	return out;
}
/** in how many of the nights the room is warm in the morning then */
export const warmWith = (start: number) => nightsWith(start).filter((x, i) => i % STEPS === STEPS - 1 && x >= WARM).length;

/** How warm the room is at an hour before any heating in the mildest of the nights, or in the bitterest. */
export const endOf = (hour: number, mild: boolean) => {
	const t = nightsWith(HOURS + 1), k = Math.round((hour / HOURS) * (STEPS - 1)), all = nights.map((_, i) => t[i * STEPS + k]);
	return mild ? Math.max(...all) : Math.min(...all);
};
