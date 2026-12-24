// The heap of dots and its parts: puts the scenes together into one picture (dots/field.ts), and keeps which tool is on,
// which is going, and how far the dots have flown between the two.
import type { FieldSpec, Numbers, Value } from '../dots/field.js';
import { GRAIN } from '../engine/grain.js';
import { cycle, days, field, homes, poles, polesAt } from './numbers.js';
import { common, LOOP, PARTS, PLAN, ROW, scenes, shared, STEP, type Part, type SceneId } from './scenes.js';
import { blank, type Type } from './type.js';

/** how long the dots fly from one tool to the next (s) */
const FLIGHT = 1.2;
/** the reader's eye: how far off, how high over the water (rad) */
const FAR = 4.2, TIP = 0.30;
/** how much of what is under it a dot covers */
const COVER = 0.6;

const heap = (ids: SceneId[]) => /* glsl */ `
uniform float uN;
/** the scene that goes and the one that comes (their number here), their clocks, how far between them, and whether the
 *  flight was turned back half way (its dots then keep their order) */
uniform vec2 uWho;
uniform vec2 uWhen;
uniform float uFlown;
uniform float uTurned;
/** cosines and sines of the eye's turn and height */
uniform vec4 uEye;
/** the picture's middle and the world's unit (px) */
uniform vec3 uFrame;
uniform float uFade;
${common}
${shared.filter((x) => ids.some((id) => id.startsWith(x.of))).map((x) => x.glsl).join('\n')}
${ids.map((id) => scenes[id].glsl).join('\n')}
/** before the first tool: the water alone */
Dot rest(float a, float b, vec3 r, float t) {
	Dot d;
	float z = mix(-2.4, 0.9, b);
	d.w = vec3((a * 2.0 - 1.0) * uBox.x * 1.5, FLOOR + 0.02 * sin(a * 21.0 + b * 40.0 + t), z);
	d.c = vec3(0.16, 0.25, 0.36) * (0.5 + 0.5 * sin(a * 13.0 - b * 31.0 + t * 1.2)) * step2(-2.4, -0.8, z);
	d.a = 0.7;
	d.m = 0.0;
	return d;
}
Dot act(float who, float a, float b, vec3 r, float t) {
	${ids.map((id, i) => `if (who < ${i}.5 && who > ${i - 1}.5) return ${scenes[id].fn}(a, b, r, t);`).join('\n\t')}
	return rest(a, b, r, t);
}
/** some of the dots are what the water gives back of the others */
void water(inout Dot d, vec3 r) {
	if (r.y > 0.24 || d.m <= 0.0) return;
	float up = d.w.y - FLOOR;
	if (up < 0.0) return;
	// broken by the small waves into short level strokes
	float stroke = noise(vec2(d.w.x * 9.0 + 3.0 * d.w.z, up * 34.0 + uTime * 0.7));
	d.w.y = FLOOR - up * 0.92;
	d.w.x += 0.05 * (stroke - 0.5) * (0.4 + up) + 0.026 * (r.x - 0.5);
	d.c *= 0.75 * d.m * exp(-up * 2.4) * smoothstep(0.30, 0.72, stroke);
}
vec4 ink(inout vec2 p, vec2 cell, vec3 r) {
	uint n = uint(cell.x + cell.y * 256.0 + 0.5);
	float a = (float(n) + 0.5) / uN, b = float((n * 2654435769u) >> 8) / 16777216.0;
	Dot d = act(uWho.y, a, b, r, uWhen.y);
	water(d, r);
	if (uFlown < 1.0) {
		Dot o = act(uWho.x, a, b, r, uWhen.x);
		water(o, r);
		// they leave as a wind would take them: one side first, the near before the far, neighbours together
		float drift = noise(vec2(a * 5.0, b * 4.0)), fold = noise(vec2(a * 7.0 + 9.0, b * 9.0)), late = 0.42 * a + 0.04 * r.x + 0.26 * fold;
		if (uTurned > 0.5) late = 0.72 - late;
		float x = clamp(uFlown * 1.72 - late, 0.0, 1.0), e = x * x * x * (x * (x * 6.0 - 15.0) + 10.0), mid = sin(PI * e);
		vec3 way = d.w - o.w;
		d.w = mix(o.w, d.w, e);
		d.w += mid * vec3(0.16 * (noise(vec2(b * 6.0, a * 3.0)) - 0.5), 0.26 * (drift - 0.35) + 0.05 * sin(a * 16.0 + b * 5.0), 1.0 * (fold - 0.42) + 0.10 * (r.x - 0.5));
		d.w.xy += mid * 0.16 * vec2(-way.y, way.x);
		d.c = mix(o.c, d.c, e);
		d.a = mix(o.a, d.a, e);
	}
	// the eye
	vec3 w = d.w;
	w.xz = vec2(uEye.x * w.x + uEye.y * w.z, uEye.x * w.z - uEye.y * w.x);
	w.yz = vec2(uEye.z * w.y - uEye.w * w.z, uEye.z * w.z + uEye.w * w.y);
	float near = ${FAR.toFixed(1)} / max(0.4, ${FAR.toFixed(1)} - w.z);
	p = uFrame.xy + vec2(w.x, -w.y) * uFrame.z * near;
	// near dots are larger and clear, far ones small and faint
	float lit = smoothstep(0.55, 1.05, near) * 0.65 + 0.35;
	lit *= smoothstep(0.0, uFade, p.x) * smoothstep(0.0, 44.0, uRes.y - p.y);
	d.c *= lit;
	// (a dot covers what is under it: it is never darker than the night it lies on)
	return max(d.c.r, d.c.b) < 0.02 ? vec4(0.0) : vec4(d.c + ${COVER.toFixed(2)} * vec3(0.024, 0.051, 0.086), d.a * pow(near, 1.5));
}
`;

/** the air behind the dots: the night, a little lighter where the picture's cold and its warmth hang in it */
const air = /* glsl */ `
uniform vec3 uFrame;
uniform float uFade;
/** x, y, reach and strength of the cold in the air, and of the warmth */
uniform vec4 uChill;
uniform vec4 uGlow;
vec3 back(vec2 p) {
	vec2 q = (p - uFrame.xy) / uFrame.z * vec2(1.0, -1.0);
	vec3 c = vec3(0.0235, 0.0510, 0.0863);
	// (it does not reach the picture's edges, which would show on a dark page)
	float in_ = smoothstep(0.0, uFade * 5.0, p.x) * smoothstep(0.0, 90.0, p.y) * smoothstep(0.0, 90.0, uRes.y - p.y);
	float chill = uChill.w * exp(-dot(q - uChill.xy, (q - uChill.xy) * vec2(0.7, 1.3)) / (uChill.z * uChill.z));
	float warm = uGlow.w * exp(-dot(q - uGlow.xy, (q - uGlow.xy) * vec2(0.8, 1.7)) / (uGlow.z * uGlow.z));
	c += in_ * (chill * vec3(0.034, 0.066, 0.104) + warm * vec3(0.110, 0.062, 0.026));
	return c + (hash(p * uDpr) - 0.5) / 200.0;
}
`;

export type Look = {
	/** the picture's size (CSS px) */
	w: number;
	h: number;
	/** much wider than high */
	band?: boolean;
	/** px over which the dots come out of the dark at the left edge */
	fade?: number;
	/** cut close: the scene's own box (scenes.ts) fills this share of the width, and starts this far (px) from the left */
	close?: { share: number; left: number } | null;
};

export class Play {
	/** the scene that goes, the one that comes, and the one asked for after it */
	private from = -1;
	private to = 0;
	private next = -1;
	private clock: [number, number] = [0, 0];
	private flown = 0;
	private turned = false;
	private look: Required<Look> = { w: 1, h: 1, band: false, fade: 1, close: null };
	/** how far the page's own scrolling has brought the flight (0 … 1): the dots are never behind it */
	private reach = 0;
	private part: number[] = [0, 0, 0, 0];
	private asked: number[] = [0, 0, 0, 0];
	private calm = false;
	private eye = { x: 0, y: 0, tx: 0, ty: 0 };
	private ask = { x: 0.3, y: 0.5, tx: 0.3, ty: 0.5, on: 0, want: 0 };
	private slip: [number, number, number] = [0, 0, 1];
	private fine = 0.7;
	private typed = false;
	readonly spec: FieldSpec;

	constructor(
		readonly ids: SceneId[],
		readonly count: number
	) {
		const has = (id: SceneId) => ids.includes(id);
		const pictures: Record<string, Numbers> = {};
		if (has('DeepTimeSeries')) pictures.uDays = days();
		if (has('reference-validator')) pictures.uType = blank();
		if (has('PPTL')) pictures.uHomes = homes();
		if (has('ceit')) {
			pictures.uField = field();
			pictures.uPoles = poles();
		}
		this.spec = { ink: heap(ids), back: air, pictures, count, values: () => this.values(), glow: 0.34, knee: 0.72, add: 1 - COVER };
	}

	/** Shows this tool at once, nothing flying. `fresh`: its dots rise from the water first. */
	jump(k: number, fresh = false) {
		this.from = -1;
		this.to = k;
		this.next = -1;
		this.flown = fresh ? 0 : 1;
		this.turned = false;
		this.clock = [0, 0];
	}

	/** The tool the reader has come to: the dots fly there, turn round if they were just leaving it, or, on their way
	 *  elsewhere, arrive quickly and fly on. */
	aim(k: number) {
		if (this.calm) return this.jump(k);
		// (only just begun: the page has been opened further down)
		if (this.from < 0 && this.flown < 0.4 && k !== this.to) return this.jump(k, true);
		if (k === this.to) {
			this.next = -1;
			return;
		}
		if (this.flown >= 1) this.leave(k);
		else if (k === this.from) {
			[this.from, this.to] = [this.to, this.from];
			this.clock.reverse();
			this.flown = 1 - this.flown;
			this.turned = !this.turned;
			this.next = -1;
		} else this.next = k;
	}

	private leave(k: number) {
		this.from = this.to;
		this.to = k;
		this.next = -1;
		this.flown = 0;
		this.turned = false;
		this.clock = [this.clock[1], 0];
	}

	/** How far the reader's scrolling has come toward the tool that was asked for last. */
	hurry(reach: number) {
		this.reach = reach;
	}

	/** Of the small loop: the places the text speaks of. */
	light(parts: readonly Part[]) {
		this.asked = PARTS.map((x) => (parts.includes(x) ? 1 : 0));
	}

	/** Which of its five steps `enex-analysis-engine` is at. */
	get stage() {
		return Math.min(4, Math.floor((this.clock[1] % LOOP) / STEP));
	}
	/** Where its row of five stands (px): the middle of each, the row's foot, and the foot of the ball over it. */
	get row() {
		const { w, h } = this.look, u = this.unitOf(this.ids.indexOf('enex-analysis-engine')), y = (v: number) => h / 2 - v * u;
		return { x: [-2, -1, 0, 1, 2].map((i) => w / 2 + i * ROW.apart * u), foot: y(ROW.y - ROW.r), top: y(ROW.y + ROW.r), under: y(ROW.ball[1] - ROW.ball[2]) };
	}

	size(look: Look) {
		// (`band` asks for the wide composition: a picture that has become too narrow for it keeps the other one)
		this.look = { fade: 1, close: null, ...look, band: !!look.band && look.w > look.h * 1.7 };
	}
	get band() {
		return this.look.band;
	}

	/** the world's unit (px), between those of the two scenes while the dots fly */
	get unit() {
		const to = this.unitOf(this.to);
		if (this.from < 0 || this.flown >= 1) return to;
		const from = this.unitOf(this.from);
		return from + (to - from) * this.flown * this.flown * (3 - 2 * this.flown);
	}
	unitOf(k: number) {
		const { w, h, band, close } = this.look, box = scenes[this.ids[k]].box;
		if (close && box) return Math.min((w * close.share) / (box[1] - box[0]), (h * 0.95) / (box[3] - box[2]));
		// (upright, on a phone, a scene may come a little over the sides: it is dark there; the row of five has names)
		return band ? h / 2.08 : Math.min(w * (h > w && this.ids[k] !== 'enex-analysis-engine' ? 1.09 : 1), h * 0.94) / 2;
	}
	/** the world's middle in the picture (px) */
	private get middle(): [number, number] {
		const { w, h, close } = this.look, box = scenes[this.ids[this.to]].box, u = this.unit;
		return close && box ? [close.left - box[0] * u, h / 2 + ((box[2] + box[3]) / 2) * u] : [w / 2, h / 2];
	}

	type(t: Type) {
		this.typed = true;
		this.slip = t.slip;
		this.fine = t.dot / ((window.innerWidth < 600 ? GRAIN.cell[1] : GRAIN.cell[0]) * GRAIN.fill);
	}

	/** Where the reader's pointer is over the picture (0 … 1 across and down), or null when it has left: the eye leans a
	 *  little that way, and over the plan of `ceit` the place under it is the one the model is asked about. */
	point(x: number | null, y = 0) {
		this.eye.tx = x === null ? 0 : x * 2 - 1;
		this.eye.ty = x === null ? 0 : y * 2 - 1;
		this.ask.want = 0;
		if (x === null || this.ids[this.to] !== 'ceit') return;
		const { w, h } = this.look;
		let best = 1e9;
		for (let i = 0; i <= 40; i++)
			for (let j = 0; j <= 28; j++) {
				const at = this.plan(i / 40, j / 28), far = Math.hypot(at[0] - x * w, at[1] - y * h);
				if (far >= best) continue;
				best = far;
				this.ask.tx = i / 40;
				this.ask.ty = j / 28;
			}
		this.ask.want = best < 46 ? 1 : 0;
	}

	/** A place on the plan of `ceit` (share of length, of width) at the field's middle height, in the picture (px): what
	 *  the scene and the eye do to it in the GLSL. */
	private plan(u: number, v: number): [number, number] {
		const { w, h } = this.look, turn = (a: number, b: number, t: number) => [Math.cos(t) * a - Math.sin(t) * b, Math.sin(t) * a + Math.cos(t) * b];
		let x = (u * 2 - 1) * PLAN.wide, [y, z] = turn(0.36, (0.5 - v) * 2 * PLAN.deep, PLAN.open);
		y += PLAN.y;
		z += PLAN.z;
		[x, z] = turn(x, z, PLAN.turn);
		x -= PLAN.left;
		[y, z] = turn(y, z, TIP);
		const near = FAR / (FAR - z);
		return [w / 2 + x * this.unit * near, h / 2 - y * this.unit * near];
	}

	/** To the tool's best moment, where it stands until it is played on. */
	settle() {
		this.part = this.asked;
		this.flown = 1;
		this.clock = [0, scenes[this.ids[this.to]].rest];
	}

	step(dt: number, calm: boolean) {
		this.calm = calm;
		if (calm) return this.settle();
		// (the references wait for their type)
		if (!this.typed && this.ids[this.to] === 'reference-validator') return;
		this.clock[0] += dt;
		this.clock[1] += dt;
		if (this.flown < 1) {
			this.flown = Math.min(1, this.flown + (dt / FLIGHT) * (this.next >= 0 ? 2.6 : 1));
			// (a turn of the wheel is a jump: the dots catch up with it in a few drawings)
			if (this.next < 0 && this.from >= 0 && this.reach > this.flown) this.flown = Math.min(1, this.flown + (this.reach - this.flown) * (1 - Math.exp(-dt * 13)) + 0.002);
		}
		if (this.flown >= 1 && this.next >= 0) this.leave(this.next);
		const e = this.eye, f = 1 - Math.exp(-dt * 3);
		e.x += (e.tx - e.x) * f;
		e.y += (e.ty - e.y) * f;
		this.part = this.part.map((x, i) => x + (this.asked[i] - x) * (1 - Math.exp(-dt * 5)));
		const q = this.ask, quick = 1 - Math.exp(-dt * 7);
		q.on += (q.want - q.on) * f;
		q.x += (q.tx - q.x) * quick;
		q.y += (q.ty - q.y) * quick;
	}

	/** the air of the two scenes, as far as the dots have flown */
	private air(of: 'chill' | 'glow'): number[] {
		const at = (k: number) => (k < 0 ? [0, 0, 1, 0] : scenes[this.ids[k]][of]);
		const a = at(this.from), b = at(this.to), e = this.flown * this.flown * (3 - 2 * this.flown);
		return b.map((x, i) => a[i] + (x - a[i]) * e);
	}

	private values(): Record<string, Value> {
		const { w, h, band, fade } = this.look, unit = this.unit;
		const sway = this.calm ? 0 : Math.sin(performance.now() / 5200) * 0.030;
		const yaw = sway + this.eye.x * 0.07, tip = TIP + this.eye.y * 0.035;
		const [cy, sy, cp, sp] = [Math.cos(yaw), Math.sin(yaw), Math.cos(tip), Math.sin(tip)];
		const pump = this.ids.findIndex((x) => x.startsWith('TMHP'));
		const time = pump === this.to ? this.clock[1] : this.clock[0];
		const c = cycle(12 - 24 * (0.5 - 0.5 * Math.cos((time / 12) * Math.PI * 2)));
		const at = this.middle;
		return {
			uN: this.count,
			uWho: [this.from, this.to],
			uWhen: this.clock,
			uFlown: this.flown,
			uTurned: this.turned ? 1 : 0,
			uEye: [cy, sy, cp, sp],
			// the eye itself, in the world
			uCam: [-sy * cp * FAR, sp * FAR, cy * cp * FAR],
			uFrame: [at[0], at[1], unit],
			uBox: [Math.max(at[0], w - at[0]) / unit, h / 2 / unit],
			uBand: band ? 1 : 0,
			uFade: Math.max(1, fade),
			uChill: this.air('chill'),
			uGlow: this.air('glow'),
			uCold: [c[0], c[1], c[2], c[3]],
			uWarm: [c[4], c[5], c[6], (c[7] - 1.8) / 1.51],
			uSlip: this.slip,
			uFine: this.fine,
			uTip: tip,
			uPart: this.part,
			uAny: Math.max(...this.part),
			uPolesAt: polesAt,
			uAsk: [this.ask.x, this.ask.y, this.ask.on]
		};
	}
}
