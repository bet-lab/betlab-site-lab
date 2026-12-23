// The fine lines and soft fields that lie under the dots of a scene, and the dots that fly from one place of it
// to another. A line keeps its points and glides to where they are sent, as a dot does.
import { clamp } from './math.js';
import { tint, type RGB, type Stipple } from './stipple.js';

const glide = (dt: number, pace: number) => 1 - Math.exp(-dt * pace);

/** A line through `n` points: its width (px), its colour, how strongly it shows (0…1), and how strongly at each point. */
export class Stroke {
	readonly x: Float32Array;
	readonly y: Float32Array;
	readonly tx: Float32Array;
	readonly ty: Float32Array;
	/** strength along the line, 1 unless set */
	readonly a: Float32Array;
	on = 0;
	ton = 0;
	pace = 5;
	/** the share of the line that is drawn, from its start */
	upto = 1;
	tupto = 1;
	/** where it is many short lines rather than one: how many points each of them has */
	cut = 0;
	/** the colour it goes to */
	tc: RGB;
	constructor(
		readonly n: number,
		public c: RGB,
		public w = 1
	) {
		this.x = new Float32Array(n);
		this.y = new Float32Array(n);
		this.tx = new Float32Array(n);
		this.ty = new Float32Array(n);
		this.a = new Float32Array(n).fill(1);
		this.tc = c;
	}
	to(i: number, x: number, y: number) {
		this.tx[i] = x;
		this.ty[i] = y;
	}
	/** sends every point where `at` says (u: 0…1 along the line) */
	way(at: (u: number, i: number) => readonly [number, number]) {
		for (let i = 0; i < this.n; i++) [this.tx[i], this.ty[i]] = at(i / (this.n - 1), i);
	}
	arrive() {
		this.x.set(this.tx);
		this.y.set(this.ty);
		this.on = this.ton;
		this.upto = this.tupto;
		this.c = this.tc;
	}
	go(dt: number): boolean {
		const { x, y, tx, ty, n } = this, k = glide(dt, this.pace), eo = this.ton - this.on, eu = this.tupto - this.upto;
		let far = Math.abs(eo) > 0.004 || Math.abs(eu) > 0.002;
		if (this.on < 0.004) {
			// out of sight it takes its new place at once
			x.set(tx);
			y.set(ty);
			this.c = this.tc;
		}
		if (this.c !== this.tc) this.c = Math.abs(this.c[0] - this.tc[0]) + Math.abs(this.c[2] - this.tc[2]) < 2 ? this.tc : tint(this.c, this.tc, k);
		this.on += eo * k;
		this.upto += eu * k;
		for (let i = 0; i < n; i++) {
			const ex = tx[i] - x[i], ey = ty[i] - y[i];
			x[i] += ex * k;
			y[i] += ey * k;
			if (!far && (ex > 0.1 || ex < -0.1 || ey > 0.1 || ey < -0.1)) far = true;
		}
		return far;
	}
}

/** A soft field between two edges of `n` points, one over the other unless said otherwise: a colour and a strength along each edge. */
export class Field {
	readonly x: Float32Array;
	readonly xlow: Float32Array;
	readonly top: Float32Array;
	readonly low: Float32Array;
	readonly ttop: Float32Array;
	readonly tlow: Float32Array;
	on = 0;
	ton = 0;
	pace = 5;
	constructor(
		readonly n: number,
		/** colour, and strength at the upper and at the lower edge */
		public c: RGB,
		public atop: number,
		public alow: number,
		public clow: RGB = c
	) {
		this.x = new Float32Array(n);
		this.xlow = new Float32Array(n);
		this.top = new Float32Array(n);
		this.low = new Float32Array(n);
		this.ttop = new Float32Array(n);
		this.tlow = new Float32Array(n);
	}
	to(i: number, x: number, top: number, low: number, xlow = x) {
		this.x[i] = x;
		this.xlow[i] = xlow;
		this.ttop[i] = top;
		this.tlow[i] = low;
	}
	arrive() {
		this.top.set(this.ttop);
		this.low.set(this.tlow);
		this.on = this.ton;
	}
	go(dt: number): boolean {
		const { top, low, ttop, tlow, n } = this, k = glide(dt, this.pace), eo = this.ton - this.on;
		let far = Math.abs(eo) > 0.004;
		this.on += eo * k;
		for (let i = 0; i < n; i++) {
			const et = ttop[i] - top[i], el = tlow[i] - low[i];
			top[i] += et * k;
			low[i] += el * k;
			if (!far && (et > 0.1 || et < -0.1 || el > 0.1 || el < -0.1)) far = true;
		}
		return far;
	}
}

export class Ink {
	strokes: Stroke[] = [];
	fields: Field[] = [];
	clear() {
		this.strokes = [];
		this.fields = [];
	}
	stroke(n: number, c: RGB, w = 1): Stroke {
		const s = new Stroke(n, c, w);
		this.strokes.push(s);
		return s;
	}
	/** a line that stays where it is */
	rule(pts: readonly (readonly [number, number])[], c: RGB, a: number, w = 1): Stroke {
		const s = this.stroke(pts.length, c, w);
		pts.forEach(([x, y], i) => s.to(i, x, y));
		s.ton = a;
		s.arrive();
		return s;
	}
	field(n: number, c: RGB, atop: number, alow: number, clow?: RGB): Field {
		const f = new Field(n, c, atop, alow, clow);
		this.fields.push(f);
		return f;
	}
	arrive() {
		for (const s of this.strokes) s.arrive();
		for (const f of this.fields) f.arrive();
	}
	go(dt: number): boolean {
		let far = false;
		for (const s of this.strokes) far = s.go(dt) || far;
		for (const f of this.fields) far = f.go(dt) || far;
		return far;
	}
}

/** Dots that fly. Each is drawn to its place as on a spring of its own, so that it can be sent elsewhere at any time
 *  without a jolt, and as long as it has far to go across it is lifted: a dot sent to another hour goes there in an arc. */
export class Flock {
	private readonly who: number[] = [];
	private readonly vx: number[] = [];
	private readonly vy: number[] = [];
	private readonly pull: number[] = [];
	/** how much of the way still to go it is lifted by, and the most, px */
	constructor(
		private readonly s: Stipple,
		public lift = 0.3,
		public most = 120
	) {}
	clear() {
		this.who.length = this.vx.length = this.vy.length = this.pull.length = 0;
	}
	/** a dot joins; `pull`: how quickly it goes (1/s) */
	add(i: number, pull: number) {
		this.who.push(i);
		this.vx.push(0);
		this.vy.push(0);
		this.pull.push(pull);
		this.s.led[i] = 1;
	}
	arrive() {
		const { s, who } = this;
		for (let j = 0; j < who.length; j++) {
			const i = who[j];
			s.x[i] = s.tx[i];
			s.y[i] = s.ty[i];
			s.dy[i] = this.vx[j] = this.vy[j] = 0;
		}
	}
	go(dt: number): boolean {
		const { s, who, vx, vy, pull, lift, most } = this, { x, y, tx, ty, dy } = s;
		let far = false;
		for (let j = 0; j < who.length; j++) {
			const i = who[j], w = pull[j], ex = tx[i] - x[i], ey = ty[i] - y[i];
			if (ex < 0.05 && ex > -0.05 && ey < 0.05 && ey > -0.05 && vx[j] < 1 && vx[j] > -1 && dy[i] > -0.05) continue;
			far = true;
			// a spring that does not swing past its place, in closed form
			const e = Math.exp(-w * dt), bx = vx[j] - w * ex, by = vy[j] - w * ey;
			x[i] = tx[i] + (-ex + bx * dt) * e;
			vx[j] = (bx - w * (-ex + bx * dt)) * e;
			y[i] = ty[i] + (-ey + by * dt) * e;
			vy[j] = (by - w * (-ey + by * dt)) * e;
			const up = Math.min(most, lift * Math.abs(tx[i] - x[i]));
			dy[i] += (-up - dy[i]) * (1 - Math.exp(-dt * w * 1.6));
		}
		return far;
	}
}
