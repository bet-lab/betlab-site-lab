// A year of a neighbourhood that keeps its summer, in one window. The sun falls on the roofs in fine threads; what they
// gather runs down the walls, along the streets and into the boreholes under the park, until by autumn the ground there
// glows. In winter the same pipes bring it back up, no farther than the floors of the rooms, and the windows are lit by
// it. Under the neighbourhood lies its year, a day at its own place on the control: the heat that is put into the
// ground swells it until October, and hangs under it as it comes out again. The reader moves through the days, and one
// light goes with them; what a home has bought until then stands beside them.
import { AMBER, GLOW } from './build.js';
import { build, DEEP, FOOT, grains, PIPE, Sight, TALL, UP, View, ways, WIDE, type Built, type Lot, type Pt, type Site, type Spot } from './block.js';
import { Gain } from './gain.js';
import type { Field, Stroke } from './ink.js';
import { clamp, mix, seeded, smooth } from './math.js';
import { type Label, type Numbers, Scene } from './scene.js';
import { DAYS, lasts, MAY, noon, sofar, year } from './seasons.js';
import { Bought, Strata } from './seasons-year.js';
import { rich, tint, type RGB } from './stipple.js';

const LINE: RGB = [156, 174, 200];
const OWN = tint(AMBER, GLOW, 0.14);
const BUY: RGB = [190, 208, 232];
/** ground as it is, and where the heat has just come to */
const STILL: RGB = [92, 114, 148], EMBER: RGB = [176, 78, 44];
const SNOW: RGB = [222, 234, 250];
/** the neighbourhood, with the sun between the hall and the tall block at the right */
const PLACE: Site = { ...WIDE, sun: [5.35, 0.5] };
const GREEN: RGB = [112, 146, 104], RUST: RGB = [222, 142, 70], BUD: RGB = [150, 170, 118];

type Run = { i: number; at: number; k: number; /** how often it has gone its way: by that it takes another borehole and another floor */ n: number };
type Pipe = {
	line: Stroke;
	glows: Stroke[];
	/** how strongly each of its places can be seen, and how far it is from its head, px */
	clear: number[];
	far: number[];
	drops: { line: Stroke; far: number; x: number; y: number }[];
	/** the floors it passes: how far down it, where, and how far each goes to the left and to the right, px across */
	floors: { far: number; x: number; y: number; left: number; right: number }[];
	runs: Run[];
};
type Ray = { line: Stroke; to: Pt; run: Omit<Run, 'n'> };

export class Seasons extends Scene {
	readonly range = { min: 0, max: 12, step: 0.05, press: 1, start: 0.5, rest: 8.9, time: 13, even: true, stops: [[5.2, 1.8], [8.9, 0]] as [number, number][], marks: [0.5, 3.5, 6.5, 9.5, 11.5] };
	private readonly year = year();
	private readonly gains = [new Gain('bought', BUY, { tone: 'pale' }), new Gain('ground', AMBER, { tone: 'warm' })];
	private readonly strata = new Strata();
	private readonly buys = new Bought();
	private small = false;
	/** whether the page's words stand in the picture, beside the neighbourhood */
	/** whether what a home has bought stands in the sky */
	private aloft = false;
	private site: Site = PLACE;
	private view = new View(0, 0, 1);
	private sky = { x: 0, low: 0, high: 0 };
	/** how far down a borehole goes, px */
	private deep = 0;
	private pipes: Pipe[] = [];
	private rays: Ray[] = [];
	private cells: { f: Field; power: boolean }[] = [];
	private panes: { line: Stroke; order: number; k: number }[] = [];
	/** the floors of the rooms, which the heat runs under in winter */
	private slabs: Stroke[] = [];
	private words: (Label & { half: number })[] = [];
	private warm: { i: number; order: number; shade: number }[] = [];
	private halo: { i: number; k: number }[] = [];
	private leaves: { i: number; x: number; y: number; ground: number; k: number; tree: number }[] = [];
	private flakes: { line: Stroke; x: number; y: number; k: number }[] = [];
	/** snow that lies */
	private drift: { i: number; a: number }[] = [];
	private disc: { i: number; x: number; y: number }[] = [];
	/** which way the heat runs and how strongly: 1 down into the ground, −1 up out of it */
	private flow = 0;
	private flowing = 0;
	private winter = 0;
	/** how strongly the pipes shine, and their boreholes */
	private shine = 0;
	/** where the words on the ground stand, their end and their upper edge, and how wide they are */
	private under = { x: 0, y: 0, w: 0 };
	/** where the months a home buys in stand */
	private months = { x: 0, w: 0, base: 0 };
	/** how far over their line the words on them begin */
	private head = 86;
	/** where the names of the year's two halves stand */
	private names = { x: 0, put: 0, took: 0 };
	/** how tall the large number in the picture is: its type follows the window */
	private tall = 0;
	private t = 0;

	/** a value of the year at the control's place */
	private at(a: number[], v = this.v) {
		const d = clamp((v / 12) * DAYS, 0, DAYS - 1.001), i = Math.floor(d);
		return mix(a[i], a[i + 1], d - i);
	}
	private readonly most = { give: Math.max(...this.year.give), take: Math.max(...this.year.take), need: Math.max(...this.year.need), block: Math.max(...this.year.block), least: Math.min(...this.year.block) };

	lay(w: number, pad: number, small: boolean, tall: number) {
		const s = this.dots, { ink } = this, inner = w - 2 * pad, big = !small && inner >= 1080, next = seeded(29);
		s.clear();
		ink.clear();
		this.flock.clear();
		this.small = small;
		// the summer's sun shines over the upper edge
		this.above = small ? 24 : 36;
		this.tall = 1.1 * clamp(0.026 * w, 22, 38);
		const site = (this.site = small ? TALL : PLACE), { store } = site, across0 = site.wide + site.long;
		/** how far down the page the boreholes end, in steps */
		const foot = (store.u + (store.cols * store.step) / 2 + store.v + (store.rows * store.step) / 2) * 0.3 - FOOT * UP;
		// the year at the foot of the window, over the control; the neighbourhood in what is left over it
		const all = big ? Math.max(tall - 2, 590) : 0, k = big ? clamp(all / 700, 0.82, 1.4) : small ? 0.8 : 0.92, high = 74 * k, per = 9.2 * k, body = Strata.over(high, per), hang = Strata.under(per);
		const line = all - 36, low = small ? 34 : 56, room = line - 18 - hang - body, side = small ? 0 : big ? 250 : clamp(inner * 0.22, 168, 210);
		let left = big ? clamp(inner * 0.255, 290, 440) : 0;
		const gw = small ? (inner - 20) / 2 : clamp(inner * 0.2, 178, 290);
		// the page's words beside the neighbourhood, as large as they fit there, and under them what a home has bought;
		// where the window is too low for both that stands in the sky
		const names = line - 18 - hang - 64;
		this.heading = null;
		this.aloft = !small;
		let words = 0;
		if (big) {
			let size = Math.round(clamp(inner * 0.0365, 38, 62));
			const over = () => (words = this.measure({ w: left, size, column: true }) - 6) + 24 + Gain.tall(false) > names;
			while (over() && size > 38) size -= 2;
			// in a low window the neighbourhood is no wider than its height lets it, and there is room for longer lines
			for (let i = 0; i < 3 && over(); i++) left += 26;
			this.aloft = over();
			this.heading = { x: pad, y: -6, w: left, size, column: true };
		}
		const { aloft } = this, bw = inner - left - (big ? 16 : 0), sky = (a: number) => (small ? 78 : Math.max(a + 38, aloft ? 140 - 0.28 * a : 0));
		let a = bw / across0;
		if (big) while (a > 26 && sky(a) + foot * a + 14 > room) a -= 0.25;
		a = Math.min(a, small ? 40 : 74);
		const top = sky(a), start = big ? pad + inner - a * across0 : pad + (inner - a * across0) / 2, view = (this.view = new View(start + site.long * a, top, a)), at = view.at;
		this.sky = { x: view.x + site.sun[0] * a, low: top + site.sun[1] * a, high: small ? 28 : 36 };
		this.deep = (PIPE - FOOT) * UP * a;
		// the ground fades out before the year under it begins
		const end = top + foot * a + (small ? 14 : 18);

		// the year, and the control on the same days
		const x0 = pad + side, long = inner - side;
		const ground = small ? end + 44 + 26 + body : big ? line - 18 - hang : end + 34 + body, way = big ? line : ground + hang + (small ? 24 : 20);
		this.knob = small ? { x: pad, y: end + 4, w: inner, h: way + 36 - end - 4 } : { x: pad, y: way + 36 - low - 4, w: inner, h: low + 4, side };
		this.rail = { x: x0, w: long };
		this.strata.lay(s, ink, { x: x0, w: long, y: ground, high, per, pitch: small ? 3.5 : clamp(long / 240, 3.7, 5), foot: way - 14, small });
		this.names = { x: pad, put: small ? ground - body - 18 : this.strata.cap(10) + (ground - this.strata.cap(10)) / 2 - 12, took: ground + (small ? 6 : 7) };

		// what a home buys: the sum under the page's words or in the sky, the months over the days they are; on a phone under the control
		const y1 = way + 36 + 26;
		if (small) {
			this.gains.forEach((g, i) => g.lay(ink, pad + i * (gw + 20), y1, gw, true));
			this.months = { x: pad, w: inner, base: y1 + Gain.tall(true) + 66 + 84 };
			this.buys.lay(s, ink, pad, inner, this.months.base, 84, 3.5, true);
		} else {
			if (aloft) this.gains[0].lay(ink, pad + inner - gw, big ? 2 : 0, gw, false);
			else this.gains[0].lay(ink, pad, words + clamp((names - words - Gain.tall(false)) * 0.45, 24, 84), gw, false);
			const base = ground - body + 1;
			this.months = { x: x0, w: long, base };
			// the words on the months stand over March and April, and where those are narrow higher than February
			this.head = long / 12 > 87 ? 86 : (aloft ? 51 : 71) * k + 46;
			this.buys.lay(s, ink, x0, long, base, (aloft ? 60 : 84) * k, clamp(long / 240, 3.7, 5), false);
		}
		this.height = small ? this.months.base + 26 : way + 36;

		// the words on the ground, to the left of the boreholes
		const [ux, uy] = at([store.u - ((store.cols + 1) * store.step) / 2, store.v + ((store.rows + 1) * store.step) / 2, -1.05]);
		this.under = { x: small ? ux : Math.max(ux - 26, pad + (big ? 170 : 144)), y: uy - 12, w: 128 };
		/** how far down the ground is shown at a place: under the front of the ground at the right stand the months */
		const edge = this.buys.top(200) - 12, floor = (x: number) => (small ? end : mix(end, Math.min(end, edge), smooth((x - this.px0(6)) / 70)));
		/** how much of the ground's own lines shows at a place: nothing where the words stand */
		const holes = small ? [] : [[this.under.x - this.under.w / 2, this.under.w / 2 + 4, this.under.y + 40, 46], [pad + inner - 80, 84, this.months.base - this.head + 21, 26]];
		const bare = (x: number, y: number) => holes.reduce((a, [cx, half, cy, tall]) => Math.min(a, smooth(Math.max((Math.abs(x - cx) - half) / 26, (Math.abs(y - cy) - tall) / 10))), 1);

		const lots: { lot: Lot; built: Built }[] = site.lots.map((lot) => ({ lot, built: build(lot, view) })), sight = new Sight(view, lots), thin = small ? 0.85 : 1.05;
		/** how near a place is to the eye */
		const near = (u: number, v: number) => clamp((u + v) / across0);
		const draw = (pts: Spot[], c: RGB, strong: number, wd: number, own?: Lot) => sight.cut(pts, own).map((p) => ink.rule(p, c, strong, wd));

		// the ground: its edges, its layers, the streets
		const { wide: U, long: V, along, across, half } = site;
		const down = (u: number, v: number) => {
			const deep = Math.max(DEEP, -(floor(at([u, v, 0])[0]) - 6 - at([u, v, 0])[1]) / (UP * a)), l = ink.rule(Array.from({ length: 9 }, (_, i) => at([u, v, (deep * i) / 8])), LINE, 0.6, thin);
			for (let i = 0; i < 9; i++) l.a[i] = (1 - i / 8) ** 1.3;
		};
		draw([[0, V, 0], [0, 0, 0], [U, 0, 0]], LINE, 0.4, thin);
		ink.rule([[0, V, 0], [U, V, 0], [U, 0, 0]].map((p) => at(p as unknown as Spot)), LINE, 0.75, thin);
		down(0, V);
		down(U, V);
		down(U, 0);
		for (const [z, strong] of [[-0.42, 0.3], [-1.02, 0.22], [-1.72, 0.15]] as const)
			for (const face of [0, 1]) {
				const n = face ? 22 : 32, l = ink.rule(Array.from({ length: n + 1 }, (_, i) => {
					const k = i / n, dip = z + 0.05 * Math.sin(k * (face ? 5 : 8) + z * 7) + 0.03 * Math.sin(k * 19 + z * 3);
					return at(face ? [U, V - V * k, dip] : [U * k, V, dip]);
				}), LINE, strong, thin);
				for (let i = 0; i <= n; i++) l.a[i] = smooth((floor(l.tx[i]) - 4 - l.ty[i]) / (small ? 36 : 60)) * bare(l.tx[i], l.ty[i]);
			}
		for (let i = 0, n = small ? 240 : 560; i < n; i++) {
			const z = DEEP * next() ** 1.7, k = next(), [x, y] = at(next() < U / (U + V) ? [U * k, V, z] : [U, V * k, z]);
			s.put(x, y, (small ? 0.65 : 0.8) + 0.4 * next(), STILL, 0.5 * (1 - z / DEEP) ** 1.2 * (0.4 + 0.6 * next()) * smooth((floor(x) - 4 - y) / 50) * bare(x, y), next());
		}
		const us = [0.1, ...across.flatMap((x) => [x - half, x + half]), U - 0.1], vs = [0.1, along - half, along + half, V - 0.1];
		for (let i = 0; i < us.length; i += 2)
			for (let j = 0; j < 4; j += 2) {
				const [p, q, r, o] = [us[i], us[i + 1], vs[j], vs[j + 1]], c = 0.16;
				draw([[p + c, r, 0], [q - c, r, 0], [q, r + c, 0], [q, o - c, 0], [q - c, o, 0], [p + c, o, 0], [p, o - c, 0], [p, r + c, 0], [p + c, r, 0]], LINE, 0.24, thin);
			}
		for (let u = 0.2; u < U; u += 0.42) if (!across.some((x) => Math.abs(x - u - 0.1) < half + 0.16)) draw([[u, along, 0], [u + 0.2, along, 0]], LINE, 0.26, thin);
		for (const x of across) for (let v = 0.2; v < V; v += 0.42) if (Math.abs(along - v - 0.1) > half + 0.16) draw([[x, v, 0], [x, v + 0.2, 0]], LINE, 0.26, thin);

		// what the store is made of: ground that warms up, and the boreholes in it
		const reach = ((store.cols + store.rows) * store.step) / 4;
		this.halo = Array.from({ length: 5 }, (_, i) => {
			const k = (i - 2) / 2.6, [x, y] = at([store.u + k * reach * 0.8, store.v - k * reach * 0.8, mix(PIPE, FOOT, 0.46)]);
			return { i: s.put(x, y, reach * a * (1.5 - 0.25 * Math.abs(k)), AMBER, 0, next(), 3), k: 1 - 0.4 * Math.abs(k) };
		});
		this.warm = grains(site, small ? 900 : 2100, 5).flatMap((g) => {
			if (sight.hidden(g.at)) return [];
			const [x, y] = at(g.at), fore = clamp(((g.at[0] - store.u + g.at[1] - store.v) / reach) * 0.25 + 0.5), room = small ? 1 : smooth((floor(x + 44) + 6 - y) / 22);
			if (room < 0.05) return [];
			return [{ i: s.put(x, y, (small ? 0.72 : 0.95) + 0.35 * fore + 0.25 * next(), STILL, 0.1, next(), 1.6 + 2 * next()), order: clamp(0.5 * g.near + 0.42 * g.out ** 3 + 0.2 * next()), shade: mix(0.5, 1, fore) * room }];
		});

		// the pipes: a wide faint light along each straight piece makes the street glow where they run together
		const routes = ways(site, 2.9 / a, 2.8 / (a * 0.575)), broad = small ? 16 : 28, fine = small ? 1 : 1.25;
		const shines = routes.map((r) => {
			const lot = site.lots[r.lot], own: Stroke[] = [];
			for (let i = 1; i < r.corners.length; i++) {
				const [p, q] = [r.corners[i - 1], r.corners[i]], [[x0, y0], [x1, y1]] = [at(p), at(q)], long = Math.hypot(x1 - x0, y1 - y0);
				if (long < broad * 0.7) continue;
				const n = 2 + Math.ceil(long / 14), end = Math.min(0.5, (broad * 0.45) / long), l = ink.stroke(n, rich(AMBER), broad);
				l.way((u) => [x0 + (x1 - x0) * u, y0 + (y1 - y0) * u]);
				for (let j = 0; j < n; j++) {
					const u = j / (n - 1), place: Spot = [mix(p[0], q[0], u), mix(p[1], q[1], u), mix(p[2], q[2], u)];
					l.a[j] = smooth(Math.min(u, 1 - u) / end) * (sight.hidden(place, i < 4 ? lot : undefined) ? 0 : 1);
				}
				l.arrive();
				l.pace = 2.5;
				own.push(l);
			}
			return own;
		});
		this.pipes = routes.map((r, q) => {
			const lot = site.lots[r.lot], line = ink.stroke(r.pts.length, OWN, fine), far = [0], clear: number[] = [];
			r.pts.forEach((p, i) => {
				const [x, y] = at(p);
				line.to(i, x, y);
				clear[i] = sight.hidden(p, p[2] > PIPE + 0.05 ? lot : undefined) ? 0.17 : 1;
				if (i) far.push(far[i - 1] + Math.hypot(x - line.tx[i - 1], y - line.ty[i - 1]));
			});
			line.arrive();
			line.pace = 2.5;
			const drops = r.drops.map(({ at: [u, v], i }) => {
				const pts = Array.from({ length: 7 }, (_, j): Spot => [u, v, mix(PIPE, FOOT, j / 6)]), seen = pts.map((p, j) => (sight.hidden(p) ? 0 : 1 - 0.08 * j)), [x, y] = at(pts[0]);
				ink.rule(pts.map(at), LINE, 0.24, thin).a.set(seen);
				const drop = ink.rule(pts.map(at), OWN, 0.1, fine);
				drop.a.set(seen);
				drop.pace = 2.5;
				return { line: drop, far: far[i], x, y };
			});
			// where on the wall it passes the floors
			const [u0, , u1, v1] = lot.box, wall = r.pts.findIndex((p) => p[2] < lot.tall - 0.12), [x] = at(r.pts[wall]), u = r.pts[wall][0];
			const floors = Array.from({ length: lot.floors }, (_, f) => {
				const y = at([u, v1, (f * lot.tall) / lot.floors + 0.03])[1];
				let i = wall;
				while (i < far.length - 2 && line.ty[i] < y) i++;
				return { far: far[i] - (line.ty[i] - y), x, y, left: (u - u0) * a, right: (u1 - u) * a };
			});
			return { line, glows: shines[q], clear, far, drops, floors, runs: Array.from({ length: small ? 4 : 5 }, (_, j) => ({ i: s.put(0, 0, small ? 1.15 : 1.6, GLOW, 0, next(), 60), at: (j + next()) / (small ? 4 : 5), k: next(), n: j })) };
		});

		// the buildings
		this.cells = [];
		this.panes = [];
		this.slabs = [];
		this.rays = [];
		for (const { lot, built } of lots) {
			const fore = mix(0.6, 1, near((lot.box[0] + lot.box[2]) / 2, (lot.box[1] + lot.box[3]) / 2));
			for (const l of built.lines) draw(l.pts, LINE, l.a * fore, thin, lot);
			for (let f = 0; f < lot.floors; f++) {
				const z = (f * lot.tall) / lot.floors + 0.03, [u0, v0, u1, v1] = lot.box;
				for (const l of draw([[u0 + 0.05, v1, z], [u1, v1, z], [u1, v0 + 0.05, z]], OWN, 0, thin * 1.15, lot)) {
					l.pace = 2.5;
					this.slabs.push(l);
				}
			}
			for (const { quad, power } of built.panels) {
				if (sight.hidden([(quad[0][0] + quad[3][0]) / 2, (quad[0][1] + quad[3][1]) / 2, (quad[0][2] + quad[3][2]) / 2], lot)) continue;
				const f = ink.field(2, power ? BUY : AMBER, 0.55, 0.3), [p, q, r, o] = quad.map(at);
				f.to(0, p[0], p[1], r[1], r[0]);
				f.to(1, q[0], q[1], o[1], o[0]);
				f.arrive();
				this.cells.push({ f, power });
			}
			for (const { at: p, tall } of built.panes) {
				if (sight.hidden(p, lot)) continue;
				const line = ink.stroke(2, LINE, clamp(a * (lot.kind === 'flats' ? 0.07 : 0.085), 1.6, 4.2)), [x] = at(p);
				line.to(0, x, at([p[0], p[1], p[2] + tall / 2])[1]);
				line.to(1, x, at([p[0], p[1], p[2] - tall / 2])[1]);
				line.ton = 0.2;
				line.arrive();
				this.panes.push({ line, order: next(), k: next() });
			}
			// the sun comes down on some of the panels
			const n = small ? 2 : lot.kind === 'house' ? 2 : 4;
			for (let i = 0; i < n; i++) {
				const c = built.panels[Math.floor(((i + 0.5) / n) * built.panels.length)], p: Spot = [(c.quad[0][0] + c.quad[3][0]) / 2, (c.quad[0][1] + c.quad[3][1]) / 2, (c.quad[0][2] + c.quad[3][2]) / 2];
				if (sight.hidden(p, lot)) continue;
				this.rays.push({ line: ink.stroke(16, tint(AMBER, GLOW, 0.3), small ? 0.8 : 1), to: at(p), run: { i: s.put(0, 0, small ? 1.05 : 1.45, GLOW, 0, next(), 60), at: next(), k: next() } });
			}
		}

		// the words on them
		this.words = this.roofs();
		for (const { x, y, to: [tx, ty], tone } of this.roofs()) {
			const c = tone === 'warm' ? OWN : LINE;
			ink.rule([[x + clamp(tx - x, -40, 40), y + (small ? 20 : 23)], [tx, ty]], c, 0.55, thin);
			s.put(tx, ty, small ? 1.3 : 1.8, c, 0.95);
		}

		// trees, whose leaves turn and fall
		this.leaves = [];
		site.trees.forEach(([u, v, size], tree) => {
			draw([[u, v, 0], [u, v, size * 1.7]], LINE, 0.42, thin);
			for (let i = 0; i < 4; i++) {
				const z = size * (0.9 + 0.28 * i), q = (i % 2 ? 1 : -1) * size * (0.62 - 0.08 * i);
				draw([[u, v, z], [u + q * 0.7, v - q * 0.7, z + size * 0.62]], LINE, 0.32, thin * 0.85);
			}
			const n = small ? 20 : 46;
			for (let i = 0; i < n; i++) {
				const p = next() * 2 * Math.PI, c = 2 * next() - 1, r = size * Math.cbrt(next()), at3: Spot = [u + r * Math.sqrt(1 - c * c) * Math.cos(p), v + r * Math.sqrt(1 - c * c) * Math.sin(p), size * 1.75 + r * c * 0.9];
				if (sight.hidden(at3)) continue;
				const [x, y] = at(at3), g = at([u + (next() - 0.5) * size * 3, v + (next() - 0.5) * size * 3, 0]);
				this.leaves.push({ i: s.put(x, y, (small ? 0.75 : 1) + 0.45 * next(), GREEN, 0.6, next(), 2 + 2 * next()), x, y, ground: g[1], k: next(), tree: (tree * 0.618) % 1 });
			}
		});

		// snow: on the edges of the roofs, on the lawns and along the front of the ground. The streets the heat runs under stay free
		this.drift = [];
		const lie = (p: Spot, up: number, a: number, own?: Lot) => {
			if (sight.hidden(p, own)) return;
			const [x, y] = at(p);
			this.drift.push({ i: s.put(x, y - up * next(), (small ? 0.5 : 0.58) + 0.3 * next(), SNOW, 0, next(), 1.5 + 2 * next()), a: a * (0.45 + 0.55 * next()) });
		};
		const strew = (p: Spot, q: Spot, step: number, up: number, a: number, own?: Lot) => {
			const [[x0, y0], [x1, y1]] = [at(p), at(q)], n = Math.round(Math.hypot(x1 - x0, y1 - y0) / step);
			for (let i = 0; i < n; i++) {
				const k = (i + next()) / n;
				lie([mix(p[0], q[0], k), mix(p[1], q[1], k), mix(p[2], q[2], k)], up, a, own);
			}
		};
		for (const { lot, built } of lots) for (const [p, q] of built.ledges) strew(p, q, small ? 1.9 : 1.75, small ? 1.2 : 1.6, 0.74, lot);
		for (const [p, q] of [[[0, V, 0], [U, V, 0]], [[U, V, 0], [U, 0, 0]]] as [Spot, Spot][]) strew(p, q, small ? 1.2 : 1.1, small ? 1.6 : 2.4, 0.78);
		for (let i = 0, n = small ? 560 : 1500; i < n; i++) {
			const u = U * next(), v = V * next();
			if (Math.abs(v - along) < half + 0.1 || across.some((x) => Math.abs(u - x) < half + 0.1) || site.lots.some(({ box: [a0, b0, a1, b1] }) => u > a0 && u < a1 && v > b0 && v < b1)) continue;
			lie([u, v, 0], 0, 0.55);
		}

		// the sun, and snow that falls
		const r = small ? 9 : 15, many = small ? 44 : 84;
		this.disc = Array.from({ length: many }, (_, i) => {
			const d = r * Math.sqrt((i + 0.5) / many), q = i * 2.39996;
			return { i: s.put(0, 0, small ? 1 : 1.35, tint(AMBER, GLOW, 0.75), 1, next(), 5), x: d * Math.cos(q), y: d * Math.sin(q) };
		});
		this.disc.push({ i: s.put(0, 0, small ? 35 : 60, tint(AMBER, GLOW, 0.2), 0.5, 0.5, 5), x: 0, y: 0 });
		this.flakes = Array.from({ length: small ? 70 : 190 }, () => {
			const [x, y] = at([U * next(), V * next(), 0]);
			const line = ink.stroke(2, SNOW, small ? 1 : 1.25);
			line.on = line.ton = 1;
			line.a.fill(0);
			return { line, x, y, k: next() };
		});
	}

	/** where a month of the year begins, px */
	private px0 = (m: number) => this.rail.x + (this.rail.w * m) / 12;
	/** where the sun stands: high in June, low between the houses in December */
	private sun(v: number): Pt {
		const { x, low, high } = this.sky;
		return [x, mix(low, high, clamp((noon((MAY + (v / 12) * DAYS) % DAYS) - 29.5) / 47))];
	}
	/** how clear of the words a place is, 0…1 */
	private clear(x: number, y: number) {
		const { rail, aloft } = this, sky = !aloft ? 1 : smooth(Math.max(rail.x + rail.w - 262 - x, y - 116) / 14);
		return this.words.reduce((a, w) => Math.min(a, smooth(Math.max(Math.abs(x - w.x) - w.half, Math.abs(y - w.y - 9) - 12) / 10)), sky);
	}

	aim(v: number) {
		this.v = v;
		const s = this.dots, { small, year: y, most } = this, give = this.at(y.give) / most.give, take = this.at(y.take) / most.take, need = this.at(y.need) / most.need, T = this.at(y.block);
		const net = give - take;
		this.flow = Math.abs(net) < 0.05 ? 0 : net;
		this.winter = smooth((v - 6.7) / 0.7) * smooth((9.9 - v) / 0.7);
		// the sun and its threads; behind falling snow it is pale
		const [sx, sy] = this.sun(v), veil = this.winter, strong = clamp((give - 0.2) / 0.8) * (1 - 0.8 * veil);
		for (const d of this.disc) {
			s.tx[d.i] = sx + d.x;
			s.ty[d.i] = sy + d.y;
			s.ink(d.i, tint(AMBER, GLOW, d.x || d.y ? 0.75 : 0.2), d.x || d.y ? 0.95 - 0.45 * veil : 0.3 + 0.32 * strong - 0.08 * veil);
		}
		for (const { line, to: [x, y_] } of this.rays) {
			const long = Math.hypot(x - sx, y_ - sy);
			line.way((u, i) => {
				const px = sx + (x - sx) * u, py = sy + (y_ - sy) * u;
				line.a[i] = smooth((u * long - (small ? 10 : 18)) / (small ? 14 : 26)) * (0.3 + 0.7 * u ** 1.5) * (0.15 + 0.85 * this.clear(px, py));
				return [px, py];
			});
			line.ton = 0.03 + 0.38 * strong;
		}
		for (const { f } of this.cells) f.ton = 0.12 + 0.75 * strong;
		// the pipes: as strong as what runs in them
		const runs = (this.shine = clamp(Math.max(give * (net > 0 ? 1 : 0.4), take))), roofs = mix(0.05, 1, smooth(0.5 + net * 2.5));
		for (const p of this.pipes) {
			p.line.ton = 0.16 + 0.66 * runs;
			// in winter the heat goes no farther than the topmost floor
			const { far } = p.floors[p.floors.length - 1];
			p.clear.forEach((c, i) => (p.line.a[i] = c * (p.far[i] < far ? roofs : 1)));
		}
		for (const l of this.slabs) l.ton = 0.62 * smooth(-net * 2.2);
		// the ground
		const share = clamp((T - most.least) / (most.block - most.least)), full = 0.05 + 0.97 * share;
		for (const g of this.warm) {
			const hot = clamp((full - g.order) * 2.6), k = s.k[g.i];
			if (hot <= 0) s.ink(g.i, STILL, 0.2 * g.shade);
			else s.ink(g.i, hot < 0.5 ? tint(EMBER, OWN, hot * 2) : tint(OWN, GLOW, (hot - 0.5) * 0.9 * k), (0.3 + 0.62 * hot) * g.shade);
		}
		for (const h of this.halo) s.ta[h.i] = 0.3 * h.k * share ** 1.3;
		// the windows: lit by the ground's heat, a few by what is bought
		const cold = clamp(1.25 * need), bought = need > 0.02 ? clamp(1 - this.at(y.take) / this.at(y.need) - 0.07) * 0.8 : 0;
		for (const p of this.panes) {
			const on = p.order < cold;
			p.line.tc = on ? (p.k < bought ? BUY : tint(OWN, GLOW, p.k * 0.5)) : LINE;
			p.line.ton = on ? 0.55 + 0.4 * p.k : 0.2;
		}
		// leaves come in spring, turn in October and lie on the ground in November
		for (const l of this.leaves) {
			const m = v + (l.k - 0.5) * 0.7 + (l.tree - 0.5) * 0.7, turned = smooth((m - 5) / 0.8), fallen = m > 6.1 && m < 10.6, bud = m >= 10.6 ? smooth((m - 10.6) / 1.3) : 1;
			s.ink(l.i, m >= 10.6 ? tint(BUD, GREEN, bud * 0.5) : tint(GREEN, tint(RUST, AMBER, l.tree), turned), fallen ? 0.42 * (1 - smooth((m - 6.4) / 1.1)) : (0.46 + 0.4 * s.k[l.i]) * bud);
			s.tx[l.i] = l.x;
			s.ty[l.i] = fallen && m < 8 ? l.ground : l.y;
		}
		const lies = smooth((v - 7) / 0.9) * smooth((10.3 - v) / 0.9);
		for (const d of this.drift) s.ta[d.i] = lies * d.a;

		const now = sofar(v);
		this.gains[0].aim(this.numbers().buys && now.buys / now.air);
		if (small) this.gains[1].aim(mix(0.02, 1, share));
		this.strata.aim(s, v);
		this.buys.aim(s, v);
	}

	go(dt: number): boolean {
		const way = this.flow - this.flowing;
		this.flowing += way * (1 - Math.exp(-dt * 2.4));
		return super.go(dt) || Math.abs(way) > 0.01;
	}
	arrive() {
		super.arrive();
		this.flowing = this.flow;
	}

	live(dt: number, still: boolean) {
		const s = this.dots, { small } = this;
		this.t += dt;
		const day = (this.v / 12) * DAYS;
		this.strata.live(s, dt, still, this.flowing, small ? Infinity : this.buys.top(day) - 8);
		// the pipes beat as the light in the year under them comes to the day
		const { beat } = this.strata, { shine } = this;
		for (const p of this.pipes) {
			for (const g of p.glows) g.ton = 0.012 + (0.07 + 0.04 * beat) * shine;
			for (const d of p.drops) d.line.ton = 0.1 + (0.5 + 0.25 * beat) * shine;
		}
		const f = this.flowing, up = f < 0, there = still ? 0 : smooth(Math.abs(f) * 4), speed = (small ? 44 : 74) * (0.45 + 0.75 * Math.abs(f));
		for (const p of this.pipes) {
			const { far, line } = p;
			for (const r of p.runs) {
				const drop = p.drops[(r.n * 5 + Math.floor(r.k * 97)) % p.drops.length], floor = p.floors[(r.n * 3 + Math.floor(r.k * 89)) % p.floors.length];
				// in winter from the borehole up to one of the floors, and along it into the rooms
				const right = floor.right > floor.left ? (r.n + r.k) % 3 > 0.8 : (r.n + r.k) % 3 > 2.2, aside = (right ? floor.right : floor.left) * (0.45 + 0.5 * ((r.k * 7.7 + r.n * 0.37) % 1));
				const rise = drop.far + this.deep - floor.far, all = up ? rise + aside * 1.044 : drop.far + this.deep;
				r.at += (dt * speed * (0.8 + 0.4 * r.k)) / all;
				if (r.at >= 1) {
					r.at %= 1;
					r.n++;
				}
				const go = r.at * all, d = up ? drop.far + this.deep - go : go;
				let x: number, y: number, seen = 1;
				if (up && go > rise) {
					const over = ((go - rise) / 1.044) * (right ? 1 : -1);
					x = floor.x + over;
					y = floor.y + over * 0.3;
				} else if (d > drop.far) {
					x = drop.x;
					y = drop.y + d - drop.far;
				} else {
					let i = 1;
					while (i < far.length - 1 && far[i] < d) i++;
					const k = (d - far[i - 1]) / (far[i] - far[i - 1] || 1);
					x = line.tx[i - 1] + (line.tx[i] - line.tx[i - 1]) * k;
					y = line.ty[i - 1] + (line.ty[i] - line.ty[i - 1]) * k;
					seen = p.clear[i];
				}
				s.set(r.i, x, y, there * smooth(go / 14) * smooth((all - go) / 26) * (0.12 + 0.88 * seen));
			}
		}
		const lit = still ? 0 : clamp((this.at(this.year.give) / this.most.give - 0.15) * 1.5) * (1 - this.winter);
		for (const { line, run } of this.rays) {
			run.at = (run.at + dt * (0.2 + 0.12 * run.k)) % 1;
			const n = line.n - 1, x = line.x[0] + (line.x[n] - line.x[0]) * run.at, y = line.y[0] + (line.y[n] - line.y[0]) * run.at;
			s.set(run.i, x, y, lit * 0.9 * smooth((run.at - 0.12) * 6) * smooth((1 - run.at) * 12) * this.clear(x, y));
		}
		const tall = this.view.y - (small ? 96 : 130);
		for (const q of this.flakes) {
			const fast = 0.05 + 0.04 * ((q.k * 7.3) % 1), fall = (q.k + this.t * fast) % 1, y0 = Math.min(tall, q.y - 120), sway = this.t * 0.7 + q.k * 40;
			const x = q.x + 9 * Math.sin(sway), y = y0 + (q.y - y0) * (still ? q.k : fall);
			// it does not fall through the words
			const clear = this.clear(x, y);
			// each a short stroke the way it drifts
			const dx = 8 * Math.cos(sway) - 5, dy = (q.y - y0) * fast, long = ((small ? 3 : 4.4) * (0.7 + 0.6 * ((q.k * 3.7) % 1))) / Math.hypot(dx, dy), l = q.line;
			l.x[0] = l.tx[0] = x - dx * long;
			l.y[0] = l.ty[0] = y - dy * long;
			l.x[1] = l.tx[1] = x;
			l.y[1] = l.ty[1] = y;
			l.a[1] = this.winter * 0.55 * clear * smooth(fall * 8) * smooth((1 - fall) * 10);
			l.a[0] = 0.25 * l.a[1];
		}
	}

	/** the words on what lies on the roofs, each over one of them with a line down to it */
	private roofs(): (Label & { half: number; to: Pt })[] {
		const { small, view, site, rail } = this, flats = site.lots.filter((l) => l.kind === 'flats'), houses = site.lots.filter((l) => l.kind === 'house');
		const over = (lot: Lot, v: number, z: number, half: number, l: Pick<Label, 'key' | 'text' | 'tone'>) => {
			const [u0, v0, u1] = lot.box, to = view.at([(u0 + u1) / 2, v, z]);
			return { ...l, kind: 'mark' as const, at: 'middle' as const, half, to, x: Math.min(to[0], rail.x + rail.w - half), y: view.at([u0, v0, lot.tall + (lot.kind === 'house' ? 0.45 : 0.14)])[1] - (small ? 27 : 34) };
		};
		if (small) return [over(flats[0], flats[0].box[3] - 0.32, flats[0].tall + 0.09, 62, { key: 'heat', text: 'both' })];
		const last = flats[flats.length - 1];
		return [over(houses[1], houses[1].box[1] + 0.72, houses[1].tall + 0.14, 52, { key: 'heat', text: 'heat', tone: 'warm' }), over(last, last.box[3] - 1.4, last.tall + 0.09, 62, { key: 'light', text: 'light', tone: 'pale' })];
	}
	hit(x: number, y: number) {
		return this.strata.hit(x, y) ?? this.buys.hit(x, y);
	}
	labels(): Label[] {
		const { small, flow, under, names, months, strata } = this, kind = small ? 'mark' : 'name', out: Label[] = [...strata.labels(kind)], way = flow > 0 ? 'in' : flow < 0 ? 'out' : '';
		if (!small) {
			out.push({ key: 'groundT', x: under.x, y: under.y, text: 'groundT', kind: 'name', at: 'end' }, { key: 'ground', x: under.x, y: under.y + 24, text: 'ground', kind: 'big', at: 'end', tone: 'warm' });
			if (way) out.push({ key: 'way', x: under.x, y: under.y + 30 + this.tall, text: way, kind: 'mark', at: 'end' });
			// how long what is left would do
			if (way === 'out') out.push({ key: 'lasts', x: under.x, y: under.y + 50 + this.tall, text: 'lasts', kind: 'mark', at: 'end', tone: 'quiet' });
		}
		out.push({ key: 'put', x: names.x, y: names.put, text: 'put', kind, tone: 'warm' }, { key: 'took', x: names.x, y: names.took, text: 'took', kind });
		if (small) {
			out.push({ key: 'monthly', x: months.x, y: months.base - 84 - 22, text: 'monthly', kind, tone: 'pale' }, { key: 'else', x: months.x, y: months.base - 84 - 2, text: 'else', kind: 'mark', tone: 'quiet' });
			for (const m of this.range.marks) out.push({ key: `m${m}`, x: months.x + (months.w * m) / 12, y: months.base + 6, text: `m${m}`, kind: 'mark', at: 'middle', tone: 'quiet' });
		} else {
			const x = months.x + months.w, y = months.base - this.head;
			out.push({ key: 'monthly', x, y, text: 'monthly', kind, at: 'end', tone: 'pale' }, { key: 'else', x, y: y + 21, text: 'else', kind: 'mark', at: 'end', tone: 'quiet' });
		}
		return [...out, ...this.words, ...this.gains.slice(0, small ? 2 : 1).flatMap((g) => g.labels())];
	}
	numbers(): Numbers {
		const i = Math.min(DAYS - 1, Math.round((this.v / 12) * DAYS)), ten = (x: number) => Math.round(x / 10) * 10, [now, all] = [sofar(this.v), sofar(12)].map(({ buys, air }) => ({ buys: ten(buys), air: ten(air) })), { block } = this.year;
		return { v: this.v, ground: Math.round(block[i]), warmest: Math.round(this.most.block), coldest: Math.round(this.most.least), days: Math.round(lasts(i)), flow: this.flow, ...now, year: all.buys, less: Math.round(100 * (1 - all.buys / all.air)) };
	}
}
