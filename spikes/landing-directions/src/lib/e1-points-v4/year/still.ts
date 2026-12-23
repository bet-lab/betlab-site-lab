// The year's light as a drawing of lines, for the page as it is written out ahead of time: it stands until the dots are
// ready, and stays where they cannot be drawn. The same sun and the same colours (sun.ts, sky.ts), a level of the sun's
// height at a time.
import { CLOCK, daysIn, PLACE, table, PAD } from './sun.js';
import { sky } from './sky.js';

const LEVELS = [-16, -13, -10.5, -8.5, -7, -5.7, -4.6, -3.6, -2.7, -1.9, -1.2, -0.5, 0.2, 1, 2, 3.2, 4.5, 6, 7.6, 9.4, 11.5, 14, 16, 18, 20, 22.5, 25, 28, 31, 34.5, 38, 42, 46, 50.5, 55, 60, 65, 70, 74];
const STEP = 9;

/** the paths of a year, a day a unit across and an hour ten down, the lowest sun first */
export const still = (year: number): { d: string; fill: string }[] => {
	const t = table(year), n = daysIn(year), sl = Math.sin((PLACE.lat * Math.PI) / 180), cl = Math.cos((PLACE.lat * Math.PI) / 180);
	const days = Array.from({ length: Math.ceil(n / STEP) + 1 }, (_, i) => Math.min(n, i * STEP));
	const paths: { d: string; fill: string }[] = [];
	for (const level of LEVELS) {
		const s = Math.sin((level * Math.PI) / 180), up: string[] = [], down: string[] = [];
		for (const d of days) {
			const at = (d + PAD) * 4, dec = t[at], eq = t[at + 1];
			const c = (s - sl * Math.sin(dec)) / (cl * Math.cos(dec));
			if (c >= 1) continue;
			const w = (Math.acos(Math.max(-1, c)) / Math.PI) * 12, noon = 12 - eq - CLOCK;
			up.push(`${d} ${((noon - w) * 10).toFixed(1)}`);
			down.push(`${d} ${((noon + w) * 10).toFixed(1)}`);
		}
		if (up.length < 2) continue;
		const [r, g, b] = sky(level + 0.6).map((x) => Math.round(Math.min(1, x) * 255));
		paths.push({ d: `M${up.join('L')}L${down.reverse().join('L')}Z`, fill: `rgb(${r} ${g} ${b})` });
	}
	return paths;
};
