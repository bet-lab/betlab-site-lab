// Media lives beside the page folder; the address is relative to the page (…/scale/), so the
// study keeps working when its folder is moved.
export const MEDIA = '../media/scale';

/** The three photographs the camera pulls back through; `-m` is the cut for narrow screens. */
export const plates = (narrow: boolean): [string, string, string] => {
	const x = narrow ? '-m' : '';
	return [`${MEDIA}/pore${x}.webp`, `${MEDIA}/crystal${x}.webp`, `${MEDIA}/city${x}.webp`];
};
