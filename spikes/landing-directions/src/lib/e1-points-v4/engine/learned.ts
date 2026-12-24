// What the practice of the new building has come to (suns.ts). A controller practises on a model of the building made from its
// neighbours, and after so many days of that it runs the building itself through its first real year.

export type Learned = {
	practiceDays: number;
	/** a storey each: the share of the hours with people in it that are comfortable in that first year (what it saves would be no
	 *  measure of the first days: a building that heats nothing saves the most) */
	floors: { day: number; comfort: number }[];
};

/** so many days of practice */
export const DAYS = 10000;

export const learned: Learned = {
	practiceDays: DAYS,
	floors: [
		{ day: 1, comfort: 0.143 },
		{ day: 2, comfort: 0.148 },
		{ day: 3, comfort: 0.183 },
		{ day: 6, comfort: 0.183 },
		{ day: 13, comfort: 0.313 },
		{ day: 20, comfort: 0.579 },
		{ day: 40, comfort: 0.737 },
		{ day: 79, comfort: 0.902 },
		{ day: 126, comfort: 0.972 },
		{ day: 251, comfort: 0.975 },
		{ day: 480, comfort: 0.993 },
		{ day: 840, comfort: 0.995 },
		{ day: 1585, comfort: 0.994 },
		{ day: 2929, comfort: 0.994 },
		{ day: 5412, comfort: 0.994 },
		{ day: 10000, comfort: 0.994 }
	]
};

/** how much of the time a building that has had so many days of practice is comfortable (between the measured ones, along the
 *  line of days) */
export function comfortAfter(days: number): number {
	const { floors } = learned, i = floors.findIndex(({ day }) => day >= days);
	if (i <= 0) return floors[i ? floors.length - 1 : 0].comfort;
	const a = floors[i - 1], b = floors[i];
	return a.comfort + ((b.comfort - a.comfort) * Math.log(days / a.day)) / Math.log(b.day / a.day);
}

/** in whole hundredths, and never more than there is */
export const hundredths = (share: number) => Math.floor(share * 100 + 1e-6);
