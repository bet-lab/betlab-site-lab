// What a publication is about, closer than its research areas: a few keywords, read from its title as the areas are
// (see site/topics.ts). A paper new to the record is read the same way, by the words this lab's titles use: look at
// what it was given when it is added. Each keyword has a sign of its own (KeywordMark), drawn like those of the areas:
// the same 24 × 16 box, filled to about the same size (12–20 wide, 12–16 high), with dots of the same size. A thing (a
// heat pump, a tank) is mostly a thin outline with a few dots in it, and what is measured or worked out is mostly dots.
// The names stay in English on the Korean pages, like the titles they are read from.
import type { Work } from '#lib/site/works.js';

/** x, y, radius, strength */
export type Dot = [number, number, number, number];
export type Keyword = { name: string; match: RegExp; dots: Dot[]; lines?: string };

const round = (x: number) => Math.round(x * 100) / 100;
/** a row (or a column) of dots; the strength is one for all, or one for each */
const row = (y: number, xs: number[], a: number | number[] = 1, r = 1.4) => xs.map((x, i): Dot => [x, y, r, typeof a === 'number' ? a : a[i]]);
const column = (x: number, a: number | number[] = 1) => row(x, [2.6, 6.2, 9.8, 13.4], a).map(([y, x, r, a]): Dot => [x, y, r, a]);
/** a dot at each point */
const at = (points: [number, number][], r = 1.4) => points.map(([x, y]): Dot => [x, y, r, 1]);

export const keywords: Keyword[] = [
	{
		name: 'Heat pump',
		match: /heat pump/i,
		// the outdoor unit and its fan
		dots: Array.from({ length: 6 }, (_, i): Dot => {
			const a = ((i / 6) * 2 - 0.5) * Math.PI;
			return [round(9.2 + 4 * Math.cos(a)), round(8 + 4 * Math.sin(a)), 1.35, 1];
		}),
		lines: 'M2.6 1H21.4V15H2.6ZM16.2 1V15'
	},
	{
		name: 'Ground heat exchanger',
		// (the backfill of the record is that of boreholes and of buried power lines)
		match: /ground(-coupled)? heat exchanger|borehole|backfill|energy (wall|pile)/i,
		// a U-tube
		dots: at([
			[7, 1.9],
			[7, 5.3],
			[7, 8.7],
			[8.7, 11.8],
			[12, 13.6],
			[15.3, 11.8],
			[17, 8.7],
			[17, 5.3],
			[17, 1.9]
		])
	},
	{
		name: 'Thermal storage',
		match: /thermal (energy )?storage|ice storage/i,
		// a tank, hottest at the top
		dots: [row(4.9, [8.3, 12, 15.7], 1, 1.25), row(8.4, [8.3, 12, 15.7], 0.66, 1.25), row(11.9, [8.3, 12, 15.7], 0.4, 1.25)].flat(),
		lines: 'M4.6 3.1A7.4 2.4 0 0 1 19.4 3.1V12.9A7.4 2.4 0 0 1 4.6 12.9Z'
	},
	{
		name: 'Hot water',
		match: /hot water|water heat(er|ing)|\bDHW\b|heat pump boiler/i,
		// a drop
		dots: at([
			[12, 7.2],
			[9.9, 10.8],
			[14.1, 10.8]
		]),
		lines: 'M12 .4C9.3 4.3 5.8 7.1 5.8 9.9A6.2 5.6 0 0 0 18.2 9.9C18.2 7.1 14.7 4.3 12 .4Z'
	},
	{
		name: 'Pumping system',
		match: /pumping system/i,
		// one pump and the branches it serves
		dots: [
			[5.2, 8, 2.6, 1],
			[19.4, 2.4, 1.5, 1],
			[19.4, 8, 1.5, 1],
			[19.4, 13.6, 1.5, 1]
		],
		lines: 'M5.2 8H19.4M12.4 8V2.4H19.4M12.4 8V13.6H19.4'
	},
	{
		name: 'Double skin facade',
		match: /double[- ]skin/i,
		// two skins, and the air that warms as it rises between them
		dots: column(12, [1, 0.82, 0.64, 0.46]),
		lines: 'M6 1V15M18 1V15'
	},
	{
		name: 'Building envelope',
		// (the insulation of a tank, a pipe, a duct or a cable is not a wall's)
		match: /building envelope|glazing|^(?!.*\b(?:tank|pip(?:e|ing)|duct|cable)).*insulation/i,
		// a wall and the insulation in it
		dots: [...column(5), ...column(19)],
		lines: 'M8.8 1L15.2 4.5L8.8 8L15.2 11.5L8.8 15'
	},
	{
		name: 'Heat conduction',
		match: /heat conduction|thermal diffusivit/i,
		// the temperature through a slab
		dots: at([
			[4, 3],
			[8, 5.5],
			[12, 8],
			[16, 10.5],
			[20, 13]
		]),
		lines: 'M6 1V15M18 1V15'
	},
	{
		name: 'Ventilation',
		// (not the one of heating, ventilation, and air-conditioning)
		match: /ventilation(?!(\W|and)*air\W?condition)/i,
		// air that crosses a room from one opening to the other
		dots: row(8, [4, 7.2, 10.4, 13.6, 16.8, 20]),
		lines: 'M5.6 5V1H18.4V5M5.6 11V15H18.4V11'
	},
	{
		name: 'Wind environment',
		match: /wind environment/i,
		// gusts, each with its trail
		dots: [row(3.2, [5.2, 8.6, 12, 15.4], [0.3, 0.55, 0.8, 1]), row(8, [8.6, 12, 15.4, 18.8], [0.3, 0.55, 0.8, 1]), row(12.8, [5.2, 8.6, 12, 15.4], [0.3, 0.55, 0.8, 1])].flat()
	},
	{
		name: 'Thermal comfort',
		match: /thermal comfort|\bPMV\b|thermal(ly)? satisf|thermal sensation|physiological human model/i,
		// a person
		dots: [
			[12, 3.4, 2.6, 1],
			...at([
				[4.8, 14],
				[5.8, 11.2],
				[8.4, 9.2],
				[12, 8.6],
				[15.6, 9.2],
				[18.2, 11.2],
				[19.2, 14]
			])
		]
	},
	{
		name: 'Ground thermal test',
		match: /thermal (performance|response) test|performance.response test|\bTRT\b|\bTPT\b/i,
		// the temperature it records, which rises and flattens
		dots: [0, 1, 2, 3, 4].map((i): Dot => [round(6.2 + i * 3.4), round(11.4 - 8.8 * (1 - Math.exp(-i * 0.8))), 1.4, 1]),
		lines: 'M3 1V14.8H21.4'
	},
	{
		name: 'Model predictive control',
		match: /predictive control|\bMPC\b/i,
		// where it should get to, and the way planned there
		dots: [
			[3.4, 14, 1.4, 1],
			[7, 13.9, 1.4, 1],
			[10.4, 12.7, 1.4, 0.8],
			[12.9, 10.1, 1.4, 0.6],
			[17.2, 5.4, 1.7, 1]
		],
		lines: 'M21.4 5.4A4.2 4.2 0 1 1 13 5.4A4.2 4.2 0 1 1 21.4 5.4'
	},
	{
		name: 'Forecasting',
		match: /forecast/i,
		// a run of values, and what is expected next
		dots: [1, 1, 1, 1, 1, 0.7, 0.55, 0.42].map((a, i): Dot => [round(3.2 + i * 2.5), round(8 - 5.2 * Math.sin((i * Math.PI) / 4)), 1.4, a])
	},
	{
		name: 'Bayesian inference',
		match: /bayesian/i,
		// what two things say together
		dots: [[12, 8, 1.9, 1]],
		lines: 'M15.2 8A6.2 6.2 0 1 1 2.8 8A6.2 6.2 0 1 1 15.2 8M21.2 8A6.2 6.2 0 1 1 8.8 8A6.2 6.2 0 1 1 21.2 8'
	},
	{
		name: 'Sensitivity analysis',
		match: /sensitivity analys|parameter sensitivity/i,
		// how far each input moves the answer to either side, the largest first
		dots: [...row(3.2, [3.2, 6.4, 9.6, 14.4, 17.6, 20.8]), ...row(8, [6.4, 9.6, 14.4, 17.6]), ...row(12.8, [9.6, 14.4])],
		lines: 'M12 1V15'
	}
];

export const keywordsOf = (w: Work) => keywords.filter((k) => k.match.test(w.title));
