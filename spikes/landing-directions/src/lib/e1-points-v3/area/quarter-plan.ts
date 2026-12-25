// The neighbourhood laid out so that words can stand in it: the ring to the right, the names of its buildings beside
// them where they would come in the way of a pipe, and room at its lower right corner.
import type { Id, Plan } from './district.js';

/** where a building's name stands */
export type Side = 'over' | 'under' | 'left' | 'right';

export const ACROSS: Plan = {
	ring: { u0: 0, v0: 0, u1: 772, v1: 196, r: 40, half: 26 },
	seats: {
		homesA: { u: 62, v: -40, by: 'n', out: true },
		homesC: { u: 206, v: -40, by: 'n', out: true },
		homesB: { u: 338, v: -40, by: 'n', out: true },
		hospital: { u: 520, v: -40, by: 'n', out: true },
		hotel: { u: 676, v: -40, by: 'n', out: true },
		data: { u: 116, v: 134, by: 'n', out: false },
		rink: { u: 412, v: 132, by: 'n', out: false },
		pool: { u: 96, v: 318, by: 's', out: true },
		school: { u: 280, v: 320, by: 's', out: true },
		market: { u: 538, v: 318, by: 's', out: true },
		metro: { u: 856, v: 176, by: 'e', out: true }
	},
	wide: 912,
	from: -14,
	turn: 0.17,
	us: [-900, -780, -660, -540, -420, -300, -190, -90, 0, 236, 346, 540, 652, 772, 940, 1060, 1180, 1300],
	vs: [-560, -450, -345, -240, -135, 0, 196, 360, 460, 570, 680],
	rails: { along: true, at: 856 },
	greens: [[634, 40, 734, 150]],
	river: [[-760, 96], [-560, 140], [-400, 182], [-260, 226], [-150, 272], [-80, 340], [-30, 440], [10, 560]]
};
export const SIDES: Record<Id, Side> = { homesA: 'over', homesC: 'over', homesB: 'over', hospital: 'over', hotel: 'right', data: 'right', rink: 'right', pool: 'left', school: 'right', market: 'under', metro: 'under' };
/** the same for a phone, in three rows, with room for two lines under the buildings within the ring */
export const UPRIGHT: Plan = {
	ring: { u0: 14, v0: 0, u1: 462, v1: 402, r: 34, half: 24 },
	seats: {
		homesA: { u: 66, v: -36, by: 'n', out: true },
		homesB: { u: 240, v: -36, by: 'n', out: true },
		hotel: { u: 398, v: -36, by: 'n', out: true },
		data: { u: 124, v: 122, by: 'n', out: false },
		rink: { u: 334, v: 128, by: 'n', out: false },
		homesC: { u: 76, v: 366, by: 's', out: false },
		hospital: { u: 198, v: 366, by: 's', out: false },
		metro: { u: 350, v: 366, by: 's', out: false },
		pool: { u: 72, v: 522, by: 's', out: true },
		school: { u: 228, v: 522, by: 's', out: true },
		market: { u: 400, v: 522, by: 's', out: true }
	},
	wide: 502,
	from: -4,
	turn: 0.1,
	us: [-120, 14, 148, 318, 462, 590],
	vs: [-340, -240, -130, 0, 190, 402, 548, 668],
	rails: { along: false, at: 338, from: 350 },
	greens: [],
	river: []
};
