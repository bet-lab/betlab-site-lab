// O1 "specimen room": the things a building-energy lab works on, all rendered in the same white
// model material and all placed at the same size. Every image is generated (see
// static/o1-objects/MEDIA.md); the names are plain object names, not claims about the lab.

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
		name: 'Curtain wall',
		kind: 'Envelope',
		aspect: 0.8443,
		float: [-0.6, -0.26, 1.02],
		floatPhone: [0.5, -0.62, 1.5],
		tags: [
			{ u: 0.25, v: 0.47, label: 'Anchor', side: 'left' },
			{ u: 0.77, v: 0.3, label: 'Glazing', side: 'right' }
		]
	},
	{
		id: 'sensor',
		name: 'Room sensor',
		kind: 'Sensing',
		aspect: 0.802,
		float: [-0.6, 0.32, 1.62],
		floatPhone: [-0.75, 0.32, 1.7],
		tags: [
			{ u: 0.17, v: 0.4, label: 'Vents', side: 'left' },
			{ u: 0.51, v: 0.9, label: 'Probe', side: 'right' }
		]
	},
	{
		id: 'city-block',
		name: 'City block',
		kind: 'District',
		aspect: 1.1315,
		float: [0.6, 0.4, 0.98],
		floatPhone: [0.36, 0.22, 0.98],
		tags: [
			{ u: 0.56, v: 0.2, label: 'Tower', side: 'right' },
			{ u: 0.2, v: 0.72, label: 'Street', side: 'left' }
		]
	},
	{
		id: 'valve',
		name: 'Valve',
		kind: 'Hydronics',
		aspect: 1.1278,
		float: [0.5, -0.42, 0.52],
		floatPhone: [0.55, -0.5, 0.55]
	},
	{
		id: 'pv',
		name: 'PV array',
		kind: 'Generation',
		aspect: 1.2692,
		float: [-0.42, -0.74, 1.75],
		floatPhone: [0.25, -1.5, 2.2]
	},
	{
		id: 'tank',
		name: 'Storage tank',
		kind: 'Storage',
		aspect: 0.5692,
		float: [0.52, -1.15, 1.95],
		floatPhone: [0.1, 0.6, 2.8]
	},
	{
		id: 'borehole',
		name: 'Borehole',
		kind: 'Ground',
		aspect: 0.6499,
		float: [-0.52, -0.02, 2.1],
		floatPhone: [0.2, -0.4, 2.88],
		tags: [
			{ u: 0.57, v: 0.09, label: 'Loop pipes', side: 'right' },
			{ u: 0.3, v: 0.55, label: 'Strata', side: 'left' }
		]
	},
	{
		id: 'heat-pump',
		name: 'Heat pump',
		kind: 'Plant',
		aspect: 1.0419,
		float: [0.14, -0.06, 0.9],
		floatPhone: [-0.28, -0.3, 1.0]
	},
	{
		id: 'duct',
		name: 'Duct',
		kind: 'Air',
		aspect: 1.3774,
		float: [-1.22, 0.2, 1.5],
		floatPhone: [0.3, 0.5, 2.84]
	},
	{
		id: 'building',
		name: 'Office building',
		kind: 'Building',
		aspect: 1.0098,
		float: [-1.9, -1.35, 2.3],
		floatPhone: [-0.4, -0.9, 2.76]
	},
	{
		id: 'hx',
		name: 'Heat exchanger',
		kind: 'Plant',
		aspect: 1.0157,
		float: [0.3, 1.6, 2.5],
		floatPhone: [-0.3, 0.2, 2.9]
	},
	{
		id: 'window',
		name: 'Window',
		kind: 'Envelope',
		aspect: 0.8269,
		float: [1.25, -2.2, 2.8],
		floatPhone: [0.5, 0.3, 2.68]
	},
	{
		id: 'radiant-floor',
		name: 'Radiant floor',
		kind: 'Emission',
		aspect: 1.3367,
		float: [1.1, 0.3, 2.88],
		floatPhone: [0.8, 0.6, 2.6]
	},
	{
		id: 'cooling-tower',
		name: 'Cooling tower',
		kind: 'Plant',
		aspect: 0.8532,
		float: [1.2, -0.12, 1.9],
		floatPhone: [0.9, -0.25, 1.85]
	},
	{
		id: 'wall-section',
		name: 'Wall section',
		kind: 'Envelope',
		aspect: 0.7887,
		float: [0.98, -0.52, 1.22],
		floatPhone: [-0.85, -1.05, 1.55]
	}
];

export const indexOf = (id: string) => specimens.findIndex((s) => s.id === id);

/** The four that are called forward and measured, in order. */
export const inspected = ['sensor', 'borehole', 'curtain-wall', 'city-block'].map(indexOf);

/** The one that is opened. */
export const opened = indexOf('heat-pump');

/**
 * Where the square sprite canvas of the heat pump sits inside its original square render
 * (x, y, side as fractions). The exploded-view frames are that same render, so the cut-out sprite
 * can hand over to the frames without a jump.
 */
export const openedFrame = { x: 0.13232, y: 0.12842, s: 0.73193 };

/** Exploded view: 88 frames of a generated clip, then the sharper end render. */
export const explode = {
	frames: 88,
	frame: (i: number) => `media/x/f${String(i).padStart(3, '0')}.webp`,
	end: 'media/x/end.webp',
	/** Backdrop grey of the clip, removed in the shader so the frames sit on the stage seamlessly. */
	backdrop: [206, 206, 206] as const,
	/** Part labels on the end frame (frame coordinates 0..1): anchor, then where the leader ends
	 * (`drop`: on phones the leader falls straight down to this height instead). Names only. */
	parts: [
		{ u: 0.205, v: 0.47, lu: 0.022, lv: 0.4, drop: 0.865, label: 'Compressor', hot: true },
		{ u: 0.405, v: 0.25, lu: 0.6, lv: 0.165, drop: 0, label: 'Coil', hot: false },
		{ u: 0.555, v: 0.53, lu: 0.655, lv: 0.455, drop: 0, label: 'Fan', hot: false },
		{ u: 0.3, v: 0.115, lu: 0.5, lv: 0.07, drop: 0, label: 'Cover', hot: false }
	] as const
};

export const sprite = (id: string, level: 0 | 1 | 2 = 0) =>
	`media/s/${id}${level === 0 ? '' : `-b${level}`}.webp`;

export const no = (i: number) => String(i + 1).padStart(2, '0');
