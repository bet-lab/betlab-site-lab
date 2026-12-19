// The model behind the opening frame of a city's day (`?open=i`, open-i.ts): the electricity each
// building in the photograph draws through a hot summer weekday, quarter-hour by quarter-hour, and what
// a day-ahead model predictive control of the ice stores in the six large office towers does to it.
//
// Each building has a use and a floor area (read off the photograph: an apartment slab, an office
// tower, a low block). Its draw per square metre of floor is the sum of
// - what is always on (fridges and standby in a home; servers, lifts and ventilation in an office);
// - lights and plug loads while it is in use (a home in the morning and the evening, an office in
//   working hours with a tail of people working late);
// - cooling: the heat that comes in (people and equipment, the envelope as the outdoor air rises above
//   the room, the low sun on west-facing glass late in the afternoon), lagged by the building's mass,
//   over the plant's coefficient of performance.
// The district's demand is the sum. Its peak falls late in the afternoon into the evening, when the
// offices are still cooling at their hardest and the homes come on.
//
// The control: each tower stores ice at night and melts it in the afternoon and evening in place of
// running its chillers. The controller looks a day ahead (a forecast of every building's load) and
// chooses, every quarter-hour, how much to charge or melt so that the district's highest demand is as
// low as it can be, charging in the night's lowest hours. With the forecast taken as exact, that
// problem's solution is a level: melt down to the lowest flat top the stores can hold up, charge up to
// the highest flat floor the night allows (water-filling). Ice is made at a lower efficiency than
// chilled water (it costs 1/0.8 of the electricity it later saves).
//
// Everything is worked out once, when the module is first asked for a day.

/** A building in the photograph: its use, its floor area (m²) and whether it has an ice store. */
type Use = 'home' | 'office' | 'low';
export type Building = { use: Use; area: number; store: boolean };

/** In the order of the data texture's ids (open-i-d.png blue, 1 … N). */
export const BUILDINGS: Building[] = (
	[
		['office', 26000, 1], // 0 tower, blue glass, right
		['office', 28000, 1], // 1 tower, middle right
		['office', 11000, 0], // 2 mid-rise, front right
		['home', 9000, 0], // 3 far slab
		['home', 14000, 0], // 4 near slab, left
		['office', 24000, 1], // 5 tower behind the middle
		['office', 9000, 0], // 6 mid-rise, brown
		['low', 6000, 0], // 7 the rounded block on the corner
		['home', 13000, 0], // 8 near slab, middle
		['office', 9000, 0], // 9 mid-rise, right edge
		['home', 8000, 0], // 10 far slab
		['low', 2500, 0], // 11 low block, front right
		['office', 8000, 0], // 12 mid-rise
		['low', 4000, 0], // 13 low block, front
		['home', 10000, 0], // 14 far slabs behind the middle
		['office', 8000, 0], // 15 mid-rise
		['home', 10000, 0], // 16 far slab
		['office', 22000, 1], // 17 tower, middle
		['home', 8000, 0], // 18 far slab, left edge
		['office', 20000, 1], // 19 tower, right
		['office', 7000, 0], // 20 mid-rise, glass
		['low', 2000, 0], // 21
		['low', 3500, 0], // 22
		['low', 3000, 0], // 23
		['office', 6000, 0], // 24
		['low', 1500, 0], // 25
		['office', 30000, 1], // 26 the pair of towers in the middle
		['low', 2500, 0], // 27
		['home', 7000, 0], // 28 low slab, behind
		['home', 8000, 0], // 29 far slab
		['low', 2000, 0], // 30
		['home', 8000, 0], // 31 far slab
		['home', 13000, 0], // 32 near slab, behind the left one
		['low', 3000, 0] // 33
	] as const
).map(([use, area, store]) => ({ use, area, store: store === 1 }));

/** Quarter-hours in a day. */
export const STEPS = 96;
const DT = 0.25;

const smooth = (a: number, b: number, x: number) => {
	const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
	return t * t * (3 - 2 * t);
};
const wrap = (h: number) => ((h % 24) + 24) % 24;
/** A bump that rises over [a, b] and falls over [c, d] (hours, through midnight if need be). */
const span = (h: number, a: number, b: number, c: number, d: number) => {
	const x = wrap(h - a);
	return smooth(0, b - a, x) * (1 - smooth(c - a, d - a, x));
};
/** The outdoor air on a hot day (°C): 33 at three in the afternoon, 25 before dawn. */
export const outdoor = (h: number) => 29 + 4 * Math.cos((2 * Math.PI * (h - 15)) / 24);
/** The low western sun on the glass (W/m² of floor), from mid-afternoon to sunset. */
const westSun = (h: number) => (h > 13 && h < 19.8 ? Math.sin((Math.PI * (h - 13)) / 6.8) ** 2 : 0);

/** Electricity per m² of floor (W/m²): the part that is not cooling, and the cooling plant's part. */
const draw = (use: Use, h: number): [rest: number, cool: number] => {
	if (use === 'home') {
		// in the morning, and from the evening into the night
		const home = 0.45 * span(h, 6, 7, 8, 9) + span(h, 17, 19.5, 23, 24.5);
		const rest = 2.4 + 1.8 * span(h, 6, 7, 8, 9) + 4.2 * span(h, 17, 19.5, 22.5, 24.5);
		// air conditioners in the rooms people are in, against the air of two hours before (the mass)
		const asleep = 0.35 * (1 - home) * span(h, 23, 24, 5.5, 6.5);
		const cool = ((home + asleep) * Math.max(0, outdoor(h - 2) - 24) * 4.5) / 3.2;
		return [rest, cool];
	}
	// people in an office, with a tail of those working late
	const occ = span(h, 7.5, 9, 19, 22.5);
	const plant = span(h, 6.5, 7.5, 20, 22.5);
	const gain = occ * 22 + 2.2 * Math.max(0, outdoor(h - 1.5) - 22) + 22 * westSun(h - 0.5);
	if (use === 'office') return [4.5 + 11 * occ, (plant * gain) / 3.4];
	// a low block of shops and small offices, open late
	const open = span(h, 9.5, 10.5, 21.5, 22.5);
	return [3 + 9 * open, (open * (0.8 * gain + 8)) / 3];
};

/** Ice is made at this share of the efficiency at which it later saves the chillers' electricity. */
const ICE = 0.8;
/** A store holds this share of its tower's day of cooling electricity. */
const HOLD = 0.3;
/** Hours the stores may be charged. */
const NIGHT = (h: number) => h >= 22 || h < 8;

export type Day = {
	/** Each building's draw (W/m²), with and without the control, by quarter-hour. */
	ctl: Float64Array[];
	free: Float64Array[];
	/** Each store's charge (0..1) and its rate (−1 melting fast … 1 charging fast), by quarter-hour. */
	soc: Float64Array[];
	rate: Float64Array[];
	/** The district's demand (MW), with and without the control, by quarter-hour. */
	city: Float64Array;
	cityFree: Float64Array;
	peakFree: number;
	peak: number;
	/** The quarter-hours of the two peaks. */
	peakAt: number;
	peakFreeAt: number;
	/** The energy the stores move each day (MWh of electricity they save). */
	moved: number;
};

const solve = (): Day => {
	const n = BUILDINGS.length;
	const rest = BUILDINGS.map((b) => Float64Array.from({ length: STEPS }, (_, t) => draw(b.use, t * DT)[0]));
	const cool = BUILDINGS.map((b) => Float64Array.from({ length: STEPS }, (_, t) => draw(b.use, t * DT)[1]));
	const cityFree = new Float64Array(STEPS);
	for (let k = 0; k < n; k++) for (let t = 0; t < STEPS; t++) cityFree[t] += ((rest[k][t] + cool[k][t]) * BUILDINGS[k].area) / 1e6;
	// The towers' chillers that ice can stand in for (MW) and each store's size (MWh of electricity saved).
	const stores = BUILDINGS.map((b, k) => (b.store ? k : -1)).filter((k) => k >= 0);
	const chill = new Float64Array(STEPS);
	for (const k of stores) for (let t = 0; t < STEPS; t++) chill[t] += (cool[k][t] * BUILDINGS[k].area) / 1e6;
	const size = stores.map((k) => (HOLD * cool[k].reduce((s, v) => s + v, 0) * DT * BUILDINGS[k].area) / 1e6);
	const total = size.reduce((s, v) => s + v, 0);
	// Melt: the lowest flat top T the stores can hold up — Σ min(chillers, demand − T) Δt = what they hold.
	const melted = (T: number) => cityFree.reduce((s, L, t) => s + Math.min(chill[t], Math.max(0, L - T)) * DT, 0);
	let lo = 0;
	let hi = Math.max(...cityFree);
	for (let i = 0; i < 60; i++) {
		const m = (lo + hi) / 2;
		if (melted(m) > total) lo = m;
		else hi = m;
	}
	const top = hi;
	const melt = Float64Array.from(cityFree, (L, t) => Math.min(chill[t], Math.max(0, L - top)));
	// Charge: the highest flat floor V the night allows, each store charging at most a sixth of its size
	// an hour — Σ min(rate, V − demand) Δt over the night = what was melted, over the ice's efficiency.
	const most = total / 6;
	const need = melt.reduce((s, v) => s + v * DT, 0) / ICE;
	const charged = (V: number) => cityFree.reduce((s, L, t) => s + (NIGHT(t * DT) ? Math.min(most, Math.max(0, V - L)) * DT : 0), 0);
	lo = 0;
	hi = Math.max(...cityFree) + most;
	for (let i = 0; i < 60; i++) {
		const m = (lo + hi) / 2;
		if (charged(m) < need) lo = m;
		else hi = m;
	}
	const floor = hi;
	const charge = Float64Array.from(cityFree, (L, t) => (NIGHT(t * DT) ? Math.min(most, Math.max(0, floor - L)) : 0));
	// Each tower melts as its own chillers run and charges as its store's size, in W/m².
	const ctl = BUILDINGS.map((_, k) => Float64Array.from({ length: STEPS }, (_, t) => rest[k][t] + cool[k][t]));
	const free = BUILDINGS.map((_, k) => Float64Array.from({ length: STEPS }, (_, t) => rest[k][t] + cool[k][t]));
	const soc = BUILDINGS.map(() => new Float64Array(STEPS));
	const rate = BUILDINGS.map(() => new Float64Array(STEPS));
	stores.forEach((k, i) => {
		const a = BUILDINGS[k].area / 1e6;
		const share = size[i] / total;
		const flow = new Float64Array(STEPS);
		for (let t = 0; t < STEPS; t++) {
			const m = chill[t] > 0 ? (melt[t] * (cool[k][t] * a)) / chill[t] : 0;
			const c = charge[t] * share;
			ctl[k][t] += (c - m) / a;
			flow[t] = c * ICE - m;
			rate[k][t] = Math.max(-1, Math.min(1, flow[t] / ((size[i] / 6) * 0.8)));
		}
		// The charge through the day, from empty at the start of the night's charging.
		const start = 22 / DT;
		let s = 0;
		let lowest = 0;
		for (let j = 0; j < STEPS; j++) {
			const t = (start + j) % STEPS;
			s += flow[t] * DT;
			soc[k][t] = s;
			lowest = Math.min(lowest, s);
		}
		for (let t = 0; t < STEPS; t++) soc[k][t] = Math.max(0, Math.min(1, (soc[k][t] - lowest) / size[i]));
	});
	const city = new Float64Array(STEPS);
	for (let k = 0; k < n; k++) for (let t = 0; t < STEPS; t++) city[t] += (ctl[k][t] * BUILDINGS[k].area) / 1e6;
	const argmax = (v: Float64Array) => v.reduce((b, x, i) => (x > v[b] ? i : b), 0);
	const peakAt = argmax(city);
	const peakFreeAt = argmax(cityFree);
	return { ctl, free, soc, rate, city, cityFree, peak: city[peakAt], peakFree: cityFree[peakFreeAt], peakAt, peakFreeAt, moved: melt.reduce((s, v) => s + v * DT, 0) };
};

let day: Day | null = null;
/** The day, worked out the first time it is asked for. */
export const theDay = () => (day ??= solve());
