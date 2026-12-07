/** The words of the page, in one place so the moving scene and the still composition say exactly
 *  the same thing. The lab's name, place and menu come from `#lib/content.js`; the sentences are
 *  proposed copy (see notes/k7-miniature.md). They say what the lab studies, in the order the
 *  model shows it, and claim no result. */
import { lab, nav } from '#lib/content.js';

export const site = {
	title: `${lab.name} — ${lab.fullName}`,
	description: `${lab.name}, the ${lab.fullName} at ${lab.university}: research on measuring, forecasting and controlling the energy of buildings, down to the ground they stand on.`,
	tagline: 'Building energy, from the ground up.',
	intro: `${lab.name} is the ${lab.fullName} at ${lab.university}. We study how to measure, forecast and control the energy a building draws, down to the ground it stands on.`,
	modelAlt:
		'An architectural model cut through the ground: a test borehole in a survey field, a glass research pavilion, and an office building standing on a field of borehole heat exchangers.'
};

/** The four stops of the scene, in the order the board shows them from left to right. */
export const steps = [
	{
		id: 'measure',
		name: 'Measure',
		line: 'A test borehole shows how the ground takes in heat and gives it back, and how far that answer can be trusted.'
	},
	{
		id: 'model',
		name: 'Model',
		line: 'Experiments and computation turn the measurements into models that forecast load and temperature.'
	},
	{
		id: 'run',
		name: 'Run',
		line: 'Predictive control uses the forecasts to decide when the heat pumps, the storage and the ground loop should run.'
	},
	{
		id: 'whole',
		name: 'One system',
		line: 'From the borehole to the roof, we study a building and its ground as one system, to heat and cool it with less energy.'
	}
] as const;

/** Where the page ends: three of the menu's sections. None of them has a page in this study. */
export const doors = nav.filter((item) => ['research', 'publications', 'people'].includes(item.id));
