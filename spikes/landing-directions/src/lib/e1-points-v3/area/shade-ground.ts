// What the sun does in the street: the ground, a field of even dots that glow where it reaches them and are a cool blue
// in the shade, and the sun itself, fine lines that all come down one way. They are spread evenly over the street's
// width at the level of the roofs, so the share of them that comes down to the ground is the share of it that is lit.
// Under a crown a little still finds its way between the leaves: a few faint lines, and round flecks on the ground.
import { AMBER, GLOW, RED } from './build.js';
import type { Ink, Stroke } from './ink.js';
import { mix, seeded, smooth } from './math.js';
import { HALF, type Day } from './shade-day.js';
import type { Folk } from './shade-folk.js';
import type { Eye } from './shade-view.js';
import { STREET } from './shade.js';
import { tint, type RGB, type Stipple } from './stipple.js';

const COOL: RGB = [66, 104, 160], HOT = tint(AMBER, RED, 0.62), WARM = tint(AMBER, RED, 0.12), BEAM = tint(AMBER, GLOW, 0.35), FLECK = tint(AMBER, GLOW, 0.3);

type Dot = { i: number; x: number; z: number; a: number; r: number; c: RGB; /** who may stand before it, and what fleck it lies in */ who: number; fleck: Fleck | null };
type Ray = { x: number; z: number; line: Stroke; spot: number; /** how far down it comes, m */ far: number; /** how strong it is, and the dot at its end */ on: number; end: number; /** whether a crown lets it through */ slips: boolean };
/** a round fleck of light: where it is and how wide, half of it, m, how strong it can be and how strong it is, a time of its own,
 *  the piece of a soft line that draws it, and the fine dots in it where it is near */
type Fleck = { x: number; z: number; rad: number; a: number; on: number; own: number; who: number; line: Stroke; at: number; first: number; n: number };
/** how many places a fleck has, and in how many depths of the street they are drawn: those of one are as high as one another */
const ACROSS = 7, DEPTHS = 9;
/** how strong a ray is and the dot at its end: only one that slips between the leaves is seen */
const DOWN = [0, 0], SLIPS = [0.34, 0.6], ENDS = [0, 0];
const BITS = 7;
/** how strong a fleck is across itself */
const ROUND = [0, 0.26, 0.42, 0.46, 0.42, 0.26, 0];

export class Ground {
	private s!: Stipple;
	private eye!: Eye;
	private dots: Dot[] = [];
	private rays: Ray[] = [];
	private flecks: Fleck[] = [];
	private seen!: (x: number, y: number) => number;
	private top = 0;
	private folk!: Folk;
	/** `low`: how far down the ground goes on the paper; `cell`: how far its dots are apart there; `folk`: who walks on it */
	lay(s: Stipple, ink: Ink, eye: Eye, seen: (x: number, y: number) => number, w: number, low: number, cell: number, rays: number, first: number, folk: Folk, top: number, small: boolean) {
		Object.assign(this, { s, eye, seen, top, folk });
		const next = seeded(9);
		this.dots = [];
		const horizon = eye.y, deep = low - horizon;
		for (let y = low - 2, row = 0; y > horizon + 2.2; row++) {
			const k = (y - horizon) / deep, step = cell * mix(0.42, 1, k ** 0.7), dx = step * 1.12;
			const [, z] = eye.ground(eye.x, y), left = Math.max(0, eye.at(-HALF, 0, z)[0]), right = Math.min(w, eye.at(HALF, 0, z)[0]);
			for (let j = Math.ceil((left - eye.x) / dx); ; j++) {
				const x = eye.x + (j + (row % 2 ? 0.5 : 0)) * dx;
				if (x > right) break;
				if (x < left) continue;
				const a = seen(x, y);
				if (a < 0.03) continue;
				const [gx] = eye.ground(x, y), q = next();
				const r = (small ? 0.95 : 1.25) * mix(0.55, 1, k ** 0.6);
				this.dots.push({ who: folk.at(x, y), r, i: s.put(x, y, r, COOL, 0, q, 9), x: gx, z, a: a * mix(0.5, 1, smooth(k * 4)), c: tint(WARM, HOT, q), fleck: null });
			}
			y -= step * mix(0.72, 0.86, k);
		}
		// the sun: over the whole width of the street alike, and along it as they are apart on the paper
		const golden = 0.61803398875;
		this.rays = Array.from({ length: rays }, (_, i) => {
			const k = (i * golden + 0.13) % 1, z = first / (1 - 0.86 * ((i + 0.5) / rays) ** 0.9);
			const line = ink.stroke(BITS, BEAM, small ? 0.8 : 0.95);
			return { x: -HALF + 2 * HALF * k, z: z + 1.5 * (next() - 0.5), line, spot: s.put(0, 0, small ? 1.3 : 1.7, GLOW, 0, next(), 60), far: -1, on: 0, end: 0, slips: i % 3 === 1 };
		});
		// evenly over the paper, and gathered in twos and threes as the gaps between leaves are
		const many = small ? 90 : 190, flecks = Array.from({ length: many }, (_, i) => {
			const k = ((i + 0.5) / many) ** 0.8, z = eye.ground(eye.x, horizon + 7 + (deep - 14) * k)[1], x = HALF * (2 * ((i * golden + 0.4) % 1) - 1);
			return Array.from({ length: 1 + Math.floor(3 * next()) }, (_, q) => ({ x: x + (q ? 1.3 * (next() - 0.5) : 0), z: z + (q ? 1.3 * (next() - 0.5) : 0), rad: 0.13 + 0.2 * next() ** 1.4, a: mix(0.5, 1, next()), own: 6.28 * next() }));
		})
			.flat()
			.filter((f) => Math.abs(f.x) < HALF - f.rad && f.z > 4)
			.map((f) => ({ ...f, at: eye.at(f.x, 0, f.z) }))
			.filter(({ at: [px, py] }) => px > 0 && px < w && seen(px, py) > 0.05)
			.sort((a, b) => a.z - b.z);
		this.flecks = [];
		for (let i = 0; i < DEPTHS; i++) {
			const some = flecks.slice(Math.floor((i * flecks.length) / DEPTHS), Math.floor(((i + 1) * flecks.length) / DEPTHS)), mid = some[some.length >> 1];
			if (!mid) continue;
			// a soft line as wide as they are deep on the paper, a short piece of it for each
			const line = ink.stroke(some.length * ACROSS, FLECK, Math.max(6.1, (3.4 * mid.rad * eye.f * eye.high) / mid.z ** 2));
			line.cut = ACROSS;
			some.forEach(({ at: [px, py], ...f }, j) => {
				const wide = (1.25 * f.rad * eye.f) / f.z;
				for (let q = 0; q < ACROSS; q++) line.to(j * ACROSS + q, px + wide * (q / 3 - 1), py);
				const first = s.n, rx = (f.rad * eye.f) / f.z, ry = (rx * eye.high) / f.z, gap = 2.3;
				// one or two rows of dots would be a dashed line: farther off the soft light is enough
				if (ry > 3.4)
					for (let v = -ry; v <= ry; v += 0.86 * gap)
						for (let u = -rx + gap * next(); u <= rx; u += gap) {
							const out = (u / rx) ** 2 + (v / ry) ** 2;
							if (out < 1) s.put(px + u + 0.5 * (next() - 0.5), py + v + 0.9 * (next() - 0.5), small ? 0.62 : 0.78, FLECK, 0, 1 - smooth((out - 0.45) / 0.55), 60);
						}
				this.flecks.push({ ...f, a: f.a * seen(px, py), on: 0, who: folk.at(px, py), line, at: j * ACROSS, first, n: s.n - first });
			});
			line.ton = 1;
			line.arrive();
		}
		for (const d of this.dots) d.fleck = this.flecks.find((f) => Math.abs(f.z - d.z) < f.rad * 1.3 && Math.abs(f.x - d.x) < f.rad * 1.1) ?? null;
	}
	/** `breeze`: how long the leaves have been moving, s; `thick`: how much of the sun a crown takes */
	light(day: Day, k: number, breeze: number, thick: number) {
		const { s, eye, seen, top, folk } = this;
		for (const f of this.flecks) {
			const over = day.open(f.x, 0), { a } = f.line;
			f.on = over < 0.01 ? 0 : Math.min(1, 1.45 * (over - day.at(f.x, 0, f.z)) * thick * f.a) * (0.74 + 0.26 * Math.sin(1.3 * breeze + f.own)) * (f.who ? folk.past(f.who, f.z) : 1);
			for (let q = 1; q < ACROSS - 1; q++) a[f.at + q] = (f.n ? 1 : 1.7) * f.on * ROUND[q];
			a[f.at] = a[f.at + ACROSS - 1] = 0;
			for (let i = f.first; i < f.first + f.n; i++) s.a[i] = s.ta[i] = f.on * mix(0.25, 0.95, s.k[i]);
		}
		for (const d of this.dots) {
			const on = Math.max(day.at(d.x, 0, d.z), d.fleck ? 0.9 * d.fleck.on : 0);
			s.tcr[d.i] = mix(COOL[0], d.c[0], on);
			s.tcg[d.i] = mix(COOL[1], d.c[1], on);
			s.tcb[d.i] = mix(COOL[2], d.c[2], on);
			s.ta[d.i] = d.a * mix(0.55, 0.98, on) * (d.who ? folk.past(d.who, d.z) : 1);
			s.tr[d.i] = d.r * mix(1.15, 1.9, on);
		}
		for (const r of this.rays) {
			const [stops, by] = day.stop(r.x, STREET.high, r.z);
			let far = stops, is = by === 'ground' ? DOWN : ENDS;
			if (r.slips && by === 'crown') {
				const [on, at] = day.stop(r.x, STREET.high, r.z, true);
				if (at === 'ground') [far, is] = [on, SLIPS];
			}
			r.far = r.far < 0 ? far : r.far + (far - r.far) * k;
			r.on += (is[0] - r.on) * k;
			r.end += (is[1] - r.end) * k;
			const at = (t: number) => eye.at(r.x - day.e * t, STREET.high - day.u * t, Math.max(2.5, r.z - day.n * t)), end = at(r.far);
			// from where it comes into the picture: far over the roofs a ray is the same line
			let from = r.far - 1, p = at(from);
			while (p[1] > top && from > r.far - 60) p = at((from -= 2));
			for (let i = 0; i < BITS; i++) {
				const u = i / (BITS - 1), [x, y] = at(mix(from, r.far, u));
				r.line.x[i] = r.line.tx[i] = x;
				r.line.y[i] = r.line.ty[i] = y;
				r.line.a[i] = seen(x, y) * (0.12 + 0.88 * u ** 1.6);
			}
			// a ray does not go through anybody: whether the sun is on them is told by their own light
			const near = smooth(1.15 - r.z / 70) * folk.ray(p[0], p[1], end[0], end[1], r.z);
			r.line.on = r.line.ton = day.strong * near * r.on;
			s.set(r.spot, end[0], end[1], day.strong * near * seen(...end) * r.end);
		}
	}
}
