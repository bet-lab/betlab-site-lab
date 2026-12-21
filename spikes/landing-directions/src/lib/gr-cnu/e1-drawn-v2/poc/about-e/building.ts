// The one building the page is read along, and the parts of it each field of the faculty takes on.
//
// The drawing is laid in the photograph's own space: the dusk photograph of the building (a 16:9 still) is
// measured in units of half its pixels, 1344 × 756, and the drawing continues under it into the ground to
// 1344 × 900. Every line of the building traced over the photograph sits where that part stands in it.
import type { Member } from '../../about/facts.js';

/** The drawing's space: the photograph's width, and its height with the ground under it. */
export const PW = 1344;
export const PH = 900;
/** The photograph's height in the same units. */
export const PHOTO_H = 756;

/** The building as it stands in the photograph. */
export const B = {
	l: 492,
	r: 1288,
	/** the top of the parapet, the underside of its coping, the roof slab's underside */
	top: 145,
	cap: 160,
	roof: 178,
	/** the upper floor's slab, top and underside (its line on the facade is the tiles' top, lower down) */
	f2: 410,
	f2b: 428,
	tiles: 466,
	/** the ground floor's slab and the ground line */
	g: 632,
	base: 650,
	/** the walls' thickness in a cut */
	wall: 18
};

/** The stair house on the roof. */
export const STAIR = { l: 965, r: 1163, roofTop: 95, eaveL: 917, eaveR: 1205, eaveY: 84 };

/** The window openings, upper floor then ground floor, as [left, right]. */
export const WIN2: [number, number][] = [
	[525, 622],
	[649, 746],
	[773, 871],
	[897, 995],
	[1022, 1120],
	[1147, 1240]
];
export const WIN2Y: [number, number] = [263, 360];
export const WIN1: [number, number][] = [
	[525, 622],
	[650, 746],
	[1022, 1120],
	[1147, 1240]
];
export const WIN1Y: [number, number] = [472, 566];
/** the glazed entrance and its canopy */
export const DOOR = { l: 772, r: 992, t: 470, b: 630 };
export const CANOPY = { l: 750, r: 1057, t: 440, b: 458 };

/** The part of the drawing shown once the photograph has gone, by screen shape. */
export const REGION_WIDE = { x: 200, y: 18, w: 1144, h: 872 };
export const REGION_TALL = { x: 372, y: 18, w: 972, h: 872 };

export type ZoneKey =
	| 'structure'
	| 'material'
	| 'build'
	| 'services'
	| 'energy'
	| 'digital'
	| 'space'
	| 'green'
	| 'city'
	| 'history';

/** Which of the two majors' ways of reading a building a part belongs to: the technology, or the space. */
export type Reading = 'tech' | 'space';

export type Zone = {
	key: ZoneKey;
	/** its name, the field's own words */
	label: string;
	reading: Reading;
	/** the research fields (and, for some, the courses) that take this part on */
	match: RegExp;
	/** read the courses a member teaches too, not only the fields */
	teaches?: boolean;
	/** where its name stands on the drawing (wide screens), and the point its leader runs to */
	at: { x: number; y: number; to: [number, number]; anchor?: 'start' | 'end' | 'middle' };
};

export const ZONES: Zone[] = [
	{
		key: 'structure',
		label: '구조',
		reading: 'tech',
		match: /구조|내진|^건축진동$|건축제어|안전진단/,
		at: { x: 1328, y: 744, to: [1300, 690], anchor: 'end' }
	},
	{
		key: 'material',
		label: '재료',
		reading: 'tech',
		match: /재료|콘크리트|복합재/,
		at: { x: 452, y: 420, to: [496, 400], anchor: 'end' }
	},
	{
		key: 'build',
		label: '시공 · 관리',
		reading: 'tech',
		match: /시공|건설/,
		at: { x: 1344, y: 98, to: [1318, 160], anchor: 'end' }
	},
	{
		key: 'services',
		label: '설비 · 음향',
		reading: 'tech',
		match: /설비|음향|소음/,
		at: { x: 1120, y: 238, to: [1080, 196], anchor: 'start' }
	},
	{
		key: 'energy',
		label: '에너지 · 열환경',
		reading: 'tech',
		match: /에너지|열환경/,
		at: { x: 560, y: 62, to: [640, 128], anchor: 'start' }
	},
	{
		key: 'digital',
		label: '정보 · 디지털',
		reading: 'tech',
		match: /정보|자동화|모델링|CAAD|스마트/,
		teaches: true,
		at: { x: 422, y: 560, to: [438, 610], anchor: 'middle' }
	},
	{
		key: 'space',
		label: '공간 계획 · 설계',
		reading: 'space',
		match: /건축설계|건축계획|노인시설|주거환경/,
		at: { x: 600, y: 238, to: [630, 330], anchor: 'start' }
	},
	{
		key: 'green',
		label: '친환경 계획',
		reading: 'space',
		match: /친환경 건축계획|지속가능/,
		at: { x: 1060, y: 62, to: [1040, 76], anchor: 'middle' }
	},
	{
		key: 'city',
		label: '도시',
		reading: 'space',
		match: /도시/,
		at: { x: 345, y: 236, to: [392, 262], anchor: 'end' }
	},
	{
		key: 'history',
		label: '역사 · 이론',
		reading: 'space',
		match: /역사|이론|문화유산/,
		at: { x: 236, y: 372, to: [262, 404], anchor: 'start' }
	}
];

export const zoneOf = (key: ZoneKey) => ZONES.find((z) => z.key === key)!;

/** The parts of the building a member's fields take on, in the order of the zones. */
export function zonesOf(m: Member): ZoneKey[] {
	return ZONES.filter((z) => {
		const words = z.teaches ? [...m.fields, ...(m.teaches ?? [])] : m.fields;
		return words.some((w) => z.match.test(w));
	}).map((z) => z.key);
}
