// Seven ways to stack the same 120 homes on one plot of 90 × 40 m.
import { HIGH, WIDE, type Seat } from './homes.js';

export type WayId = 'tower' | 'twin' | 'slabs' | 'podium' | 'courts' | 'hill' | 'blocks';

/** the plot's corner towards the west and the south, m */
export const PLOT = { x: -72.5, y: 5, wide: 90, deep: 40 } as const;

/** homes side by side in steps of their own width, from one floor to another; `but`: where none stands */
const fill = (across: [from: number, to: number], deep: [from: number, to: number], floors: [from: number, to: number], x: number = PLOT.x, y: number = PLOT.y, but: (i: number, j: number) => boolean = () => false): Seat[] => {
	const out: Seat[] = [];
	for (let k = floors[0]; k < floors[1]; k++) for (let i = across[0]; i < across[1]; i++) for (let j = deep[0]; j < deep[1]; j++) if (!but(i, j)) out.push([x + WIDE * i, y + WIDE * j, HIGH * k]);
	return out;
};

export const seats: Record<WayId, Seat[]> = {
	tower: fill([0, 2], [0, 3], [0, 20], -37.5, 10),
	twin: [-52.5, -22.5].flatMap((x) => fill([0, 2], [0, 3], [0, 10], x, 10)),
	slabs: [...fill([0, 6], [0, 1], [0, 10], -72.5, 5), ...fill([0, 6], [0, 1], [0, 10], -42.5, 35)],
	podium: [...fill([0, 9], [0, 4], [0, 2]), ...fill([0, 2], [0, 2], [2, 14], -37.5, 15)],
	blocks: [0, 1, 2].flatMap((n) => fill([0, 2], [0, 4], [0, 5], PLOT.x + 35 * n)),
	courts: fill([0, 9], [0, 4], [0, 5], undefined, undefined, (i, j) => i % 4 !== 0 && (j === 1 || j === 2)),
	hill: [1, 2, 4, 5, 6, 5, 4, 2, 1].flatMap((high, i) => fill([i, i + 1], [0, 4], [0, high]))
};
