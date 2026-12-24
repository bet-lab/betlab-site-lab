// The facade of the first place's building, as its picture (v4/s1-face) is laid out: the places that make buildings
// from it read their windows here.

/** The picture of the facade, cut from the photograph: its windows, in shares of the picture. The ground floor has
 *  taller ones. `top`: the upper edge of the wall (the plant room stands above it, from `pent` to `pent`). */
export const face = {
	cols: 10,
	rows: 6,
	x0: 0.0748,
	dx: 0.09405,
	y0: 0.1573,
	dy: 0.1249,
	ww: 0.0679,
	wh: 0.0649,
	lit: '100101100000101000101010010001010000101001101000111001001000',
	low: { y: 0.9387, h: 0.102, ww: 0.0738, lit: '0001001111' },
	top: 0.0588,
	pent: [0.2036, 0.7988]
};
