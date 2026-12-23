// The second place: a building that thinks ahead.
//
// Across the wet plaza stands a building with some of its windows lit. The square around it goes dark, it comes loose
// and turns aside, and out of its facade layer after layer is drawn, as a drawer is: the windows are the first layer of
// a network, three layers of smaller sheets of panes follow, and the last one is the building once more, in a cold
// light — the same building as it will be a while from now. Light runs through the network from the lit windows to that
// building and writes the coming evening there; then the building itself follows, floor by floor. Then the next.
// On a wide view the two stand side by side like an open book; on a tall one the coming one hangs over the building, as
// a thought does over a head.
//
// The network is a real one. Its first three sets of weights are drawn at random, the last is solved for (least
// squares), so that each evening in goes to the next evening out. What a link carries is its weight times what its
// neuron holds, and the links and neurons are as bright as that.
import { coarser, EYE, LENS_K, mulberry32, type Grid } from './cloud.js';
import type { Kind } from './places.js';
import { common } from './shaders.js';
import type { Lattice } from './windows.js';

/** columns and rows of each layer; the first and the last are the facade's windows */
export const LAYERS: [number, number][] = [[8, 6], [4, 5], [3, 4], [4, 5], [8, 6]];
const LAST = LAYERS.length - 1;
/** where each layer's nodes begin; the ground floor's windows come after all of them, those of the coming evening last */
const FROM = LAYERS.reduce<number[]>((a, [c, r]) => [...a, a[a.length - 1] + c * r], [0]);
const LOW = 8, GROUND = FROM[LAYERS.length];
export const NODES = GROUND + LOW * 2;
/** the pieces a link is drawn in */
export const SEGS = 26;
/** dots of the ground (on a view of 1440 × 900; a smaller one takes fewer) */
const GRAINS = 26000;

const clamp = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (a: number, b: number, x: number) => {
	const t = clamp((x - a) / (b - a));
	return t * t * (3 - 2 * t);
};
const smoother = (x: number) => {
	const t = clamp(x);
	return t * t * t * (t * (6 * t - 15) + 10);
};

/** The building on its plate: u from, u to and v from, v to of its facade, how far off it stands, its windows, the
 *  ground floor's (v from, v to, which are lit) and the room on its roof (u from, u to, v of its top). */
export type Mind = { wall: [number, number, number, number]; z: number; deep: number; lattice: Lattice; low: [number, number]; lowLit: string; pent: [number, number, number] };

/** The evenings, one after another, round and round: which windows are lit (a row for each floor, the top one first).
 *  The first is the photograph's. */
const EVENINGS = [
	'00000011 11111111 11111110 00010000 00000000 00010000',
	'11111111 11111111 00000000 00000000 00000110 00000000',
	'00000000 00001111 00001111 00001111 00001111 01100000',
	'11100000 11100000 00000000 00000100 11111111 11111111'
].map((s) => s.replaceAll(' ', ''));

export type MindData = {
	/** x, y · how far behind its layer · layer */
	pos: Float32Array;
	/** node (-1 none) · rank (0…1) · what it is (0 the facade, 1 its left end wall, 2 its right one, 3 a neuron, 4 the room on the roof, 5 the ground) · size factor */
	aux: Float32Array;
	lit: Uint8Array;
	dark: Uint8Array;
	count: number;
	/** the distance between two dots of a wall */
	step: number;
	/** the links: x, y, layer, node · x, y, weight, node */
	a: Float32Array;
	b: Float32Array;
	links: number;
	/** for each evening, what each node holds while the light of that evening runs through (the last layer: the next evening) */
	holds: Float32Array[];
	z: number;
	/** half the width of the facade · y of its foot and of its top · how deep the building is */
	size: [number, number, number, number];
};

type Net = { holds: Float32Array[]; weights: { from: number; to: number; layer: number; w: number }[] };

/** The network, and what it holds for each of the evenings. */
function think(evenings: number[][]): Net {
	const rand = mulberry32(977);
	const gauss = () => Math.sqrt(-2 * Math.log(Math.max(rand(), 1e-9))) * Math.cos(2 * Math.PI * rand());
	const size = LAYERS.map(([c, r]) => c * r), n = evenings.length;
	const weights: Net['weights'] = [];
	let acts = evenings.map((e) => e.map((x) => x));
	const layers = [acts];
	for (let l = 0; l < LAST - 1; l++) {
		const w = Array.from({ length: size[l + 1] }, () => Array.from({ length: size[l] }, gauss));
		const raw = acts.map((a) => w.map((row) => row.reduce((s, x, i) => s + x * a[i], 0)));
		// each neuron is set so that it answers to some of the evenings and not to the others
		const mean = w.map((_, j) => raw.reduce((s, r) => s + r[j], 0) / n), most = w.map((_, j) => Math.max(1e-3, ...raw.map((r) => r[j] - mean[j])));
		acts = raw.map((r) => r.map((x, j) => Math.max(0, (x - mean[j]) / most[j])));
		w.forEach((row, j) => row.forEach((x, i) => weights.push({ from: FROM[l] + i, to: FROM[l + 1] + j, layer: l, w: x })));
		layers.push(acts);
	}
	// the last weights: the least ones that take what the last neurons hold to the next evening
	const h = acts, m = size[LAST - 1], gram = h.map((a, i) => h.map((b, j) => a.reduce((s, x, k) => s + x * b[k], 0) + (i === j ? 1e-4 : 0)));
	const inv = inverse(gram), next = evenings.map((_, i) => evenings[(i + 1) % n]);
	for (let o = 0; o < size[LAST]; o++)
		for (let k = 0; k < m; k++) {
			let w = 0;
			for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) w += (next[i][o] - 0.5) * inv[i][j] * h[j][k];
			weights.push({ from: FROM[LAST - 1] + k, to: FROM[LAST] + o, layer: LAST - 1, w });
		}
	layers.push(h.map((a) => Array.from({ length: size[LAST] }, (_, o) => clamp(0.5 + weights.filter((w) => w.to === FROM[LAST] + o).reduce((s, w) => s + w.w * a[w.from - FROM[LAST - 1]], 0)))));
	const holds = evenings.map((_, i) => Float32Array.from(layers.flatMap((l) => l[i])));
	return { holds, weights };
}
function inverse(a: number[][]): number[][] {
	const n = a.length, m = a.map((r, i) => [...r, ...r.map((_, j) => (i === j ? 1 : 0))]);
	for (let i = 0; i < n; i++) {
		let p = i;
		for (let r = i + 1; r < n; r++) if (Math.abs(m[r][i]) > Math.abs(m[p][i])) p = r;
		[m[i], m[p]] = [m[p], m[i]];
		const d = m[i][i] || 1e-9;
		for (let j = 0; j < 2 * n; j++) m[i][j] /= d;
		for (let r = 0; r < n; r++) if (r !== i) for (let j = 2 * n - 1; j >= 0; j--) m[r][j] -= m[r][i] * m[i][j];
	}
	return m.map((r) => r.slice(n));
}

/** `rows`: rows of dots from the foot of the facade to its top. */
export function buildMind(m: Mind, plate: { aspect: number; horizon: number }, colour: Grid, rows: number, seed: number): MindData {
	const rand = mulberry32(seed);
	const { lattice: l, z } = m, [u0, u1, v0, v1] = m.wall;
	const kx = plate.aspect * LENS_K * z, ky = LENS_K * z;
	const xAt = (u: number) => (u - 0.5) * kx, yAt = (v: number) => -(v - plate.horizon) * ky;
	const wide = (u1 - u0) * kx, high = (v1 - v0) * ky, step = high / rows, across = Math.round(wide / step), side = Math.round(m.deep / step);
	const g = coarser(colour, Math.min(colour.w, Math.round((plate.aspect * ky) / step)), Math.min(colour.h, Math.round(ky / step)));
	const at = (u: number, v: number) => {
		const o = (Math.min(g.h - 1, Math.max(0, Math.floor(v * g.h))) * g.w + Math.min(g.w - 1, Math.max(0, Math.floor(u * g.w)))) * 4;
		return [g.data[o], g.data[o + 1], g.data[o + 2]];
	};
	const lum = (c: number[]) => (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255;
	const [lv0, lv1] = m.low, many = l.cols * l.rows;
	const isLit = (id: number) => (id < many ? l.lit[id] : m.lowLit[id - many]) === '1';
	const all = Array.from({ length: many + LOW }, (_, i) => i);
	const pick = (id: number, want: boolean) => {
		const from = all.filter((i) => i >= many === id >= many && isLit(i) === want);
		return from[(id * 7 + 3) % from.length];
	};
	/** the window a point of the facade lies in, and where in it (0…1 each way) */
	const owner = (u: number, v: number): [number, number, number] | null => {
		const c = Math.round((u - l.x0) / l.dx);
		if (c < 0 || c >= l.cols) return null;
		const below = v > lv0 - 0.004, r = below ? l.rows : Math.round((v - l.y0) / l.dy);
		const fu = (u - (l.x0 + c * l.dx)) / l.ww + 0.5, fv = below ? (v - lv0) / (lv1 - lv0) : (v - (l.y0 + r * l.dy)) / l.wh + 0.5;
		return r < 0 || r > l.rows || fu < 0 || fu > 1 || fv < 0 || fv > 1 ? null : [r * l.cols + c, fu, fv];
	};
	const look = (id: number, fu: number, fv: number) => {
		const r = Math.floor(id / l.cols), c = id % l.cols;
		return at(l.x0 + c * l.dx + (fu - 0.5) * l.ww, r === l.rows ? lv0 + fv * (lv1 - lv0) : l.y0 + r * l.dy + (fv - 0.5) * l.wh);
	};

	const pos: number[] = [], aux: number[] = [], lit: number[] = [], dark: number[] = [];
	const put = (x: number, y: number, back: number, layer: number, node: number, rank: number, what: number, sizeK: number, a: number[], b: number[], on = 0) => {
		pos.push(x, y, back, layer);
		aux.push(node, rank, what, sizeK);
		lit.push(a[0], a[1], a[2], on);
		dark.push(b[0], b[1], b[2], 0);
	};
	// (the rank says which dots go first where a wall has room for fewer; a dark part has fewer to begin with)
	const even = (i: number, j: number) => (i * 0.7548776662466927 + j * 0.5698402909980532) % 1;
	const wall = (bays: number, what: 0 | 1 | 2, layer: number) => {
		const end = what > 0;
		for (let j = 0; j < rows; j++)
			for (let i = 0; i < bays; i++) {
				const x = (i + 0.5 + (rand() - 0.5) * 0.62) * step, h = (j + 0.5 + (rand() - 0.5) * 0.62) * step;
				const u = u0 + x / kx, v = v1 - h / ky, r = even(i + what * 57, j), w = owner(u, v);
				const X = end ? xAt(what === 1 ? u0 : u1) : xAt(u), back = end ? x : 0;
				if (w) {
					const [id, fu, fv] = w, on = isLit(id);
					const a = look(on ? id : pick(id, true), fu, fv), b = look(on ? pick(id, false) : id, fu, fv);
					const node = end ? 1000 + id : id < many ? (layer ? FROM[LAST] : 0) + id : GROUND + (layer ? LOW : 0) + id - many;
					put(X, yAt(v), back, layer, node, r, what, 0.86 + 0.4 * lum(a), a, b, on ? 255 : 0);
				} else {
					const c = at(u, v), rank = r / (0.3 + 0.7 * Math.min(1, lum(c) * 4.6));
					if (rank < 1) put(X, yAt(v), back, layer, -1, rank, what, 0.9, c, c);
				}
			}
	};
	const [p0, p1, p2] = m.pent;
	for (const layer of [0, LAST]) {
		wall(across, 0, layer);
		wall(side, 1, layer);
		if (layer) wall(side, 2, layer);
		for (let j = 0; j < ((v0 - p2) * ky) / step; j++)
			for (let i = 0; i < ((p1 - p0) * kx) / step; i++) {
				const u = p0 + ((i + 0.5) * step) / kx, v = v0 - ((j + 0.5) * step) / ky, c = at(u, v);
				put(xAt(u), yAt(v), m.deep * 0.3, layer, -1, even(i, j), 4, 0.85, c, c);
			}
	}

	// where the nodes stand: every layer keeps the pitch of the windows, so a layer of fewer nodes is a smaller one
	const node = (id: number): [number, number, number] => {
		let q = 0;
		while (id >= FROM[q + 1]) q++;
		const [c, r] = LAYERS[q], i = (id - FROM[q]) % c, j = Math.floor((id - FROM[q]) / c);
		const grow = q === 0 || q === LAST ? 1 : 1.12;
		return [xAt(0.5) + (l.x0 + ((l.cols - 1) * l.dx) / 2 - 0.5) * kx + (i - (c - 1) / 2) * l.dx * kx * grow, yAt(l.y0 + ((l.rows - 1) * l.dy) / 2) - (j - (r - 1) / 2) * l.dy * ky * grow, q];
	};
	// a neuron: a pane of light, as large as a window
	const pw = l.ww * kx, ph = l.wh * ky, nx = Math.round(pw / step), ny = Math.round(ph / step);
	for (let id = FROM[1]; id < FROM[LAST]; id++) {
		const [x, y, q] = node(id);
		for (let j = 0; j < ny; j++)
			for (let i = 0; i < nx; i++) {
				const u = (i + 0.5 + (rand() - 0.5) * 0.62) / nx - 0.5, v = (j + 0.5 + (rand() - 0.5) * 0.62) / ny - 0.5;
				put(x + u * pw, y + v * ph, 0, q, id, even(i, j), 3, 0.94 + 0.2 * rand(), [255 * Math.exp(-(u * u + v * v) * 4), 0, 255 * rand()], [0, 0, 0]);
			}
	}
	// the wet ground: dots strewn over the lower part of the view, each lit as the ground it lies on is
	for (let i = 0; i < GRAINS; i++) put(rand(), rand(), 0, 0, -1, (i + 0.5) / GRAINS, 5, 0.62 + 0.5 * rand(), [255 * rand(), 0, 0], [0, 0, 0]);

	const evenings = EVENINGS.map((e, i) => Array.from({ length: many }, (_, k) => ((i ? e : l.lit)[k] === '1' ? 1 : 0)));
	const net = think(evenings);
	// the links that count, of each pair of layers the stronger ones
	const links = LAYERS.slice(0, -1).flatMap((_, q) => {
		const own = net.weights.filter((w) => w.layer === q).sort((a, b) => Math.abs(b.w) - Math.abs(a.w));
		const most = Math.abs(own[Math.floor(own.length * 0.02)].w);
		return own.slice(0, Math.round(own.length * (own.length > 600 ? 0.62 : 0.9))).map((w) => ({ ...w, w: Math.min(1, Math.abs(w.w) / most) }));
	});
	const a = new Float32Array(links.length * 4), b = new Float32Array(links.length * 4);
	links.forEach((k, i) => {
		const [ax, ay, q] = node(k.from), [bx, by] = node(k.to);
		a.set([ax, ay, q, k.from], i * 4);
		b.set([bx, by, k.w, k.to], i * 4);
	});
	return { pos: Float32Array.from(pos), aux: Float32Array.from(aux), lit: Uint8Array.from(lit), dark: Uint8Array.from(dark), count: pos.length / 4, step, a, b, links: links.length, holds: net.holds, z, size: [wide / 2, yAt(v1), yAt(v0), m.deep] };
}

/** seconds on the place's clock: the building comes loose and turns, its layers are drawn out; then, over and over,
 *  the light runs through (from, for how long) and the building follows (from, until, after the light has set out) */
const ROUND = 17;
const LOOSE = 0.6, TURNED = 3.4, OUT = 0.9, DRAWN = 3.6, FIRST = 1.3, CROSS = 2.4, EVERY = 6, FOLLOW = 3.7, DONE = 4.7;

/** when the building's window in a column and a row follows (it goes floor by floor, from the foot up) */
const whenOf = (col: number, row: number, rows: number) => FOLLOW + (DONE - FOLLOW) * ((rows - 1 - row) / rows + (0.14 * ((col * 5) % 8)) / 8);

/** How the layers stand: x, y (over where the building stands) and z of the middle of each, how far it is turned about
 *  the upright axis and how far it leans (degrees); the first is the building, the last the building to come.
 *  rise: how much higher the eye is than on the photograph · sway: how far all of it keeps turning, one way and back. */
type Stand = { layers: [number, number, number, number, number][]; rise: number; sway: number };
/** a wide view: an open book, the building on the left, the coming one on the right */
const BOOK: Stand = {
	layers: [[-2.27, 0, 8.4, 50, 0], [-0.98, 0, 7.6, 43, 0], [0, 0, 7.1, 0, 0], [0.98, 0, 7.6, -43, 0], [2.27, 0, 8.4, -50, 0]],
	rise: 0.14,
	sway: 3
};
/** a tall view: the coming building stands over the building, as a thought over a head */
const TOWER: Stand = {
	layers: [[0, 0, 13, 27, 0], [0, 1.2, 12.8, 27, -76], [0, 1.58, 12.7, 27, -76], [0, 1.96, 12.8, 27, -76], [0, 3.02, 13, 27, 0]],
	rise: 0.3,
	sway: 6
};
const standOf = (kind: Kind, w: number, h: number) => (kind === 'door' || w / h < 0.72 ? TOWER : BOOK);

/** The room the whole takes in a view: shares of its width (from, to) and of its height (top, foot of the building). */
function roomOf(kind: Kind, w: number, h: number): [number, number, number, number] {
	if (kind === 'door') return [0.08, 0.92, 0.07, 0.8];
	if (kind === 'phone') return [0.09, 0.91, 0.08, 0.595];
	// (on a view as tall as it is wide the end walls run out of it, so that the facades stay large)
	const square = smooth(1.5, 1.05, w / h);
	return [0.035 - 0.085 * square, 0.965 + 0.085 * square, 0.12, 0.615 - 0.05 * smooth(1, 0.8, w / h)];
}

/** The lens that lets the whole fill its room: its focal length, and where its axis goes (CSS px from the middle of the view). */
function fitOf(d: MindData, s: Stand, kind: Kind, w: number, h: number): { f: number; shift: [number, number] } {
	const [half, foot, top, deep] = d.size, x: number[] = [], y: number[] = [];
	for (const q of [0, LAST]) {
		const [X, Y, Z, turn] = s.layers[q], c = Math.cos((turn * Math.PI) / 180), n = Math.sin((turn * Math.PI) / 180);
		for (const [a, b] of [[-half, 0], [half, 0], [turn > 0 ? -half : half, deep]]) {
			const z = Z + n * a + c * b;
			x.push((X + c * a - n * b) / z);
			// (the end wall may run a little out of the view, the facade may not)
			if (b) x[x.length - 1] = x[x.length - 1] * 0.94;
			y.push((foot + Y - s.rise) / z, (top + Y - s.rise) / z);
		}
	}
	const [x0, x1, y0, y1] = roomOf(kind, w, h), [l, r, b, t] = [Math.min(...x), Math.max(...x), Math.min(...y), Math.max(...y)];
	const f = Math.min(((x1 - x0) * w) / (r - l), ((y1 - y0) * h) / (t - b));
	return { f, shift: [((x0 + x1) / 2 - 0.5) * w - (f * (l + r)) / 2, (y1 - 0.5) * h + f * b] };
}

export type MindState = {
	/** how far it has come loose (0…1) */
	loose: number;
	/** z of the facade on the photograph */
	face: number;
	/** each layer: cos, sin of its turn · x, z of its middle; cos, sin of its lean · how far over the building's place · 0 */
	plates: Float32Array;
	leans: Float32Array;
	/** how far the whole sinks under the eye · how far the outermost layer has come (in layers) */
	sink: number;
	open: number;
	/** the lens that shows the whole once it is loose (CSS px) */
	f: number;
	shift: [number, number];
	/** where the light is that runs through (in layers) · how much of what it left on the threads is still there */
	wave: number;
	trail: number;
	/** node by node: how lit · how freshly · what it holds in this run · what it held in the last */
	nodes: Float32Array;
	/** the light of each layer */
	light: Float32Array;
};

/** The network at a time of the clock, for a view `w` × `h`. `cam`: where the eye stands on the photograph. */
export function mindAt(d: MindData, t: number, kind: Kind, w: number, h: number, cam: [number, number, number], out?: MindState): MindState {
	const stand = standOf(kind, w, h), { layers, rise } = stand, { f, shift } = fitOf(d, stand, kind, w, h);
	const loose = smoother((t - LOOSE) / (TURNED - LOOSE)), open = LAST * smoother((t - OUT) / (DRAWN - OUT)), RAD = Math.PI / 180;
	const plates = out?.plates ?? new Float32Array(LAYERS.length * 4), leans = out?.leans ?? new Float32Array(LAYERS.length * 4);
	// (all of it keeps turning a little, one way and back: that is what tells the depth)
	const sway = stand.sway * RAD * Math.sin(((t - LOOSE) * 2 * Math.PI) / ROUND) * loose, cs = Math.cos(sway), sn = Math.sin(sway), mid = layers[0][2];
	for (let q = 0; q <= LAST; q++) {
		// every layer goes the way of those before it, and stays at its own place
		const u = Math.min(q, open), k = Math.min(LAST - 1, Math.floor(u)), part = u - k;
		const [x, y, z, turn, lean] = [0, 1, 2, 3, 4].map((i) => layers[k][i] + (layers[k + 1][i] - layers[k][i]) * part);
		const phi = turn * loose * RAD + sway, th = lean * loose * RAD, X = x * cs - (z - mid) * sn, Z = mid + x * sn + (z - mid) * cs;
		plates.set([Math.cos(phi), Math.sin(phi), (cam[0] + X) * loose, d.z + (cam[2] + Z - d.z) * loose], q * 4);
		leans.set([Math.cos(th), Math.sin(th), y * loose, 0], q * 4);
	}
	const nodes = out?.nodes ?? new Float32Array(NODES * 4), light = out?.light ?? new Float32Array(LAYERS.length);
	const run = Math.max(0, Math.floor((t - FIRST) / EVERY)), tau = Math.max(0, t - FIRST - run * EVERY), n = d.holds.length;
	const now = d.holds[run % n], last = d.holds[(run + n - 1) % n], next = d.holds[(run + 1) % n];
	const wave = -0.35 + (LAST + 0.9) * (0.35 * clamp(tau / CROSS) + 0.65 * smooth(0, 1, tau / CROSS));
	light.fill(0);
	for (let q = 0; q < LAYERS.length; q++) {
		const [c, r] = LAYERS[q], size = c * r;
		for (let i = 0; i < size; i++) {
			const id = FROM[q] + i, o = id * 4, col = i % c, row = Math.floor(i / c);
			let on: number, fresh: number;
			if (q === 0) {
				// the building: it follows floor by floor
				const when = whenOf(col, row, r), k = smooth(0, 0.22, tau - when);
				on = now[id] + (next[id] - now[id]) * k;
				fresh = next[id] > now[id] && tau > when ? Math.exp(-(tau - when) / 0.5) : 0;
			} else {
				const come = clamp((wave - q + 0.2 - 0.3 * ((col * 3 + row * 5) % 7) / 7) / 0.35);
				if (q === LAST) {
					// what is to come: written by the light, and kept until the next is
					on = (run ? now[i] : 0) * (1 - come) + now[id] * come;
					fresh = come > 0 ? Math.exp(-Math.max(0, wave - q) * 2.2) * now[id] * come : 0;
					// it answers when the building comes to be as it said
					const met = tau - whenOf(col, row, r);
					if (met > 0) fresh += 0.55 * now[id] * Math.min(1, met / 0.12) * Math.exp(-met / 0.5);
				} else {
					const since = Math.max(0, wave - q);
					on = last[id] * (run ? 0.22 : 0) * (1 - come) + now[id] * come * (0.26 + 0.74 * Math.exp(-since * 1.1 - Math.max(0, tau - CROSS) * 0.7));
					fresh = come * Math.exp(-since * 2.4) * now[id];
				}
			}
			nodes[o] = on;
			nodes[o + 1] = fresh;
			nodes[o + 2] = now[id];
			nodes[o + 3] = run ? last[id] : 0;
			light[q] += on / size;
		}
	}
	const there = smooth(LAST - 0.7, LAST + 0.3, wave) * (run ? 0 : 1) + (run ? 1 : 0);
	for (let i = 0; i < LOW; i++) for (const [k, on] of [[0, 1], [LOW, there * 0.8]]) nodes.set([on, 0, on, on], (GROUND + k + i) * 4);
	return {
		loose,
		face: d.z,
		plates,
		leans,
		sink: -rise * loose,
		open,
		f,
		shift,
		wave,
		trail: 0.3 + 0.7 * Math.exp(-Math.max(0, tau - CROSS) * 1.3),
		nodes,
		light
	};
}

/** How far the dots of the photograph still stand: the building's own, and all the others. */
export const leftOf = (t: number): { building: number; around: number } => ({ building: 1 - smooth(0.3, 0.62, t), around: 1 - smooth(0.1, 1.05, t) });

const stood = /* glsl */ `
uniform vec4 uPlate[${LAYERS.length}];   // each layer: cos, sin of its turn · x, z of its middle
uniform vec4 uLean[${LAYERS.length}];    // and: cos, sin of its lean · how far over the building's place
uniform float uMid;      // y of the middle of a layer, about which it leans
uniform float uSink;     // how far the whole sinks under the eye
uniform float uOpen;     // how far the outermost layer has come (in layers)
uniform float uMirror;   // 1: upside down, in the wet ground
const float GROUND = ${-EYE};
/** a point of a layer: x along it, y, how far behind it */
vec3 turned(vec3 a, int layer) {
	vec4 l = uPlate[layer], k = uLean[layer];
	float y = k.x * a.y - k.y * a.z, z = k.y * a.y + k.x * a.z;
	return vec3(l.x * a.x - l.y * z, y, l.y * a.x + l.x * z);
}
vec3 stood(vec3 a, int layer) {
	vec3 p = turned(vec3(a.x, a.y - uMid, a.z), layer) + vec3(uPlate[layer].z, uMid + uLean[layer].z, uPlate[layer].w);
	return vec3(p.x, (uMirror > 0.5 ? 2.0 * GROUND - p.y : p.y) + uSink, p.z);
}
// the light warms from what is to what will be: amber, white, ice
vec3 toneOf(float s) {
	vec3 c = mix(vec3(1.0, 0.70, 0.38), vec3(0.46, 0.76, 1.0), smoothstep(0.12, 0.88, s));
	return mix(c, vec3(1.0, 0.95, 0.90), 0.55 * smoothstep(0.0, 0.5, s) * (1.0 - smoothstep(0.5, 1.0, s)));
}
float soft2(vec2 p) {
	vec2 i = floor(p), f = fract(p);
	f = f * f * (3.0 - 2.0 * f);
	return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
// how well the ground mirrors at a point of it: puddles, and the paving between them
float puddle(vec2 g) {
	float n = 0.6 * soft2(g * vec2(1.7, 1.3) + 3.0) + 0.4 * soft2(g * vec2(5.1, 3.3));
	return mix(0.22, 1.0, smoothstep(0.34, 0.66, n));
}
// the same where a point's image lies
float wetAt(vec3 p) {
	return puddle(uCam.xz + (p.xz - uCam.xz) * (GROUND + uSink - uCam.y) / (p.y - uCam.y));
}
`;

export const mindVert = /* glsl */ `#version 300 es
precision highp float;
precision highp sampler2D;
layout(location = 0) in vec4 aPos;
layout(location = 1) in vec4 aAux;
layout(location = 2) in vec4 aLit;
layout(location = 3) in vec4 aDark;
uniform sampler2D uNodes;
uniform float uLight[${LAYERS.length}];
uniform float uDot;
uniform float uZr;         // the distance at which the dots of a wall stand a cell apart
uniform float uGain;
uniform float uAlpha;
uniform float uLoose;
${common}
${stood}
float lumOf(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }

void main() {
	float what = aAux.z, layer = aPos.w, rank = aAux.y;
	int at = int(layer + 0.5);
	bool glass = aAux.x >= 0.0, floor5 = what > 4.5, ball = what > 2.5 && what < 3.5, ghost = layer > ${LAST}.0 - 0.5;
	vec3 p = stood(aPos.xyz, at);
	if (floor5) {
		// the ground under a point of the view
		float hy = uRes.y * 0.5 + uShift.y, y = hy + 3.0 + aPos.y * (uRes.y - hy), z = uF * (uCam.y - GROUND - uSink) / (y - hy);
		if (uMirror > 0.5 || rank > uRes.x * uRes.y / 1296000.0) { cull(); return; }
		p = vec3(uCam.x + (aPos.x * uRes.x - uRes.x * 0.5 - uShift.x) * z / uF, GROUND + uSink, uCam.z + z);
	}
	vec3 q = p - uCam;
	if (q.z < 0.1) { cull(); return; }
	vec2 scr = toScreen(q);
	float r1 = hash(vec2(rank * 917.0, aPos.x * 31.0)), r2 = hash(vec2(rank * 533.0, aPos.y * 57.0));
	float al = 1.0;
	if (uMirror > 0.5) {
		// the wet paving breaks the image up: its light is drawn out downward, and lies in the puddles
		float h = GROUND + uSink - p.y;
		al = wetAt(p) * exp(-h * 0.42) * 0.85;
		float s = max(0.0, scr.y - uRes.y * 0.5 - uShift.y);
		scr += vec2((r1 - 0.5) * (2.0 + 9.0 * h), (r2 - 0.35) * (6.0 + 46.0 * h)) * (uF / 1590.0);
		scr.x += sin(scr.y * 0.21 + uTime * 1.1) * 1.3;
	}
	if (scr.x < -40.0 || scr.x > uRes.x + 40.0 || scr.y < -40.0 || scr.y > uRes.y + 40.0) { cull(); return; }

	// how squarely it faces the eye, and how many of its dots there is room for
	vec3 n = turned(what > 0.5 && what < 2.5 ? vec3(what < 1.5 ? -1.0 : 1.0, 0.0, 0.0) : vec3(0.0, 0.0, -1.0), at);
	if (uMirror > 0.5) n.y = -n.y;
	float square = floor5 ? 1.0 : (ball ? abs(dot(n, q)) : -dot(n, q)) / q.z;
	if (square <= 0.004) { cull(); return; }
	float room = floor5 ? 1.0 : uZr * uZr / (q.z * q.z) * square;
	float keep = room < 1.0 ? 1.0 - smoothstep(room * 0.86, room, rank) : 1.0;
	if (keep <= 0.0) { cull(); return; }

	float s = layer / ${LAST}.0;
	// (a layer shows once it has left the one before it)
	float out1 = layer < 0.5 ? 1.0 : smoothstep(0.1, 0.85, uOpen - (layer - 1.0));
	vec3 col;
	if (floor5) {
		// the ground takes on the light of what stands on it
		vec3 sum = vec3(0.0);
		for (int i = 0; i < ${LAYERS.length}; i++) {
			float l = float(i);
			vec2 d = p.xz - uPlate[i].zw - vec2(uPlate[i].y, -uPlate[i].x) * (i == 0 || i == ${LAST} ? 0.5 : 0.0);
			sum += toneOf(l / ${LAST}.0) * uLight[i] * exp(-dot(d, d) * 1.1 - uLean[i].z) * (i == 0 || i == ${LAST} ? 1.5 : 0.8);
		}
		float wet = puddle(p.xz);
		al = 0.9 * smoothstep(0.0, 46.0, scr.y - uRes.y * 0.5 - uShift.y);
		col = (sum * (0.5 + 0.5 * aLit.r) * mix(1.3, 0.5, wet) + vec3(0.030, 0.038, 0.052) * (0.4 + aLit.r)) * uLoose * (1.0 - smoothstep(5.5, 13.5, q.z));
	} else if (ball) {
		vec4 v = texelFetch(uNodes, ivec2(int(aAux.x + 0.5), 0), 0);
		col = toneOf(s) * (0.15 + 1.0 * v.x + 1.5 * v.y) * mix(0.6, 1.2, aLit.r) * mix(0.75, 1.2, aLit.b);
		al *= out1;
	} else if (glass) {
		vec4 v;
		if (aAux.x > 999.0) {
			// (the end wall's windows keep an evening of their own)
			float id = aAux.x - 1000.0;
			v = vec4(step(0.64, hash(vec2(id, 5.0))) * (id > 47.5 ? 1.0 : 0.85), 0.0, 0.0, 0.0);
		} else v = texelFetch(uNodes, ivec2(int(aAux.x + 0.5), 0), 0);
		if (ghost) {
			float l = lumOf(aLit.rgb);
			vec3 ice = mix(vec3(0.30, 0.62, 1.0), vec3(0.86, 0.95, 1.0), smoothstep(0.35, 0.95, l)) * (0.30 + 1.05 * l);
			col = ice * (0.10 + v.x * 1.05 + 0.9 * v.y);
			al *= out1 * mix(0.55, 1.0, v.x);
		} else {
			col = mix(aDark.rgb, aLit.rgb * (1.04 + 0.7 * v.y), clamp(v.x, 0.0, 1.0));
			al *= mix(0.62, 1.0, v.x);
		}
	} else {
		col = aLit.rgb;
		if (ghost) {
			col = vec3(0.34, 0.60, 1.0) * lumOf(aLit.rgb) * 1.55;
			al *= out1 * 0.7;
		} else al *= 0.9;
	}
	float core = uDot * aAux.w * sqrt(max(1.0, room)), energy, soft;
	float size = lens(core, q.z, energy, soft);
	al *= thin(energy, r1) * keep;
	if (al <= 0.002) { cull(); return; }
	finish(scr, size, soft, pow(max(col, vec3(0.0)), vec3(0.86)) * uGain, al * uAlpha, 1.0);
}
`;

// The links: fine threads of light from node to node. What runs through them is no spark but a broad front of light.
export const linkVert = /* glsl */ `#version 300 es
precision highp float;
precision highp sampler2D;
layout(location = 0) in vec4 aA;     // x, y, layer, node
layout(location = 1) in vec4 aB;     // x, y, weight, node
uniform sampler2D uNodes;
uniform float uWave;
uniform float uTrail;
uniform float uAlpha;
uniform float uWide;                 // width of a thread (CSS px)
${common}
${stood}
out float vAcross;
out float vHalf;
/** which way the light goes through a layer: from the one before it to the one after it */
vec3 way(int q) {
	int a = max(q - 1, 0), b = min(q + 1, ${LAST});
	float up = uLean[b].z - uLean[a].z;
	return normalize(vec3(uPlate[b].z - uPlate[a].z, uMirror > 0.5 ? -up : up, uPlate[b].w - uPlate[a].w) + vec3(1e-5));
}
vec3 p0, p1, d0, d1;
vec2 at(float t, out vec3 p, out float z) {
	float s = 1.0 - t;
	p = p0 * s * s * s + 3.0 * (p0 + d0) * s * s * t + 3.0 * (p1 - d1) * s * t * t + p1 * t * t * t;
	vec3 q = p - uCam;
	z = q.z;
	return toScreen(q);
}
void main() {
	vSoft = 0.0; vPx = 1.0; vAcross = 0.0; vHalf = 1.0;
	float t = float(gl_VertexID >> 1) / ${SEGS}.0, edge = float(gl_VertexID & 1) * 2.0 - 1.0;
	vec4 from = texelFetch(uNodes, ivec2(int(aA.w + 0.5), 0), 0), to = texelFetch(uNodes, ivec2(int(aB.w + 0.5), 0), 0);
	float s = aA.z + t, ahead = s - uWave;
	// the front of the light, what is left behind it, and what the last run left ahead of it
	float front = exp(-ahead * ahead / 0.34), past = ahead < 0.0 ? exp(ahead * 0.85) * uTrail : 0.0;
	// (what goes to a window that stays dark is no light)
	float least = aA.z > ${LAST}.0 - 1.5 ? 0.05 : 0.45;
	float mine = from.z * mix(least, 1.0, to.z), old = from.w * mix(least, 1.0, to.w);
	float w = aB.z * aB.z;
	float a = w * (mine * (1.9 * front + 0.8 * past) + old * 0.2 * (1.0 - past) * smoothstep(-0.2, 0.6, ahead)) + 0.17 * w;
	// (drawn only as far as the layers have come)
	a *= smoothstep(0.15, 0.95, uOpen - aA.z);
	p0 = stood(vec3(aA.xy, 0.0), int(aA.z + 0.5));
	p1 = stood(vec3(aB.xy, 0.0), int(aA.z + 1.5));
	float far = length(p1 - p0) * 0.42;
	d0 = way(int(aA.z + 0.5)) * far;
	d1 = way(int(aA.z + 1.5)) * far;
	vec3 p, pn; float z, z1;
	vec2 c = at(t, p, z), n = at(t + 0.02, pn, z1) - c;
	if (z < 0.12 || z1 < 0.12 || a * uAlpha < 0.0015) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vAlpha = 0.0; vCol = vec3(0.0); return; }
	float len = max(length(n), 1e-4), wide = uWide;
	if (uMirror > 0.5) {
		// (in the wet ground a thread wavers and breaks up)
		float h = GROUND + uSink - p.y;
		a *= wetAt(p) * 0.36 * exp(-h * 0.5) * (0.35 + 0.65 * soft2(vec2(c.x * 0.05, c.y * 0.22 + uTime * 0.7)));
		c.x += sin(c.y * 0.21 + uTime * 1.1) * 2.2 + sin(c.y * 0.067 - uTime * 0.6) * 3.0 * h;
		wide *= 1.7;
	}
	n = vec2(-n.y, n.x) / len;
	vHalf = 0.5 * wide * uDpr;
	vAcross = edge * (vHalf + 1.0);
	c += n * edge * (0.5 * wide + 1.0 / uDpr);
	float nav = (1.0 - smoothstep(uNav, uNav + 48.0, c.y)) * 0.8;
	vCol = toneOf(s / ${LAST}.0);
	vAlpha = a * uAlpha * (1.0 - max(0.9 * textMask(c), nav)) * calm(c);
	gl_Position = vec4(c.x / uRes.x * 2.0 - 1.0, 1.0 - c.y / uRes.y * 2.0, 0.0, 1.0);
}
`;
export const linkFrag = /* glsl */ `#version 300 es
precision highp float;
in vec3 vCol;
in float vAlpha;
in float vSoft;
in float vPx;
in float vAcross;
in float vHalf;
out vec4 o;
void main() {
	float a = vAlpha * clamp(vHalf + 0.5 - abs(vAcross), 0.0, 1.0);
	if (a <= 0.0008) discard;
	o = vec4(vCol * a, 0.0);
}
`;
