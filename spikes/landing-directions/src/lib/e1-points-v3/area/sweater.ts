// What a body gives off in a room of 14 to 28 °C, in a T-shirt, in a sweater, and in a sweater while cleaning: the heat
// balance of ISO 7730 for somebody of 1.72 m², worked out beforehand. At rest a body makes 100 W, cleaning 200 W; more than
// that leaves whoever is cold, less whoever is warm. The walls are as warm as the air, which stands still (0.1 m/s) and
// holds 40 % of the water it can. T-shirt and trousers are 0.46 clo; a sweater over a long-sleeved shirt with the same
// trousers 1.01 clo (ASHRAE 55), of which 0.81 is left to somebody who moves in 0.4 m/s of air of their own.
export const FROM = 14, TILL = 28, STEP = 0.5;
export const DRESS = ['tee', 'sweater', 'clean'] as const;
export type Dress = (typeof DRESS)[number];
/** ways the heat takes: to the walls and windows, with the air that touches her, with what dries on her skin, with her breath */
export const WAYS = ['walls', 'air', 'skin', 'breath'] as const;

type Row = {
	/** W she makes */
	made: number;
	/** W that leave her at each half degree, and how they do: walls, air, skin and breath, which add up to it */
	leaves: number[];
	ways: [number[], number[], number[], number[]];
	/** °C at which both are the same, and from where to where that is close enough to be at ease (a predicted mean vote within ±0.5) */
	ease: number;
	low: number;
	high: number;
};
export const FACTS: Record<Dress, Row> = {
	tee: { made: 100, ease: 26.5, low: 25.21, high: 27.86, leaves: [228,223,218,213,207,202,197,192,187,182,176,171,166,161,156,150,145,140,135,130,125,120,115,110,105,100,95,90,85], ways: [[91,89,87,85,83,81,79,77,75,73,71,69,67,65,63,61,59,56,54,52,50,47,45,42,40,38,35,33,30],[101,98,95,92,89,86,83,80,77,74,71,68,66,63,60,57,54,52,49,47,44,42,40,38,35,33,31,29,27],[24,24,24,24,24,24,24,24,24,24,23,23,23,23,23,22,22,22,22,22,22,22,21,21,21,21,20,20,20],[12,12,12,12,11,11,11,11,11,11,11,11,10,10,10,10,10,10,10,9,9,9,9,9,9,8,9,8,8]] },
	sweater: { made: 100, ease: 23.5, low: 21.62, high: 25.37, leaves: [166,163,159,156,152,149,145,141,138,135,131,128,124,121,117,114,111,107,104,100,97,93,90,86,82,79,75,72,68], ways: [[64,63,61,60,59,58,56,54,53,52,50,49,47,46,44,42,41,39,38,36,35,33,31,30,28,26,25,23,21],[66,64,62,60,58,56,54,52,50,49,47,46,44,42,40,39,38,36,34,33,31,30,28,26,24,23,22,20,19],[24,24,24,24,24,24,24,24,24,23,23,23,23,23,23,23,22,22,22,22,22,21,22,21,21,21,20,20,20],[12,12,12,12,11,11,11,11,11,11,11,10,10,10,10,10,10,10,10,9,9,9,9,9,9,9,8,9,8]] },
	clean: { made: 200, ease: 19, low: 16.05, high: 21.79, leaves: [245,240,236,231,227,222,218,213,209,204,200,195,190,186,181,176,172,167,162,158,153,148,143,139,134,129,124,120,115], ways: [[53,52,50,49,48,46,45,44,43,41,40,39,37,36,34,33,32,30,29,27,26,24,23,21,20,18,17,16,14],[104,101,99,95,93,90,87,84,81,78,76,72,69,67,64,61,58,55,52,50,47,44,41,39,36,33,30,27,25],[65,64,64,64,64,64,64,63,63,63,63,63,63,63,63,62,62,62,62,62,61,61,61,61,61,61,60,60,60],[23,23,23,23,22,22,22,22,22,22,21,21,21,20,20,20,20,20,19,19,19,19,18,18,17,17,17,17,16]] }
};
/** % more or less heating from November to March, against 26.5 °C (Seoul, monthly normals 1991–2020; sun, people and
 *  appliances are worth 5 °C) */
const HEATING = [-66,-63,-61,-58,-55,-53,-50,-47,-45,-42,-39,-37,-34,-32,-29,-26,-24,-21,-18,-16,-13,-11,-8,-5,-3,0,3,5,8];

/** which half degree */
const at = (t: number) => Math.max(0, Math.min(HEATING.length - 1, Math.round((t - FROM) / STEP)));
export const leaves = (d: Dress, t: number) => FACTS[d].leaves[at(t)];
export const ways = (d: Dress, t: number) => FACTS[d].ways.map((w) => w[at(t)]);
export const heating = (t: number) => HEATING[at(t)];
export type Feel = 'cold' | 'fine' | 'hot';
export const feels = (d: Dress, t: number): Feel => (t < FACTS[d].low ? 'cold' : t > FACTS[d].high ? 'hot' : 'fine');
