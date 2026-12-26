// How many degrees is a sweater worth? She sits and reads, and a hundred threads rise from her: the hundred watts a resting
// body makes, one thread each, combed at the top so that they can be counted. A bright line stands where as many leave as
// she makes. In a T-shirt in a cooler room more leave, in blue, from her bare arms, and pass the line; she puts the book
// down and folds her arms. The dots of her shirt become a sweater, the blue threads are cut, and she reads on. Where it is
// too warm the last of them turn red and break off over her. When she cleans her body makes two hundred, and the line moves.
// The reader sets the room; in rows over the control stands at which temperatures she is at ease in each of the three, which
// is also how one is chosen. Where the window is wide a list says by which four ways how much of it leaves.
import { AMBER, GLOW } from './build.js';
import { Gain } from './gain.js';
import type { Stroke } from './ink.js';
import { clamp, smooth } from './math.js';
import { type Label, type Numbers, Scene } from './scene.js';
import type { RGB } from './stipple.js';
import { DRESS, FACTS, feels, FROM, heating, leaves, TILL, ways, type Dress } from './sweater.js';
import { Folk, type Gesture } from './sweater-folk.js';
import { MOST, Threads } from './sweater-threads.js';
import { Rows } from './sweater-rows.js';

const LINE: RGB = [158, 174, 198], BLUE: RGB = [92, 150, 238], PALE: RGB = [168, 196, 232];
const REST = 23.5;
/** s: how long one way for the warmth to leave is told of, and how long until the next */
const TOLD = 3.1, NEXT = 3.9;
/** px: from one way in the list to the next */
const WAY = 23;

export class Sweater extends Scene {
	readonly range = {
		min: FROM,
		max: TILL,
		step: 0.5,
		start: 26.5,
		rest: REST,
		time: 5,
		stops: [[26.5, 3], [REST, 3.2, 0], [REST, 4, 1], [19, 2.8, 1], [19, 4.4, 2], [19, 1.8, 1], [REST, 0, 1]] as [number, number, number?][],
		marks: [14, 16, 18, 20, 22, 24, 26, 28],
		middle: true
	};
	override readonly picks = DRESS;
	override pick = 1;
	private readonly folk = new Folk();
	private readonly threads = new Threads();
	private readonly rows = new Rows();
	private readonly gains = [new Gain('ease', AMBER, { tone: 'warm' }), new Gain('cost', AMBER, { tone: 'warm' })];
	private small = false;
	private wide = false;
	private made!: Stroke;
	private halo!: Stroke;
	private box = { row: 0, ground: 0, m: 1, sits: 0, stands: 0, end: 0 };
	/** where the four ways are listed, with what leaves by each */
	private list: { x: number; y: number; w: number } | null = null;
	private first = true;
	private more = false;
	private age = 0;
	/** s: how long the reader has let it be; the threads first have to come up */
	private calm = 0;
	private tells = 0;
	/** whether the threads still wait to be seen for the first time */
	private held = false;

	lay(w: number, pad: number, small: boolean, tall: number) {
		const { dots: s, ink } = this, inner = w - 2 * pad, end = pad + inner, wide = !small && inner >= 1080;
		s.clear();
		ink.clear();
		this.flock.clear();
		Object.assign(this, { small, wide, first: true, above: wide ? 36 : 0 });
		this.heading = this.list = null;
		if (wide) {
			const step = 44, h = clamp(tall, 640, 960), foot = h - 36, low = foot - 26 - 34, ys = [2, 1, 0].map((r) => low - r * step), ground = ys[0] - 40, row = 32;
			const size = Math.round(clamp(Math.min(inner * 0.034, tall * 0.07), 36, 60)), left = Math.min(size * 9.7, 640);
			this.heading = { x: pad, y: -6, w: left, size };
			const x0 = pad + left + 24, m = Math.min((ground - row - 46) / 1.52, 0.46 * (end - x0)), mid = x0 + (end - x0) * 0.205, side = 250;
			this.box = { row, ground, m, sits: mid - 0.03 * m, stands: mid + 0.6 * m, end };
			ink.rule([[pad, ground], [end, ground]], LINE, 0.4);
			this.threads.lay(ink, x0, end, row, ground + 12, m, false);
			this.folk.lay(s, this.box.sits, ground + 12, m);
			const col = clamp(inner * 0.18, 226, 336);
			this.gains[0].lay(ink, pad, ground - 128, col, false);
			this.gains[1].lay(ink, end - col, ground - 128, col, false);
			this.list = { x: end - col, y: ground - 158 - 5 * WAY, w: col };
			this.rail = { x: pad + side, w: inner - side - 10 };
			this.rows.lay(s, ink, this.rail.x, this.rail.w, ys, foot - 13, false);
			this.row = { x: pad, y: ys[0] - step / 2, w: side - 20, step };
			this.knob = { x: pad, y: foot - 32, w: inner - 10, h: 68, side };
			this.height = h;
		} else {
			// the picture is under its words: the comb goes over the whole width, and she sits and stands under its middle
			const row = small ? 60 : 42, m = small ? clamp(inner * 0.57, 170, 230) : clamp(inner * 0.31, 215, 262), ground = Math.round(row + (small ? 40 : 46) + 1.52 * m), floor = ground + (small ? 8 : 12);
			this.threads.lay(ink, pad, end, row, floor, m, small);
			const { threads } = this;
			this.box = { row, ground, m, sits: Math.max(threads.end(50) + 0.1 * m, pad + 0.64 * m), stands: threads.end(100) + 0.02 * m, end };
			ink.rule([[pad, ground], [end, ground]], LINE, 0.4);
			this.folk.lay(s, this.box.sits, floor, m);
			if (small) {
				// each name over its strokes, the control under them, and under that what is gained
				const step = 68, top = ground + 14, inset = 20, ys = [0, 1, 2].map((r) => top + r * step + 53), y = top + 3 * step + 6, h = 104;
				this.rail = { x: pad + inset, w: inner - 2 * inset };
				this.rows.lay(s, ink, this.rail.x, this.rail.w, ys, y + h - 48, true);
				this.row = { x: pad, y: top, w: inner, step };
				this.knob = { x: pad, y, w: inner, h, inset };
				const at = y + h + 28;
				this.gains.forEach((g, i) => g.lay(ink, pad + (i * (inner + 20)) / 2, at, (inner - 20) / 2, true));
				this.height = at + Gain.tall(true) + 18;
			} else {
				const step = 44, side = 200, ys = [0, 1, 2].map((r) => ground + 40 + r * step), foot = ys[2] + 60, gap = 22, col = Math.min(196, (end - this.box.stands - 0.42 * m - gap) / 2);
				this.rail = { x: pad + side, w: inner - side - 10 };
				this.rows.lay(s, ink, this.rail.x, this.rail.w, ys, foot - 13, false);
				this.row = { x: pad, y: ys[0] - step / 2, w: side - 16, step };
				this.knob = { x: pad, y: foot - 32, w: inner - 10, h: 68, side };
				this.gains.forEach((g, i) => g.lay(ink, end - (2 - i) * col - (1 - i) * gap, ground - 118, col, true, 'name'));
				this.height = foot + 36;
			}
		}
		this.halo = ink.stroke(10, GLOW, small ? 10 : 20);
		this.made = ink.stroke(10, GLOW, small ? 1.6 : 2.2);
		this.halo.pace = this.made.pace = 4;
		for (let i = 0; i < 10; i++) {
			const u = i / 9;
			this.made.a[i] = 1 - smooth((u - 0.45) / 0.55);
			this.halo.a[i] = smooth(u * 5) * (1 - smooth((u - 0.2) / 0.8));
		}
		this.made.ton = 1;
		this.halo.ton = 0.17;
	}
	private get dress(): Dress {
		return DRESS[this.pick];
	}
	private get gesture(): Gesture {
		return `${this.dress}-${feels(this.dress, this.v)}`;
	}
	/** on a phone the line of the two hundred stands so far to the right that its name goes over the others */
	private get over() {
		return this.small && this.dress === 'clean';
	}
	private kept(v = this.v) {
		// what a T-shirt would let out over what leaves her now; it is named where she is at ease, and so drawn only there
		return this.dress === 'sweater' && feels('sweater', v) === 'fine' ? leaves('tee', v) : 0;
	}
	aim(v: number) {
		if (v !== this.v || this.was !== this.pick) {
			// what was being told of is broken off, and the next time it is the next one's turn
			if (this.age > 0.8) this.tells = (this.tells + 1) % 4;
			this.calm = this.age = 0;
		}
		this.v = v;
		const { dots: s, folk, threads, rows, box, first, dress } = this, is = this.gesture, { made } = FACTS[dress], out = leaves(dress, v), dons = !first && this.was === 0 && this.pick === 1;
		if (first || is !== folk.is) {
			folk.stand(dress === 'clean' ? box.stands : box.sits);
			folk.aim(s, is, first);
		}
		threads.aim(folk.outline(is), dress === 'clean' ? box.stands : box.sits, out, made, ways(dress, v), this.kept(), dons, first);
		const x = threads.end(made), top = box.row - (this.over ? 52 : this.small ? 12 : 18), foot = box.row + (this.small ? 60 : 118);
		for (let i = 0; i < 10; i++) {
			this.made.tx[i] = this.halo.tx[i] = x;
			this.made.ty[i] = this.halo.ty[i] = top + ((foot - top) * i) / 9;
		}
		rows.aim(s, v, this.pick);
		this.gains[0].aim((FACTS[dress].ease - FROM) / (TILL - FROM));
		// (less heating is a gain only as long as she is at ease)
		const cleans = dress === 'clean', lacks = leaves('sweater', v) - 100, saves = feels(dress, v) === 'fine' && heating(v) < 0;
		this.gains[1].light(cleans ? BLUE : saves ? AMBER : PALE, cleans ? (lacks > 0 ? 'cold' : 'warm') : saves ? 'warm' : 'pale');
		this.gains[1].aim(cleans ? Math.max(0, lacks) / 100 : (100 + heating(v)) / 100);
		this.was = this.pick;
		this.first = false;
	}
	private was = -1;
	live(dt: number, still: boolean, soon = dt) {
		const { threads, folk, dots } = this;
		if (this.fresh && !still && !this.held) {
			this.held = true;
			threads.hold();
		}
		// the threads wait until somebody sees them
		const waits = this.fresh && !still, went = folk.live(dots, dt, still, soon);
		// one of the four ways at a time, once the reader has let go
		this.calm = this.fresh ? -2.4 : this.calm + dt;
		this.age = still || this.calm < 1.5 ? 0 : this.age + dt;
		if (this.age > NEXT) {
			this.age = 0;
			this.tells = (this.tells + 1) % 4;
		}
		const on = still ? 0 : smooth(this.age / 0.4) * (1 - smooth((this.age - TOLD) / 0.4));
		this.more = threads.live(waits ? 0 : dt, still, waits ? 0 : soon, folk, on > 0 ? this.tells : -1, on) || went;
		this.says = on > 0.35;
	}
	private says = false;
	go(dt: number): boolean {
		return super.go(dt) || this.more;
	}
	arrive() {
		super.arrive();
		this.threads.arrive(this.folk);
		this.held = false;
	}
	labels(): Label[] {
		const { small, box, threads, dress, v, pick } = this, { made } = FACTS[dress], out = leaves(dress, v), kept = this.kept(), line = threads.end(made), y = box.row - (small ? 34 : 42), side = line + (small ? 7 : 11), feel = feels(dress, v), list: Label[] = [];
		list.push({ key: 'made', x: line - (small ? 7 : 11), y: this.over ? y - 22 : y, text: small && (this.over || line < 162) ? 'makes' : 'made', kind: small ? 'mark' : 'name', at: 'end' });
		// what a thread is, where there is room for it: over them, or at the far end of the comb
		const far = !small && made === 100 && line - threads.at(0) < 322;
		list.push({ key: 'one', x: far ? box.end : threads.at(0) - 2, y: y + (small ? -22 : 1), text: small ? 'each' : 'one', kind: 'mark', at: far ? 'end' : 'start' });
		if (feel === 'cold') list.push({ key: 'more', x: side, y, text: this.over ? 'plus' : 'more', kind: small ? 'mark' : 'name', tone: 'cold' });
		else if (feel === 'hot') list.push({ key: 'less', x: this.over ? line - 7 : side, y, text: 'less', kind: small ? 'mark' : 'name', at: this.over ? 'end' : 'start', tone: 'red' });
		else if (kept > Math.max(out, made)) list.push({ key: 'kept', x: threads.end(Math.max(out, made)) + (small ? 7 : 11), y: small ? y : y + 1, text: 'kept', kind: 'mark', tone: 'cold' });
		return [...list, ...this.rows.labels(pick), ...this.gains.flatMap((g) => g.labels())];
	}
	private told: Label[] = [];
	private seen = '';
	along(): Label[] {
		const { says, tells, threads, dress, v, box, small, list } = this;
		if (list) {
			// the whole list, the way that is told of lit; there is no room for it beside the most threads there can be
			const now = `${dress} ${v} ${says ? tells : -1} ${list.x} ${list.y}`;
			if (now === this.seen) return this.told;
			this.seen = now;
			if (threads.edge(list.y) > list.x - 14) return (this.told = []);
			const { x, y, w } = list, by = ways(dress, v);
			this.told = [{ key: 'ways', x, y: y - 3, text: 'ways', kind: 'name' }];
			by.forEach((n, k) => {
				const at = y + WAY * (k + 1), tone = says && tells === k ? 'warm' : undefined;
				this.told.push({ key: `to${k}`, x, y: at, text: `to${k}`, kind: 'mark', tone }, { key: `n${k}`, x: x + w, y: at, text: '', says: `${n}\u00a0W`, kind: 'mark', at: 'end', tone });
			});
			return this.told;
		}
		if (!says) return [];
		// at the end of the threads, or on a phone in the room beside her
		if (small) {
			const x = Math.max(box.end - 122, dress === 'clean' ? box.stands + 0.31 * box.m : 0);
			return [{ key: 'way', x, y: box.ground - 84, text: `way${tells}`, w: box.end - x, kind: 'mark', tone: 'warm' }];
		}
		const to = Math.max(leaves(dress, v), FACTS[dress].made, this.kept());
		const x = threads.end(to) + 16;
		return to > MOST - 30 ? [] : [{ key: 'way', x, y: box.row + 8, w: Math.max(92, box.end - x), text: `way${tells}`, kind: 'name', tone: 'warm' }];
	}
	numbers(): Numbers {
		const { v, dress, pick } = this, out = leaves(dress, v), { made, ease } = FACTS[dress], w = ways(dress, v), feel = feels(dress, v);
		return { v, pick, small: +this.small, out, made, ease, over: out - made, feel: feel === 'cold' ? -1 : feel === 'hot' ? 1 : 0, kept: this.kept() - out, heat: heating(v), sits: leaves('sweater', v) - 100, w0: w[0], w1: w[1], w2: w[2], w3: w[3] };
	}
}
