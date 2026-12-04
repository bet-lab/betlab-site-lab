// O1 v2 "specimen room": the things a building-energy lab works on, all rendered in the same white
// model material and all placed at the same size. Every image is generated; the names are plain
// object names, not claims about the lab. The page lives at /o1-objects-v2/ and reads the original
// study's media from its own folder (static/o1-objects/MEDIA.md); only what this revision made is
// under static/o1-objects-v2/media/ (static/o1-objects-v2/MEDIA.md).

/** Media of the original study, and media made for this revision (both relative to the page). */
const ORIG = '../o1-objects/media/';
const OWN = 'media/';

export type Tag = {
	/** Anchor on the sprite canvas, 0..1 from the top-left. */
	u: number;
	v: number;
	label: string;
	/** Which side the label sits on. */
	side: 'left' | 'right';
};

export type Specimen = {
	id: string;
	name: string;
	kind: string;
	/** Shelf the specimen is sorted onto in the collection scene: 0 envelope, 1 supply, 2 delivery. */
	family: 0 | 1 | 2;
	/** Width / height of the object's bounding box. Every object is fitted into the same square. */
	aspect: number;
	/** Float layout: normalised position (-1..1 from the stage centre at depth 1) and depth. */
	float: [x: number, y: number, depth: number];
	floatPhone: [x: number, y: number, depth: number];
	tags?: Tag[];
};

/** Share of the square sprite canvas taken by the longer side of the object. */
export const FILL = 0.88;

/** Grid order: 5 x 3 on wide screens, 3 x 5 on phones. The heat pump sits in the middle cell. */
export const specimens: Specimen[] = [
	{
		id: 'curtain-wall',
		family: 0,
		name: 'Curtain wall',
		kind: 'Envelope',
		aspect: 0.8443,
		float: [-0.6, -0.26, 1.02],
		floatPhone: [-1.744, -0.436, 2.0],
		tags: [
			{ u: 0.25, v: 0.47, label: 'Anchor', side: 'left' },
			{ u: 0.77, v: 0.3, label: 'Glazing', side: 'right' }
		]
	},
	{
		id: 'sensor',
		family: 2,
		name: 'Room sensor',
		kind: 'Sensing',
		aspect: 0.802,
		float: [-0.6, 0.32, 1.62],
		floatPhone: [-1.104, 0.406, 1.75],
		tags: [
			{ u: 0.17, v: 0.4, label: 'Vents', side: 'left' },
			{ u: 0.51, v: 0.9, label: 'Probe', side: 'right' }
		]
	},
	{
		id: 'city-block',
		family: 0,
		name: 'City block',
		kind: 'District',
		aspect: 1.1315,
		float: [0.6, 0.4, 0.98],
		floatPhone: [0.706, 0.273, 1.12],
		tags: [
			{ u: 0.56, v: 0.2, label: 'Tower', side: 'right' },
			{ u: 0.2, v: 0.72, label: 'Street', side: 'left' }
		]
	},
	{
		id: 'valve',
		family: 2,
		name: 'Valve',
		kind: 'Hydronics',
		aspect: 1.1278,
		float: [0.5, -0.42, 0.52],
		floatPhone: [0.62, -0.56, 0.55]
	},
	{
		id: 'pv',
		family: 1,
		name: 'PV array',
		kind: 'Generation',
		aspect: 1.2692,
		float: [-0.42, -0.74, 1.75],
		floatPhone: [-0.1, -0.6, 2.3]
	},
	{
		id: 'tank',
		family: 2,
		name: 'Storage tank',
		kind: 'Storage',
		aspect: 0.5692,
		float: [0.52, -1.15, 1.95],
		floatPhone: [-0.35, -0.75, 2.2]
	},
	{
		id: 'borehole',
		family: 1,
		name: 'Borehole',
		kind: 'Ground',
		aspect: 0.6499,
		float: [-0.52, -0.02, 2.1],
		floatPhone: [0.15, -0.8, 2.6],
		tags: [
			{ u: 0.57, v: 0.09, label: 'Loop pipes', side: 'right' },
			{ u: 0.3, v: 0.55, label: 'Strata', side: 'left' }
		]
	},
	{
		id: 'heat-pump',
		family: 1,
		name: 'Heat pump',
		kind: 'Plant',
		aspect: 1.0419,
		float: [0.14, -0.06, 0.9],
		floatPhone: [-0.053, -0.249, 0.86]
	},
	{
		id: 'duct',
		family: 2,
		name: 'Duct',
		kind: 'Air',
		aspect: 1.3774,
		float: [-1.22, 0.2, 1.5],
		floatPhone: [-0.3, -0.5, 2.9]
	},
	{
		id: 'building',
		family: 0,
		name: 'Office building',
		kind: 'Building',
		aspect: 1.0098,
		float: [-1.9, -1.35, 2.3],
		floatPhone: [1.77, 0.68, 2.8]
	},
	{
		id: 'hx',
		family: 1,
		name: 'Heat exchanger',
		kind: 'Plant',
		aspect: 1.0157,
		float: [0.3, 1.6, 2.5],
		floatPhone: [0.5, 0.2, 3.0]
	},
	{
		id: 'window',
		family: 0,
		name: 'Window',
		kind: 'Envelope',
		aspect: 0.8269,
		float: [1.25, -2.2, 2.8],
		floatPhone: [1.4, 0.55, 2.45]
	},
	{
		id: 'radiant-floor',
		family: 2,
		name: 'Radiant floor',
		kind: 'Emission',
		aspect: 1.3367,
		float: [1.1, 0.3, 2.88],
		floatPhone: [-0.2, -0.9, 2.7]
	},
	{
		id: 'cooling-tower',
		family: 1,
		name: 'Cooling tower',
		kind: 'Plant',
		aspect: 0.8532,
		float: [1.2, -0.12, 1.9],
		floatPhone: [1.669, -0.458, 2.1]
	},
	{
		id: 'wall-section',
		family: 0,
		name: 'Wall section',
		kind: 'Envelope',
		aspect: 0.7887,
		float: [0.98, -0.52, 1.22],
		floatPhone: [-1.218, -1.315, 1.9]
	}
];

export const indexOf = (id: string) => specimens.findIndex((s) => s.id === id);

/** The four that are called forward and measured, in order. */
export const inspected = ['sensor', 'borehole', 'curtain-wall', 'city-block'].map(indexOf);

/** The one that is opened. */
export const opened = indexOf('heat-pump');

/** Names of the three shelves the collection is sorted onto (plain category words). */
export const families = ['Envelope', 'Supply', 'Delivery'] as const;

/**
 * Sorted places: `sorted[i]` is the grid slot specimen `i` moves to when the collection is sorted by
 * family (five to a shelf, in grid order within the shelf). On wide screens a shelf is a row of the
 * 5 x 3 grid, on phones a column of the 3 x 5 grid. The heat pump keeps the middle cell either way.
 */
export function sortedSlots(cols: number): number[] {
	const rank = [0, 0, 0];
	const within = [...specimens.keys()].sort((a, b) => shelfOrder.indexOf(specimens[a].id) - shelfOrder.indexOf(specimens[b].id));
	const slots: number[] = [];
	for (const i of within) {
		const f = specimens[i].family;
		const r = rank[f]++;
		slots[i] = cols === 5 ? f * 5 + r : r * 3 + f;
	}
	return slots;
}
/** Order along each shelf. */
const shelfOrder = [
	'curtain-wall', 'window', 'wall-section', 'building', 'city-block',
	'pv', 'borehole', 'heat-pump', 'hx', 'cooling-tower',
	'tank', 'valve', 'duct', 'radiant-floor', 'sensor'
];

/**
 * The opened heat pump is drawn as six rigid cut-outs of one exploded render; each slides in a straight
 * line between its closed place and its place in that render. The specimen in the room and on the wall
 * is the original closed render; while the camera pushes in on it, it dissolves into the same six
 * cut-outs standing in their closed places (same outline, same place), and those are what open.
 * Units below are pixels of the 2048-px render frame ("frame px").
 */
export const FRAME = 2048;

/** Where the square specimen canvas (object box = 88% of it) of the closed unit sits in the frame when
 * the parts are closed and the view is pushed in (x, y, side as fractions of the frame). */
export const openedFrame = { x: 0.14932, y: 0.15713, s: 0.70205 };

export type Piece = {
	id: string;
	/** Cropped cut-out: its rectangle in the frame. */
	box: [x: number, y: number, w: number, h: number];
	/** Centre the closed pose is scaled about. */
	centre: [x: number, y: number];
	/** Closed pose: shift and scale relative to the exploded place. */
	from: [dx: number, dy: number, s: number];
	/** Part of the opening (0..1) over which this piece travels. */
	span: [a: number, b: number];
	/** Soft ground shadow under the piece once it hangs free (0 = none). */
	shadow: number;
};

export const explode = {
	/** Closed view: the whole unit is enlarged by `z` about (`px`, `py`) and eases back as it opens. */
	zoom: { z: 1.4, px: -719, py: 207 },
	/** Back to front. A part that is cut where a nearer one hides it in the render (the fan behind the
	 * front panel, the coil tray behind it too) must never run behind that nearer part, or the cut
	 * edge shows: the fan and the coil group finish before the front panel does. */
	pieces: [
		{ id: 'base', box: [160, 1220, 840, 410], centre: [580, 1425], from: [-52, -372, 0.9], span: [0.3, 1], shadow: 1 },
		{ id: 'casing', box: [90, 388, 837, 812], centre: [508.5, 794], from: [-22, -24, 0.94], span: [0, 1], shadow: 0 },
		{ id: 'coil', box: [506, 473, 706, 749], centre: [859, 847.5], from: [-310, -70, 0.88], span: [0.25, 0.84], shadow: 0 },
		{ id: 'fan', box: [955, 830, 402, 515], centre: [1156, 1087.5], from: [-600, -240, 0.82], span: [0.1, 0.8], shadow: 0 },
		{ id: 'front', box: [1181, 806, 789, 870], centre: [1575.5, 1241], from: [-1040, -418, 0.97], span: [0.08, 0.85], shadow: 0.8 },
		{ id: 'lid', box: [222, 144, 1108, 284], centre: [776, 286], from: [-250, 190, 0.82], span: [0, 0.6], shadow: 0 }
	] as Piece[],
	piece: (id: string) => `${OWN}x/p-${id}.webp`,
	/** Still of the exploded view for the reduced-motion composition (the original study's render). */
	end: `${ORIG}x/end.webp`,
	/** Part labels on the exploded view (frame coordinates 0..1): anchor, then where the leader ends
	 * (`drop`: on phones the leader falls straight down to this height instead). Names only. */
	parts: [
		{ u: 0.205, v: 0.47, lu: 0.022, lv: 0.4, drop: 0.865, label: 'Compressor', hot: true },
		{ u: 0.405, v: 0.25, lu: 0.6, lv: 0.165, drop: 0, label: 'Coil', hot: false },
		{ u: 0.555, v: 0.53, lu: 0.655, lv: 0.455, drop: 0, label: 'Fan', hot: false },
		{ u: 0.3, v: 0.115, lu: 0.5, lv: 0.07, drop: 0, label: 'Cover', hot: false }
	] as const
};

/** The four measured specimens also have a 1536-px version for large screens. */
export const hd = (id: string) => `${OWN}s/${id}-hd.webp`;

export const sprite = (id: string, level: 0 | 1 | 2 = 0) =>
	`${ORIG}s/${id}${level === 0 ? '' : `-b${level}`}.webp`;

export const posters = { wide: `${OWN}poster-wide.webp`, phone: `${OWN}poster-phone.webp` };

export const no = (i: number) => String(i + 1).padStart(2, '0');
