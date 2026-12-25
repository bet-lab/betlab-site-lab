// The two rows of trees in the street, from the pair that stands nearest to the eye down to where the street ends:
// their frames in fine lines, the thick parts with both their edges, and their leaves in tufts, dots that take the sun's
// colour where it reaches them. Every tree is one of three frames, turned its own way. What is the same for a whole tuft,
// how much of it is seen and whether the sun is on it, is found out once for all its leaves.
import { AMBER, GLOW } from './build.js';
import type { Ink, Stroke } from './ink.js';
import { mix, seeded, smooth } from './math.js';
import { Bark, swell, type Piece } from './shade-bark.js';
import { ROW, type Day } from './shade-day.js';
import type { Folk } from './shade-folk.js';
import { crown, KINDS, leafy, Tree, TUFTS } from './shade-tree.js';
import { through, type Eye, type Round } from './shade-view.js';
import { OLD, STREET } from './shade.js';
import { tint, type RGB, type Stipple } from './stipple.js';

const WOOD: RGB = [172, 182, 192], LEAF: RGB = [134, 172, 148], DEEP: RGB = [84, 112, 116], SUN = tint(AMBER, GLOW, 0.1);
/** how thick a trunk is, half of it, m */
export const trunk = (y: number) => 0.028 + 0.22 * (1 - Math.exp(-y / 22));
/** how far apart the dots of the bark are, px, and the size of a metre from which a tree has any */
const APART = 2.25, BARKED = 13;

type Line = { of: number[]; kind: number; /** one edge of a thick one, or the middle of a thin one */ side: -1 | 0 | 1; s: Stroke };
type One = { row: number; k: number; x: number; z: number; big: number; cos: number; sin: number; t: Tree; lines: Line[]; /** its leaves, and the first of its dots */ pick: number[]; first: number; /** how many of them stand for a whole tuft, a soft light around the others */ soft: number; stem: Stroke[]; bark: Bark | null; pit: Stroke | null; fade: number; round: Round };

/** what is left of the sun at a leaf after its way through its own crown, by how far to the sun's side it is and how
 *  far out: leaves let light through, so that a crown glows from below as well */
const glows = (face: number, out: number, k: number) => smooth(1.25 - 0.62 * (Math.sqrt(Math.max(0, face * face + 1 - Math.min(1, out))) - face) - 0.45 * k);

export class Rows {
	readonly trees: One[] = [];
	readonly rounds: Round[] = [];
	private kinds: Tree[] = [];
	private s!: Stipple;
	private eye!: Eye;
	private seen!: (x: number, y: number) => number;
	private folk!: Folk;
	/** by leaf: how strongly it shows where it is */
	private la = new Float32Array(0);
	private from = 0;
	/** by tuft of the tree at hand: how much of it is seen, or how much sun it has, and how deep down in its crown it is */
	private readonly tuft = new Float32Array(TUFTS);
	private readonly deep = new Float32Array(TUFTS);
	private old = 0;
	private small = false;
	private readonly px = new Float32Array(1600);
	private readonly py = new Float32Array(1600);
	private readonly pm = new Float32Array(1600);
	/** one of the frames, for whoever wants to draw it smaller */
	get frame() {
		return this.kinds[0];
	}
	/** `many`: how many leaves there are in all; `folk`: who stands before them */
	lay(s: Stipple, ink: Ink, eye: Eye, seen: (x: number, y: number) => number, folk: Folk, w: number, top: number, first: number, pairs: number, many: number, small: boolean) {
		const next = seeded(5), most = Math.round(0.45 * many);
		Object.assign(this, { s, eye, seen, folk, small });
		if (this.kinds[0]?.most !== most) this.kinds = [3, 11, 27].map((seed) => new Tree(seed, most));
		this.trees.length = this.rounds.length = 0;
		// a far tree is small and needs few, on a phone fewer still
		const need = Array.from({ length: pairs }, (_, k) => 1 / (1 + ((k * STREET.apart) / (small ? first - 2 : first + 2)) ** 1.9)), all = 2 * need.reduce((a, b) => a + b, 0);
		const c20 = crown(20), list = Array.from({ length: 2 * pairs }, (_, i): Round => {
			const zi = first + (i >> 1) * STREET.apart, [cx, cy] = eye.at(i % 2 ? ROW : -ROW, c20.low + c20.up, zi);
			return { x: cx, y: cy, rx: (c20.r * eye.f) / zi, ry: (c20.up * eye.f) / zi, z: zi };
		}), hidden = (x: number, y: number, z: number) => through(list, 0.85, x, y, z) < 0.4;
		// every frame as it is at twenty, to see what of it is in the picture
		for (const t of this.kinds) t.set(20);
		for (let k = pairs - 1; k >= 0; k--)
			for (const row of [-1, 1]) {
				const z = first + k * STREET.apart + 0.5 * (next() - 0.5), x = row * ROW + 0.3 * (next() - 0.5), a = next() * 6.2832, t = this.kinds[(k + (row > 0 ? 1 : 0)) % 3], px = eye.f / z, fade = 0.24 + 0.76 * smooth(1.12 - k / pairs);
				const cos = Math.cos(a), sin = Math.sin(a), low = c20.low, lines: Line[] = [];
				// a branch stays where it is: one that is out of the picture is not in it at any age
				const shown = (i: number) => {
					const [ex, up, ez] = t.full(i), d = z + ex * sin + ez * cos, [px, py] = eye.at(x + ex * cos - ez * sin, low - 0.8 + up, Math.max(d, 1));
					return d > 2 && px > -20 && px < w + 20 && py > top - 14;
				};
				for (let kind = 0; kind < KINDS; kind++) {
					if ((kind === 3 && px < (small ? 11 : 20)) || (kind === 2 && px < 8.5)) continue;
					const list = t.pieces[kind], every = px < 13 ? 3 : px < 24 ? 2 : 1, of: number[] = [];
					for (const p of list) {
						if (!p.some(shown)) continue;
						of.push(-1);
						p.forEach((i, j) => (j === 0 || j === p.length - 1 || j % every === 0) && of.push(i));
						of.push(-2);
					}
					if (!of.length) continue;
					for (const side of kind < 2 && px > 22 ? ([-1, 1] as const) : ([0] as const)) lines.push({ of, kind, side, s: ink.stroke(of.length, WOOD, 1) });
				}
				const stem = [0, 1].map(() => ink.stroke(12, WOOD, small ? 0.8 : 1)), bark = px > BARKED ? this.bark(s, t, x, z, cos, sin, w, top) : null;
				const pit = px > 9 ? ink.stroke(5, WOOD, 0.8) : null, n = Math.round((many * need[k]) / all), from = s.n;
				// of a near tree much is over the picture's edge: its leaves are those that can be seen there
				const pick: number[] = [];
				for (let i = 0; i < t.most && pick.length < n; i++) {
					const [ex, up, ez] = t.leaf(i), d = z + ex * sin + ez * cos, [lx, ly] = eye.at(x + ex * cos - ez * sin, low + up, d);
					if ((d > 2 && lx > -20 && lx < w + 20 && ly > top - 12 && !hidden(lx, ly, z)) || i % 9 === 0) pick.push(i);
				}
				for (const i of pick) s.put(0, 0, 1, LEAF, 0, t.k[i], 7);
				const round = { x: 0, y: 0, rx: 1, ry: 1, z };
				this.trees.push({ row, k, x, z, big: 1 + 0.07 * (next() - 0.5), cos, sin, t, pick, first: from, soft: px > 15 ? Math.round(pick.length * 0.03) : 0, lines, stem, bark, pit, fade, round });
				this.rounds.push(round);
			}
		this.from = this.trees[0].first;
		this.la = new Float32Array(s.n - this.from);
	}
	/** as many dots for the bark of a tree as it takes when it is grown, on those of its limbs that can be seen */
	private bark(s: Stipple, t: Tree, x: number, z: number, cos: number, sin: number, w: number, top: number): Bark {
		const { eye } = this, { low } = crown(OLD), rad = trunk(OLD), m = eye.f / z, pieces: Piece[] = [];
		const put = (i: number) => {
			const [ex, up, ez] = t.full(i), d = Math.max(1, z + ex * sin + ez * cos);
			return [...eye.at(x + ex * cos - ez * sin, low + up, d), eye.f / d];
		};
		for (const p of [...t.pieces[0], ...t.pieces[1]])
			for (let j = 1; j < p.length; j++) {
				const [ax, ay] = put(p[j - 1]), [bx, by, bm] = put(p[j]), wide = rad * t.grown(p[j]) * bm;
				if (wide > 1 && Math.max(ay, by) > top - 8 && Math.max(ax, bx) > -8 && Math.min(ax, bx) < w + 8) pieces.push([p[j - 1], p[j], Math.max(0.5, Math.hypot(bx - ax, by - ay)), wide]);
			}
		return new Bark(s, t, [low * m, rad * m], pieces, this.small ? 0.56 : 0.74, this.small ? 1.75 : APART, 2600, 7 + Math.round(z));
	}
	/** what hides what lies behind the crowns, at an age */
	thick = 0;
	grow(y: number) {
		this.old = y;
		const { s, eye, seen, folk, rounds, trees, tuft } = this, { r, up, low } = crown(y), rad = trunk(y), share = leafy(y), thick = (this.thick = 0.86 * smooth(y / 11));
		for (const t of this.kinds) t.set(y);
		for (const o of trees) {
			const [x, h] = eye.at(o.x, low + up, o.z), m = (eye.f / o.z) * o.big;
			Object.assign(o.round, { x, y: h, rx: r * m, ry: up * m });
		}
		for (const o of trees) {
			const { t, big, cos, sin, fade, z: oz } = o, near = rounds.filter((q) => q.z < oz - 1 && Math.abs(q.x - o.round.x) < q.rx + o.round.rx), see = (x: number, y: number) => fade * seen(x, y) * (near.length ? through(near, thick, x, y, oz) : 1), shows = (x: number, y: number) => see(x, y) * (y > folk.crest ? folk.shows(x, y, oz) : 1);
			// where every place of the frame is on the paper, and how large a metre is there
			const { px, py, pm } = this;
			for (let i = 0; i < t.n; i++) {
				const x = t.x[i] * big, z = t.z[i] * big, d = Math.max(1, oz + x * sin + z * cos), m = eye.f / d;
				px[i] = eye.x + (o.x - eye.side + x * cos - z * sin) * m;
				py[i] = eye.y - (low + t.y[i] * big - eye.high) * m;
				pm[i] = m;
			}
			for (const { of, kind, side, s: line } of o.lines) {
				let widest = 0;
				for (let j = 0; j < of.length; j++) {
					// before the first place of a piece and after its last the line goes on a hair, out of sight
					const lone = of[j] < 0, i = of[j] === -1 ? of[j + 1] : lone ? of[j - 1] : of[j], a = lone || of[j - 1] < 0 ? (of[j] === -2 ? of[j - 2] : i) : of[j - 1], b = of[j] === -1 ? of[j + 2] : lone || of[j + 1] < 0 ? i : of[j + 1];
					const w = rad * pm[i] * t.girth(i), dx = px[b] - px[a], dy = py[b] - py[a], l = Math.sqrt(dx * dx + dy * dy) || 1, by = lone ? (of[j] === -1 ? -0.6 : 0.6) / l : 0, off = (side * w) / l, x = px[i] + by * dx - off * dy, y = py[i] + by * dy + off * dx;
					if (w > widest) widest = w;
					line.x[j] = line.tx[j] = x;
					line.y[j] = line.ty[j] = y;
					// an edge comes out of what it hangs on
					line.a[j] = lone || t.on[i] <= 0 || (side && of[j - 1] === -1) ? 0 : shows(x, y);
				}
				line.w = side ? 0.9 : Math.min(1.5, Math.max(0.65, 1.2 * widest));
				line.on = line.ton = side ? 0.26 : [0.7, 0.58, 0.44, 0.32][kind] * (eye.f / o.z > 24 ? 1 : 0.8) * (1 - 0.5 * share) * (this.small ? 0.78 : 1);
			}
			// the trunk, wider where it goes into the ground, and opening into the limbs at its top
			const m = eye.f / oz, tall = low + 0.1;
			o.stem.forEach((line, i) => {
				line.way((u) => {
					// closer together where it widens
					const h = tall * u * u * (3 - 2 * u);
					return eye.at(o.x + (i ? 1 : -1) * rad * swell(h, tall), h, oz);
				});
				for (let j = 0; j < line.n; j++) {
					line.x[j] = line.tx[j];
					line.y[j] = line.ty[j];
					line.a[j] = Math.min(1, (line.n - 1 - j) / 2.5) * shows(line.x[j], line.y[j]);
				}
				line.on = line.ton = o.bark ? mix(0.85, 0.36, smooth((rad * m - 1.2) / 2)) : 0.8;
			});
			const [fx, fy] = eye.at(o.x, 0, oz);
			o.bark?.grow(px, py, pm, fx, fy, m, rad, tall, -o.row, rad / trunk(OLD), shows);
			if (o.pit) {
				[[-0.6, -0.6], [0.6, -0.6], [0.6, 0.6], [-0.6, 0.6], [-0.6, -0.6]].forEach(([a, b], j) => {
					const [px, py] = eye.at(o.x + a, 0, oz + b);
					o.pit!.x[j] = o.pit!.tx[j] = px;
					o.pit!.y[j] = o.pit!.ty[j] = py;
					o.pit!.a[j] = shows(px, py);
				});
				o.pit.on = o.pit.ton = 0.4;
			}
			const dot = Math.min(1.3, this.small ? Math.max(0.66, 0.028 * m) : Math.max(0.55, 0.0195 * m)), { pick, soft } = o, n = pick.length, { tx, ty, tz, dx, dy, dz, k, wide, thick: flat } = t;
			tuft.fill(-1);
			for (let j = 0; j < n; j++) {
				const d = o.first + j, i = pick[j], u = i % TUFTS, x = (tx[u] + dx[i] * wide) * big, z = (tz[u] + dz[i] * wide) * big, high = (ty[u] + dy[i] * flat) * big, ex = x * cos - z * sin, ez = x * sin + z * cos, at = Math.max(1, oz + ez);
				const far = eye.f / at, px = eye.x + (o.x - eye.side + ex) * far, py = eye.y - (low + high - eye.high) * far;
				s.x[d] = s.tx[d] = px;
				s.y[d] = s.ty[d] = py;
				s.r[d] = s.tr[d] = j < soft ? Math.max(12.5, m * (0.3 + 0.4 * share) * (0.7 + 0.6 * k[i])) : dot * (0.7 + 0.6 * k[i]);
				if (tuft[u] < 0) tuft[u] = at < 2 ? 0 : see(px, py);
				this.la[d - this.from] = tuft[u] * (j < soft ? 0.12 * smooth((share * soft - j) / 6 + 0.5) : smooth((share * (n - soft) - j + soft) / 6 + 0.5)) * (py > folk.crest ? folk.shows(px, py, at) : 1);
			}
		}
	}
	/** the sun on the leaves */
	light(day: Day) {
		const { s, la, tuft, deep } = this, { r, up, low } = crown(this.old), c: [number, number, number] = [0, 0, 0];
		for (const o of this.trees) {
			o.bark?.light((h) => day.at(o.x, h, o.z), low, 1 - 0.92 * leafy(this.old) ** 0.6, -day.e, -day.n);
			const { t, big, cos, sin, pick } = o, { tx, ty, tz, dx, dz, k, lift } = t, east = day.e * cos + day.n * sin, north = day.n * cos - day.e * sin;
			tuft.fill(-1);
			for (let j = 0; j < pick.length; j++) {
				const d = o.first + j, a = la[d - this.from];
				if (a < 0.01) {
					s.ta[d] = 0;
					continue;
				}
				const i = pick[j], u = i % TUFTS;
				if (tuft[u] < 0) {
					const x = tx[u] * big, z = tz[u] * big, high = ty[u] * big, ex = x * cos - z * sin, ez = x * sin + z * cos, ne = ex / r, nh = (high - up) / up, nn = ez / r;
					const on = glows(ne * day.e + nh * day.u + nn * day.n, ne * ne + nh * nh + nn * nn, 0.3);
					tuft[u] = on > 0.02 ? on * day.at(o.x + ex, low + high, o.z + ez, o.row, o.k) : 0;
					deep[u] = 0.5 - 0.5 * nh;
				}
				// in its tuft those on top have the light of the sky, and with those on the sun's side the sun
				const sky = mix(0.22, 1, lift[i]) * (1 - 0.42 * deep[u]), on = tuft[u] * smooth(0.12 + 0.72 * lift[i] + 0.36 * (dx[i] * east + dz[i] * north) + 0.3 * (k[i] - 0.5));
				for (let q = 0; q < 3; q++) c[q] = mix(mix(DEEP[q], LEAF[q], sky), SUN[q], on);
				s.ink(d, c, a * mix(0.14 + 0.68 * sky, 0.97, on));
			}
		}
	}
}
