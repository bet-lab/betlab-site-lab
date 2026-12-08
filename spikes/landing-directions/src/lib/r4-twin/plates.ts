// The plates: each scene exists twice in the same frame, once as a photograph and once as a line
// model, so one can be laid over the other. Sizes are those of the full plate; `widths` are the
// files it comes in. Everything drawn over a plate is placed in the plate's own pixels.
import type { TopicId } from '#lib/site/topics.js';

export type Plate = {
	/** file names start with this: `<base>-photo-<width>.webp`, `<base>-model-<width>.webp` */
	base: string;
	w: number;
	h: number;
	widths: readonly [number, number];
	/** what the photograph shows, for those who do not see it */
	alt: string;
};

/** The plant of the opening: a solar panel, a heat pump and a storage tank, piped together. */
export const PLANT: Plate = {
	base: 'plant',
	w: 3072,
	h: 1920,
	widths: [1536, 3072],
	alt: 'A solar panel on a stand, an air-source heat pump and a tall stainless steel storage tank, joined by a copper pipe and an insulated return pipe with a red circulation pump.'
};

/** Where the plant stands on its plate. */
export const PLANT_AT = {
	/** the upper edge of the solar panel */
	panelTop: { x0: 1244, y0: 815, x1: 1619, y1: 790 },
	/** the front of the heat pump */
	pump: { x0: 1559, x1: 2132, top: 1106, bottom: 1634 },
	/** the straight part of the tank */
	tank: { x0: 2512, x1: 2910, top: 612, bottom: 1462 },
	/** the copper pipe, from the heat pump up to the tank */
	supply: 'M2160 1244H2288V790H2504',
	/** the insulated pipe, from the tank back through the circulation pump */
	back: 'M2632 1420V1603H2063',
	/** where the scan line rests when the page opens: through the middle of the fan */
	rest: 1763 / 3072,
	/** where it stands before it starts to move */
	start: 0.5
} as const;

/** One plate for each research area, all cut to the same frame. */
export const AREA: Record<TopicId, Plate> = {
	probabilistic: {
		base: 'prob',
		w: 2048,
		h: 1168,
		widths: [1024, 2048],
		alt: 'Four heat pumps of the same family standing in a row, from a small one to a tall one with two fans.'
	},
	ai: {
		base: 'ai',
		w: 2048,
		h: 1168,
		widths: [1024, 2048],
		alt: 'A weather mast with an anemometer, a wind vane, a pyranometer and a temperature shield, cabled to a control cabinet on a stand.'
	},
	exergy: {
		base: 'exergy',
		w: 2048,
		h: 1168,
		widths: [1024, 2048],
		alt: 'A small hot water tank feeding a white panel radiator through a copper pipe, with an insulated pipe running back.'
	},
	renewable: {
		base: 'renew',
		w: 2048,
		h: 1168,
		widths: [1024, 2048],
		alt: 'A solar panel beside a clear cylinder of layered soil with a U-shaped ground heat exchanger pipe running down through it.'
	},
	environment: {
		base: 'env',
		w: 2048,
		h: 1168,
		widths: [1024, 2048],
		alt: 'A thermal manikin seated on a chair, facing a free-standing section of wall with a tall window.'
	}
};
