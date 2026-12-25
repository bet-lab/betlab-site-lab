// The front of one building of the street, as it stands along streets like this one in Korea: five floors under a flat
// roof with a rail, shops below with panes, awnings and blank signs, and above them windows with their guards, coolers
// on brackets, slabs and pipes. The nearer it is the more of it is drawn. Every size is in metres.
import { mix } from './math.js';
import type { Spot } from './shade-view.js';

/** What draws a building: fine lines, `a` strong, of the body `of` (0: the wall); boxes that stand out from the wall and
 *  hide what is behind them, which say what body they are; other bodies by their corners; and the shine of a pane. */
export type Pen = {
	next: () => number;
	line: (a: number, of: number, ...way: Spot[]) => void;
	box: (a: number, x0: number, x1: number, h0: number, h1: number, z0: number, z1: number) => number;
	body: (z: number, ...corners: Spot[]) => number;
	pane: (a: number, x: number, h0: number, h1: number, z0: number, z1: number) => void;
	/** where a window or a shop is, on which no light falls */
	hole: (h0: number, h1: number, z0: number, z1: number) => void;
};
/** how high the shops are, and how many floors there are over them */
const SHOP = 3.5, FLOORS = 4;

/** `s`: which side of the street (−1 to the left); `x`: where its wall is; from `z` to `z1` along the street; `high`: its
 *  roof; `px`: how large a metre of it is on the paper; `near`: how near to the eye the picture begins */
export function front(pen: Pen, s: number, x: number, z: number, z1: number, high: number, px: number, near: number) {
	const { next, line, box, pane } = pen, plan = Math.floor(next() * 3), floor = (high - SHOP - 0.9) / FLOORS, fine = px > 17, finest = px > 27;
	const up = (a: number, h: number, d = 0) => line(a, 0, [x - s * d, h, z], [x - s * d, h, z1]);
	// the roof: its edge, and a rail behind it
	up(0.34, high - 0.35);
	if (plan !== 1) {
		const back = x + s * 0.3, h = high + 1.05;
		line(0.4, 0, [back, h, z + 0.2], [back, h, z1 - 0.2]);
		line(0.2, 0, [back, high + 0.55, z + 0.2], [back, high + 0.55, z1 - 0.2]);
		const n = Math.max(2, Math.round((z1 - z) / 1.6));
		for (let i = 0; i <= n; i++) line(0.3, 0, [back, high, mix(z + 0.2, z1 - 0.2, i / n)], [back, h, mix(z + 0.2, z1 - 0.2, i / n)]);
	}
	up(0.3, SHOP);
	for (let i = 1; i < FLOORS; i++) {
		up(0.15, SHOP + i * floor);
		if (fine) up(0.1, SHOP + i * floor - 0.16);
	}
	if (fine) {
		// a pipe from the roof down, held at every floor
		const at = z1 - 0.34;
		for (const d of [0, 0.11]) line(0.22, 0, [x - s * 0.1, high - 0.4, at + d], [x - s * 0.1, 0.25, at + d]);
		for (let i = 0; i <= FLOORS; i++) line(0.28, 0, [x - s * 0.1, SHOP - 0.3 + i * floor, at - 0.05], [x - s * 0.1, SHOP - 0.3 + i * floor, at + 0.16]);
	}
	// windows: single ones, bands, or closed balconies from wall to wall
	const bays = Math.max(2, Math.round((z1 - z) / (plan ? 3.1 : 2.6))), bay = (z1 - z - 0.8) / bays, guarded = next() < 0.6;
	for (let i = 0; i < FLOORS; i++) {
		const h0 = SHOP + i * floor + (plan === 2 ? 0.95 : 0.85), h1 = SHOP + (i + 1) * floor - 0.42;
		const frame = (a: number, b: number, parts: number) => {
			line(0.42, 0, [x, h0, a], [x, h1, a], [x, h1, b], [x, h0, b], [x, h0, a]);
			pen.hole(h0, h1, a, b);
			if (!fine) return;
			pane(0.05 + 0.05 * next(), x, h0, h1, a, b);
			for (let q = 1; q < parts; q++) line(0.26, 0, [x, h0, mix(a, b, q / parts)], [x, h1, mix(a, b, q / parts)]);
			// how deep it lies in the wall: its far side and its sill
			line(0.2, 0, [x + s * 0.16, h1, b - 0.02], [x + s * 0.16, h0, b - 0.02], [x, h0, b]);
			line(0.3, 0, [x - s * 0.06, h0 - 0.07, a - 0.06], [x - s * 0.06, h0 - 0.07, b + 0.06]);
		};
		const guard = (a: number, b: number) => {
			// a low rail before it
			const out = x - s * 0.2, top = h0 + 0.62;
			line(0.36, 0, [x, top, a], [out, top, a], [out, top, b], [x, top, b]);
			line(0.24, 0, [out, h0 + 0.05, a], [out, h0 + 0.05, b]);
			const n = Math.round((b - a) / (finest ? 0.21 : 0.42));
			for (let q = 0; q <= n; q++) line(0.16, 0, [out, h0 + 0.05, mix(a, b, q / n)], [out, top, mix(a, b, q / n)]);
		};
		if (plan === 1) frame(z + 0.7, z1 - 0.7, bays * 2);
		else if (plan === 2) {
			for (let b = 0; b < bays; b++) frame(z + 0.4 + b * bay + 0.12, z + 0.4 + (b + 1) * bay - 0.12, 3);
			if (fine) for (const [d, h, a] of [[0.12, 0.42, 0.26], [0.12, 0.58, 0.18]] as const) line(a, 0, [x - s * d, h0 - h, z + 0.4], [x - s * d, h0 - h, z1 - 0.5]);
		} else
			for (let b = 0; b < bays; b++) {
				const mid = z + 0.4 + (b + 0.5) * bay;
				frame(mid - 0.72, mid + 0.72, 2);
				if (fine && guarded) guard(mid - 0.76, mid + 0.76);
			}
		// a cooler outside a window here and there, its fan to the street
		if (fine && next() < 0.55) cooler(pen, s, x, h0 - 0.74, z + 1 + next() * (z1 - z - 2.6), finest, near);
	}
	// a shop: panes from the ground up, a door, a band for its name, and before some of them an awning
	const shops = z1 - z > 11.5 ? 2 : 1;
	for (let q = 0; q < shops; q++) {
		const a = mix(z, z1, q / shops) + 0.45, b = mix(z, z1, (q + 1) / shops) - 0.45, door = a + (b - a) * (0.2 + 0.5 * next()), past = door + 0.95;
		line(0.42, 0, [x, 0, a], [x, 2.55, a], [x, 2.55, b], [x, 0, b]);
		pen.hole(0, 2.55, a, b);
		if (fine) {
			line(0.42, 0, [x, 0, door], [x, 2.12, door], [x, 2.12, past], [x, 0, past]);
			line(0.3, 0, [x - s * 0.05, 0.85, past - 0.12], [x - s * 0.05, 1.35, past - 0.12]);
			// the step before it
			line(0.26, 0, [x, 0, door - 0.2], [x - s * 0.4, 0, door - 0.2], [x - s * 0.4, 0, past + 0.2], [x, 0, past + 0.2]);
			for (const [from, to] of [[a, door], [past, b]] as const) {
				if (to - from < 0.5) continue;
				const n = Math.max(1, Math.round((to - from) / 1.3));
				line(0.26, 0, [x, 0.35, from], [x, 0.35, to]);
				line(0.18, 0, [x, 2.12, from], [x, 2.12, to]);
				for (let g = 0; g < n; g++) {
					const c = mix(from, to, g / n), d = mix(from, to, (g + 1) / n);
					if (g) line(0.26, 0, [x, 0.35, c], [x, 2.55, c]);
					pane(0.07 + 0.06 * next(), x, 0.35, 2.12, c, d);
					// what is over the way, as it lies in the glass
					if (finest) for (const e of [0.18, 0.34]) line(0.12, 0, [x, 0.55, mix(c, d, e)], [x, 1.95, mix(c, d, e + 0.42)]);
				}
			}
			pane(0.1, x, 0.1, 2.05, door + 0.08, past - 0.08);
		}
		if (next() < 0.55) {
			// the awning goes out over the pavement, and its near end is open
			if (a > near + 0.4) {
				const h = 2.95, low = 2.3, edge = low + 0.22, xo = x - s * 1.25, of = pen.body(a, [x, h, a], [xo, edge, a], [xo, low, a], [xo, low, b], [xo, edge, b], [x, h, b]);
				line(0.62, of, [x, h, a], [xo, edge, a], [xo, low, a], [xo, low, b]);
				line(0.5, of, [xo, edge, a], [xo, edge, b], [xo, low, b]);
				line(0.4, of, [x, h, a], [x, edge, a], [xo, edge, a]);
				// its cloth: the seams, down to the hem
				if (fine) for (let g = a + 0.6; g < b - 0.2; g += 0.6) line(0.2, of, [x, h, g], [xo, edge, g], [xo, low, g]);
			}
		} else {
			const xo = x - s * 0.22, of = box(0.5, x, xo, 2.62, 3.32, a, b);
			if (fine && of) line(0.24, of, [xo, 2.7, a + 0.1], [xo, 3.24, a + 0.1], [xo, 3.24, b - 0.1], [xo, 2.7, b - 0.1], [xo, 2.7, a + 0.1]);
		}
	}
	// a sign that stands out from the wall, as they do all over a town
	if (next() < 0.7) {
		const at = z + 0.5 + next() * 2, h0 = 4.1 + 1.6 * next(), h1 = h0 + 1.5 + 1.7 * next(), of = box(0.55, x - s * 0.12, x - s * 0.84, h0, h1, at, at + 0.28);
		if (fine && of) {
			line(0.22, of, [x - s * 0.2, h0 + 0.1, at], [x - s * 0.76, h0 + 0.1, at], [x - s * 0.76, h1 - 0.1, at], [x - s * 0.2, h1 - 0.1, at], [x - s * 0.2, h0 + 0.1, at]);
			for (const h of [h0 + 0.4, h1 - 0.4]) line(0.4, 0, [x, h, at + 0.14], [x - s * 0.12, h, at + 0.14]);
		}
	}
}

function cooler({ line, box }: Pen, s: number, x: number, h: number, z: number, finest: boolean, near: number) {
	const out = x - s * 0.38, of = z > near + 0.4 ? box(0.42, x, out, h, h + 0.62, z, z + 0.84) : 0;
	if (!of) return;
	for (const g of [z + 0.12, z + 0.72]) line(0.3, 0, [x, h - 0.3, g], [out, h - 0.02, g]);
	// its fan; its hub and slats where it is near enough for them
	for (const r of finest ? [0.24, 0.08] : [0.24]) line(r > 0.1 ? 0.34 : 0.26, of, ...Array.from({ length: 17 }, (_, i): Spot => [out, h + 0.31 + r * Math.sin((i * Math.PI) / 8), z + 0.33 + r * Math.cos((i * Math.PI) / 8)]));
	if (finest) for (let i = 0; i < 4; i++) line(0.18, of, [out, h + 0.13 + 0.12 * i, z + 0.63], [out, h + 0.13 + 0.12 * i, z + 0.79]);
}
