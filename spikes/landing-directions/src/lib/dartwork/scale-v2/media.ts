// Media lives beside the page folder; the address is relative to the page (…/scale-v2/), so the
// study keeps working when its folder is moved.
export const MEDIA = '../media/scale-v2';

/** Width over height of the wide photographs, and of the upright cuts for narrow screens. */
export const WIDE = 2720 / 1536;
export const UPRIGHT = 1200 / 1600;
/** The share of a wide photograph's width that its upright cut keeps. */
export const KEPT = 1152 / 2720;

export const plate = (id: string, narrow: boolean) => `${MEDIA}/${id}${narrow ? '-m' : ''}.webp`;
