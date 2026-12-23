// Whether insulating an old house pays for itself, over a hundred possible courses of the next twenty years: how cold
// each winter is, where the price of heat goes, how warm the people keep it. What a thickness saves falls off as it
// grows (the heat through a wall is 1/(R0 + d/λ)); what it costs does not.
import { erfc, probit, seeded } from './math.js';

export const CASES = 100;
export const YEARS = 20;
export const THICKEST = 300;
/** 150 m² of wall: its resistance as it stands (m²K/W), the insulation's conductivity (W/mK), degree hours a year
 *  (kK·h), the price of a kilowatt hour of heat (won); the work whatever its thickness, and by its thickness (won/m²,
 *  won/m² and mm). Money is worth what it is today */
const WALL = { area: 150, r0: 0.9, lambda: 0.034, hours: 66, price: 105, fixed: 62000, mm: 330 };
/** of that resistance, the still air on the inner and on the outer face */
const AIR = { in: 0.13, out: 0.04 };
/** where the row of draws begins: a stretch of it whose hundred give the odds of thirty thousand to within two in a
 *  hundred for every thickness, and what the one in the middle has left to within ten (ten thousand won) */
const FROM = { row: 141, seed: 2100 };
const corput = (i: number, b: number) => {
	let f = 1, r = 0;
	for (let n = i; n > 0; n = Math.floor(n / b)) {
		f /= b;
		r += f * (n % b);
	}
	return r;
};
/** what each of them brings: how cold every winter is against an average one, what heat costs from today on and at the
 *  end of every year against today, how warm the people keep the house against others; and what the heat of each year
 *  is worth in it, against an average winter at today's price */
export type Lot = { winters: number[]; prices: number[]; keeps: number; worths: number[] };
export const lots: readonly Lot[] = Array.from({ length: CASES }, (_, i) => {
	const people = probit(corput(i + FROM.row, 2)), rise = probit(corput(i + FROM.row, 3)), next = seeded(FROM.seed + i), some = () => probit(0.001 + 0.998 * next());
	const winters: number[] = [], prices = [1], keeps = Math.exp(0.27 * people);
	let price = 1;
	const worths = Array.from({ length: YEARS }, () => {
		const cold = Math.max(0.5, 1 + 0.11 * some()), y = price * cold * keeps;
		winters.push(cold);
		price *= Math.exp(0.013 + 0.014 * rise + 0.045 * some());
		prices.push(price);
		return y;
	});
	return { winters, prices, keeps, worths };
});
const ways = lots.map((l) => l.worths);
/** W/m²K through the wall with so much insulation on it */
export const passes = (mm: number) => 1 / (WALL.r0 + mm / 1000 / WALL.lambda);
/** what the work comes to, ten thousand won */
export const costs = (mm: number) => (mm ? ((WALL.fixed + WALL.mm * mm) * WALL.area) / 1e4 : 0);
/** what it saves in an average winter at today's price, ten thousand won */
export const saves = (mm: number) => ((passes(0) - passes(mm)) * WALL.hours * WALL.price * WALL.area) / 1e4;
/** how warm it is in the wall, 1 the room and 0 the winter outside: `brick` of the way through the brick, or `wool` mm
 *  into the insulation of `mm` */
export const warmth = (mm: number, brick: number, wool = 0) => 1 - (AIR.in + brick * (WALL.r0 - AIR.in - AIR.out) + wool / 1000 / WALL.lambda) * passes(mm);

/** what a course has won back `y` years on: a smooth line through what it has at the end of each year, that never
 *  turns back since every winter saves something */
export function worth(p: Float32Array, y: number): number {
	const i = Math.min(YEARS - 1, Math.floor(y)), u = y - i, d = p[i + 1] - p[i];
	const lean = (a: number, b: number) => (2 * a * b) / (a + b), m0 = i ? lean(p[i] - p[i - 1], d) : d, m1 = i < YEARS - 1 ? lean(d, p[i + 2] - p[i + 1]) : d;
	return p[i] + u * (m0 + u * (3 * d - 2 * m0 - m1 + u * (m0 + m1 - 2 * d)));
}

export type Futures = {
	/** what has been won back by the end of each year, from the day of the work on, ten thousand won, by case */
	paths: Float32Array[];
	/** the year each has its money back, Infinity if not within the twenty */
	back: number[];
	/** how many of them do, and what the one in the middle has after twenty years */
	pays: number;
	mid: number;
};
export function futures(mm: number): Futures {
	const saved = saves(mm), cost = costs(mm);
	const paths = ways.map((w) => {
		const p = new Float32Array(YEARS + 1);
		p[0] = -cost;
		for (let y = 0; y < YEARS; y++) p[y + 1] = p[y] + saved * w[y];
		return p;
	});
	const back = paths.map((p) => {
		if (!mm || p[YEARS] < 0) return Infinity;
		let lo = p.findIndex((v) => v >= 0) - 1, hi = lo + 1;
		for (let i = 0; i < 24; i++) {
			const at = (lo + hi) / 2;
			if (worth(p, at) < 0) lo = at;
			else hi = at;
		}
		return hi;
	});
	const ends = paths.map((p) => p[YEARS]).sort((a, b) => a - b);
	return { paths, back, pays: back.filter((y) => y < Infinity).length, mid: (ends[CASES / 2 - 1] + ends[CASES / 2]) / 2 };
}
const whole = ways.map((w) => w.reduce((a, b) => a + b));
/** the share of them that have their money back, without the steps that come of counting a hundred */
export const odds = (mm: number) => (mm ? whole.reduce((a, w) => a + erfc(Math.log(costs(mm) / saves(mm) / w) / 0.08) / 2, 0) / CASES : 0);
