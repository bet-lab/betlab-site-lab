// The steps of the exergy scene, from the top of the building to the ground, and what each one's energy is worth: the ladder
// both of its versions read (exergy.ts, exergy-dusk.ts).
import type { Lang } from '#lib/site/topics.js';

/** the surroundings, K */
const T0 = 283.15;
export const STEPS: { name?: Record<Lang, string>; c: number | null }[] = [
	{ name: { en: 'Electricity', ko: '전기' }, c: null },
	{ c: 90 },
	{ c: 45 },
	{ c: 22 },
	{ c: 10 }
];
/** the share of each step's energy that is exergy (Carnot factor for heat, 1 for electricity) */
export const FACTOR = STEPS.map((s) => (s.c === null ? 1 : Math.max(0, 1 - T0 / (s.c + 273.15))));
