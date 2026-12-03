// World geometry of the K4 masterplan sheet and the scroll camera.
// One sheet, 4800 × 3400 world units. Four research zones in a 2 × 2 block (read in an "N":
// left column top → bottom, then right column top → bottom, so a phone travels mostly downwards),
// and a bottom band with the software schedule, project parcels, the drawing register (papers),
// people and join. All drawn numbers are illustrative.

export const W = 4800;
export const H = 3400;

export type Rect = { x: number; y: number; w: number; h: number };

export type CamId =
	| 'overview'
	| 'network'
	| 'probabilistic'
	| 'ml'
	| 'exergy'
	| 'site'
	| 'schedule'
	| 'register';

export const zones = {
	network: { x: 220, y: 220, w: 2120, h: 1180 },
	probabilistic: { x: 220, y: 1480, w: 2120, h: 1180 },
	ml: { x: 2460, y: 220, w: 2120, h: 1180 },
	exergy: { x: 2460, y: 1480, w: 2120, h: 1180 }
} as const satisfies Record<string, Rect>;

export const band = {
	software: { x: 220, y: 2760, w: 1320, h: 420 },
	projects: { x: 1600, y: 2760, w: 740, h: 420 },
	register: { x: 2460, y: 2760, w: 1440, h: 420 },
	people: { x: 3960, y: 2760, w: 290, h: 420 },
	join: { x: 4290, y: 2760, w: 290, h: 420 }
} as const satisfies Record<string, Rect>;

export const zoneMeta: Record<
	'network' | 'probabilistic' | 'ml' | 'exergy',
	{ no: string; kind: string; grid: string }
> = {
	network: { no: '01', kind: 'Systems schematic', grid: 'A1–D3' },
	probabilistic: { no: '02', kind: 'Section', grid: 'A4–D6' },
	ml: { no: '03', kind: 'Exploded axonometric', grid: 'E1–H3' },
	exergy: { no: '04', kind: 'Flow band', grid: 'E4–H6' }
};

const inset = (r: Rect, l: number, t: number, rr = l, b = t): Rect => ({
	x: r.x + l,
	y: r.y + t,
	w: r.w - l - rr,
	h: r.h - t - b
});

/** What the camera frames for each chapter. `wide` = desktop, `tall` = phone. */
export const targets: Record<CamId, { wide: Rect; tall: Rect }> = {
	overview: { wide: { x: 150, y: 140, w: 4500, h: 2620 }, tall: { x: 120, y: 120, w: 2300, h: 2650 } },
	network: { wide: inset(zones.network, 40, 30), tall: { x: 330, y: 300, w: 1320, h: 1060 } },
	probabilistic: {
		wide: inset(zones.probabilistic, 40, 30),
		tall: { x: 1180, y: 1540, w: 1140, h: 760 }
	},
	ml: { wide: inset(zones.ml, 60, 30), tall: { x: 2620, y: 300, w: 1260, h: 1080 } },
	exergy: { wide: inset(zones.exergy, 40, 40), tall: { x: 2520, y: 1560, w: 1500, h: 1000 } },
	site: { wide: { x: 60, y: 60, w: W - 120, h: H - 120 }, tall: { x: 60, y: 60, w: W - 120, h: H - 120 } },
	schedule: {
		wide: { x: 200, y: 2720, w: 1560, h: 500 },
		tall: { x: 200, y: 2700, w: 1360, h: 520 }
	},
	register: {
		wide: { x: 2440, y: 2700, w: 1480, h: 520 },
		tall: { x: 2440, y: 2720, w: 1480, h: 480 }
	}
};

/** Which side the chapter text sits on (desktop). The drawing takes the other side, so a zone
 *  near the sheet's left edge is framed on the left and its text runs on the right. */
export const textSide: Record<CamId, 'left' | 'right' | 'none'> = {
	overview: 'none',
	network: 'right',
	probabilistic: 'right',
	ml: 'left',
	exergy: 'left',
	site: 'left',
	schedule: 'right',
	register: 'left'
};

/** Screen region (px) the target should fill, for a given viewport. */
export function focusRegion(id: CamId, vw: number, vh: number, phone: boolean) {
	if (phone) {
		if (id === 'overview' || id === 'site') return { x0: 0, x1: vw, y0: 56, y1: vh };
		return { x0: 8, x1: vw - 8, y0: 124, y1: vh * 0.58 };
	}
	if (id === 'overview' || id === 'site') return { x0: 0, x1: vw, y0: 64, y1: vh };
	const text = Math.max(vw * 0.38, 470);
	if (textSide[id] === 'right') return { x0: 28, x1: vw - text, y0: 84, y1: vh - 28 };
	return { x0: text, x1: vw - 28, y0: 84, y1: vh - 28 };
}

export type Cam = { cx: number; cy: number; s: number };

/** Paper edge of the sheet; the camera never shows the table beyond it. */
const PAPER = 60;

/** Keep a camera on the paper: no zooming out past the sheet, no panning off it. */
export function clampCam(c: Cam, vw: number, vh: number): Cam {
	const sMin = Math.max(vw / (W - 2 * PAPER), vh / (H - 2 * PAPER));
	const s = Math.max(c.s, sMin);
	const hw = vw / s / 2;
	const hh = vh / s / 2;
	return {
		s,
		cx: Math.min(W - PAPER - hw, Math.max(PAPER + hw, c.cx)),
		cy: Math.min(H - PAPER - hh, Math.max(PAPER + hh, c.cy))
	};
}

export function fit(id: CamId, vw: number, vh: number, phone: boolean): Cam {
	const r = phone ? targets[id].tall : targets[id].wide;
	const f = focusRegion(id, vw, vh, phone);
	const fw = f.x1 - f.x0;
	const fh = f.y1 - f.y0;
	// the whole-sheet views fill the screen (cover); close-ups fit their target (contain)
	const cover = id === 'overview' || id === 'site';
	const s = cover ? Math.max(fw / r.w, fh / r.h) : Math.min(fw / r.w, fh / r.h);
	const fcx = (f.x0 + f.x1) / 2;
	const fcy = (f.y0 + f.y1) / 2;
	return clampCam(
		{
			s,
			cx: r.x + r.w / 2 - (fcx - vw / 2) / s,
			cy: r.y + r.h / 2 - (fcy - vh / 2) / s
		},
		vw,
		vh
	);
}

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/** A flight from a to b: pans and zooms together, pulling back in the middle of long moves. */
export function fly(a: Cam, b: Cam, t: number, vw: number): Cam {
	const e = ease(Math.min(1, Math.max(0, t)));
	const ls = Math.log(a.s) + (Math.log(b.s) - Math.log(a.s)) * e;
	const dist = Math.hypot(b.cx - a.cx, b.cy - a.cy);
	const span = vw / Math.min(a.s, b.s);
	const dip = Math.min(0.42, (dist / span) * 0.35);
	return {
		cx: a.cx + (b.cx - a.cx) * e,
		cy: a.cy + (b.cy - a.cy) * e,
		s: Math.exp(ls) * (1 - dip * Math.sin(Math.PI * e))
	};
}

/** Isometric projection used by the exploded axonometric (zone 03). */
export const iso = (x: number, y: number, z: number, ox = 0, oy = 0): [number, number] => [
	ox + (x - y) * 0.866,
	oy + (x + y) * 0.5 - z
];

export const pts = (p: [number, number][]) => p.map((q) => q.join(',')).join(' ');

export type Pin = {
	cam: CamId;
	x: number;
	y: number;
	title: string;
	note?: string;
	/** leader direction from the pin to its note */
	dir: 'ne' | 'nw' | 'se' | 'sw';
};

const Z = zones;
/** Pins and leader notes per chapter, in world coordinates. */
export const pins: Pin[] = [
	{
		cam: 'network',
		x: Z.network.x + 400,
		y: Z.network.y + 590,
		title: 'Plant room',
		note: 'Heat pump, storage and pumps feed the network',
		dir: 'nw'
	},
	{
		cam: 'network',
		x: Z.network.x + 360,
		y: Z.network.y + 1000,
		title: 'Ground loop',
		note: '9 boreholes × 150 m · illustrative',
		dir: 'sw'
	},
	{
		cam: 'network',
		x: Z.network.x + 1640,
		y: Z.network.y + 830,
		title: 'Shared heat',
		note: 'Five buildings on one supply and return',
		dir: 'se'
	},
	{
		cam: 'probabilistic',
		x: Z.probabilistic.x + 1560,
		y: Z.probabilistic.y + 330,
		title: 'Section A–A',
		note: 'The spread of the forecast at one lead',
		dir: 'ne'
	},
	{
		cam: 'probabilistic',
		x: Z.probabilistic.x + 470,
		y: Z.probabilistic.y + 330,
		title: 'Posterior',
		note: 'A parameter as a distribution, not a value',
		dir: 'nw'
	},
	{
		cam: 'probabilistic',
		x: Z.probabilistic.x + 330,
		y: Z.probabilistic.y + 950,
		title: 'Ground section',
		note: 'Layers and borehole · illustrative',
		dir: 'sw'
	},
	{
		cam: 'ml',
		x: Z.ml.x + 470,
		y: Z.ml.y + 540,
		title: 'Sensors',
		note: 'On every floor of the exploded building',
		dir: 'sw'
	},
	{
		cam: 'ml',
		x: Z.ml.x + 1420,
		y: Z.ml.y + 330,
		title: 'Model',
		note: 'Learns load and temperature from the sensors',
		dir: 'ne'
	},
	{
		cam: 'ml',
		x: Z.ml.x + 1790,
		y: Z.ml.y + 930,
		title: 'Transfer',
		note: 'What it learns moves to the next building',
		dir: 'se'
	},
	{
		cam: 'exergy',
		x: Z.exergy.x + 330,
		y: Z.exergy.y + 250,
		title: 'Width and colour',
		note: 'Width is how much; colour is how useful',
		dir: 'nw'
	},
	{
		cam: 'exergy',
		x: Z.exergy.x + 760,
		y: Z.exergy.y + 900,
		title: 'Destroyed',
		note: 'Each step loses some of the useful part',
		dir: 'sw'
	},
	{
		cam: 'exergy',
		x: Z.exergy.x + 1900,
		y: Z.exergy.y + 470,
		title: 'At the room',
		note: 'What is left to use · illustrative',
		dir: 'se'
	}
];

/** The site-map destinations drawn over the whole sheet in chapter ⑥. */
export const sitePins: { id: string; label: string; no: string; x: number; y: number }[] = [
	{ id: 'research', label: 'Research', no: '01', x: 2400, y: 1440 },
	{ id: 'projects', label: 'Projects', no: '02', x: band.projects.x + 370, y: band.projects.y + 80 },
	{ id: 'software', label: 'Software', no: '03', x: band.software.x + 660, y: band.software.y + 80 },
	{
		id: 'publications',
		label: 'Publications',
		no: '04',
		x: band.register.x + 720,
		y: band.register.y + 80
	},
	{ id: 'people', label: 'People', no: '05', x: band.people.x + 145, y: band.people.y + 330 },
	{ id: 'join', label: 'Join', no: '06', x: band.join.x + 145, y: band.join.y + 80 }
];

/** Orthogonal polyline through the given points, with 45° chamfered corners (no rounded turns). */
export function chamfered(points: [number, number][], r = 60) {
	let d = `M ${points[0][0]} ${points[0][1]}`;
	for (let i = 1; i < points.length - 1; i++) {
		const [px, py] = points[i - 1];
		const [x, y] = points[i];
		const [nx, ny] = points[i + 1];
		const a = Math.min(r, Math.hypot(x - px, y - py) / 2, Math.hypot(nx - x, ny - y) / 2);
		const ux = Math.sign(x - px), uy = Math.sign(y - py);
		const vx = Math.sign(nx - x), vy = Math.sign(ny - y);
		d += ` L ${x - ux * a} ${y - uy * a} L ${x + vx * a} ${y + vy * a}`;
	}
	const l = points[points.length - 1];
	return d + ` L ${l[0]} ${l[1]}`;
}

/** The service main that links the zones in reading order (effect 6): down the left margin past
 *  01 and 02, along the lower corridor, up the middle, across the top past 03, down the right
 *  margin past 04, and into the drawing register. */
export const trunkPoints: [number, number][] = [
	[170, 140],
	[170, 2710],
	[2400, 2710],
	[2400, 170],
	[4640, 170],
	[4640, 2710],
	[3920, 2710]
];
export const trunk = chamfered(trunkPoints, 60);

/** Where the tip of the main sits for each chapter (nearest point on the path is used). */
export const trunkAnchor: Record<CamId, [number, number]> = {
	overview: [170, 260],
	network: [170, 900],
	probabilistic: [170, 2150],
	ml: [3400, 170],
	exergy: [4640, 2100],
	site: [4640, 2600],
	schedule: [4640, 2700],
	register: [3930, 2710]
};

/** Grid reference for a world point: column letter A–H, row 1–6. */
export function gridRef(x: number, y: number) {
	const col = Math.min(7, Math.max(0, Math.floor(((x - 120) / (W - 240)) * 8)));
	const row = Math.min(5, Math.max(0, Math.floor(((y - 120) / (H - 240)) * 6)));
	return `${'ABCDEFGH'[col]}${row + 1}`;
}
