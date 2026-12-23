// The windows of two plates, measured from the photographs: a regular lattice for the facade across the water
// (landscape and portrait plate), and one for the building across the plaza. u, v run 0…1 across the plate.

export type Lattice = { cols: number; rows: number; x0: number; dx: number; y0: number; dy: number; ww: number; wh: number; lit: string };

export const facade: Lattice = { cols: 10, rows: 6, x0: 0.3209, dx: 0.0395, y0: 0.2482, dy: 0.0637, ww: 0.0285, wh: 0.0331, lit: '100101100000101000101010010001010000101001101000111001001000' };
export const facadeTall: Lattice = { cols: 10, rows: 6, x0: 0.1285, dx: 0.0828, y0: 0.3101, dy: 0.0473, ww: 0.0596, wh: 0.0246, lit: '100101100000101000101010010001010000101001101000111001001000' };
/** the building across the plaza: every window, lit or not */
export const hall: Lattice = { cols: 8, rows: 6, x0: 0.3603, dx: 0.0396, y0: 0.3034, dy: 0.0618, ww: 0.0285, wh: 0.0321, lit: '001110111111000111011001111110111011101100000011' };
