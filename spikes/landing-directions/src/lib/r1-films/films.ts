// The five films, one for each research area, in the order the areas are listed. A film is a
// portrait shot on a locked camera; where it is cropped is set here so that what moves in it
// stays in the frame whether it stands as a narrow strip, a wide one, a tile or a band.
import { topics, type Topic, type TopicId } from '#lib/site/topics.js';

/** A file under this page's media folder. */
export const media = (name: string) => `media/${name}`;

export type Shot = {
	/** file stem: `<file>.mp4`, `<file>-s.mp4`, `<file>.webp`, `<file>-s.webp` */
	file: string;
	/** where the crop sits across the frame when the film is narrower than the shot (%) */
	fx: number;
	/** where it sits down the frame when the film is about square (%) */
	fy: number;
	/** and when it is a low band (%) */
	fyBand: number;
	alt: string;
};

const shots: Record<TopicId, Shot> = {
	probabilistic: {
		file: 'prob',
		fx: 50,
		fy: 46,
		fyBand: 40,
		alt: 'A weather mast with an anemometer on a rooftop parapet; fog drifts over the houses beyond it.'
	},
	ai: {
		file: 'ai',
		fx: 47,
		fy: 60,
		fyBand: 63,
		alt: 'A plant room: two circulation pumps on insulated pipes, with daylight falling across them.'
	},
	exergy: {
		file: 'exergy',
		fx: 50,
		fy: 74,
		fyBand: 68,
		alt: 'Vapour rising from a steel exhaust stack into an overcast sky.'
	},
	renewable: {
		file: 'renewable',
		fx: 50,
		fy: 55,
		fyBand: 46,
		alt: 'A heat pump outdoor unit behind a row of photovoltaic panels on a flat roof.'
	},
	environment: {
		file: 'indoor',
		fx: 37,
		fy: 76,
		fyBand: 69,
		alt: 'A sheer curtain lifting at a tall window; someone works at a desk beside it.'
	}
};

export type Film = Shot & { topic: Topic };

export const films: Film[] = topics.filter((t) => t.id in shots).map((t) => ({ ...shots[t.id], topic: t }));

/** The opening film: the roof the five shots were taken on and under. */
export const opening = {
	wide: { video: 'hero.mp4', stills: [['hero-1600.webp', 1600], ['hero.webp', 2560]] },
	tall: { video: 'hero-tall.mp4', stills: [['hero-tall-780.webp', 780], ['hero-tall.webp', 1170]] },
	alt: 'The flat roof of a research building under a bright overcast sky: rows of photovoltaic panels, heat pump units, and a steel exhaust stack trailing vapour.'
} as const;

export const srcset = (stills: readonly (readonly [string, number])[]) =>
	stills.map(([name, w]) => `${media(name)} ${w}w`).join(', ');
