// Synthetic hourly load for one year of a mid-size office building in a Gwangju-like climate.
// Everything here is ILLUSTRATIVE: a deterministic toy model (seeded), not lab data.
// Shape cues: winter weekday mornings spike when heating restarts after the night setback,
// summer weekday afternoons peak with cooling, weekends and two holiday blocks run low.

export const DAYS = 365;
export const HOURS = 24;
/** Hour at which the illustrative forecast is issued on the newest observed day. */
export const NOW_HOUR = 13;

/** Small, fast, deterministic PRNG. */
export function mulberry32(seed: number): () => number {
	let a = seed >>> 0;
	return () => {
		a = (a + 0x6d2b79f5) >>> 0;
		let t = a;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

function gauss(rand: () => number): number {
	const u = Math.max(rand(), 1e-9);
	const v = rand();
	return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

const smooth = (e0: number, e1: number, x: number) => {
	const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
	return t * t * (3 - 2 * t);
};

export type Year = {
	/** load[d][h], normalised so the year's maximum is 1. Day 0 is the oldest. */
	load: Float32Array[];
	/** outdoor temperature (°C, illustrative) per day and hour */
	temp: Float32Array[];
	/** 0 = Monday … 6 = Sunday */
	weekday: Uint8Array;
	/** day of year (0 = 1 Jan) for each row */
	doy: Uint16Array;
	scale: number;
};

/** Occupancy fraction for a weekday hour (soft 08–19 h). */
function occupancy(h: number, kind: number): number {
	const day = smooth(6.5, 8.5, h) * (1 - smooth(18, 20.5, h));
	if (kind === 0) return day; // working day
	if (kind === 1) return 0.28 * smooth(8, 10, h) * (1 - smooth(13, 15, h)); // Saturday half day
	return 0.06 * day; // Sunday / holiday
}

/**
 * Raw (un-normalised) load at a fractional hour for a day with a given temperature profile.
 * Kept separate so the forecast model can call it with forecast temperatures.
 */
function rawLoad(h: number, tempAt: (h: number) => number, kind: number, monday: boolean): number {
	const occ = occupancy(h, kind);
	const base = 0.17;
	const internal = 0.24 * occ;
	const t = tempAt(h);
	// heating: sustained term during occupancy + morning warm-up spike after the setback
	const hd = Math.max(0, 15.5 - t);
	const warm = kind === 2 ? 0 : Math.exp(-0.5 * ((h - 8.1) / 0.85) ** 2) * (monday ? 1.35 : 1);
	const heating = 0.021 * hd * (0.55 * occ + 0.9 * warm * (kind === 1 ? 0.45 : 1));
	// cooling: follows outdoor temperature and solar gain, peaks mid-afternoon
	const cd = Math.max(0, t - 21.5);
	const solar = Math.exp(-0.5 * ((h - 14.5) / 2.6) ** 2);
	const cooling = 0.032 * cd * (0.25 + 0.75 * occ) * (0.6 + 0.5 * solar);
	return base + internal + heating + cooling;
}

export type DayTemp = { mean: number; amp: number };

function dailyTempAt(dt: DayTemp) {
	// maximum near 15 h, minimum just before dawn (second harmonic skews it toward 05–06 h)
	return (h: number) => {
		const p = ((h - 15) / 24) * 2 * Math.PI;
		return dt.mean + dt.amp * (0.5 * Math.cos(p) + 0.08 * Math.cos(2 * p));
	};
}

const HOLIDAY_DOYS = new Set([
	// two holiday blocks (lunar new year, autumn harvest) — dates are illustrative
	47, 48, 49, 274, 275, 276
]);

/**
 * Build a synthetic year of hourly load. Rows run from the oldest day (index 0) to the
 * newest (index DAYS-1). `startDoy` is the day of year of row 0, `startWeekday` its weekday.
 */
export function makeYear(seed = 20261203, startDoy = 337, startWeekday = 1): Year {
	const rand = mulberry32(seed);
	const load: Float32Array[] = [];
	const temp: Float32Array[] = [];
	const weekday = new Uint8Array(DAYS);
	const doyArr = new Uint16Array(DAYS);
	let anomaly = 0;
	let max = 0;
	for (let d = 0; d < DAYS; d++) {
		const doy = (startDoy + d) % 365;
		const wd = (startWeekday + d) % 7;
		weekday[d] = wd;
		doyArr[d] = doy;
		anomaly = 0.72 * anomaly + 2.1 * gauss(rand);
		const mean = 14.2 - 13.2 * Math.cos(((doy - 24) / 365) * 2 * Math.PI) + anomaly;
		const amp = 7.5 + 2.2 * Math.sin(((doy - 80) / 365) * 4 * Math.PI) + gauss(rand) * 1.2;
		const tAt = dailyTempAt({ mean, amp });
		const kind = HOLIDAY_DOYS.has(doy) ? 2 : wd === 5 ? 1 : wd === 6 ? 2 : 0;
		const dayScale = 1 + gauss(rand) * 0.05;
		const row = new Float32Array(HOURS + 1);
		const trow = new Float32Array(HOURS + 1);
		let ar = 0;
		for (let h = 0; h <= HOURS; h++) {
			ar = 0.6 * ar + gauss(rand) * 0.018;
			const v = rawLoad(h, tAt, kind, wd === 0) * dayScale * (1 + gauss(rand) * 0.025) + ar;
			row[h] = Math.max(0.05, v);
			trow[h] = tAt(h);
			if (row[h] > max) max = row[h];
		}
		load.push(row);
		temp.push(trow);
	}
	const scale = 1 / max;
	for (const row of load) for (let h = 0; h <= HOURS; h++) row[h] *= scale;
	return { load, temp, weekday, doy: doyArr, scale };
}

export type Forecast = {
	/** five quantile curves p10, p25, p50, p75, p90, each HOURS+1 long, normalised like the year */
	q: Float32Array[];
};

const Z = [-1.2816, -0.6745, 0, 0.6745, 1.2816];

/**
 * A toy probabilistic forecast for a day: the model's median comes from rawLoad with a
 * perturbed temperature forecast; spread grows with lead time. `issue` changes each refresh.
 */
export function makeForecast(
	year: Year,
	dayIndex: number,
	lead: number,
	issue: number,
	seed = 7
): Forecast {
	const rand = mulberry32(seed * 7919 + dayIndex * 104729 + issue * 1299709);
	const last = DAYS - 1;
	const ref = Math.min(dayIndex, last);
	const wd = (year.weekday[last] + (dayIndex - last) + 7 * 100) % 7;
	const doy = (year.doy[last] + (dayIndex - last) + 365) % 365;
	const kind = HOLIDAY_DOYS.has(doy) ? 2 : wd === 5 ? 1 : wd === 6 ? 2 : 0;
	const refTemp = year.temp[ref];
	const tBias = gauss(rand) * (0.8 + 0.5 * lead);
	const tAt = (h: number) => {
		const i = Math.min(HOURS, Math.max(0, Math.round(h)));
		return refTemp[i] + tBias;
	};
	const q = Z.map(() => new Float32Array(HOURS + 1));
	let ar = 0;
	for (let h = 0; h <= HOURS; h++) {
		ar = 0.7 * ar + gauss(rand) * 0.012;
		const med = rawLoad(h, tAt, kind, wd === 0) * year.scale + ar;
		const occ = occupancy(h, kind);
		const sigma = (0.026 + 0.075 * occ) * (1 + 0.55 * lead) * (0.85 + 0.3 * rand());
		for (let k = 0; k < 5; k++) {
			// slight right skew: high-load tail is longer
			const z = Z[k];
			const s = z > 0 ? sigma * 1.25 : sigma;
			q[k][h] = Math.max(0.03, med + z * s);
		}
	}
	return { q };
}

/**
 * Tie a forecast to the observation at its issue time: at `nowIndex` every quantile equals the
 * observed value, and over `rampSamples` samples the median eases back to the model while the
 * spread opens from zero. Works on any sampling (hourly arrays or the 15-minute dense curves).
 */
export function anchorBand(
	q: Float32Array[],
	observedNow: number,
	nowIndex: number,
	rampSamples: number
) {
	const mid = q[2];
	const offset = observedNow - mid[nowIndex];
	const end = Math.min(mid.length - 1, nowIndex + rampSamples);
	for (let i = nowIndex; i <= end; i++) {
		const t = Math.min(1, (i - nowIndex) / rampSamples);
		const r = t * t * (3 - 2 * t);
		const m = mid[i];
		for (let k = 0; k < q.length; k++) {
			if (k !== 2) q[k][i] = m + offset * (1 - r) + (q[k][i] - m) * r;
		}
		mid[i] = m + offset * (1 - r);
	}
}
