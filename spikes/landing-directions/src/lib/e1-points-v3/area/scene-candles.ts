// How many candles warm a room? Two straight axes: across, how many candles there are, which is the line of the control
// itself; up, how warm the room is, from the 0 °C of the air outside, on which everything stands, to a bright line at
// 20 °C. Every candle that burns lifts the room by a step and stands on it, so that they climb a stair; those that do not
// burn wait on the ground. How high a step is depends on how the candle is used: burnt as gas in a boiler, as electricity
// in a heater, or as electricity in a heat pump, which brings heat up from the air outside, seen as it rises under every
// step. The stairs of the other ways stay as thin lines, and over the bright line stands with how many candles each of
// them gets there. At the left one candle is seen from close by, with what it is used in and what it does there; at the
// right stands who lives in the room.
import { AMBER, GLOW, RED } from './build.js';
import { BIG, HALF, HALF_BIG, WAX } from './candles-wax.js';
import { ALL, COUNT, OWN, PUMPS, RISE, share, temp, WARM, WAYS } from './candles.js';
import { Device } from './candles-device.js';
import { Candle } from './candles-wick.js';
import { Folk } from './candles-folk.js';
import { Gain } from './gain.js';
import type { Stroke } from './ink.js';
import { clamp, mix, seeded, smooth } from './math.js';
import { type Label, type Numbers, Scene } from './scene.js';
import { tint, type RGB } from './stipple.js';

const LINE: RGB = [158, 174, 198];
const COLD: RGB = [98, 146, 212], AIR: RGB = [92, 146, 222];
const WARMTH = tint(AMBER, GLOW, 0.14);
/** the colour of heat by how warm it is, from the air outside to a warm room */
const HEAT = Array.from({ length: 65 }, (_, i) => tint(AIR, WARMTH, smooth((i / 64 - 0.12) / 0.8)));
const heat = (t: number) => HEAT[Math.round(64 * clamp(t / WARM))];
/** which of the candles stands where, and which are turned the other way */
const LOOKS = [0, 1, 2, 3, 4, 5, 6, 7, 1, 4, 0, 6, 3], TURNED = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1], STRETCH = [1, 1, 1, 1, 1, 1, 1, 1, 1.05, 0.93, 0.95, 1.03, 0.94];
/** how fast a dot of heat comes up, px/s */
const CLIMB = 74;

export class Candles extends Scene {
	readonly range = { min: 1, max: ALL, step: 1, start: 1, rest: 4, time: 5.6, even: true, stops: [[1, 3.4, 0], [ALL, 4, 0], [4, 4, 0], [4, 0, PUMPS]] as [number, number, number][], marks: Array.from({ length: ALL }, (_, i) => i + 1), middle: true };
	override readonly picks = WAYS;
	/** once the room is warm there is nothing for another candle to do */
	override get limit() {
		return COUNT[this.pick];
	}
	private readonly gains = [new Gain('use', AMBER, { tone: 'warm', was: 'red' }), new Gain('room', AMBER, { tone: 'warm' })];
	/** what of the usefulness is used up, beside what is left of it */
	private spent!: Stroke;
	private small = false;
	private wide = false;
	private right = 0;
	/** the first candle's place and how far apart they stand, px; the ground, and px to a degree */
	private box = { x: 0, p: 1, floor: 0, deg: 1, col: 0, left: 0, m: 560, head: 48 };
	/** what the large candle and she stand on */
	private under = 0;
	private candles: Candle[] = [];
	private one = new Candle();
	private readonly device = new Device();
	private readonly folk = new Folk();
	/** the dots of the heat in the room: where they are, how high (°C) and over which candle */
	private field: { i: number; t: number; of: number; a: number; dx: number }[] = [];
	private rising: { i: number; tail: Stroke; of: number; k: number; dx: number }[] = [];
	/** by way its stair, and where it gets to the line */
	private stairs: Stroke[] = [];
	private ends: number[] = [];
	private leads: Stroke[] = [];
	private stair!: Stroke;
	private level!: Stroke;
	private glow!: Stroke;
	/** the light along the line once the room is warm */
	private shine!: Stroke;
	private split!: Stroke;
	/** of every candle how high it stands (°C) and how fast that changes, how strongly it burns, how much of a whole one is burnt */
	private up = new Float32Array(ALL);
	private vel = new Float32Array(ALL);
	private lit = new Float32Array(ALL);
	/** how much each of them stands out: the last one that was lit does, with what it adds to the room */
	private told = new Float32Array(ALL);
	/** the height of a step, °C, and how much of the heat pump there is, as they show */
	private rise = 0;
	private pumped = 0;
	private going = true;
	private t = 0;

	private readonly px = (k: number) => this.box.x + k * this.box.p;
	private readonly py = (t: number) => this.box.floor - t * this.box.deg;

	lay(w: number, pad: number, small: boolean, tall: number) {
		const { ink, dots: s } = this, inner = w - 2 * pad, end = pad + inner, wide = !small && inner >= 1080, next = seeded(5);
		s.clear();
		ink.clear();
		this.flock.clear();
		Object.assign(this, { small, wide, right: end, going: true, says: w > 900 ? 250 : 210, foot: w > 900 ? 97 : 99 });
		this.up.fill(-1);
		const col = wide ? clamp(inner * 0.18, 226, 300) : 0;
		// the words at the left, the stair between them and the numbers; in a narrow window the stair by itself
		let x = pad + (small ? 13 : 178), last = end - (small ? 13 : 50), floor = 0, head = small ? 124 : 122;
		this.heading = null;
		this.row = { x: pad, y: small ? -8 : 0, w: inner };
		if (wide) {
			const at = { x: pad, y: -6, w: clamp(inner * 0.3, 340, 430), size: Math.round(clamp(Math.min(inner * 0.0335, tall * 0.066), 34, 54)) };
			this.heading = at;
			const need = this.measure(at) - 6;
			this.row = { x: pad, y: need + 10, w: at.w + 20 };
			floor = Math.max(tall - 116, need + 246);
			x = pad + at.w + 52;
			last = end - col - 72;
			head = 48;
			// steps that grow wide do so away from the words that stand beside the first of them
			const p = (last - x + 32) / (ALL - 0.5);
			if (p > 64) x += p / 2 - 32;
		}
		const p = (last - x) / (ALL - 1), m = small ? 400 : clamp(p * 11.5, 440, 740), fire = 0.041 * m, line = Math.round(head + 0.122 * m + fire + 4);
		if (!wide) floor = line + (small ? 330 : 400);
		this.box = { x, p, floor, deg: (floor - line) / WARM, col, left: pad, m, head };
		this.spare = [];
		const { px, py } = this, edge = x - p / 2, far = last + p / 2;
		this.rail = { x, w: last - x };
		this.knob = small ? { x: pad, y: floor + 54, w: inner, h: 112, inset: x - pad } : { x: pad, y: floor + 8, w: last - pad, h: 108, side: x - pad };
		const foot = floor + (small ? 192 : 116);
		// in a narrow window what one candle does and who lives in the room stand under the stair, on a ground of their own
		this.under = wide ? floor : foot + (small ? 188 : 236);
		this.height = wide ? foot : small ? this.under + 24 + Gain.tall(true) : this.under + 14;

		// the air outside, under the ground
		for (let y = floor + 6, j = 0; y < floor + 28; y += 5.6, j++) for (let q = edge + (j % 2) * 3; q < far; q += 6.4) s.put(q + 3 * (next() - 0.5), y + 2.6 * (next() - 0.5), small ? 0.7 : 0.8, AIR, 0.5 * (0.4 + 0.6 * next()) * (1 - (y - floor) / 40), next());
		const ground = ink.rule(Array.from({ length: 41 }, (_, i) => [mix(pad, end, i / 40), floor]), LINE, 0.62);
		for (let i = 0; i < 41; i++) ground.a[i] = smooth((i / 40) * 12) * smooth(((40 - i) / 40) * 12);
		if (!wide) {
			const low = ink.rule(Array.from({ length: 41 }, (_, i) => [mix(pad, end, i / 40), this.under]), LINE, 0.62);
			low.a.set(ground.a);
		}

		// the heat in the room
		this.field = [];
		const cell = small ? 5.4 : 6.6;
		for (let y = floor - 4, j = 0; y > line + 1; y -= cell * 0.88, j++)
			for (let q = edge + (j % 2 ? cell / 2 : 0); q < far; q += cell) {
				const dx = q + cell * 0.6 * (next() - 0.5), dy = y + cell * 0.6 * (next() - 0.5), of = clamp(Math.floor((dx - edge) / p), 0, ALL - 1);
				this.field.push({ i: s.put(dx, dy, (small ? 0.8 : 1) + 0.32 * next(), heat((floor - dy) / this.box.deg), 0, next(), 30), t: (floor - dy) / this.box.deg, of, a: 0.62 + 0.38 * next(), dx: Math.abs(dx - px(of)) });
			}
		// what a heat pump brings up from outside
		this.rising = [];
		for (let k = 0; k < COUNT[PUMPS]; k++) for (let j = 0, all = small ? 9 : 15; j < all; j++) this.rising.push({ i: s.put(0, 0, small ? 1.1 : 1.5, AIR, 0, 0.5, 60), tail: ink.stroke(5, AIR, small ? 1.1 : 1.5), of: k, k: ((j + 0.5 * next()) / all + 0.37 * k) % 1, dx: (((j * 0.618034 + 0.13 * k) % 1) - 0.5) * (p - 8) });

		// the stairs of all the ways, and that of the limit
		this.stairs = RISE.map((r, j) => {
			const n = COUNT[j], l = ink.stroke(2 * n + 1, LINE, 1);
			l.to(0, edge, floor);
			for (let k = 0; k < n; k++) {
				l.to(2 * k + 1, edge + k * p, py(Math.min(WARM, (k + 1) * r)));
				l.to(2 * k + 2, edge + (k + 1) * p, py(Math.min(WARM, (k + 1) * r)));
			}
			l.arrive();
			return l;
		});
		const dash = small ? 5 : 7, dashes = Math.floor((floor - line) / dash), limit = ink.rule(Array.from({ length: 2 * dashes }, (_, i) => [edge, floor - (Math.floor(i / 2) + 0.5 * (i % 2)) * dash]), GLOW, 0.5);
		limit.cut = 2;
		this.leads = [1, ...COUNT].map((n) => ink.rule([[px(n - 1), head], [px(n - 1), line - 5]], LINE, 0));
		this.ends = [1, ...COUNT].map((n) => s.put(px(n - 1), line, 2.6, GLOW, 0.95));
		// a warm room
		this.shine = ink.stroke(21, AMBER, small ? 30 : 46);
		this.shine.way((u) => [mix(edge, far, u), line]);
		for (let i = 0; i < 21; i++) this.shine.a[i] = smooth(i / 4) * smooth((20 - i) / 4);
		this.glow = ink.rule(Array.from({ length: 21 }, (_, i) => [mix(edge, far, i / 20), line]), GLOW, 0.16, small ? 9 : 14);
		for (let i = 0; i < 21; i++) this.glow.a[i] = smooth(i / 3) * smooth((20 - i) / 3);
		ink.rule([[edge, line], [far, line]], GLOW, 0.95, small ? 1.2 : 1.5);
		this.stair = ink.stroke(2 * ALL + 2, GLOW, small ? 1.4 : 1.8);
		this.level = ink.stroke(61, GLOW, 1.1);
		this.split = ink.stroke(2 * COUNT[PUMPS], GLOW, 1);
		this.split.cut = 2;

		// the candles, their flames over all of them
		this.candles = LOOKS.map((look, k) => {
			const c = new Candle();
			c.wax(s, WAX[look], { m, half: HALF, flip: !!TURNED[k], stretch: STRETCH[k], own: (k * 0.618034 + 0.1) % 1, size: small ? 0.74 : clamp(m / 560, 0.9, 1.25) });
			return c;
		});
		// its flame ends under the row to choose from
		const near = wide ? Math.min(980, (floor - this.row.y - 44 - 22) / 0.268) : small ? 610 : 800;
		this.one = new Candle();
		this.one.wax(s, BIG, { m: near, half: HALF_BIG, wide: true, own: 0.4, size: small ? 0.8 : clamp((1.3 * near) / 980, 1, 1.3) });
		for (const c of this.candles) c.light(ink, fire, small ? 54 : 84, false);
		this.one.light(ink, 0.25 * this.one.tall, small ? 200 : 330, true);

		const { under } = this;
		this.device.lay(s, ink, pad + (small ? 198 : 88), under - 1, small ? [98, 92, 74] : [100, 150, 120], small ? 0.68 : 1);
		this.spent = ink.stroke(2, RED, 2.4);
		this.spent.pace = 6;
		if (wide) {
			const at = end - col;
			this.gains[0].lay(ink, at, -6, col, false);
			this.gains[1].lay(ink, at, line - 8, col, false);
			this.bar = { x: at, y: 71, w: col };
			this.folk.lay(s, at + 0.5 * col, floor - 2, Math.min(168, (floor - line - 140) / 1.66), 1);
		} else {
			const each = small ? (inner - 24) / 2 : inner * 0.29, y = small ? under + 24 : under - 118, at = small ? pad : pad + inner * 0.36;
			this.gains[0].lay(ink, at, y, each, true, small ? 'mark' : 'name');
			this.gains[1].lay(ink, small ? end - each : pad + inner * 0.7, y, small ? each : inner * 0.16, true, small ? 'mark' : 'name');
			this.bar = { x: at, y: y + 53, w: each };
			this.folk.lay(s, end - (small ? 46 : 44), under - 2, small ? 100 : 124, small ? 0.68 : 0.92);
		}
	}
	/** the line of the usefulness that is left */
	private bar = { x: 0, y: 0, w: 1 };
	/** how wide the words may be that say what one of them does: two lines of them stand over its number */
	private says = 250;
	/** how far under the ground the control's own numbers have their name */
	private foot = 97;

	aim(v: number) {
		const { pick } = this, now = temp(pick, v), n = Math.min(v, COUNT[pick]);
		this.v = v;
		this.going = true;
		this.stairs.forEach((l, j) => {
			l.tc = j === pick ? tint(LINE, GLOW, 0.5) : LINE;
			l.ton = j === pick ? 0.6 : 0.26;
		});
		this.leads.forEach((l, j) => (l.ton = j === pick + 1 && n === COUNT[pick] ? 0 : j === pick + 1 ? 0.5 : 0.26));
		this.level.tc = now >= WARM ? WARMTH : tint(COLD, GLOW, 0.3);
		this.level.ton = 0.6;
		this.shine.ton = now >= WARM ? 0.2 : 0;
		this.gains[1].light(now >= WARM ? AMBER : COLD, now >= WARM ? 'warm' : 'cold');
		this.gains[1].aim(now / WARM);
		const kept = share(pick, v);
		this.gains[0].aim(kept);
		const { bar } = this;
		this.spent.to(0, bar.x + kept * bar.w + 3, bar.y);
		this.spent.to(1, bar.x + bar.w, bar.y);
		this.spent.ton = 0.75;
		this.folk.aim(this.dots, now);
	}

	/** The line of how warm the room is, from the last step to the number at the right. It goes with the step. */
	private lead(dt: number, jump: boolean, n: number, now: number) {
		const { box, px, py, wide, top, level } = this, e = Math.exp(-5.6 * dt);
		let far = false;
		[now, px(n - 1) + box.p / 2].forEach((to, j) => {
			const d = top[2 * j] - to, b = top[2 * j + 1] + 5.6 * d, near = jump || (Math.abs(d) < 0.004 * (j ? 20 : 1) && Math.abs(top[2 * j + 1]) < 0.02 * (j ? 20 : 1));
			top[2 * j] = near ? to : to + (d + b * dt) * e;
			top[2 * j + 1] = near ? 0 : (top[2 * j + 1] - 5.6 * b * dt) * e;
			far ||= !near;
		});
		const [t, , from] = top, till = px(ALL - 1) + box.p / 2;
		level.way((u) => (!wide ? [mix(from, till, u), py(t)] : u < 0.7 ? [mix(from, till, u / 0.7), py(t)] : [mix(till, this.right - box.col - 10, (u - 0.7) / 0.3), mix(py(t), py(WARM) + 40, smooth((u - 0.7) / 0.3))]));
		level.x.set(level.tx);
		level.y.set(level.ty);
		return far;
	}
	/** how warm it shows the room, °C, and where it begins, px, each with how fast that changes */
	private readonly top = new Float64Array(4);

	/** the candles on their way to where they stand now; whether any still is */
	private move(dt: number, still: boolean) {
		const { up, vel, lit, told, pick, v } = this, n = Math.min(v, COUNT[pick]);
		let far = false;
		const jump = still || up[0] < 0;
		for (let k = 0; k < ALL; k++) {
			const to = k < n ? temp(pick, k + 1) : 0, on = k < n ? 1 : 0, last = k === n - 1 ? 1 : 0;
			if (jump) {
				up[k] = to;
				vel[k] = 0;
				lit[k] = on;
				told[k] = last;
				continue;
			}
			told[k] += (last - told[k]) * (1 - Math.exp(-dt * 6));
			if (Math.abs(last - told[k]) < 0.01) told[k] = last;
			else far = true;
			// a spring that does not swing past its place, in closed form
			const w = 5.6 - 0.16 * Math.abs(k - n), e = Math.exp(-w * dt), d = up[k] - to, b = vel[k] + w * d;
			up[k] = to + (d + b * dt) * e;
			vel[k] = (vel[k] - w * b * dt) * e;
			lit[k] += (on - lit[k]) * (1 - Math.exp(-dt * (on ? 7 : 9)));
			if (Math.abs(up[k] - to) > 0.004 || Math.abs(vel[k]) > 0.02 || Math.abs(on - lit[k]) > 0.004) far = true;
			else {
				up[k] = to;
				lit[k] = on;
			}
		}
		const k = jump ? 1 : 1 - Math.exp(-dt * 5), pumps = pick === PUMPS ? 1 : 0;
		this.rise = mix(this.rise || RISE[pick], RISE[pick], k);
		this.pumped = mix(this.pumped, pumps, k);
		return this.lead(dt, jump, n, temp(pick, v)) || far || Math.abs(this.rise - RISE[pick]) > 0.004 || Math.abs(this.pumped - pumps) > 0.004;
	}
	/** the heat under the stair, the brighter the nearer to a flame, in slabs of one candle each */
	private fill() {
		const s = this.dots, { up, lit, told, rise, box } = this, half = 2.2 / box.deg;
		for (const { i, t, of, a, dx } of this.field) {
			const d = up[of] - t, on = d <= 0 ? 0 : smooth(d / 0.35) * smooth(lit[of] * 1.6);
			if (on <= 0) {
				s.a[i] = s.ta[i] = 0;
				continue;
			}
			const slab = Math.floor(t / rise), seam = Math.min(t - slab * rise, (slab + 1) * rise - t), near = Math.exp(-(((d * box.deg) / 44) ** 2) - (dx / 34) ** 2);
			s.a[i] = s.ta[i] = on * a * smooth(seam / half) * Math.min(1, 0.44 + 0.16 * (t / WARM) + 0.5 * near + 0.6 * (told[slab] ?? 0));
		}
	}
	live(dt: number, still: boolean, soon = dt) {
		const { box, up, lit, px, py } = this, s = this.dots;
		if (!still) this.t += dt;
		const moved = this.going || still;
		if (moved) {
			this.going = this.move(soon, still);
			this.fill();
		}
		this.candles.forEach((c, k) => c.draw(px(k), py(up[k]), lit[k], this.t, still ? 99 : soon, this.told[k], moved));
		this.one.draw(box.left + (this.small ? 26 : 36), this.under, 1, this.t, soon, 0, moved);
		if (this.device.draw(this.pick, this.t, soon, still)) this.going = true;
		const { stair } = this, edge = box.x - box.p / 2;
		stair.x[0] = stair.tx[0] = edge;
		stair.y[0] = stair.ty[0] = box.floor;
		let upto = 1;
		for (let k = 0; k < ALL; k++) {
			for (const e of [0, 1]) {
				const i = 2 * k + 1 + e;
				stair.x[i] = stair.tx[i] = edge + (k + e) * box.p;
				stair.y[i] = stair.ty[i] = py(up[k]);
				stair.a[i] = clamp(lit[k]);
			}
			if (lit[k] > 0.02) upto = 2 * k + 3;
		}
		stair.upto = stair.tupto = (upto - 1) / (stair.n - 1);
		stair.on = stair.ton = 0.9;
		// what comes up from outside
		const own = OWN * this.pumped, low = box.floor + 24;
		for (const r of this.rising) {
			const top = py(up[r.of] - own), long = low - top, u = still ? r.k : (r.k + (this.t * CLIMB) / Math.max(60, long)) % 1, y = low - u * long, full = r.of < COUNT[PUMPS] - 1 || r.k < 0.4 ? 1 : 0;
			const a = this.pumped * lit[r.of] * full * smooth(u * 9) * smooth((1 - u) * 7);
			s.set(r.i, px(r.of) + r.dx, y, 0.95 * a);
			const c = heat((box.floor - y) / box.deg);
			s.cr[r.i] = s.tcr[r.i] = c[0];
			s.cg[r.i] = s.tcg[r.i] = c[1];
			s.cb[r.i] = s.tcb[r.i] = c[2];
			const { tail } = r;
			for (let e = 0; e < tail.n; e++) {
				tail.x[e] = tail.tx[e] = px(r.of) + r.dx;
				tail.y[e] = tail.ty[e] = Math.min(low, y + 6.5 * e);
				tail.a[e] = (1 - e / (tail.n - 1)) ** 1.4;
			}
			tail.c = tail.tc = c;
			tail.on = tail.ton = 0.7 * a;
		}
		for (let k = 0; k < COUNT[PUMPS]; k++)
			for (const e of [0, 1]) {
				const i = 2 * k + e;
				this.split.x[i] = this.split.tx[i] = edge + (k + e) * box.p;
				this.split.y[i] = this.split.ty[i] = py(up[k] - OWN);
				this.split.a[i] = k === COUNT[PUMPS] - 1 ? 0 : lit[k];
			}
		this.split.on = this.split.ton = 0.4 * this.pumped;
	}
	go(dt: number): boolean {
		return super.go(dt) || this.going || this.candles.some((c) => c.smokes);
	}
	hit(x: number, y: number): number | undefined {
		const { box } = this, k = Math.round((x - box.x) / box.p);
		return k >= 0 && k < this.limit && y > this.py(WARM) - 0.17 * box.m && y < box.floor + 60 ? k + 1 : undefined;
	}
	/** how warm the room is with so many of them; larger where the control stands */
	private at(k: number): Label {
		const t = temp(this.pick, k + 1), set = k === this.v - 1;
		return { key: `t${k}`, x: this.px(k), y: this.box.floor + (set ? 34.5 : 36), text: '', says: `${t >= WARM ? WARM : t.toFixed(1)}${this.small ? '\u00a0°C' : ''}`, kind: set ? 'name' : 'mark', at: 'middle', tone: !set ? 'quiet' : t >= WARM ? 'warm' : undefined };
	}
	labels(): Label[] {
		const { box, pick, v, px, py, small, under } = this, out: Label[] = [], edge = box.x - box.p / 2;
		[1, ...COUNT].forEach((c, j) => {
			// the two that lie side by side stand to either side of their places; on a phone their names stand one under the other
			const at = j === 1 ? 'start' : j === 2 ? 'end' : small && !j ? 'start' : 'middle', x = px(c - 1) + (j === 1 ? (small ? -6 : -9) : j === 2 ? (small ? 8 : 9) : small && !j ? -12 : 0), mine = j === pick + 1, y = box.head - (small ? 62 : 55);
			out.push({ key: `n${j}`, x: small && j === 1 ? px(ALL - 1) + box.p / 2 : x, y: small ? y + (j === 1 ? 41 : 23) : y, text: `n${j}`, kind: 'mark', at: small && j === 1 ? 'end' : at, tone: mine ? 'warm' : 'quiet', w: small && !j ? 58 : undefined }, { key: `c${j}`, x, y: small ? y : y + 19, text: '', says: `${c}`, kind: 'mid', at, tone: mine ? 'warm' : 'pale' });
		});
		out.push({ key: 'warm', x: px(small ? 7 : 6.5), y: py(WARM) - (small ? 24 : 28), text: 'warm', kind: small ? 'mark' : 'name', at: 'middle' });
		// how warm the room is with each of them, as long as it still gets warmer. A phone has room for every third of them, a
		// window that is only just wide for every other, and each of them for the one that is set
		const nth = small ? 3 : box.p < 35 ? 2 : 1;
		for (let k = 0; k < COUNT[pick]; k++) if (k === v - 1 || (k % nth === 0 && Math.abs(k - v + 1) >= nth)) out.push(this.at(k));
		out.push({ key: 'outside', x: this.wide ? edge - 14 : px(ALL - 1) + box.p / 2, y: box.floor + 8, text: 'outside', kind: 'mark', at: 'end', tone: 'cold' });
		if (!small) out.push({ key: 'inside', x: edge - 14, y: box.floor + 36, text: 'inside', kind: 'mark', at: 'end', tone: 'quiet' }, { key: 'lit', x: edge - 14, y: box.floor + this.foot, text: 'lit', kind: 'mark', at: 'end', tone: 'quiet' });
		// what one of them does, and beside its first step what of that is what
		// (in a high window the words beside that step stand as high as these, which then stand over them)
		const own = py(RISE[PUMPS] - OWN / 2) - 9, x = box.left + (small ? 62 : 88), y = this.wide ? Math.min(under - 182, own - 42) : under - (small ? 146 : 182), beside = pick === PUMPS;
		out.push({ key: 'oneT', x, y, text: 'oneT', kind: small ? 'mark' : 'name', w: small ? 130 : this.says }, { key: 'one', x, y: y + (small ? 38 : 45), text: 'one', kind: 'big', tone: 'warm' });
		if (beside && small) out.push({ key: 'own', x, y: y + 72, text: 'own', kind: 'mark' }, { key: 'fetched', x, y: y + 92, text: 'fetched', kind: 'mark', tone: 'cold', w: 130 });
		else if (beside) out.push({ key: 'own', x: edge - 14, y: own, text: 'own', kind: 'mark', at: 'end' }, { key: 'fetched', x: edge - 14, y: py((RISE[PUMPS] - OWN) / 2) - 18, text: 'fetched', kind: 'mark', at: 'end', tone: 'cold', w: 120 });
		return [...out, ...this.gains.flatMap((g) => g.labels())];
	}
	/** how many are left over: once those that are put out have come down, for it stands where they fall */
	along(): Label[] {
		const { box, pick, v, small, up } = this, n = COUNT[pick], down = ALL - n > 2 && v === n && up.every((t, k) => k < n || t < 0.6);
		if (down !== this.spare.length > 0) this.spare = down ? [{ key: 'spare', x: this.px((ALL + n - 1) / 2), y: box.floor - 0.125 * box.m - (small ? 28 : 38), text: 'spare', kind: small ? 'mark' : 'name', at: 'middle' }] : [];
		return this.spare;
	}
	private spare: Label[] = [];
	numbers(): Numbers {
		const { v, pick } = this, now = temp(pick, v);
		return { v, small: this.small ? 1 : 0, way: pick, now, rise: RISE[pick], own: OWN, left: ALL - COUNT[pick], kept: 100 * share(pick, v), boiler: COUNT[0], heater: COUNT[1], pump: COUNT[2] };
	}
}
