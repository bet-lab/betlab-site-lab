// How coarse the dots are. A place is a grid of cells cut from its photograph, one dot a cell; the
// grain says how large a cell is on the screen, how much of it the dot fills, and how crisp its rim is.
// Four grains can be compared by adding ?dot=a|b|c|d to an address: `a` is the fine grain the site
// started with (the plate's own grid, dots under 2 px), the others are coarser by steps. The site
// draws GRAIN unless the address asks for another.

export type Grain = {
	/** size of a grid cell in the main view, CSS px, on a wide and on a phone window (0: the plate's own grid) */
	cell: [number, number];
	/** focused dot ÷ cell */
	fill: number;
	/** width of the soft rim of a dot, device px */
	rim: number;
	/** share of the dark cells that keep a dot (the unlit mass of a building) */
	dark: number;
	/** near dots this much larger, far ones this much smaller, than the mean */
	depth: number;
	/** lift of the dots' colour once the photograph has become dots */
	gain: number;
	/** size of the working dots against the sizes they were first tuned at */
	work: number;
};

export type GrainId = 'a' | 'b' | 'c' | 'd';

export const grains: Record<GrainId, Grain> = {
	a: { cell: [0, 0], fill: 0.74, rim: 3, dark: 0.24, depth: 0, gain: 1.7, work: 1 },
	b: { cell: [2.45, 1.9], fill: 0.78, rim: 2.2, dark: 0.3, depth: 0.1, gain: 1.6, work: 1.12 },
	c: { cell: [3.3, 2.5], fill: 0.8, rim: 1.7, dark: 0.36, depth: 0.16, gain: 1.5, work: 1.3 },
	d: { cell: [4.3, 3.2], fill: 0.8, rim: 1.5, dark: 0.42, depth: 0.2, gain: 1.45, work: 1.55 }
};

export const GRAIN: GrainId = 'c';

/** The grain an address asks for (`?dot=`), or the site's own. */
export const grainOf = (search: string): Grain => {
	const id = new URLSearchParams(search).get('dot');
	return grains[id && id in grains ? (id as GrainId) : GRAIN];
};
