// She who lives in the room, in dots (sweater-who.ts): she reads, folds her arms where she is cold, tugs at her collar where
// she is warm, or cleans. Every dot of her has its place in each gesture. When the sweater goes on, her head, her legs and
// the hands that hold the book stay as they are, and the dots of her shirt and arms become the sweater, from the neck down.
// From her outline in each gesture come the places her warmth leaves her at.
import { clamp, mix, smooth } from './math.js';
import { tint, type RGB, type Stipple } from './stipple.js';
import type { Dress, Feel } from './sweater.js';
import { WHO } from './sweater-who.js';

/** the light of what a dot is of: hair, skin, T-shirt, sweater, trousers and slippers, book, chair, vacuum cleaner */
const LIGHT: RGB[] = [[198, 212, 232], [255, 200, 160], [240, 246, 255], [255, 232, 194], [208, 198, 182], [226, 212, 188], [150, 120, 98], [206, 218, 234]];
const SKIN = 1, TONES = 11;
const BLUISH: RGB = [120, 164, 236], FLUSH: RGB = [255, 128, 96];
type Group = keyof typeof WHO;
const GROUPS: Group[] = ['chair', 'book', 'legs', 'top', 'head', 'vac'];
/** which gesture each of those after the first was written from */
const FROM: Record<Group, number[]> = { chair: [0], book: [0, 0, 0], legs: [0, 0, 0, 0, 3], head: [0, 0, 0, 0, 3], top: [0, 0, 0, 0, 3, 3, 3, 6], vac: [0, 0] };
type Shape = { x: Int16Array; y: Int16Array; tone: Uint8Array; of: Uint8Array };

const letter = (c: number) => c - 33 - (c > 39 ? 1 : 0) - (c > 92 ? 1 : 0);
/** a row of whole numbers, each written by how far it is from the one before it */
function read(s: string, n: number): Int16Array {
	const out = new Int16Array(n);
	for (let i = 0, j = 0, at = 0; i < n; i++) {
		let v = letter(s.charCodeAt(j++));
		if (v === 89) {
			v = letter(s.charCodeAt(j)) * 91 + letter(s.charCodeAt(j + 1)) - 4096;
			j += 2;
		} else v -= 44;
		out[i] = at += v;
	}
	return out;
}
function shapes(g: Group): Shape[] {
	const out: Shape[] = [];
	for (const [i, [x, y, kind]] of (WHO[g] as readonly (readonly [string, string, string])[]).entries()) {
		const n = kind.length, s: Shape = { x: read(x, n), y: read(y, n), tone: new Uint8Array(n), of: new Uint8Array(n) }, was = out[FROM[g][i]];
		for (let k = 0; k < n; k++) {
			const v = letter(kind.charCodeAt(k));
			s.of[k] = v % 8;
			s.tone[k] = v >> 3;
			if (i) {
				s.x[k] += was.x[k];
				s.y[k] += was.y[k];
			}
		}
		out.push(s);
	}
	return out;
}

/** which shape of each group a gesture is made of; none where it has none */
type Pose = Partial<Record<Group, number>>;
export type Gesture = `${Dress}-${Feel}`;
const POSES: Record<Gesture, Pose> = {
	'tee-fine': { chair: 0, book: 0, legs: 0, top: 0, head: 0 },
	'tee-cold': { chair: 0, book: 1, legs: 1, top: 1, head: 1 },
	'tee-hot': { chair: 0, book: 2, legs: 2, top: 2, head: 2 },
	'sweater-fine': { chair: 0, book: 0, legs: 0, top: 3, head: 0 },
	'sweater-cold': { chair: 0, legs: 1, top: 4, head: 1 },
	'sweater-hot': { chair: 0, book: 2, legs: 2, top: 5, head: 2 },
	'clean-fine': { legs: 3, top: 6, head: 3, vac: 0 },
	'clean-cold': { legs: 3, top: 6, head: 3, vac: 0 },
	'clean-hot': { legs: 4, top: 7, head: 4, vac: 1 }
};
/** m: where her mouth is, and how high her chin */
const MOUTH: Record<string, readonly [number, number]> = { 'tee-fine': [0.06, 1.054], 'tee-cold': [-0.039, 1.035], 'tee-hot': [0.1, 1.083], 'clean-fine': [-0.069, 1.341], 'clean-hot': [0.025, 1.392] };

/** the cells her outline is found on, m and how many */
const CELL = 0.012, ACROSS = 134, UP = 138;
const cell = (x: number, y: number) => {
	const c = Math.round(x / CELL) + (ACROSS >> 1), r = Math.round(y / CELL);
	return c < 0 || r < 0 || c >= ACROSS || r >= UP ? -1 : r * ACROSS + c;
};
export type Place = {
	/** m from the middle of the chair and from the floor */
	x: number;
	y: number;
};
export type Outline = {
	/** bare skin below the chin, from above downwards */
	skin: Place[];
	mouth: Place;
	/** m: how far to the left and to the right what rises from her sets out */
	from: number;
	till: number;
	/** whether a place is hers, and whether it is hers or that of what she holds */
	is: (x: number, y: number) => boolean;
	/** m: how far she comes at a height, to the left (−1) or to the right */
	side: (y: number, to: number) => number;
	hides: (x: number, y: number) => boolean;
};

/** s: how long the sweater takes to go on, and any other gesture */
const DON = 1.3, TURN = 0.16;

export class Folk {
	private readonly had = {} as Record<Group, Shape[]>;
	private readonly lines = new Map<Gesture, Outline>();
	private from = {} as Record<Group, number>;
	/** by dot: how long until it goes to where it is sent, s */
	private wait = new Float32Array(0);
	private waits = false;
	private put = { x: 0, y: 0, m: 1, size: 1 };
	is: Gesture = 'tee-fine';
	/** how much she goes to and fro, 0…1 */
	private sways = 0;
	private shapes(g: Group) {
		return (this.had[g] ??= shapes(g));
	}
	private each(use: (g: Group, i: number, k: number) => void) {
		for (const g of GROUPS) for (let k = 0, n = this.shapes(g)[0].x.length; k < n; k++) use(g, this.from[g] + k, k);
	}
	/** `x`, `y`: where the middle of the chair and the floor are, px; `m`: px to a metre */
	lay(s: Stipple, x: number, y: number, m: number) {
		this.put = { x, y, m, size: Math.max(0.86, m / 262) };
		const first = s.n;
		for (const g of GROUPS) {
			this.from[g] = s.n;
			const { of } = this.shapes(g)[0];
			for (let k = 0; k < of.length; k++) s.put(x, y, 0.6, LIGHT[of[k]], 0, (k * 0.618034) % 1, 5.5 + 3 * ((k * 0.618034) % 1));
		}
		this.wait = new Float32Array(s.n);
		this.first = first;
	}
	private first = 0;
	/** where she stands: she steps aside from the chair to clean */
	stand(x: number) {
		this.put.x = x;
	}
	private send(s: Stipple, g: Group, i: number, k: number) {
		const { x, y, m, size } = this.put, at = POSES[this.is][g];
		if (at === undefined) {
			s.ta[i] = 0;
			return;
		}
		const shape = this.shapes(g)[at], tone = shape.tone[k] / (TONES - 1), of = shape.of[k], feel = this.is.split('-')[1];
		let c = LIGHT[of];
		const px = shape.x[k] / 1000, py = shape.y[k] / 1000;
		if (of === SKIN) {
			// only the hands and the tip of the nose go blue, only the cheeks go red
			if (feel === 'cold') c = tint(c, BLUISH, g === 'top' ? 0.2 : 0.08);
			else if (feel === 'hot') c = tint(c, FLUSH, g === 'head' ? 0.38 : 0.1);
		}
		// the back of the chair is behind her
		const seen = g === 'chair' && this.outline(this.is).hides(px, py) ? 0 : 1;
		s.tx[i] = x + px * m;
		s.ty[i] = y - py * m;
		s.tr[i] = mix(0.56, 0.96, tone) * size;
		s.ink(i, c, (g === 'chair' ? 0.8 : 1) * mix(0.26, 1, tone ** 0.8) * seen);
	}
	aim(s: Stipple, is: Gesture, first: boolean) {
		const was = this.is, dons = !first && was.split('-')[0] !== is.split('-')[0] && !is.startsWith('clean') && !was.startsWith('clean');
		this.is = is;
		const top = this.shapes('top')[POSES[is].top!];
		this.each((g, i, k) => {
			this.wait[i] = first ? 0 : dons ? (g === 'top' ? 0.12 + DON * clamp((1.02 - top.y[k] / 1000) / 0.52) : 0.02 + 0.5 * TURN * s.k[i]) : TURN * s.k[i];
			if (first) this.send(s, g, i, k);
		});
		this.waits = !first;
		this.clock = 0;
	}
	/** how long ago she was sent, s */
	private clock = 0;
	private t = 0;
	/** whether any of it has not set out yet, or she has not come to rest */
	live(s: Stipple, dt: number, still: boolean, soon: number): boolean {
		if (this.waits) {
			const was = this.clock;
			this.clock += soon;
			let more = false;
			this.each((g, i, k) => {
				const w = this.wait[i];
				if (still ? w >= 0 : w >= was && w < this.clock) this.send(s, g, i, k);
				else if (w >= this.clock) more = true;
			});
			this.waits = more && !still;
		}
		// she pushes and draws the cleaner; her feet stay where they are
		this.t += still ? 0 : dt;
		const to = this.is.startsWith('clean') && !still ? 1 : 0, was = this.sways;
		this.sways = still ? 0 : was + (to - was) * (1 - Math.exp(-soon * 2.2));
		if (this.sways > 0.002 || was > 0.002) {
			const at = this.push * this.put.m;
			for (const g of ['legs', 'top', 'head', 'vac'] as const) {
				const shape = this.shapes(g)[POSES[this.is][g] ?? 0];
				for (let k = 0, i = this.from[g]; k < shape.x.length; k++, i++) s.dx[i] = at * this.gives(g, shape.x[k] / 1000, shape.y[k] / 1000);
			}
		}
		return this.waits || (!still && Math.abs(to - this.sways) > 0.002);
	}
	/** m: how far she has pushed */
	get push() {
		return -0.05 * this.sways * Math.sin(this.t * 1.7);
	}
	/** how much of that a place of her goes along with */
	private gives(g: Group, x: number, y: number) {
		return g === 'vac' ? 1 - 0.35 * smooth(y / 0.9) : g === 'legs' ? 0.3 * smooth(y / 0.9) : mix(0.3, 0.62, smooth((0.02 - x) / 0.2));
	}
	/** how far a place of her outline, so high up, has gone with her, m */
	goes(y: number) {
		return this.sways > 0.002 ? this.push * 0.36 * smooth(y / 0.9) : 0;
	}

	outline(is: Gesture): Outline {
		let o = this.lines.get(is);
		if (!o) this.lines.set(is, (o = this.find(is)));
		return o;
	}
	private find(is: Gesture): Outline {
		const her = new Uint8Array(ACROSS * UP), all = new Uint8Array(ACROSS * UP), pose = POSES[is], cleans = is.startsWith('clean');
		for (const g of GROUPS) {
			const at = pose[g];
			if (at === undefined || g === 'chair') continue;
			const { x, y } = this.shapes(g)[at];
			for (let k = 0; k < x.length; k++)
				for (let r = -2; r <= 2; r++)
					for (let c = -2; c <= 2; c++) {
						const q = r * r + c * c > 4 ? -1 : cell(x[k] / 1000 + c * CELL, y[k] / 1000 + r * CELL);
						if (q < 0) continue;
						all[q] = 1;
						if (g !== 'book' && g !== 'vac') her[q] = 1;
					}
		}
		// what is all but closed in is closed
		for (const of of [her, all])
			for (let turn = 0; turn < 4; turn++)
				for (let q = ACROSS; q < of.length - ACROSS; q++) if (!of[q] && [1, -1, ACROSS, -ACROSS].filter((d) => of[q + d]).length > 2) of[q] = 1;
		const [mx, my] = MOUTH[(cleans ? (is === 'clean-cold' ? 'clean-fine' : is) : is.replace('sweater', 'tee')) as Gesture], chin = my - 0.06, low = cleans ? 0.5 : 0.56;
		const side = (py: number, to: number) => {
			const r = Math.round(py / CELL);
			let c = to < 0 ? 0 : ACROSS - 1;
			while (c >= 0 && c < ACROSS && !her[r * ACROSS + c]) c -= to < 0 ? -1 : 1;
			return c < 0 || c >= ACROSS ? 0 : (c - (ACROSS >> 1)) * CELL;
		};
		// along her back to her shoulder, evenly drawn
		const up: Place[] = [];
		for (let r = Math.round(low / CELL); r < Math.round((chin - 0.02) / CELL); r++) up.push({ x: side(r * CELL, 1), y: r * CELL });
		const behind = up.map(({ y }, i) => {
			const near = up.slice(Math.max(0, i - 4), i + 5);
			return { x: near.reduce((a, p) => a + p.x, 0) / near.length, y };
		});
		const { x, y, of } = this.shapes('top')[pose.top!], skin: Place[] = [];
		for (let k = 0; k < x.length; k++) if (of[k] === SKIN && y[k] / 1000 < chin) skin.push({ x: x[k] / 1000, y: y[k] / 1000 });
		// where all but her face is covered it goes over her collar and her shoulders
		const bare = skin.length > 90 && !cleans ? skin : behind.filter((p) => p.y > chin - 0.24);
		bare.sort((a, b) => b.y - a.y);
		const { x: lx } = this.shapes('legs')[pose.legs!];
		let from = 9, till = -9;
		for (const v of lx) from = Math.min(from, v / 1000);
		for (const p of behind) till = Math.max(till, p.x);
		const at = (m: Uint8Array) => (px: number, py: number) => {
			const q = cell(px, py);
			return q >= 0 && !!m[q];
		};
		return { skin: bare, mouth: { x: mx, y: my }, from: cleans ? -0.1 : from + 0.07, till: cleans ? 0.14 : till - 0.03, is: at(her), side, hides: at(all) };
	}
}
