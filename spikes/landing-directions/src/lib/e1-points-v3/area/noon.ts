// A clear winter's day in a well insulated house with solar panels, a heat pump and a tank of hot water. The
// controller reads the forecast a number of hours ahead: it knows the sun and the cold of those hours, and so the
// heat the house will take. While the roof makes more than is needed, the heat pump puts into the tank just what
// those hours will be short of, spread evenly over the sunny hours left. What is in the tank is used first; only
// when it is empty is electricity bought. With no forecast the heat is made in the hour it is needed.
import { clamp } from './math.js';

export const DAY = 24;
/** the furthest the forecast is read, h */
export const FAR = 24;
/** heat the tank holds (kWh: a cubic metre of water, 30 K), its loss an hour, the most heat the heat pump gives (kW) */
export const TANK = 35;
const LOSS = 0.008;
const MOST = 9;
/** outside: 5 °C at three in the afternoon, −6 °C at half past five in the morning */
export const outside = (h: number) => {
	const t = (((h - 15) % DAY) + DAY) % DAY;
	return -0.5 + 5.5 * Math.cos(Math.PI * (t < 14.5 ? t / 14.5 : 1 + (t - 14.5) / 9.5));
};
/** what 4 kW of panels give, kW */
export const sun = (h: number) => (h > 7.4 && h < 17.4 ? 3 * Math.sin(((h - 7.4) / 10) * Math.PI) ** 1.4 : 0);
/** heat for a unit of electricity, with water warm enough for the tank */
export const cop = (h: number) => clamp(3 + 0.07 * outside(h + 0.5), 2, 4.5);
/** the heat the house takes to keep its rooms at 21 °C, less what people, appliances and the sun in its windows give, kW */
export const load = (h: number) => Math.max(0.2, 0.125 * (21 - outside(h + 0.5)) - 1 - 0.6 * Math.max(0, Math.sin(((h - 6.5) / 10.5) * Math.PI)));

/** heat made in one hour and used in another: when it is made and used (h, from this day's midnight on), how much of it is used (kWh) */
export type Kept = { from: number; to: number; heat: number };
export type Plan = {
	/** by hour of the day, kWh: electricity of the heat pump, and what of it is bought */
	use: number[];
	bought: number[];
	/** what the tank held at the most, kWh */
	held: number;
	/** what it holds at the end of every hour of the day, kWh */
	level: number[];
	kept: Kept[];
	total: number;
};

const hour = (h: number) => ((h % DAY) + DAY) % DAY;
/** what the panels give in an hour, kWh */
export const sunOf = (h: number) => sun(hour(h) + 0.5);

/** one hour of the house: the heat made on the roof's electricity, up to `e` kWh of it, what the tank holds after, and what is still short */
function step(t: number, s: number, e: number): [made: number, holds: number, short: number] {
	const h = hour(t), out = load(h), had = s * (1 - LOSS), most = Math.min(MOST, cop(h) * sunOf(h));
	const made = most <= out ? most : clamp(cop(h) * e, out, Math.min(most, out + TANK - had));
	const left = had + made - out;
	return [made, Math.max(0, left), Math.max(0, -left)];
}
/** the least electricity an hour that, kept to while the sun is up, leaves none of the hours seen short; all there is where that is not enough */
function enough(t: number, s: number, sees: number): number {
	const fails = (e: number) => {
		for (let u = t, at = s; u <= t + sees; u++) {
			const [, holds, short] = step(u, at, e);
			if (short > 1e-6) return true;
			at = holds;
		}
		return false;
	};
	let low = 0, high = 3.2;
	for (let i = 0; i < 24; i++) {
		const e = (low + high) / 2;
		if (fails(e)) low = e;
		else high = e;
	}
	return high;
}

/** a day like the ones before and after it, planned again every hour with the forecast of the next `sees` hours */
export function plan(sees: number): Plan {
	const n = Math.round(sees), days = 4, first = (days - 1) * DAY;
	const p: Plan = { use: [], bought: [], held: 0, level: [], kept: [], total: 0 }, stock: [number, number][] = [];
	let s = 0;
	for (let t = 0; t < days * DAY; t++) {
		const h = hour(t), [made, holds, short] = step(t, s, n && sunOf(h) ? enough(t, s, n) : 0), more = made - load(h);
		for (const one of stock) one[1] *= 1 - LOSS;
		if (more > 1e-6) stock.push([t, more]);
		// what went in last comes out first
		for (let need = -more - short; need > 1e-6 && stock.length; ) {
			const last = stock[stock.length - 1], take = Math.min(need, last[1]);
			if (t >= first) p.kept.push({ from: last[0] - first, to: t - first, heat: take });
			need -= take;
			if ((last[1] -= take) < 1e-6) stock.pop();
		}
		s = holds;
		if (t < first) continue;
		p.use.push((made + short) / cop(h));
		p.bought.push(short / cop(h));
		p.held = Math.max(p.held, s);
		p.level.push(s);
	}
	p.total = p.bought.reduce((a, b) => a + b, 0);
	return p;
}
/** the water of the tank at an hour, °C: 30 °C, the coolest that still warms a floor, when there is nothing in it to
 *  use; 60 °C when it is full. From hour to hour it goes in one bend, without passing what it is at the full hours */
export const EMPTY = 30;
export function water(p: Plan, h: number): number {
	const t = hour(h), j = Math.floor(t), k = t - j, at = (i: number) => p.level[(j + i + DAY - 1) % DAY];
	const turn = (a: number, b: number) => (a * b > 0 ? (2 * a * b) / (a + b) : 0), d = at(1) - at(0), m0 = turn(at(0) - at(-1), d), m1 = turn(d, at(2) - at(1));
	const level = at(0) + k * (m0 + k * (3 * d - 2 * m0 - m1 + k * (m0 + m1 - 2 * d)));
	return EMPTY + (30 * level) / TANK;
}
