// How coarse the dots are. A place is a grid of cells cut from its photograph, one dot a cell; the
// grain says how large a cell is on the screen, how much of it the dot fills, and how crisp its rim is.
// The site started with the plate's own grid (dots under 2 px) and was compared against three coarser
// grains; this is the one chosen: a dot about 2.6 px across on a wide window and 2 px on a phone, round
// enough to read as a dot while the facade's lines still hold.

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

export const GRAIN: Grain = { cell: [3.3, 2.5], fill: 0.8, rim: 1.7, dark: 0.36, depth: 0.16, gain: 1.5, work: 1.3 };
