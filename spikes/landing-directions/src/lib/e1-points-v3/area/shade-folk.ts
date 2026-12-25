// Who walks in the street, in dots of a photograph (shade-walkers.ts). Nearest of all walk always the same two: a mother
// and her daughter on the day the trees are planted, then when the girl has grown up, and then with the girl's own son.
// Those who pass by are others at each of these times, and the more shade there is, the more of them. In the sun they
// are red, in the shade pale. They stand before the street, so whatever lies behind them asks here what shows.
import { RED } from './build.js';
import type { Label } from './scene.js';
import { mix, smooth } from './math.js';
import { Plate } from './plate.js';
import type { Day } from './shade-day.js';
import type { Eye } from './shade-view.js';
import { WALKERS } from './shade-walkers.js';
import { tint } from './stipple.js';

/** the groups of the photograph */
const TODAY = 1, LATER = 2, LATEST = 3, YOUNG = 4, WORKER = 5, RIDER = 6;
/** how wide each is and how high, m */
const SIZE: readonly (readonly [number, number])[] = [[0, 0], [0.97, 1.95], [0.98, 1.64], [1.43, 1.62], [0.78, 1.68], [0.62, 1.71], [0.8, 1.61]];
/** how the photograph lies on its sheet: m to its width, and where the feet and the middle of everybody are */
const SHEET = 2.4, FEET = 0.9, MIDDLE = 0.35;
/** the years in which the two are seen to grow older, and how many that takes: between the places the control stops at */
const TURNS = [6.75, 21.75], TAKES = 1.5;
/** how high a line of their name is, how far over their heads it stands, and how far around it what
 *  lies behind comes back out of the dark, across and up, px */
const LINE = 19, OVER = 13, SOFT = [74, 34] as const;

/** how far to the east of the street's middle the two walk, m */
const WALK = 4.73;

/** by time what the name says, half its width, and how far it stands to the right of them, clear of the tree beside them, px */
type Name = { lines: string[]; half: number; by: number };
const NAMES: readonly Name[] = [
	{ lines: ['mother'], half: 84, by: 0 },
	{ lines: ['same'], half: 84, by: 0 },
	{ lines: ['grandson'], half: 114, by: 22 }
];
/** the same in a narrow window, in two lines, or the dark behind them would take the trunk of the nearest tree away */
const SHORT: readonly Name[] = [{ lines: ['mother1', 'mother2'], half: 42, by: 8 }, { lines: ['same1', 'same2'], half: 42, by: 8 }, { lines: ['grandson1', 'grandson2'], half: 68, by: 38 }];

/** Those who pass by: who of the photograph it is, at which of the three times (0, 1, 2), where, m, how large its dots
 *  are, whether it is turned the other way, and one dot of how many it takes where it is far. */
const PASS: readonly { like: number; time: number; x: number; z: number; size: number; turn?: boolean; every?: number }[] = [
	{ like: WORKER, time: 0, x: -5.6, z: 9.4, size: 0.72 },
	{ like: YOUNG, time: 0, x: 0.1, z: 15, size: 0.6 },
	{ like: RIDER, time: 0, x: 2.3, z: 11.6, size: 0.66 },
	{ like: YOUNG, time: 1, x: -7.3, z: 11.2, size: 0.68, turn: true },
	{ like: RIDER, time: 1, x: -2.1, z: 14.5, size: 0.6, turn: true },
	{ like: WORKER, time: 1, x: 6, z: 16.5, size: 0.56, turn: true },
	{ like: WORKER, time: 2, x: -7.6, z: 12.4, size: 0.64 },
	{ like: LATER, time: 2, x: -7.2, z: 19, size: 0.5, turn: true, every: 3 },
	{ like: RIDER, time: 2, x: 1.2, z: 17, size: 0.55 },
	{ like: YOUNG, time: 2, x: 7, z: 20.5, size: 0.52, turn: true },
	{ like: TODAY, time: 2, x: -6.1, z: 26, size: 0.42, every: 4 }
];
/** the first group of those who pass by */
const FIRST = 7;

/** The photograph with everybody who passes by as a group of its own, so that the same figure can stand elsewhere at
 *  another time, and turned the other way. */
export function cast(): Plate {
	const from = [0], { runs, x, y, tone } = WALKERS;
	for (const [, , n] of runs) from.push(from[from.length - 1] + n);
	const own = (like: number) => runs.findIndex((r) => r[1] === like), some = PASS.map((p) => Math.ceil(runs[own(p.like)][2] / (p.every ?? 1))), more = some.reduce((a, b) => a + b, 0);
	const plate = new Plate({ runs: [...runs, ...some.map((n, i) => [0, FIRST + i, n])], x: x + 'N'.repeat(more), y: y + 'N'.repeat(more), tone: tone + 'a'.repeat(more) }), { at, of } = plate;
	let to = from[from.length - 1];
	PASS.forEach(({ like, turn, every = 1 }, i) => {
		for (let k = 0; k < some[i]; k++, to++) {
			const j = from[own(like)] + k * every;
			at[2 * to] = turn ? 2 * MIDDLE - at[2 * j] : at[2 * j];
			at[2 * to + 1] = at[2 * j + 1];
			of.set([of[4 * j], FIRST + i, of[4 * j + 2], of[4 * j + 3]], 4 * to);
		}
	});
	return plate;
}

type One = { /** its group, and which figure of the photograph it is */ who: number; like: number; time: number; x: number; z: number; px: number; foot: number; m: number; /** how much of the sun it has; under 0: not told yet */ sun: number };

export class Folk {
	readonly all: One[] = [];
	private plate!: Plate;
	/** by place of the paper who is there, a bit for each */
	private sheet = new Uint32Array(0);
	private w = 0;
	private h = 0;
	private top = 0;
	/** how far up on the paper the highest of them comes */
	crest = 0;
	/** where their name stands, whoever they are just then: its middle and its top, px */
	private name = [0, 0];
	private names = NAMES;
	private soft: readonly [number, number] = SOFT;
	/** by group how much of what is behind it shows */
	private readonly off = new Float32Array(FIRST + PASS.length).fill(1);

	/** How large a metre may be at most where the two walk, px, for them to be whole at each of the three times: `room` px
	 *  from the point everything goes away to to the edge of the window; `side`: how far to the east the eye is, m. */
	static most(room: number, side: number) {
		return (room - 4) / (WALK - side + 0.5 * Math.max(SIZE[TODAY][0], SIZE[LATER][0], SIZE[LATEST][0]));
	}
	/** Sets them out, before the street that lies behind them is drawn. `near`: how far away the two walk, m; `size`: how large the dots are of which they are made; `tree`: where the
	 *  nearest tree beside them stands */
	lay(plate: Plate, eye: Eye, near: number, size: number, w: number, top: number, low: number, tree: readonly [number, number], small: boolean) {
		const h = Math.ceil(low - top) + 40;
		Object.assign(this, { plate, w: Math.ceil(w), h, top, sheet: new Uint32Array(Math.ceil(w) * h), names: small ? SHORT : NAMES, soft: small ? [46, 26] : SOFT });
		const { sheet } = this, half = new Float32Array(this.off.length), trunk = eye.at(tree[0], 0, tree[1])[0], thick = (0.45 * eye.f) / tree[1];
		this.all.length = 0;
		this.crest = Infinity;
		plate.by.fill(0);
		plate.other = tint(RED, [255, 176, 136], 0.5);
		const two = [TODAY, LATER, LATEST].map((like, time) => ({ like, who: like, time, x: WALK, z: near, size }));
		for (const { size: dot, ...p } of [...two, ...PASS.map((q, i) => ({ like: q.like, who: FIRST + i, time: q.time, x: q.x, z: q.z, size: size * q.size }))]) {
			const m = eye.f / p.z, [px, foot] = eye.at(p.x, 0, p.z), side = 0.5 * SIZE[p.like][0] * m;
			// nobody who passes by is cut by the edge of the window, or stands right behind that tree
			if (p.who >= FIRST && (px < side + 4 || px > w - side - 4 || (p.z > tree[1] && Math.abs(px - trunk) < side + thick))) continue;
			plate.lie(px - MIDDLE * SHEET * m, foot - FEET * SHEET * m, SHEET * m, dot, p.who);
			half[p.who] = Math.max(1.4, 0.036 * m);
			this.all.push({ ...p, px, foot, m, sun: -1 });
			this.crest = Math.min(this.crest, this.over(this.all[this.all.length - 1]) - this.soft[1]);
		}
		plate.each((x, y, g) => {
			const r = half[g];
			if (!r) return;
			const a = Math.max(0, Math.round(x - r)), b = Math.min(this.w - 1, Math.round(x + r)), c = Math.max(0, Math.round(y - r - top)), d = Math.min(h - 1, Math.round(y + r - top));
			for (let j = c; j <= d; j++) for (let i = a; i <= b; i++) sheet[j * this.w + i] |= 1 << g;
		});
	}
	/** who is at a place of the paper, a bit for each */
	readonly at = (x: number, y: number): number => {
		const i = Math.round(x), j = Math.round(y - this.top);
		return i < 0 || j < 0 || i >= this.w || j >= this.h ? 0 : this.sheet[j * this.w + i];
	};
	/** how much shows of something `z` m away behind those with these bits */
	readonly past = (who: number, z: number): number => {
		let a = 1;
		if (who) for (const o of this.all) if (who & (1 << o.who) && o.z < z - 0.05) a *= this.off[o.who];
		return a;
	};
	/** how much shows behind the name of the two: it stands in a dark that has no edge */
	private readonly free = (x: number, y: number) => {
		const { soft, tall } = this, u = Math.max(0, Math.abs(x - this.name[0]) - 0.72 * this.names[this.now].half) / soft[0], v = Math.max(0, Math.abs(y - this.name[1] - tall / 2) - tall / 2 + 5.5) / soft[1];
		return u > 1 || v > 1 ? 1 : 0.03 + 0.97 * smooth((Math.sqrt(u * u + v * v) - 0.22) / 0.78);
	};
	readonly shows = (x: number, y: number, z: number): number => this.past(this.at(x, y), z) * this.free(x, y);
	/** whether anybody, or a name, is within 6 px of a place */
	readonly near = (x: number, y: number) => !!(this.at(x, y) || this.at(x - 6, y) || this.at(x + 6, y) || this.at(x, y - 6) || this.at(x, y + 6)) || (Math.abs(x - this.all[0].px) < Math.max(...this.names.map((n) => 0.72 * n.half + n.by)) + this.soft[0] && y > this.crest && y < this.all[0].foot - 1.6 * this.all[0].m);
	/** how high the name is just now, px, and where it stands over somebody */
	private get tall() {
		return LINE * this.names[this.now].lines.length;
	}
	private over = (o: One) => o.foot - SIZE[o.like][1] * o.m - OVER - LINE * this.names[o.time].lines.length;
	/** the two, when the trees are `y` years old */
	grow(y: number) {
		const { by } = this.plate, [a, b] = TURNS.map((t) => smooth((y - t) / TAKES)), there = [1 - a, a * (1 - b), b];
		for (const o of this.all) {
			const on = there[o.time];
			by[4 * o.who] = on;
			// one goes to the right while the other comes from the left
			by[4 * o.who + 1] = (o.time === 0 || (o.time === 1 && y > 15) ? 0.3 : -0.3) * o.m;
			this.off[o.who] = 1 - on;
		}
		this.now = TURNS.findIndex((t) => y < t + TAKES / 2);
		if (this.now < 0) this.now = TURNS.length;
		const o = this.all.find((p) => p.who === TODAY + this.now)!, { by: right, half } = this.names[this.now];
		this.name = [Math.min(o.px + right, Math.max(o.px, this.w - half - 24), this.w - half - 10), this.over(o)];
	}
	/** which of the three times it is that they are seen at */
	private now = 0;
	/** who the two are, over their heads */
	labels(): Label[] {
		const [x, y] = this.name;
		return this.names[this.now].lines.map((text, i) => ({ key: `two${i}`, x, y: y + i * LINE, text, at: 'middle', kind: 'mark' }));
	}
	/** the sun on them; `k`: how fast it comes */
	light(day: Day, k: number) {
		const { by } = this.plate;
		for (const o of this.all) {
			const [w, h] = SIZE[o.like];
			let now = 0;
			for (const s of [-0.3, 0, 0.3]) for (const t of [0.3, 0.6, 0.92]) now += day.at(o.x + s * w, t * h, o.z) / 9;
			o.sun = o.sun < 0 ? now : mix(o.sun, now, k);
			by[4 * o.who + 3] = 0.92 * smooth(o.sun * 1.15);
		}
	}
	/** how much of a ray is left that ends at `x1`, `y1`, `z` m away: it does not go through anybody */
	ray(x0: number, y0: number, x1: number, y1: number, z: number): number {
		const [nx, ny] = this.name, { half } = this.names[this.now], at = ny + this.tall / 2;
		// nor through their name
		if (Math.abs(y1 - at) < this.tall / 2 + 3 && Math.abs(x1 - nx) < half + 6) return 0.1;
		let a = y1 < at ? 1 : mix(0.12, 1, smooth((Math.abs(x0 + ((x1 - x0) * (at - y0)) / (y1 - y0 || 1) - nx) - 0.8 * half) / (0.5 * this.soft[0])));
		// nor does it end on anybody it only passes by
		const who = this.at(x1, y1);
		if (who) for (const o of this.all) if (who & (1 << o.who)) a *= this.off[o.who];
		for (const o of this.all) {
			const [w, h] = SIZE[o.like], y = o.foot - 0.5 * h * o.m;
			if (o.z > z + 1.5 || y1 < o.foot - h * o.m || this.off[o.who] > 0.98) continue;
			const x = x0 + ((x1 - x0) * (Math.min(y, y1) - y0)) / (y1 - y0 || 1), d = smooth((Math.abs(x - o.px) / (0.5 * w * o.m) - 0.7) / 0.6);
			a *= mix(1, mix(0.1, 1, d), 1 - this.off[o.who]);
		}
		return a;
	}
}
