// A year of a small neighbourhood that keeps its summer sun in the ground. Collectors on the roofs warm a block of
// ground through boreholes; in winter heat pumps draw on it, in part on the electricity of the panels beside them. The
// block is one warm body that loses heat to the ground around it. The year shown is the one that follows itself: the
// store has run for years before. Beside it the same houses, each heated by a heat pump that takes the cold air.
import { clamp } from './math.js';

export const DAYS = 365;
/** the year is told from the first of May */
export const MAY = 120;
/** heat the block holds (MWh/K), lost to the ground around it (MWh a day and K), the ground around (°C) */
const BLOCK = { holds: 14, loss: 0.021, around: 14 };
/** collectors (m²), panels (kW) */
const ROOFS = { heat: 1500, power: 160 };
/** the mean outside temperature of a day (0: 1 January), and the sun on the roofs, kWh/m² */
export const outside = (d: number) => 12.5 - 14.8 * Math.cos(((d - 20) / DAYS) * 2 * Math.PI);
export const sun = (d: number) => 3.9 - 0.9 * Math.cos(((d + 6) / DAYS) * 2 * Math.PI);
/**
 * heat for a unit of electricity, from a source at `t` °C to rooms that want 42 °C: about half of what is possible.
 * A source as warm as the rooms want needs only its pumps
 */
const cop = (t: number) => clamp((0.5 * 315) / Math.max(10, 42 - (t - 6)), 1.6, 15);

export type Year = {
	/** by day: the block (°C); MWh put into it, taken out of it, needed by the houses; electricity it all takes, what the panels make, what the air alone would take */
	block: number[];
	give: number[];
	take: number[];
	need: number[];
	power: number[];
	made: number[];
	air: number[];
};
let had: Year | undefined;
export function year(): Year {
	if (had) return had;
	let t = 30, y!: Year;
	for (let k = 0; k < 8; k++) {
		y = { block: [], give: [], take: [], need: [], power: [], made: [], air: [] };
		for (let i = 0; i < DAYS; i++) {
			const d = (MAY + i) % DAYS, q = Math.max(0, 0.32 * (16 - outside(d))), s = (ROOFS.heat * sun(d) * clamp(0.62 - 0.009 * (t - outside(d)), 0, 0.6)) / 1000, from = q * (1 - 1 / cop(t));
			y.block.push(t);
			y.give.push(s);
			y.take.push(from);
			y.need.push(q);
			y.power.push(q / cop(t) + 0.02 * s);
			y.made.push((ROOFS.power * sun(d) * 0.85) / 1000);
			y.air.push(q / cop(outside(d) - 2));
			t += (s - from - BLOCK.loss * (t - BLOCK.around)) / BLOCK.holds;
		}
	}
	return (had = y);
}
/** the homes that share it */
export const HOMES = 100;
/** how high the sun stands at noon, degrees */
export const noon = (d: number) => 53 + 23.45 * Math.sin(((284 + d) / DAYS) * 2 * Math.PI);
/** a month from May on: electricity bought, with the store and from the air alone, MWh. Both have the same panels, and
 *  what those make counts against what is used in the same month */
export function month(m: number): { buys: number; air: number } {
	const y = year(), from = Math.round((m * DAYS) / 12), to = Math.round(((m + 1) * DAYS) / 12), sum = (a: number[]) => a.slice(from, to).reduce((p, q) => p + q, 0), made = sum(y.made);
	return { buys: Math.max(0, sum(y.power) - made), air: Math.max(0, sum(y.air) - made) };
}
/** how many midwinter days what lies in the block would last, from the least there is in the year on */
export function lasts(i: number): number {
	const y = year();
	return ((y.block[i] - Math.min(...y.block)) * BLOCK.holds) / Math.max(...y.take);
}
/** the heat in the block on a day, MWh, over the least there is in the year; day 365 is the first again */
export function held(i: number): number {
	const y = year();
	return (y.block[i % DAYS] - Math.min(...y.block)) * BLOCK.holds;
}
/** kWh a home has bought to be warm since the first of May, `m` months on: with the store, and from the air alone */
export function sofar(m: number): { buys: number; air: number } {
	const out = { buys: 0, air: 0 };
	for (let k = 0; k < Math.min(12, Math.ceil(m)); k++) {
		const one = month(k), part = Math.min(1, m - k);
		out.buys += (one.buys * part * 1000) / HOMES;
		out.air += (one.air * part * 1000) / HOMES;
	}
	return out;
}
