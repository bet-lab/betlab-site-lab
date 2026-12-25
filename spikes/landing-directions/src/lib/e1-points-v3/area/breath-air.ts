// The air of the classroom. What somebody has breathed out are red dots, each for the same few litres: they leave a
// mouth, rise with its warmth, spread evenly through the room and go where the air goes out. As many are there as the
// room holds at that minute. Fresh air comes in as fine threads, cold and blue, and is warm where it has been warmed.
import { DOWN, freshIn, OUTLET, USED, usedOut, type Way } from './breath-unit.js';
import { flow, type P3 } from './breath-view.js';
import { D, H, HEAD, HIGH, LOW2, PANES, Room, SILL, TOP2, W } from './breath-room.js';
import type { Ink, Stroke } from './ink.js';
import { clamp, mix, seeded, smooth } from './math.js';
import type { Box } from './quarter-pen.js';
import { rich, tint, type RGB, type Stipple } from './stipple.js';

const OLD: RGB = tint([236, 92, 66], [255, 150, 110], 0.16), COLD: RGB = [104, 168, 240], WARM = rich([255, 170, 96], 1.15), PALE: RGB = [150, 170, 200];
/** s: how long a breath takes to its place in the room, and out of it; how long one stays when the air is changed all the time */
const IN = 1.2, OUT = 1.5, STAY = 7;
/** m: how far away a dot has the size it is given; and nearer than what there is none: it would seem to hang before the room */
const NEARBY = 5, NEAREST = 2.4;
/** how the room is aired */
export const SHUT = 0, BREAKS = 1, ONE = 2, BOTH = 3, FANNED = 4;

type Thread = { line: Stroke; of: number; /** how much of it shows at each place, with everybody there and without those who go */ all: Float32Array; stay: Float32Array; at: number; speed: number; /** which part of the whole way it is */ from: number; part: number };

export class Air {
	private s!: Stipple;
	private room!: Room;
	private first = 0;
	/** how many dots there are, how many litres each is, and the most the room ever holds */
	private n = 0;
	private home!: Float32Array;
	private from!: Uint8Array;
	/** 0: not there, 1: at its place; and while it leaves, how far it has gone */
	private life!: Float32Array;
	private left!: Float32Array;
	private exit!: Uint8Array;
	private k!: Float32Array;
	private small = false;
	/** the dots are there in turn: from the `tail`th to the `lead`th */
	private lead = 0;
	private tail = 0;
	private now = 0;
	private t = 0;
	private threads: Thread[] = [];
	/** the way a breath takes that goes out, worked out anew for each */
	private readonly path = new Float32Array(24);
	private places = 0;
	/** how many are on their way out: the more there are, the fainter each, since they all go through one opening */
	private going = 0;
	/** the air as a whole: a faint red all through the room, as strong as it is old */
	private haze!: Stroke;
	/** where a word stands in the room, px: the air goes round it */
	private word: Box = { x0: 0, y0: 0, x1: 0, y1: 0 };
	private readonly off = (x: number, y: number) => clamp(Math.max(this.word.x0 - x, x - this.word.x1, this.word.y0 - y, y - this.word.y1) / 9);

	lay(s: Stipple, ink: Ink, room: Room, most: number, small: boolean, word: Box) {
		Object.assign(this, { s, room, small, word });
		const next = seeded(12), n = (this.n = Math.ceil(most * 1.16) + 60);
		this.home = new Float32Array(3 * n);
		this.from = new Uint8Array(n);
		this.life = new Float32Array(n);
		this.left = new Float32Array(n);
		this.exit = new Uint8Array(n);
		this.k = new Float32Array(n);
		// it lies over the heads, thins out to both sides and is densest where the room is deepest; over the ceiling there is none
		const { eye, sight } = room, [ax, ay] = eye.at([W / 2, D, 1.35]), reach = 0.82 * eye.s, haze = (this.haze = ink.stroke(25, OLD, 0.42 * eye.s));
		haze.way((u) => [ax + (2 * u - 1) * reach, ay + 0.05 * eye.s]);
		for (let i = 0; i < haze.n; i++) haze.a[i] = smooth(1 - Math.abs((2 * i) / (haze.n - 1) - 1)) * sight.shown(haze.tx[i], haze.ty[i]);
		haze.arrive();
		this.first = s.n;
		// spread so that any run of them fills the room evenly (Roberts’ sequence in three dimensions)
		const g = 1.2207440846;
		for (let i = 0, j = 1; i < n; j++) {
			const x = 0.1 + (W - 0.2) * ((0.5 + j / g) % 1), y = 0.12 + (D - 0.24) * ((0.5 + j / g ** 2) % 1), z = 0.06 + (H - 0.14) * ((0.5 + j / g ** 3) % 1), [px, py] = eye.at([x, y, z]);
			// near the eye much of the room lies before the ceiling: a dot there would seem to hang over the room
			if (room.under(px, py) < 5 || eye.far(x, y) < NEAREST) continue;
			this.home.set([x, y, z], 3 * i);
			let best = 0, far = Infinity;
			room.mouths.forEach((at, m) => {
				const d = Math.hypot(at[0] - x, at[1] - y) + 0.6 * next();
				if (d < far) [best, far] = [m, d];
			});
			this.from[i] = best;
			this.k[i] = next();
			s.put(0, 0, 1, OLD, 0, this.k[i], 60);
			i++;
		}
		this.lead = this.tail = this.now = 0;
		this.lines(ink);
	}
	private lines(ink: Ink) {
		const { room, small } = this, next = seeded(5), any = (a: number, b: number) => a + (b - a) * next(), { eye, sight } = room;
		this.threads = [];
		const add = (pts: readonly (readonly number[])[], of: number, light: (u: number, p: number[]) => [RGB, number][], w: number, speed: number, open = false) => {
			const p = flow(pts, small ? 4 : pts[1][1] < 4.6 ? 7 : 5), last = p.length - 1, at = next();
			for (let c = 0; c < light(0, p[0]).length; c++) {
				// only as far as it has any light of this colour
				const how = p.map((q, i) => light(i / last, q)[c][1] * smooth((i / last) * 7) * smooth((1 - i / last) * 5) * room.through(q as unknown as P3)), from = Math.max(0, how.findIndex((a) => a > 0.004) - 1);
				let to = last;
				while (to > from + 1 && how[to - 1] <= 0.004) to--;
				const n = to - from + 1, line = ink.stroke(n, light(0, p[0])[c][0], w), all = new Float32Array(n), stay = new Float32Array(n);
				line.pace = 3;
				for (let i = 0; i < n; i++) {
					const [x, y, far] = eye.at(p[from + i] as unknown as P3), a = how[from + i] * sight.shown(x, y) * (open ? 1 : this.off(x, y));
					line.to(i, x, y);
					all[i] = open || !sight.all.hides(x, y, far) ? a : 0;
					stay[i] = open || !sight.stay.hides(x, y, far) ? a : 0;
				}
				line.arrive();
				this.threads.push({ line, of, all, stay, at, speed, from: from / last, part: (n - 1) / last });
			}
		};
		// from cold to warm on its way through the room
		const warms = (from: number, to: number, strong: number) => (u: number): [RGB, number][] => {
			const k = smooth((u - from) / (to - from));
			return [[COLD, strong * (1 - k)], [WARM, 0.55 * strong * k]];
		};
		const wide = small ? 1 : 1.25, many = small ? 3 : 6;
		// all the windows wide open: the cold falls in and runs over the floor, low
		for (const [a, b] of PANES)
			for (let i = 0; i < many; i++) {
				const y = mix(a + 0.12, b - 0.12, (i + 0.5) / many), z = any(1.02, 1.6), long = any(3.2, 6.9), side = any(-0.5, 0.5);
				add([[-1.0, y + 0.1, z + 0.15], [-0.1, y, z], [0.45, y, z - 0.35], [1.05, y + 0.2 * side, 0.42], [long * 0.5, y + 0.5 * side, 0.12], [long, y + side, 0.1]], BREAKS, warms(0.42, 0.95, 0.95), wide, any(0.55, 0.8));
			}
		// one window, tilted: over its upper edge and down behind it
		const fall = (y: number, of: number, long: number, side: number) => {
			const z = HEAD - any(0.04, 0.1);
			add([[-0.7, y + 0.08, z + 0.05], [-0.05, y, z], [0.34, y, z - 0.22], [0.5, y, 1.35], [0.62, y, 0.62], [1.15, y + 0.2 * side, 0.16], [long, y + side, 0.12]], of, warms(0.45, 0.9, 0.95), wide, any(0.35, 0.5));
		};
		const [a1, b1] = PANES[1];
		for (let i = 0; i < 1.6 * many; i++) fall(mix(a1 + 0.1, b1 - 0.1, (i + 0.5) / (1.6 * many)), ONE, any(2.2, 5.2), any(-1.1, 1.1));
		// both sides: in at the windows, across, and out at the top of the other wall
		for (const [a, b] of PANES)
			for (let i = 0; i < many; i++) {
				const y = mix(a + 0.1, b - 0.1, (i + 0.5) / many), [c, d] = HIGH[Math.min(2, Math.floor(clamp((y - 0.6) / 7.6, 0, 0.99) * 3))], to = any(c + 0.12, d - 0.12), z = HEAD - any(0.03, 0.1), out = any(LOW2 + 0.1, TOP2 - 0.05);
				// at a height of its own through the room: where the eye looks along the room, all of one height would run into one
				const up = (i + any(0.2, 0.8)) / many;
				const pts: P3[] = [[-0.7, y + 0.08, z + 0.05], [-0.05, y, z], [0.36, y, z - 0.25], [0.6, y, 1.25], [1.2, y, mix(0.5, 1.0, up)], [2.9, mix(y, to, 0.3), mix(0.75, 1.75, up)], [4.7, mix(y, to, 0.62), mix(1.2, 2.2, up)], [6.2, mix(y, to, 0.9), mix(1.75, 2.4, up)], [W - 0.2, to, out], [W + 0.75, to, out + 0.1]], speed = any(0.3, 0.42);
				// one that would lie before the ceiling is left out, as the dots are there
				if (pts.slice(5, 8).every((p) => room.under(eye.at(p)[0], eye.at(p)[1]) > 8)) add(pts, BOTH, warms(0.32, 0.62, 0.8), wide, speed);
			}
		// the unit: cold up to where the streams cross, warm from there on; what goes out leaves its warmth there
		const pass = ({ pts, warm, lit }: Way, cold: RGB, w: number, strong: number, soft = false) => add(pts.map((q, i) => [...q, warm[i], lit[i]]), FANNED, (_, q) => {
			const k = clamp(q[3]), a = strong * Math.max(0, q[4]) * (soft ? clamp((0.7 - q[4]) * 8) : 1);
			return [[cold, a * (1 - k)], [WARM, a * k]];
		}, w, 0.3, true);
		for (const k of small ? [-1, 0, 1] : [-1, -0.5, 0, 0.5, 1]) {
			pass(freshIn(k), COLD, small ? 0.9 : 1.2, 1);
			pass(usedOut(k), PALE, small ? 0.9 : 1.2, 1);
		}
		// and how the two shine through the case
		pass(freshIn(0), COLD, small ? 9 : 20, 0.5, true);
		pass(usedOut(0), PALE, small ? 9 : 20, 0.4, true);
		// a square outlet sends the air out to all sides, and it sinks as it goes
		for (const y of DOWN)
			for (let i = 0, n = small ? 4 : 8; i < n; i++) {
				const w = ((i + any(0.2, 0.8)) / n) * 2 * Math.PI, far = any(0.9, 1.5), [dx, dy] = [far * Math.cos(w), far * Math.sin(w)], { x, z } = OUTLET;
				add([[x + 0.06 * dx, y + 0.06 * dy, z], [x + 0.25 * dx, y + 0.25 * dy, z - 0.1], [x + 0.66 * dx, y + 0.66 * dy, z - 0.32], [x + dx, y + dy, z - any(0.7, 0.95)]], FANNED, () => [[WARM, 0.55]], wide, any(0.4, 0.55));
			}
	}
	/** where a breath that is `i`th goes out from where it is, by how the room is aired: writes its way, says how many places */
	private way(i: number, how: number, x: number, y: number, z: number): number {
		const k = this.k[i];
		this.places = 0;
		this.by(x, y, z);
		if (how === FANNED) {
			const a = ((k * 7) % 1) - 0.5, b = ((k * 13) % 1) - 0.5;
			this.by(USED[0][0] + 1.1 * a, USED[0][1] + 0.4 + 0.9 * b, 1.75 + 0.4 * a * b);
			for (let i = 0; i < USED.length; i++) this.by(USED[i][0] + (i ? 0 : 0.4 * a), USED[i][1] + (i ? 0 : 0.5 * b), USED[i][2] + (i ? 0.1 * b : 0));
		} else if (how === BOTH) {
			const pane = HIGH[Math.min(2, Math.floor(clamp((y - 0.8) / 7.2, 0, 0.99) * 3))], to = mix(pane[0] + 0.1, pane[1] - 0.1, k);
			this.by(mix(x, W, 0.7), mix(y, to, 0.7), mix(z, 2.1, 0.7));
			this.by(W, to, 2.25);
			this.by(W + 0.7, to, 2.4);
		} else {
			const pane = PANES[how === ONE ? 1 : Math.min(3, Math.floor(clamp(y / D, 0, 0.99) * 4))], to = mix(pane[0] + 0.1, pane[1] - 0.1, k), up = how === BREAKS ? mix(1.7, HEAD - 0.08, (k * 7) % 1) : how === ONE ? HEAD - 0.05 : mix(SILL, HEAD, (k * 7) % 1);
			this.by(mix(x, 0, 0.7), mix(y, to, 0.7), mix(z, up, 0.7));
			this.by(0, to, up);
			this.by(-0.8, to, up + 0.18);
		}
		return this.places;
	}
	private by(x: number, y: number, z: number) {
		const n = 3 * this.places++, p = this.path;
		p[n] = x;
		p[n + 1] = y;
		p[n + 2] = z;
	}
	/** `dots`: as many as there are now; `out`: how far those who go are gone; `airs`: how strongly each way of airing
	 *  works; `soon`: how many s those that come and go go on. Says whether any of them are still on their way. */
	live(dt: number, dots: number, how: number, out: number, airs: readonly number[], still: boolean, soon = dt): boolean {
		const { s, room, n, home, life, left, exit, from, k, first } = this, { eye, sight } = room;
		this.t += dt;
		const { t } = this;
		if (still) {
			this.now = dots;
			this.tail = 0;
			this.lead = dots;
			for (let i = 0; i < n; i++) {
				life[i] = i < dots ? 1 : 0;
				left[i] = 0;
			}
		} else if (soon > 0) {
			// what comes and what goes, and a little of both all the time
			const most = Math.max(500, 0.5 * n), d = clamp(dots - this.now, -1.4 * most * soon, most * soon), turn = (this.now / STAY) * dt;
			this.now += d;
			this.lead += Math.max(0, d) + turn;
			this.tail = this.lead - this.now;
		}
		this.haze.on = this.haze.ton = 0.2 * clamp(this.now / (0.86 * n));
		const thin = clamp(170 / (this.going + 1), 0.13, 1);
		let coming = 0;
		this.going = 0;
		const size = 1.55 * (eye.s / 616) ** 0.55, lead = Math.floor(this.lead), tail = Math.floor(this.tail);
		for (let i = 0; i < n; i++) {
			// whether its turn is on: some number j ≡ i (mod n) lies between the two
			const on = lead - 1 - ((((lead - 1 - i) % n) + n) % n) >= tail, d = first + i;
			if (soon > 0 && !still) {
				if (left[i] > 0) {
					left[i] += soon / (OUT * (0.75 + 0.5 * k[i]));
					if (left[i] >= 1) left[i] = life[i] = 0;
				} else if (on) life[i] = Math.min(1, life[i] + soon / (IN * (0.7 + 0.6 * k[i])));
				else if (life[i] > 0) {
					left[i] = 1e-3;
					exit[i] = how;
				}
			}
			if (life[i] <= 0) {
				s.a[d] = s.ta[d] = 0;
				continue;
			}
			// at its place it sways, on its way there it comes from a mouth and rises first
			const f = k[i] * 6.283;
			if (life[i] < 1) coming++;
			let x = home[3 * i] + 0.07 * Math.sin(t * 0.7 + f), y = home[3 * i + 1] + 0.07 * Math.sin(t * 0.5 + 2 * f), z = home[3 * i + 2] + 0.05 * Math.sin(t * 0.6 + 3 * f), a = 1;
			if (life[i] < 1) {
				const m = room.mouths[from[i]], mx = m[0], my = m[1], mz = m[2], u = life[i], v = 1 - u, ux = mx + 0.25 * (k[i] - 0.5), uy = my + 0.3, uz = Math.min(H - 0.15, mz + 0.75 + 0.4 * k[i]), p = v * v * v, q = 3 * v * v * u, r = 3 * v * u * u, w = u * u * u;
				const cx = mix(ux, x, 0.45), cy = mix(uy, y, 0.45), cz = mix(uz, Math.max(z, uz), 0.5);
				x = p * mx + q * ux + r * cx + w * x;
				y = p * my + q * uy + r * cy + w * y;
				z = p * mz + q * uz + r * cz + w * z;
				a = smooth(u * 5);
			}
			let inside = false, up = false;
			if (left[i] > 0) {
				const n = this.way(i, exit[i], x, y, z), u = left[i] ** 1.5, at = u * (n - 1), j = Math.min(n - 2, Math.floor(at)), k = at - j, p = this.path;
				x = mix(p[3 * j], p[3 * j + 3], k);
				y = mix(p[3 * j + 1], p[3 * j + 4], k);
				z = mix(p[3 * j + 2], p[3 * j + 5], k);
				a *= exit[i] === SHUT ? 1 - smooth(left[i] * 1.6) : 1 - smooth((left[i] - 0.72) / 0.28);
				this.going++;
				if (exit[i] === FANNED) a *= mix(1, thin, smooth(u * 5));
				// in the case and its pipe there is no more of it than a glimmer
				up = exit[i] === FANNED && at > 1;
				inside = up && at > 2 && at < 5;
				if (inside) a *= 0.4;
			}
			const [px, py, far] = eye.at([x, y, z]), near = NEARBY / far;
			let see = sight.shown(px, py) * (up ? 1 : this.off(px, py)) * (inside ? 1 : (up ? 1 : clamp(room.under(px, py) / 9)) * (x < 0 || x > W ? room.through([x, y, z]) : 1));
			if (see && !inside) {
				see *= sight.all.hides(px, py, far) ? (out > 0 && !sight.stay.hides(px, py, far) ? out : 0) : 1;
				if (see && airs[FANNED] > 0 && sight.over.hides(px, py, far)) see *= 1 - airs[FANNED];
			}
			s.r[d] = s.tr[d] = size * Math.min(near, 1.8) ** 0.95 * (0.82 + 0.36 * k[i]);
			s.set(d, px, py, a * see * mix(0.4, 0.92, clamp((near - 0.45) / 0.55)));
		}
		for (const { line, of, all, stay, at, speed, from, part } of this.threads) {
			const on = airs[of];
			line.on = line.ton = on;
			if (on <= 0.003) continue;
			const m = line.n;
			for (let i = 0; i < m; i++) {
				const u = from + (part * i) / (m - 1), go = still ? 0.35 : (((t * speed + at - u) % 1) + 1) % 1, glow = still ? 0.45 : (1 - go) ** 3;
				line.a[i] = mix(all[i], stay[i], out) * (0.32 + 0.93 * glow);
			}
		}
		return !still && (this.going > 0 || coming > 0 || Math.abs(dots - this.now) > 0.5);
	}
}
