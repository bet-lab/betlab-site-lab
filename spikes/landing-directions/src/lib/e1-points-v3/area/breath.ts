// A classroom on a winter morning: how much of the air in it somebody has breathed out before. Breath carries a
// hundred times the carbon dioxide of fresh air, so what the room has too much of tells how much of its air is breath
// (Rudnick and Milton 2003). It is followed through three lessons and their breaks, for five ways of airing the room.
/** m: along the windows, from them to the corridor, high */
export const CLASS = { long: 9, deep: 7.5, high: 2.7 };
export const PEOPLE = 26, FROM = 9, TILL = 12;
const VOLUME = CLASS.long * CLASS.deep * CLASS.high;
/** carbon dioxide: m³ an hour from somebody who sits and listens; its share in fresh air and in breath */
const GIVES = 0.018, FRESH = 420e-6, BREATH = 0.038;
/** who stays in during the breaks (a part of them); how often an hour the air changes through the cracks, with the windows wide open */
const STAY = 0.25, LEAK = 0.4, WIDE = 12;
/** °C between the room and the day outside; Wh to warm a m³ of air by one */
const COLDER = 21, WARMS = 0.335;

/** 50 minutes of a lesson, 10 of a break */
export const lesson = (h: number) => (((h - FROM) % 1) + 1) % 1 < 50 / 60;
export type Airing = {
	id: 'shut' | 'breaks' | 'ajar' | 'through' | 'fan';
	/** air changes an hour through cracks and windows, and through a fan that keeps `back` of the heat */
	open: (h: number) => number;
	fan: number;
	back: number;
};
/** m³ of air an hour that the ventilation unit moves for each person */
export const EACH = 30;
const FAN = (EACH * PEOPLE) / VOLUME;
export const AIRINGS: readonly Airing[] = [
	{ id: 'shut', open: () => LEAK, fan: 0, back: 0 },
	{ id: 'breaks', open: (h) => (lesson(h) ? LEAK : WIDE), fan: 0, back: 0 },
	{ id: 'ajar', open: () => 2, fan: 0, back: 0 },
	{ id: 'through', open: () => 5, fan: 0, back: 0 },
	{ id: 'fan', open: () => LEAK, fan: FAN, back: 0.75 }
];

export type Morning = {
	/** for every minute from nine to twelve, the share of the room's air that has been breathed out before */
	share: Float32Array;
	/** its mean over the lessons, and the most there is */
	mean: number;
	most: number;
	/** kW to warm the air that comes in, over the morning */
	heat: number;
};
export function morning({ open, fan, back }: Airing): Morning {
	const share = new Float32Array((TILL - FROM) * 60 + 1), n = 10;
	let more = 0, sum = 0, count = 0, most = 0, warmed = 0;
	for (let m = 0; m < share.length; m++) {
		share[m] = more / BREATH;
		most = Math.max(most, share[m]);
		if (m === share.length - 1) break;
		for (let k = 0; k < n; k++) {
			const h = FROM + (m + k / n) / 60, sit = lesson(h), air = open(h);
			more += ((PEOPLE * (sit ? 1 : STAY) * GIVES) / VOLUME - (air + fan) * more) / (60 * n);
			warmed += (air + fan * (1 - back)) * VOLUME * WARMS * COLDER;
			if (sit) {
				sum += more / BREATH;
				count++;
			}
		}
	}
	return { share, mean: sum / count, most, heat: warmed / ((share.length - 1) * n) / 1000 };
}
/** what a share of breath is in parts of a million of carbon dioxide, and the other way */
export const shareOf = (parts: number) => (parts / 1e6 - FRESH) / BREATH;
/** litres of breathed air in the room */
export const litres = (share: number) => 1000 * share * VOLUME;
