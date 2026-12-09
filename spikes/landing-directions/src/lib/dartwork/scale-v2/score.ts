// The score: five photographs, each at its own width of view, and the pull-back that takes the
// page from one to the next. Positions along the scroll are counted in screen heights.

export type Scene = {
	id: string;
	name: string;
	text: string;
	/** what the photograph shows, for the still composition */
	alt: string;
	/** the scale of the scene: metres across the photograph as it arrives on a 16:10 screen */
	width: number;
	/** the point the next photograph falls back from, and the point this one arrives around (0–1, from the top left of the wide photograph) */
	leave: [number, number];
	arrive: [number, number];
	/** the centre of the upright cut, as a share of the wide photograph's width */
	cut: number;
	/** how the light in the photograph moves: ripple density, ripple speed, ripple depth, flicker depth */
	live: [number, number, number, number];
	/** how long the page stays, in screen heights */
	stay: number;
};

export const scenes: Scene[] = [
	{
		id: 'pore',
		name: 'Molecules',
		text: 'We design materials at the level of the pore: what a framework takes up, and what it lets through.',
		alt: 'The inside of a porous framework, with single molecules held in its pores',
		width: 1e-9,
		leave: [0.5, 0.512],
		arrive: [0.5, 0.512],
		cut: 0.64,
		live: [0, 0.9, 0.16, 0],
		stay: 1.4
	},
	{
		id: 'device',
		name: 'Heat',
		text: 'We trace where the energy goes inside a machine, from the compressor to the last coil.',
		alt: 'A heat pump with its casing removed, the refrigerant lines glowing',
		width: 1.4,
		leave: [0.47, 0.5],
		arrive: [0.524, 0.47],
		cut: 0.47,
		live: [9, 1.5, 0.22, 0],
		stay: 0.8
	},
	{
		id: 'building',
		name: 'Inference',
		text: 'We estimate the state of a building that its sensors do not show.',
		alt: 'An office tower at night, seen from above, some of its floors lit',
		width: 120,
		leave: [0.5, 0.45],
		arrive: [0.43, 0.28],
		cut: 0.5,
		live: [0, 0, 0, 0.3],
		stay: 0.8
	},
	{
		id: 'district',
		name: 'Control',
		text: 'We schedule plant, storage and the grid connection so they stay in balance, hour by hour.',
		alt: 'An energy plant at dusk from above: a solar field, four storage tanks, a substation',
		width: 400,
		leave: [0.5, 0.5],
		arrive: [0.5, 0.47],
		cut: 0.6,
		live: [14, 1.1, 0.14, 0.2],
		stay: 0.8
	},
	{
		id: 'city',
		name: 'Learning',
		text: 'We build models that carry what they learned on one building to the next.',
		alt: 'A city centre at night from above, its streets drawn in light',
		width: 1200,
		leave: [0.4745, 0.521],
		arrive: [0.4745, 0.521],
		cut: 0.47,
		live: [16, 1.6, 0.26, 0.1],
		stay: 0.75
	}
];

/** How long a pull-back takes, in screen heights. */
export const CROSS = 0.55;

/** The photograph arrives this much closer than it leaves; the stay is a slow pull-back between the two. */
export const NEAR = 1.09;
export const FAR = 1.02;

const starts: number[] = [];
{
	let u = 0;
	for (const sc of scenes) {
		starts.push(u);
		u += sc.stay + CROSS;
	}
}
/** The whole pull-back, in screen heights of scroll. */
export const LENGTH = starts[scenes.length - 1] + scenes[scenes.length - 1].stay;

const sat = (x: number) => Math.min(1, Math.max(0, x));
const ease = (x: number) => x * x * x * (x * (x * 6 - 15) + 10);

export type Place = {
	/** the photograph on screen, and the one arriving */
	i: number;
	/** 0–1 through the stay */
	stay: number;
	/** 0–1 through the pull-back to the next photograph, eased; 0 while staying */
	cross: number;
};

export function placeAt(u: number): Place {
	const x = Math.min(LENGTH, Math.max(0, u));
	let i = scenes.length - 1;
	while (i > 0 && x < starts[i]) i--;
	const local = x - starts[i];
	const stay = scenes[i].stay;
	if (local <= stay || i === scenes.length - 1) return { i, stay: sat(local / stay), cross: 0 };
	return { i, stay: 1, cross: ease(sat((local - stay) / CROSS)) };
}

/** How close the photograph is held, through its stay. */
export const closeness = (stay: number) => NEAR * Math.pow(FAR / NEAR, stay);

/**
 * log10 of the scale of the scene in metres. It is the same on every screen: a narrow screen
 * shows less of the photograph, but the scene is the same size.
 */
export function scaleAt(p: Place): number {
	const at = (i: number, stay: number) =>
		Math.log10(scenes[i].width * (NEAR / closeness(stay)));
	if (p.cross <= 0) return at(p.i, p.stay);
	const a = at(p.i, 1);
	return a + (at(p.i + 1, 0) - a) * p.cross;
}

const UNITS: [number, string][] = [
	[-9, 'nm'],
	[-6, 'µm'],
	[-3, 'mm'],
	[0, 'm'],
	[3, 'km']
];

/** The width as an instrument shows it: two significant figures. */
export function readout(s: number): { value: string; unit: string } {
	let k = 0;
	while (k < UNITS.length - 1 && s >= UNITS[k + 1][0] - 1e-6) k++;
	const v = Math.pow(10, s - UNITS[k][0]);
	let text: string;
	if (v < 9.95) text = v.toFixed(1);
	else if (v < 99.5) text = String(Math.round(v));
	else text = String(Math.min(990, Math.round(v / 10) * 10));
	return { value: text, unit: UNITS[k][1] };
}

/** The decades on the dial, from a tenth of a nanometre to ten kilometres. */
export const S_MIN = -10;
export const DECADES = Array.from({ length: 15 }, (_, i) => {
	const s = S_MIN + i;
	let k = 0;
	while (k < UNITS.length - 1 && s >= UNITS[k + 1][0]) k++;
	const v = Math.pow(10, s - UNITS[k][0]);
	return { s, label: `${v < 1 ? v.toFixed(1) : v} ${UNITS[k][1]}` };
});

export const MINOR = [2, 3, 4, 5, 6, 7, 8, 9].map((n) => Math.log10(n));

export const opening = {
	title: 'No problem is the wrong size.',
	text: 'dartwork solves engineering problems on contract, in five fields, across twelve orders of magnitude.'
};

const ss = (a: number, b: number, x: number) => {
	const t = sat((x - a) / (b - a));
	return t * t * (3 - 2 * t);
};

/** How much of the opening words shows at scroll position `u`. */
export const openingAt = (u: number) => 1 - ss(0.34, 0.5, u);

/** How much of a field's words shows at scroll position `u`. */
export function wordsAt(i: number, u: number): number {
	const from = i === 0 ? 0.56 : starts[i] - CROSS * 0.22;
	const to = starts[i] + scenes[i].stay;
	const out = i === scenes.length - 1 ? 1 : 1 - ss(to, to + CROSS * 0.26, u);
	return ss(from, from + (i === 0 ? 0.14 : CROSS * 0.22), u) * out;
}

export const site = {
	title: 'dartwork — engineering at every scale',
	description:
		'dartwork solves engineering problems on contract in five fields: molecules, heat, inference, control and learning, from a single pore to a city.',
	email: 'contact@dartwork.io',
	closing: 'Bring us the problem, whatever its size.',
	method: 'We work with AI agents, and we check every result ourselves.',
	open: [
		{
			name: 'dartwork-mpl',
			href: 'https://mpl.dartwork.io/',
			text: 'Matplotlib styles and helpers for figures that go to print.',
			licence: 'MIT'
		},
		{
			name: 'Limn',
			href: 'https://github.com/dartworklabs/limn',
			text: 'A browser viewer that turns marks on a manuscript PDF into edits in its source.',
			licence: ''
		}
	]
};
