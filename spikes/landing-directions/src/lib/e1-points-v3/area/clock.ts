// A day in a home with panels on the roof and a battery, on a tariff that is cheap at night and dear in the
// evening. The controller reads how sunny tomorrow will be, and fills the battery when that is best: with the
// night's cheap electricity before a dull day, with the sun before a clear one. The other battery is on a timer
// and is filled every night, whatever the day will be.
import { clamp } from './math.js';

export const DAY = 24;
/** what the battery holds (kWh), the most it takes or gives in an hour, what is left of what is put in */
export const HOLDS = 9;
const MOST = 3;
export const KEEPS = 0.9;
/** the dear hours, the cheap hours, and what a kWh costs in each */
export const DEAR: [number, number] = [17, 22];
export const CHEAP: [number, number] = [23, 7];
export const price = (h: number) => (h >= DEAR[0] && h < DEAR[1] ? 300 : h >= CHEAP[0] || h < CHEAP[1] ? 100 : 180);
/** what the home uses, kWh in every hour of the day */
export const LOAD = [0.4, 0.35, 0.35, 0.35, 0.35, 0.4, 0.6, 0.9, 0.7, 0.45, 0.4, 0.4, 0.5, 0.4, 0.4, 0.5, 0.7, 1.2, 1.7, 1.9, 1.7, 1.4, 0.8, 0.5];
/** what the panels give at an hour of a clear day, kW */
export const sun = (h: number) => (h > 7.4 && h < 17.4 ? 3 * Math.sin(((h - 7.4) / 10) * Math.PI) ** 1.4 : 0);
export const sunOf = (h: number) => (h < 8 || h > 16 ? 0 : sun(h + 0.5));

export type Kept = { from: number; to: number; power: number; own: boolean };
export type Plan = {
	/** kWh by hour: from the sun at once, from the battery, bought for use, put into the battery from the sun and from the grid */
	direct: number[];
	back: number[];
	buy: number[];
	own: number[];
	fill: number[];
	/** what goes in at one hour and comes out at another */
	kept: Kept[];
	/** what is in the battery at the end of every hour, and the sun's part of it */
	level: number[];
	sunny: number[];
	/** what the day costs, and the sun that had nowhere to go, kWh */
	cost: number;
	spilt: number;
	dear: number;
};

/** puts a day together from what the battery does in every hour (kWh in, or out where it is below 0) */
function settle(clear: number, does: (h: number, level: number) => number): Plan {
	const zero = () => Array<number>(DAY).fill(0), p: Plan = { direct: zero(), back: zero(), buy: zero(), own: zero(), fill: zero(), kept: [], level: zero(), sunny: zero(), cost: 0, spilt: 0, dear: 0 };
	const held: [number, number, boolean][] = [];
	let level = 0;
	const days = 4;
	for (let t = 0; t < days * DAY; t++) {
		const h = t % DAY, last = t >= (days - 1) * DAY, pv = clear * sunOf(h), direct = Math.min(pv, LOAD[h]), rest = pv - direct, short = LOAD[h] - direct;
		let b = clamp(does(h, level), -Math.min(MOST, level, short), Math.min(MOST, (HOLDS - level) / KEEPS));
		if (Math.abs(b) < 1e-6) b = 0;
		const own = Math.min(rest, Math.max(0, b)), fill = Math.max(0, b) - own, back = Math.max(0, -b);
		level += (own + fill) * KEEPS - back;
		if (own > 1e-6) held.push([t, own * KEEPS, true]);
		if (fill > 1e-6) held.push([t, fill * KEEPS, false]);
		// what went in last comes out first
		for (let need = back; need > 1e-6 && held.length; ) {
			const top = held[held.length - 1], take = Math.min(need, top[1]);
			if (last) p.kept.push({ from: top[0] - (days - 1) * DAY, to: h, power: take, own: top[2] });
			need -= take;
			if ((top[1] -= take) < 1e-6) held.pop();
		}
		if (!last) continue;
		p.level[h] = level;
		p.sunny[h] = held.reduce((a, [, e, sun]) => a + (sun ? e : 0), 0);
		p.direct[h] = direct;
		p.back[h] = back;
		p.own[h] = own;
		p.fill[h] = fill;
		p.buy[h] = Math.max(0, short - back);
		p.cost += (p.buy[h] + fill) * price(h);
		p.spilt += rest - own;
		if (h >= DEAR[0] && h < DEAR[1]) p.dear += p.buy[h] + fill;
	}
	return p;
}

/** the steps of the battery's level and of what it does in an hour, kWh */
const STEP = 0.05, LEVELS = Math.round(HOLDS / STEP) + 1, ACTS = Math.round(MOST / STEP);
/** how many steps of the level each act makes: what is put in arrives smaller */
const BY = Float64Array.from({ length: 2 * ACTS + 1 }, (_, i) => (i > ACTS ? (i - ACTS) * KEEPS : i - ACTS));
/** how much of a clear day's sun there is (0…1) under a sky from overcast (0) to clear (1): some comes through any cloud */
export const through = (sky: number) => 0.12 + 0.88 * sky;
/** the day of a battery that knows how clear it will be (0…1): the cheapest, found backwards from hour to hour */
export function planned(clear: number): Plan {
	// what an hour costs with each act, and a little for haste, so that equal hours share the work
	const costs = Array.from({ length: DAY }, (_, h) => {
		const short = LOAD[h] - clear * sunOf(h);
		return Float64Array.from(BY, (_, i) => {
			const b = (i - ACTS) * STEP;
			// it is not used for more than the home is short of
			return b < 0 && -b > Math.max(0, short) + STEP / 2 ? Infinity : Math.max(0, short + b) * price(h) + 2 * b * b + (b > 0 ? b : 0);
		});
	});
	const best = Array.from({ length: DAY }, () => new Float64Array(LEVELS));
	let after = new Float64Array(LEVELS + 1);
	for (let t = 3 * DAY - 1; t >= 0; t--) {
		const h = t % DAY, cost = costs[h], now = new Float64Array(LEVELS + 1);
		for (let i = 0; i < LEVELS; i++) {
			let low = Infinity, does = ACTS;
			for (let a = Math.max(0, ACTS - i); a <= 2 * ACTS; a++) {
				const to = i + BY[a];
				if (to > LEVELS - 1 + 1e-6) break;
				const j = Math.floor(to), c = cost[a] + after[j] + (after[j + 1] - after[j]) * (to - j);
				if (c < low - 1e-9) {
					low = c;
					does = a;
				}
			}
			now[i] = low;
			best[h][i] = (does - ACTS) * STEP;
		}
		now[LEVELS] = now[LEVELS - 1];
		after = now;
	}
	return settle(clear, (h, level) => {
		// the search goes by steps: what is nearly all of the sun left over, or of what is short, is all of it
		const b = best[h][Math.round(level / STEP)], rest = clear * sunOf(h) - LOAD[h];
		return b * rest > 0 && Math.abs(b - rest) < 2 * STEP ? rest : b;
	});
}
/** the day of a battery that is filled every night and used in the evening */
export const timed = (clear: number): Plan =>
	settle(clear, (h, level) => {
		if (h >= CHEAP[0] || h < CHEAP[1]) return (HOLDS - level) / KEEPS / Math.max(1, (CHEAP[1] - h + DAY) % DAY);
		if (h >= DEAR[0]) return -MOST;
		return Math.max(0, clear * sunOf(h) - LOAD[h]);
	});
