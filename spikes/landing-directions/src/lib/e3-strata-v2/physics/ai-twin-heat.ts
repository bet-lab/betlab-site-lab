// The heat of the rooms behind a facade as the still pool shows it (`?ai=t3`, ai-twin-2.ts): the reflected building in one
// warm colour (the one the street's warm air has), deep where the room behind is at the temperature people keep and none
// where it is as cold as an unused building gets.
//
// The temperatures are those of the steady heat balance the scene's figures come from (notes/e3-strata-v2.md): sixteen
// zones, four floors by four bays, a set of them for every plan. A place on the facade takes the temperature of the windows
// about it, the nearer the more: a window of a room in use is at `WARM`, any other at what the balance gives the unused
// zones there; so heat goes over walls and floors without an edge, and a plan that spreads its rooms leaves the whole front
// lukewarm. As in a picture of a facade's heat it is the windows that show it; the walls keep their own stone but for a
// trace of it, a little more where a floor meets them.
//
// The colour is the photograph's own water in it, with its ripples and its stone, not a coat over them. That picture is made
// once for a size; what changes is how much of it shows, a coarse field that is worked out again only as the heat moves.
// The colour goes with the square of the temperature: a room halfway to warm is a quarter as deep.
import type { FrameId, View } from '../scenes.js';
import { clamp, ease } from './depth-cam.js';
import { COLOUR } from './street-wind-heat.js';

/** the temperature a room in use is kept at, and the one at which there is no colour, °C */
const WARM = 21;
const COLD = 8;
type Zones = readonly (readonly [number, number, number, number])[];
/** by day and plan (ai-twin-2.ts `DAYS`): the zones' temperatures, °C, from the ground floor up and from left to right */
const TEMPERATURES: readonly (readonly Zones[])[] = [
	[
		[[21, 17.1, 21, 16], [18.2, 21, 18.8, 21], [21, 18.8, 21, 18.2], [15.3, 21, 16.6, 21]],
		[[21, 21, 21, 21], [21, 21, 21, 21], [12.6, 12.9, 12.9, 12.6], [8.6, 8.9, 8.9, 8.6]],
		[[21, 21, 9.6, 8], [21, 21, 9.4, 8], [21, 21, 9, 8], [21, 21, 8, 8]]
	],
	[
		[[14.9, 12.4, 12, 21], [21, 15.1, 12.5, 13.7], [14.9, 21, 15, 11], [11.5, 15.6, 21, 10.3]],
		[[21, 21, 21, 21], [13.2, 13.5, 13.5, 13.2], [9.3, 9.5, 9.5, 9.3], [8, 8, 8, 8]],
		[[8, 8, 10.3, 21], [8, 8, 10.2, 21], [8, 8, 10.1, 21], [8, 8, 9.7, 21]]
	]
];
const BAYS = 4;

/** the building as its reflection has it: its roof's edge, from so far across the photograph on (px), to `end`; and the
 *  pool's own edge, before which there is no water */
type Front = { roof: readonly (readonly [number, number])[]; end: number; edge: readonly (readonly [number, number])[] };
const FRONT: Record<FrameId, Front> = {
	L: {
		roof: [[21, 600], [177, 519], [603, 492], [728, 482], [1180, 516], [1734, 546], [1934, 518], [2238, 600]],
		end: 2312,
		edge: [[0, 1070], [360, 1040], [2086, 1040], [2336, 1058]]
	},
	V: { roof: [[-60, 660], [190, 622], [353, 602], [926, 658], [1640, 698]], end: 1880, edge: [[0, 1335], [1817, 1335]] }
};

/** photograph px to a cell of the field */
const CELL = 8;
/** px over which a place is between the windows about it, and how close to one it is wholly at that one's temperature (the
 *  smaller, the closer) */
const REACH = 60;
const HOLD = 0.3;
/** how much of it a wall has, and where a floor meets it, to a window's 1 */
const WALL = 0.26;
const SLAB = 0.06;
/** px about a window over which it comes down to the wall's */
const SPILL = 26;
/** how much of the photograph's own colour gives way to it where it is deepest */
const TINT = 0.54;
/** how much of a window's lamp light is in its warmth: enough to be brighter than the wall, too little to look lit */
const GLASS = 0.8;
/** px over which the building's outline lets it go */
const SOFT = 22;
/** how much of the front the heat is on its way over at once, as it goes from one plan's rooms to the next's */
const WIDE = 0.9;

type Rect = readonly [number, number, number, number];
export type HeatRoom = { readonly f: number; readonly x: number; readonly up: Rect; readonly down: Rect };
type Geo = { w: number; h: number; A: number };
/** the day, how far each of its plans has come over the front (0–1), and how much of it all is left */
export type Heat = readonly [day: number, ways: readonly number[], left: number];

/** how warm each cell is under every plan of every day, and how much of the colour it can have */
type Fields = { readonly plans: readonly (readonly Float32Array[])[]; readonly most: Float32Array };
/** worked out once for a frame of the photograph, whatever box it is seen in and however often the scene is set up */
const FIELDS: Partial<Record<FrameId, Fields>> = {};

/** `rooms` and `lights` (the rooms in use, by day and plan) are the same for a frame every time. `lost`: the browser has taken
 *  what was painted, and it is to be painted again */
export const makeHeat = <R extends HeatRoom>(frame: FrameId, g: Geo, K: number, rooms: readonly R[], lights: readonly (readonly Set<R>[])[], lost: () => void) => {
	const front = FRONT[frame];
	const mirror = (y: number) => g.A + K * (g.A - y);
	const [Y0, Y1] = [g.A, mirror(Math.min(...front.roof.map(([, y]) => y)))];
	const [nx, ny] = [Math.ceil(g.w / CELL), Math.ceil((Y1 - Y0) / CELL)];
	const canvas = () => (typeof document === 'undefined' ? null : document.createElement('canvas'));
	const [field, hot, veil] = [canvas(), canvas(), canvas()];

	/** the windows as the still water has them, and how far a place is from one, px */
	const panes = rooms.map(({ up: [x0, y0, x1, y1] }) => [x0, mirror(y1), x1, mirror(y0)] as const);
	const off = ([x0, y0, x1, y1]: Rect, x: number, y: number) => Math.hypot(Math.max(0, x0 - x, x - x1), Math.max(0, y0 - y, y - y1));

	/** what a zone is at if it is not in use: its own, or that of the unused ones about it */
	const unused = (zones: Zones, f: number, b: number) => {
		if (zones[f][b] < WARM) return zones[f][b];
		const near = [zones[f - 1]?.[b], zones[f + 1]?.[b], zones[f][b - 1], zones[f][b + 1]].filter((T) => T !== undefined && T < WARM);
		return near.length ? near.reduce((a, T) => a + T, 0) / near.length : COLD;
	};
	/** how warm each window is under a plan, 0–1 of the way from `COLD` to `WARM` */
	const under = (zones: Zones, used: Set<R>) =>
		rooms.map((r) => {
			if (used.has(r)) return 1;
			// between the middles of the bays
			const b = clamp(r.x * BAYS - 0.5, 0, BAYS - 1);
			const i = Math.min(BAYS - 2, Math.floor(b));
			const T = unused(zones, r.f, i) + (unused(zones, r.f, i + 1) - unused(zones, r.f, i)) * ease(b - i);
			return clamp((T - COLD) / (WARM - COLD));
		});
	/** the same of each cell that can have the colour, under all the plans at once: how near it is to the windows is the same in
	 *  every one of them */
	const spread = (windows: readonly (readonly number[])[], most: Float32Array) => {
		const out = windows.map(() => new Float32Array(nx * ny));
		const share = new Float64Array(rooms.length);
		for (let j = 0; j < ny; j++)
			for (let i = 0; i < nx; i++) {
				const cell = j * nx + i;
				if (!most[cell]) continue;
				const [x, y] = [(i + 0.5) * CELL, Y0 + (j + 0.5) * CELL];
				let all = 0;
				for (let k = 0; k < rooms.length; k++) {
					const d = off(panes[k], x, y);
					all += share[k] = Math.exp(-d / REACH) / (HOLD + d / REACH);
				}
				windows.forEach((at, n) => {
					let sum = 0;
					for (let k = 0; k < at.length; k++) sum += share[k] * at[k];
					out[n][cell] = sum / all;
				});
			}
		return out;
	};
	const line = (of: readonly (readonly [number, number])[], x: number) => {
		const i = Math.max(1, of.findIndex(([at]) => at >= x));
		const [[xa, ya], [xb, yb]] = [of[i - 1], of[i]];
		return ya + (yb - ya) * clamp((x - xa) / (xb - xa));
	};
	/** how much of the colour a cell can have: the building's outline, its walls and its windows */
	const texture = () => {
		// a floor meets the wall halfway between the windows over it and the ones under
		const slabs = [1, 2, 3].map((f) => (Math.max(...rooms.filter((r) => r.f === f).map((r) => r.up[3])) + Math.min(...rooms.filter((r) => r.f === f - 1).map((r) => r.up[1]))) / 2).map(mirror);
		const out = new Float32Array(nx * ny);
		for (let j = 0; j < ny; j++)
			for (let i = 0; i < nx; i++) {
				const [x, y] = [(i + 0.5) * CELL, Y0 + (j + 0.5) * CELL];
				// (the outline a cell's width about it, so that a step of the roof is not a step of the field)
				const deep = (x: number) => {
					const [, roof] = front.roof.findLast(([from]) => from <= x) ?? front.roof[0];
					return clamp((mirror(roof) - y) / SOFT);
				};
				const outline = Math.min(deep(x - CELL), deep(x), deep(x + CELL)) * clamp((x - front.roof[0][0]) / SOFT) * clamp((front.end - x) / SOFT) * clamp((y - line(front.edge, x)) / SOFT);
				const glass = ease(1 - Math.min(...panes.map((pane) => off(pane, x, y))) / SPILL);
				const wall = WALL + SLAB * Math.max(...slabs.map((at) => Math.exp(-(((y - at) / 15) ** 2))));
				out[j * nx + i] = ease(outline) * (wall + (1 - wall) * glass);
			}
		return out;
	};

	const fields = (): Fields => {
		const most = texture();
		const all = spread(lights.flatMap((sets, d) => sets.map((used, i) => under(TEMPERATURES[d][i], used))), most);
		let n = 0;
		return { plans: lights.map((sets) => sets.map(() => all[n++])), most };
	};

	/** the heat as it was last worked out, and the picture it is written to */
	let shown: readonly number[] = [];
	let image: ImageData | undefined;
	/** works the field out for a moment of the heat; whether it has changed */
	const set = ([day, ways, left]: Heat) => {
		const now = [day, left, ...ways];
		if (now.length === shown.length && now.every((n, i) => Math.abs(n - shown[i]) < 5e-4)) return false;
		const c = field?.getContext('2d');
		if (!field || !c) return false;
		shown = now;
		const { plans, most } = (FIELDS[frame] ??= fields());
		if (field.width !== nx || field.height !== ny) {
			field.width = nx;
			field.height = ny;
		}
		image ??= c.createImageData(nx, ny);
		const { data } = image;
		const share = (p: number, i: number) => ease((ways[p] * (1 + WIDE) - (i + 0.5) / nx) / WIDE);
		for (let i = 0; i < nx; i++) {
			// at most two plans have to do with a place at a time: the last that has come over it whole, and the one after
			let p = ways.length - 1;
			while (p >= 0 && share(p, i) <= 0) p--;
			const to = p < 0 ? undefined : plans[day][p];
			const from = p < 1 ? undefined : plans[day][p - 1];
			const much = p < 0 ? 0 : share(p, i);
			for (let at = i; at < most.length; at += nx) {
				const warm = to && most[at] ? (from ? from[at] + (to[at] - from[at]) * much : to[at] * much) * left : 0;
				data[at * 4 + 3] = 255 * most[at] * warm * warm;
			}
		}
		c.putImageData(image, 0, 0);
		return true;
	};

	/** what the warm picture was last made of */
	let made = '';
	// (a canvas whose memory the browser took, as when the graphics process ends, comes back empty)
	const again = () => {
		shown = [];
		made = '';
		lost();
	};
	for (const one of [field, hot, veil]) one?.addEventListener('contextrestored', again);
	/** Paints the heat over the pool, whose canvas `c` begins at `y0` of the box at `d` px of the canvas to one of it: `still`,
	 *  the photograph, `lit`, its windows lit. `anew`: the field has changed */
	const paint = (c: CanvasRenderingContext2D, v: View, y0: number, d: number, still: HTMLImageElement, lit: HTMLImageElement, anew: boolean) => {
		if (!field || !hot || !veil) return;
		const Y = (y: number) => v.oy + (y / g.h) * v.dh;
		const X = (x: number) => v.ox + (x / g.w) * v.dw;
		const [W, H] = [Math.round(v.W * d), Math.ceil(Math.min(v.H, Y(Y0 + ny * CELL)) * d - y0 * d)];
		if (W < 1 || H < 1) return;
		const from = [W, H, y0, v.ox, v.oy, v.dw, v.dh, still.currentSrc, lit.currentSrc].join();
		const part = (to: CanvasRenderingContext2D, im: HTMLImageElement, [x0, a, x1, b]: Rect) => {
			const [kx, ky] = [im.naturalWidth / g.w, im.naturalHeight / g.h];
			to.drawImage(im, x0 * kx, a * ky, (x1 - x0) * kx, (b - a) * ky, X(x0), Y(a), X(x1) - X(x0), Y(b) - Y(a));
		};
		const h = hot.getContext('2d');
		const o = veil.getContext('2d');
		if (!h || !o) return;
		if (from !== made) {
			for (const one of [hot, veil]) {
				one.width = W;
				one.height = H;
			}
			h.setTransform(d, 0, 0, d, 0, -y0 * d);
			h.imageSmoothingQuality = 'high';
			part(h, still, [0, g.A - 8, g.w, g.h]);
			h.globalAlpha = GLASS;
			for (const r of rooms) part(h, lit, r.down);
			h.globalAlpha = 1;
			// its light and shade kept, its colour the one of the warm air
			h.globalCompositeOperation = 'color';
			h.fillStyle = `rgb(${COLOUR.join()})`;
			h.globalAlpha = TINT;
			h.fillRect(0, y0, v.W, v.H);
			h.globalAlpha = 1;
			h.globalCompositeOperation = 'source-over';
		}
		if (anew || from !== made) {
			o.setTransform(d, 0, 0, d, 0, -y0 * d);
			o.globalCompositeOperation = 'copy';
			o.imageSmoothingQuality = 'high';
			o.drawImage(field, X(0), Y(Y0), X(nx * CELL) - X(0), Y(Y0 + ny * CELL) - Y(Y0));
			o.setTransform(1, 0, 0, 1, 0, 0);
			o.globalCompositeOperation = 'source-in';
			o.drawImage(hot, 0, 0);
		}
		made = from;
		c.drawImage(veil, 0, y0, W / d, H / d);
	};
	return {
		set,
		paint,
		dispose() {
			for (const one of [field, hot, veil]) if (one) one.width = one.height = 1;
			shown = [];
			made = '';
		}
	};
};
