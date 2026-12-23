// The sun and the moon over the lab, worked out from the date (no record of the weather, nothing looked up): where the
// sun stands follows NOAA's solar calculator, the moon the low-precision series of the Astronomical Almanac (0.3°).
// Time is Korea's (UTC+9) all through, so the pages written out ahead of time and every browser agree.

/** Gwangju: degrees north and east; hours ahead of UTC */
export const PLACE = { lat: 35.17, lon: 126.9, zone: 9 } as const;

const R = Math.PI / 180, DAY = 86400e3;
const sin = (d: number) => Math.sin(d * R), cos = (d: number) => Math.cos(d * R);

export const daysIn = (year: number) => ((year % 4 === 0 && year % 100 !== 0) || year % 400 === 0 ? 366 : 365);

/** '2026-06-24' → 174, the days of its year before it */
export const dayOf = (iso: string) => {
	const [y, m, d] = iso.split('-').map(Number);
	return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(y, 0, 1)) / DAY);
};

/** the days of a year before each of its months */
export const monthsOf = (year: number) => Array.from({ length: 12 }, (_, m) => Math.round((Date.UTC(year, m, 1) - Date.UTC(year, 0, 1)) / DAY));

/** centuries since J2000 at an hour (Korea's) of a day of a year */
const centuries = (year: number, day: number, hour: number) =>
	((Date.UTC(year, 0, 1) - Date.UTC(2000, 0, 1, 12)) / DAY + day + (hour - PLACE.zone) / 24) / 36525;

/** The sun: its longitude and declination (°), its right ascension (°) and the equation of time (h). */
const sunAt = (T: number) => {
	const L = 280.46646 + T * (36000.76983 + T * 0.0003032), M = 357.52911 + T * (35999.05029 - 0.0001537 * T);
	const e = 0.016708634 - T * (0.000042037 + 0.0000001267 * T);
	const C = sin(M) * (1.914602 - T * (0.004817 + 0.000014 * T)) + sin(2 * M) * (0.019993 - 0.000101 * T) + sin(3 * M) * 0.000289;
	const node = 125.04 - 1934.136 * T, long = L + C - 0.00569 - 0.00478 * sin(node);
	const tilt = 23.439291 - T * 0.0130042 + 0.00256 * cos(node);
	const y = Math.tan((tilt / 2) * R) ** 2;
	const eq = y * sin(2 * L) - 2 * e * sin(M) + 4 * e * y * sin(M) * cos(2 * L) - 0.5 * y * y * sin(4 * L) - 1.25 * e * e * sin(2 * M);
	return {
		long,
		tilt,
		dec: Math.asin(sin(tilt) * sin(long)) / R,
		ra: Math.atan2(cos(tilt) * sin(long), cos(long)) / R,
		eq: (4 * eq) / R / 60
	};
};

/** The moon: its right ascension and declination (°) and how far it stands from the sun (°). */
const moonAt = (T: number) => {
	const long =
		218.32 + 481267.881 * T + 6.29 * sin(135 + 477198.87 * T) - 1.27 * sin(259.3 - 413335.36 * T) + 0.66 * sin(235.7 + 890534.22 * T) +
		0.21 * sin(269.9 + 954397.74 * T) - 0.19 * sin(357.5 + 35999.05 * T) - 0.11 * sin(186.5 + 966404.03 * T);
	const lat =
		5.13 * sin(93.3 + 483202.02 * T) + 0.28 * sin(228.2 + 960400.89 * T) - 0.28 * sin(318.3 + 6003.15 * T) - 0.17 * sin(217.6 - 407332.21 * T);
	const s = sunAt(T), x = cos(lat) * cos(long), y = cos(lat) * sin(long), z = sin(lat);
	const y2 = y * cos(s.tilt) - z * sin(s.tilt), z2 = y * sin(s.tilt) + z * cos(s.tilt);
	return { ra: Math.atan2(y2, x) / R, dec: Math.asin(z2) / R, off: Math.acos(cos(lat) * cos(long - s.long)) / R };
};

/** What the clock says less what the sun does at the lab, without the equation of time (h). */
export const CLOCK = PLACE.lon / 15 - PLACE.zone;

/** How high the sun stands (°) at an hour of a day. */
export const height = (year: number, day: number, hour: number) => {
	const s = sunAt(centuries(year, day, hour));
	return Math.asin(sin(PLACE.lat) * sin(s.dec) + cos(PLACE.lat) * cos(s.dec) * cos((hour + s.eq + CLOCK - 12) * 15)) / R;
};

/** When the sun rises and sets on a day (hours of the clock, the edge of its disc on the horizon). */
export const daylight = (year: number, day: number): [rise: number, set: number] => {
	const at = (dir: -1 | 1) => {
		let h = 12 + dir * 6;
		for (let i = 0; i < 4; i++) {
			const s = sunAt(centuries(year, day, h));
			const w = Math.acos((cos(90.833) - sin(PLACE.lat) * sin(s.dec)) / (cos(PLACE.lat) * cos(s.dec))) / R / 15;
			h = 12 - s.eq - CLOCK + dir * w;
		}
		return h;
	};
	return [at(-1), at(1)];
};

/** How a year's table is laid out: a column a day, from this many days before the year to as many after it. */
export const PAD = 2;
export const COLS = 366 + 2 * PAD;
/**
 * A year for the drawing: at noon of every day, a texel of the sun's declination (radians), the equation of time (h),
 * how far the moon's right ascension is ahead of the sun's (radians, running on from day to day) and the moon's
 * declination; in the row under it, how much of the moon is lit (0…1).
 */
export const table = (year: number): Float32Array => {
	const out = new Float32Array(COLS * 2 * 4);
	let last = 0;
	for (let i = 0; i < COLS; i++) {
		const T = centuries(year, i - PAD, 12), s = sunAt(T), m = moonAt(T);
		let ahead = m.ra - s.ra;
		ahead -= 360 * Math.round((ahead - last - 12.2) / 360);
		last = ahead;
		out.set([s.dec * R, s.eq, ahead * R, m.dec * R], i * 4);
		out[(COLS + i) * 4] = (1 - cos(m.off)) / 2;
	}
	return out;
};

/** The day of the year and the hour it is in Korea now, with the year. */
export const now = (ms = Date.now()) => {
	const d = new Date(ms + PLACE.zone * 3600e3), y = d.getUTCFullYear();
	return { year: y, day: Math.floor((d.getTime() - Date.UTC(y, 0, 1)) / DAY), hour: (d.getTime() % DAY) / 3600e3 };
};
