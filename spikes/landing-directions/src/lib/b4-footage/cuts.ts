// B4 — the four cuts, what the three leader lines hold on to in each, and when they let go.
//
// Every cut is one locked-off shot: a sharp still (the plate) with a short loop of the same shot
// laid over it through a motion mask, so only what really moves (vapour, cloud, ripples) comes from
// the clip. The camera never moves, which is why a point picked once on the still stays on its
// object for the whole loop.
//
// Anchors are fractions of the landscape plate (2688 x 1520). The portrait plate is the same
// picture: a 1520 px square of the landscape plate (from `cropX`), extended up and down.

export type Anchor = { u: number; v: number };
export type Mark = { at: Anchor; name: string };
export type Marks = [Mark | null, Mark | null, Mark | null];

/** `ayShort`: on a short portrait screen (under 720 px) the plate sits lower, so what is at its top
 * (a flue on a roof) comes down clear of the three rules instead of landing among them. */
export type Lens = { ax0: number; ax1: number; ay: number; ayShort?: number };
export const SHORT = 720;

export type Cut = {
	id: string;
	/** Shown on the small rail and in the picture's alt text. */
	place: string;
	alt: string;
	/** The one line said over this cut (the first cut carries the page heading instead). */
	line: string;
	/** Left edge of the portrait plate's square inside the landscape plate, in px. */
	cropX: number;
	/** How the plate sits in the view (object-position fractions) and how far it pans over the cut. */
	desk: Lens;
	tall: Lens;
	/** Where the cut starts, in screens of scroll. */
	from: number;
};

export const LAND = { w: 2688, h: 1520 } as const;
/** Portrait plate: 1364 x 2951, the square (the landscape crop) sits at y 718..2082. */
export const TALL = { w: 1364, h: 2951, squareY: 718, square: 1364 } as const;
export const TALL_QUERY = '(max-aspect-ratio: 9/10)';
/**
 * The plate grows from 1 to this over a cut (a slow push-in bound to scroll). The portrait plate has
 * pixels to spare on a phone and no sideways room to pan, so it pushes in further.
 */
export const ZOOM = { desk: 1.05, tall: 1.1 } as const;

export const cuts: Cut[] = [
	{
		id: 'roof',
		place: 'Rooftop plant',
		alt: 'A cooling tower and insulated pipework on a wet rooftop under a heavy dawn sky; vapour rises from the fan stack.',
		line: 'We measure how buildings use energy, and model how they could use less.',
		cropX: 1168,
		desk: { ax0: 0.7, ax1: 1, ay: 0.5 },
		tall: { ax0: 0.35, ax1: 0.65, ay: 0.5 },
		from: 0
	},
	{
		id: 'facade',
		place: 'North facade',
		alt: 'The upper floors of a concrete and glass building; a few rooms are lit, clouds move in the dark windows.',
		line: 'Every lit room is a load we can forecast.',
		cropX: 700,
		desk: { ax0: 0.05, ax1: 0.4, ay: 0.5 },
		tall: { ax0: 0.3, ax1: 0.7, ay: 0.5, ayShort: 0.12 },
		from: 0.9
	},
	{
		id: 'plant',
		place: 'Plant room',
		alt: 'Two inline pumps, a blue-handled valve and insulated pipes in a concrete plant room; water drips onto the wet floor.',
		line: 'The plant behind it can be tuned, pump by pump.',
		cropX: 1168,
		desk: { ax0: 0.45, ax1: 0.85, ay: 0.5 },
		tall: { ax0: 0.3, ax1: 0.7, ay: 0.5 },
		from: 1.8
	},
	{
		id: 'street',
		place: 'Street',
		alt: 'An empty wet street at dawn; steam rises from a district-heating manhole beside a lit street lamp.',
		line: 'And the heat and power under the street are part of the same model.',
		cropX: 1168,
		// held by its top edge: pushing in must not carry the lamp's light up behind the navigation
		desk: { ax0: 0.55, ax1: 0.9, ay: 0 },
		tall: { ax0: 0.3, ax1: 0.7, ay: 0.5 },
		from: 2.7
	}
];

/** Scroll length of the pinned stage, in screens. */
export const LENGTH = 3.6;
/** Where the annotations clear and the one way on (the research) comes in. */
export const EXIT_AT = 3.0;
/**
 * Where the footer rises inside the last pinned screen. Nothing comes after the stage, so the end
 * of the page is this composed screen and nothing pushes it up.
 */
export const FOOT_AT = 3.4;

/**
 * `marks` is the wide layout (rules start at the left edge and reach across), `tall` the portrait
 * one (rules start at the right edge and the leaders drop down). On the portrait layout two lines
 * cross unless, from the top rule to the bottom one, the tips run left to right, so each layout
 * names its own order (and, where the square crop hides a thing, its own thing).
 */
export type Beat = { p: number; cut: number; marks: Marks; tall: Marks; exit?: boolean; foot?: boolean };

const px = (x: number, y: number): Anchor => ({ u: x / 2688, v: y / 1520 });
const mark = (name: string, at: Anchor): Mark => ({ name, at });

// roof
const tower = mark('Cooling tower', px(1916, 250));
const heat = mark('Rejected heat', px(1876, 176));
const valve = mark('Gate valve', px(2088, 838));
const main = mark('Condenser water main', px(1650, 1080));
const mainTall = mark('Condenser water main', px(2320, 1076));
// facade
const flue = mark('Exhaust flue', px(2024, 190));
const band = mark('Building envelope', px(1680, 624));
const roomA = mark('Occupied room', px(940, 792));
const roomB = mark('Occupied room', px(1928, 964));
const roomC = mark('Occupied room', px(1428, 1214));
// plant
const riser = mark('Return riser', px(2080, 296));
const riserB = mark('Supply riser', px(1590, 300));
const pumpA = mark('Circulation pump', px(1378, 690));
const pumpB = mark('Circulation pump', px(1876, 690));
const header = mark('Supply header', px(1040, 974));
const stop = mark('Isolation valve', px(2384, 678));
// street
const lamp = mark('Street lamp', px(2152, 104));
const lampPost = mark('Street lamp', px(2240, 780)); // portrait: the head sits up among the rules on short screens
const cover = mark('District heat main', px(1750, 1048));

export const beats: Beat[] = [
	{ p: 0, cut: 0, marks: [tower, null, null], tall: [tower, null, null] },
	{ p: 0.14, cut: 0, marks: [tower, valve, null], tall: [tower, valve, null] },
	{ p: 0.3, cut: 0, marks: [tower, valve, main], tall: [tower, valve, mainTall] },
	{ p: 0.56, cut: 0, marks: [heat, valve, main], tall: [heat, valve, mainTall] },
	{ p: 0.9, cut: 1, marks: [flue, band, roomA], tall: [roomA, band, flue] },
	{ p: 1.2, cut: 1, marks: [flue, band, roomB], tall: [roomC, band, flue] },
	{ p: 1.48, cut: 1, marks: [flue, band, roomC], tall: [roomA, band, flue] },
	{ p: 1.8, cut: 2, marks: [riser, pumpB, header], tall: [pumpB, riser, stop] },
	{ p: 2.1, cut: 2, marks: [riser, pumpA, header], tall: [pumpA, riser, stop] },
	{ p: 2.4, cut: 2, marks: [riserB, pumpA, header], tall: [pumpA, riserB, stop] },
	{ p: 2.7, cut: 3, marks: [lamp, null, cover], tall: [cover, null, lampPost] },
	{ p: EXIT_AT, cut: 3, marks: [null, null, null], tall: [null, null, null], exit: true },
	{ p: FOOT_AT, cut: 3, marks: [null, null, null], tall: [null, null, null], exit: true, foot: true }
];

/** The marks a cut shows when nothing moves (reduced motion): its last full set. */
export function restingMarks(cut: number, tall: boolean): Marks {
	let found: Marks = [null, null, null];
	for (const b of beats) if (b.cut === cut && !b.exit) found = tall ? b.tall : b.marks;
	return found;
}

export const media = (name: string) => `media/${name}`;
