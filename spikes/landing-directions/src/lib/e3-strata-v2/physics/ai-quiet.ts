// Quieter versions of the landing's AI scene (`?ai=d|e|f|g`, scenes.ts `Trial`), drawn over the same
// block and the same load as `a`–`c` (physics/ai.ts): the machines on the roofs, the block's load
// across the sky, the measured past left of now and the forecast to its right. Each tells the same
// loop — the machines' readings are gathered, the model forecasts, its decisions go back down to the
// machines — in a lighter hand: fine dots, hairlines, soft rings or soft light, in low
// saturation and with soft edges, eased slowly. Nothing crawls along a drawn line: dots scatter and
// gather, strokes grow and fade, areas brighten and dim. A reading goes up one side of a narrow loop
// between its roof and now, and the decision comes down the other side.
// - `d` stipple: the readings rise from each roof as a loose cloud of fine grain and gather at now;
//   the gathered grain spreads out to the right into the forecast, a stippled distribution that is
//   dense where the load is likely and thins as it widens; blue grain comes back down and settles on
//   each machine, which takes a soft light
// - `e` threads: hairlines grow from each roof and meet at now; from there a veil of possible
//   futures grows to the right and the forecast's middle line is drawn through it; the threads let
//   go of the roofs, and one blue hairline grows back down to each machine
// - `f` rings over flowing time: the chart moves on steadily, a dot of the past for each reading;
//   before each reading a few grains rise from each machine and reach now as it is taken; after it,
//   faint blue rings open out from now and each machine takes the light as they reach it; the
//   forecast is a soft density, deep near now and paler as it widens
// - `g` light: soft light fills the ways from the roofs up to now and gathers there, flows out to the
//   right as a glow as wide as the forecast, then falls back down to the machines as a fine bright
//   line, and their roofs take the light; one slow breath
import type { Painter, PainterSetup, Pt, View } from '../scenes.js';
import { px } from '../scenes.js';

export type Quiet = 'd' | 'e' | 'f' | 'g';
export const QUIET: readonly string[] = ['d', 'e', 'f', 'g'];

/** where the forecast sits in the photograph (physics/ai.ts `FAN`) */
export type Fan = { y: number; amp: number; now: number; spread: number };
type P = [number, number];
type Ctx = CanvasRenderingContext2D;

const TAU = Math.PI * 2;
// the scene's two colours, quieter than `a`–`c`'s (hsl 214 46 % 28 and 214 78 % 46): the measured in
// ink, the forecast and the decisions in blue; and a pale blue for light. The readings on their way
// up are a lighter, bluer ink (mist), so that a cloud of them reads as fine grain, not as birds or wires
const INK = (a: number) => `hsla(214, 26%, 27%, ${a})`;
const MIST = (a: number) => `hsla(212, 30%, 42%, ${a})`;
const BLUE = (a: number) => `hsla(210, 48%, 47%, ${a})`;
/** the same two colours whole, for the many dots that set their strength with globalAlpha instead */
const MIST_1 = MIST(1);
const BLUE_1 = BLUE(1);
const GLOW = (a: number) => `hsla(204, 74%, 58%, ${a})`;

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
/** in and out slowly */
const ease = (x: number) => {
	const k = clamp(x);
	return k * k * (3 - 2 * k);
};
/** fast at first, coming to rest */
const settle = (x: number) => 1 - (1 - clamp(x)) ** 3;
/** in and out more slowly than `ease` */
const soft = (x: number) => {
	const k = clamp(x);
	return k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2;
};

/** the block's load at u (photograph widths), as in physics/ai.ts */
const load = (u: number) => Math.sin(u * 9.5) * 0.62 + Math.sin(u * 23 + 1.1) * 0.22 + Math.sin(u * 4.1 - 0.4) * 0.3;

/** a seeded random source, so that the dots and strokes fall the same way on every load */
const seeded = (seed: number) => {
	let a = seed >>> 0;
	return () => {
		a = (a + 0x6d2b79f5) >>> 0;
		let t = a;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
};
const gauss = (rnd: () => number) => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(TAU * rnd());

/** the inverse error function (Giles' approximation), to spread strands evenly through a normal distribution */
const erfinv = (x: number) => {
	let w = -Math.log((1 - x) * (1 + x));
	let p: number;
	if (w < 5) {
		w -= 2.5;
		p = 2.81022636e-8;
		for (const c of [3.43273939e-7, -3.5233877e-6, -4.39150654e-6, 0.00021858087, -0.00125372503, -0.00417768164, 0.246640727, 1.50140941]) p = c + p * w;
	} else {
		w = Math.sqrt(w) - 3;
		p = -0.000200214257;
		for (const c of [0.000100950558, 0.00134934322, -0.00367342844, 0.00573950773, -0.0076224613, 0.00943887047, 1.00167406, 2.83297682]) p = c + p * w;
	}
	return p * x;
};

/** the point at t of the quadratic a–c–b */
const qp = (a: P, c: P, b: P, t: number): P => {
	const m = 1 - t;
	return [m * m * a[0] + 2 * m * t * c[0] + t * t * b[0], m * m * a[1] + 2 * m * t * c[1] + t * t * b[1]];
};
/** the unit direction of the quadratic a–c–b at t */
const qd = (a: P, c: P, b: P, t: number): P => {
	const dx = 2 * (1 - t) * (c[0] - a[0]) + 2 * t * (b[0] - c[0]);
	const dy = 2 * (1 - t) * (c[1] - a[1]) + 2 * t * (b[1] - c[1]);
	const l = Math.hypot(dx, dy) || 1;
	return [dx / l, dy / l];
};
/** the part t0–t1 of the quadratic a–c–b, added to the path */
const qpart = (ctx: Ctx, a: P, c: P, b: P, t0: number, t1: number) => {
	if (t1 - t0 < 1e-3) return;
	const p0 = qp(a, c, b, t0);
	const p1 = qp(a, c, b, t1);
	const w0 = (1 - t0) * (1 - t1);
	const w1 = (1 - t0) * t1 + t0 * (1 - t1);
	const w2 = t0 * t1;
	ctx.moveTo(p0[0], p0[1]);
	ctx.quadraticCurveTo(w0 * a[0] + w1 * c[0] + w2 * b[0], w0 * a[1] + w1 * c[1] + w2 * b[1], p1[0], p1[1]);
};
/** a point off the quadratic a–c–b at t, `off` px to its side */
const aside = (a: P, c: P, b: P, t: number, off: number): P => {
	const p = qp(a, c, b, t);
	const [dx, dy] = qd(a, c, b, t);
	return [p[0] - dy * off, p[1] + dx * off];
};

/** a machine is drawn only inside the box, and no closer to the chart's foot than this, px (as in `a`) */
const CLEAR = 28;
/** one turn of the loop, s (`f` has no turns: its chart moves on steadily) */
const CYCLE = { d: 10, e: 10, g: 9 } as const;
/** how far the chart moves at each turn, in widths of the photograph (as `a`) */
const STEP = 0.022;
/** `f`: how fast time moves, photograph widths per second, and the time between two readings (4.6 s) */
const FLOW = 0.0052;
const TICK = 0.024;

export const makeQuiet = ({ front }: PainterSetup, kind: Quiet, spots: readonly Pt[], F: Fan): Painter => {
	let view: View | undefined;
	let roofs: P[] = [];
	let clock = 0;
	let lens = 14;

	const chart = (v: View, drift: number) => {
		const nowX = v.W * F.now;
		// as `a`: the forecast's size follows the photograph but no more than the canvas, and its base
		// line keeps the now mark and the widest band inside the box
		const sc = Math.min(v.dh, v.H);
		const amp = F.amp * sc;
		const reach = (1 - F.now) * sc * F.spread;
		const above = Math.max(amp * 1.9, amp * 1.15 + reach);
		const below = Math.max(amp * 1.6, amp * 1.15 + reach);
		const pad = Math.max(14, v.H * 0.035);
		const base = Math.min(v.H - pad - below, Math.max(pad + above, px(v, [0, F.y])[1]));
		const u = (x: number) => (x - v.ox) / v.dw + drift;
		const ly = (x: number) => base - load(u(x)) * amp;
		/** one standard deviation of the forecast at x (none at now; 1.96 of them is `a`'s widest band) */
		const sd = (x: number) => (Math.max(0, (x - nowX) / v.W) * sc * F.spread) / 1.96;
		const nowY = ly(nowX);
		return { nowX, nowY, to: [nowX, nowY] as P, amp, base, foot: base + amp * 1.6, top: base - above, ly, sd, u };
	};
	type Chart = ReturnType<typeof chart>;

	// A narrow loop between each roof and now: the readings go up its outer side (off the roof upwards,
	// into now from the side), the decisions come down its inner side, `lens` px apart at the control
	// point (half that at the loop's widest). A roof right under now has the two sides left and right.
	const inward = (r: P, to: P) => (to[0] >= r[0] ? 1 : -1);
	const bowUp = (r: P, to: P): P => [Math.abs(r[0] - to[0]) < lens ? r[0] - lens : r[0], (r[1] + to[1]) / 2];
	const bowDown = (r: P, to: P): P => [Math.abs(r[0] - to[0]) < lens ? r[0] + lens : r[0] + inward(r, to) * lens * 1.6, (r[1] + to[1]) / 2];

	// what each version lays out once per box: its dots, strands and strokes (seeded, so the same on every load)
	type Mote = { r: number; delay: number; dur: number; off: number; ph: number; size: number; jx: number; jy: number };
	type Speck = { h: number; z: number; delay: number; dur: number; ph: number; size: number };
	let up: Mote[] = [];
	let down: Mote[] = [];
	let specks: Speck[] = [];
	let strands: { z: number; f: number; ph: number; delay: number }[] = [];

	const layout = (v: View) => {
		const c = chart(v, 0);
		roofs = spots.map((p) => px(v, p)).filter(([x, y]) => x >= 10 && x <= v.W - 10 && y >= c.foot + CLEAR && y <= v.H - 10);
		/** the box's size against the 1440 × 900 frame's canvas (965 × 820), for counts */
		const scale = clamp(Math.sqrt((v.W * v.H) / (965 * 820)), 0.42, 1.25);
		lens = Math.max(12, v.W * 0.024);
		const rnd = seeded(20261218);
		up = [];
		down = [];
		specks = [];
		strands = [];
		if (kind === 'd') {
			const nUp = Math.round(80 * scale);
			const nDown = Math.round(44 * scale);
			const spread = Math.max(6, 0.028 * v.W);
			roofs.forEach((_, r) => {
				// each roof's readings leave together, a puff of fine grain that loosens a little on the
				// way and gathers again at now
				for (let i = 0; i < nUp; i++)
					up.push({ r, delay: r * 0.2 + rnd() * 0.5, dur: 2.0 + rnd() * 0.6, off: gauss(rnd) * spread * 0.55, ph: rnd() * TAU, size: 0.5 + rnd() * 0.35, jx: gauss(rnd), jy: gauss(rnd) });
				// the decisions come down closer together, and settle on the machine
				for (let i = 0; i < nDown; i++)
					down.push({ r, delay: 5.0 + r * 0.12 + rnd() * 0.35, dur: 1.7 + rnd() * 0.4, off: gauss(rnd) * spread * 0.35, ph: rnd() * TAU, size: 0.55 + rnd() * 0.35, jx: 0, jy: 0 });
			});
			// as many dots as the forecast's area holds at the 1440 frame's density
			const n = Math.round(clamp(((v.W - c.nowX) * (c.foot - c.top)) / (483 * 250), 0.25, 1.5) * 1400);
			for (let i = 0; i < n; i++) {
				const h = (i + rnd()) / n;
				let z = gauss(rnd);
				while (Math.abs(z) > 2) z = gauss(rnd);
				specks.push({ h, z, delay: 2.6 + h * 1.6 + rnd() * 0.4, dur: 1.3 + rnd() * 0.6, ph: rnd() * TAU, size: 0.5 + rnd() * 0.35 });
			}
		} else if (kind === 'f') {
			// before each reading, a small puff of grain rises from each machine, keeping together, and
			// reaches now as the reading is taken
			const spread = Math.max(5, 0.02 * v.W);
			const each = Math.round(14 * scale);
			roofs.forEach((_, r) => {
				for (let i = 0; i < each; i++) up.push({ r, delay: rnd() * 0.2, dur: 2.0 + rnd() * 0.2, off: gauss(rnd) * spread * 0.32, ph: rnd() * TAU, size: 0.5 + rnd() * 0.3, jx: 0, jy: 0 });
			});
		} else if (kind === 'e') {
			const m = clamp(roofs.length + 5, 8, 11);
			for (let j = 0; j < m; j++) {
				// evenly through the distribution (the normal quantile of the middle of each share), each with a slow wobble of its own
				const z = Math.SQRT2 * erfinv((2 * (j + 0.5)) / m - 1);
				strands.push({ z, f: 3 + rnd() * 4, ph: rnd() * TAU, delay: Math.abs(z) * 0.22 + rnd() * 0.25 });
			}
		}
	};

	const clear = () => {
		front.save();
		front.setTransform(1, 0, 0, 1, 0, 0);
		front.clearRect(0, 0, front.canvas.width, front.canvas.height);
		front.restore();
	};

	/** a machine: a small mark, and a soft light on its roof (flattened like the roof) as strong as `a` */
	const machine = (ctx: Ctx, [x, y]: P, a: number, wide = 1) => {
		if (a > 0.01) {
			// the glow keeps inside the canvas: a machine near a side glows narrower, never cut by the edge
			const side = view ? Math.min(x, view.W - x, (view.H - y) / 0.62) - 1 : Infinity;
			const r = Math.min((12 + 12 * a) * wide, side);
			ctx.save();
			ctx.translate(x, y);
			ctx.scale(1, 0.62);
			const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
			g.addColorStop(0, GLOW(0.38 * a));
			g.addColorStop(0.5, GLOW(0.15 * a));
			g.addColorStop(1, GLOW(0));
			ctx.fillStyle = g;
			ctx.beginPath();
			ctx.arc(0, 0, r, 0, TAU);
			ctx.fill();
			ctx.restore();
		}
		ctx.fillStyle = a > 0.3 ? BLUE(0.55 + 0.35 * a) : INK(0.55);
		ctx.beginPath();
		ctx.arc(x, y, 1.9, 0, TAU);
		ctx.fill();
	};

	/** a curve from x0 to x1 at y(x), added to the path */
	const trace = (ctx: Ctx, x0: number, x1: number, y: (x: number) => number) => {
		for (let x = x0; x < x1; x += 3) (x === x0 ? ctx.moveTo : ctx.lineTo).call(ctx, x, y(x));
		ctx.lineTo(x1, y(x1));
	};

	/** the past as a fine line (ink) from the box's left edge to now */
	const pastLine = (ctx: Ctx, c: Chart, w: number, a: number) => {
		ctx.lineWidth = w;
		ctx.lineJoin = 'round';
		ctx.lineCap = 'round';
		ctx.strokeStyle = INK(a);
		ctx.beginPath();
		trace(ctx, 0, c.nowX, c.ly);
		ctx.stroke();
	};

	/** now: a hairline across the chart, fading at both ends */
	const nowMark = (ctx: Ctx, c: Chart, a: number) => {
		const g = ctx.createLinearGradient(0, c.top, 0, c.foot);
		g.addColorStop(0, INK(0));
		g.addColorStop(0.35, INK(a));
		g.addColorStop(1, INK(0));
		ctx.strokeStyle = g;
		ctx.lineWidth = 1;
		ctx.beginPath();
		ctx.moveTo(c.nowX, c.top);
		ctx.lineTo(c.nowX, c.foot);
		ctx.stroke();
	};

	/** the model at now: a small dot, with a soft light as it takes the readings in (`swell` 0–1) */
	const model = (ctx: Ctx, c: Chart, swell: number) => {
		if (swell > 0.01) {
			const r = 8 + 14 * swell;
			const g = ctx.createRadialGradient(c.nowX, c.nowY, 0, c.nowX, c.nowY, r);
			g.addColorStop(0, GLOW(0.32 * swell));
			g.addColorStop(1, GLOW(0));
			ctx.fillStyle = g;
			ctx.beginPath();
			ctx.arc(c.nowX, c.nowY, r, 0, TAU);
			ctx.fill();
		}
		ctx.fillStyle = 'rgba(255,255,255,0.9)';
		ctx.beginPath();
		ctx.arc(c.nowX, c.nowY, 3.4, 0, TAU);
		ctx.fill();
		ctx.fillStyle = BLUE(0.9);
		ctx.beginPath();
		ctx.arc(c.nowX, c.nowY, 2.3, 0, TAU);
		ctx.fill();
	};

	const dot = (ctx: Ctx, x: number, y: number, r: number) => {
		ctx.beginPath();
		ctx.arc(x, y, r, 0, TAU);
		ctx.fill();
	};
	/** a dot in one whole colour at strength `a`, so that hundreds of dots a frame make no new colour strings */
	const spot = (ctx: Ctx, colour: string, a: number, x: number, y: number, r: number) => {
		ctx.fillStyle = colour;
		ctx.globalAlpha = a;
		dot(ctx, x, y, r);
	};

	// ── d · stipple ────────────────────────────────────────────────────────────────────────────────
	/** `d`: readings rise (0–3.2 s) · gather at now · spread into the forecast (2.6–5) · decisions drift down (5–7.4) · hold · fade */
	const drawD = (ctx: Ctx, v: View, t: number, calm: boolean) => {
		const T = CYCLE.d;
		const n = Math.floor(t / T);
		const k = calm ? 7.6 : t - n * T;
		// between turns, with the forecast gone, the chart moves on by a step
		const c = chart(v, (n + ease((k - 9.0) / 1.0)) * STEP);
		const out = 1 - ease((k - 8.2) / 1.2);
		// the past: a dot for each hour before now, on a faint line
		ctx.strokeStyle = INK(0.16);
		ctx.lineWidth = 1;
		ctx.beginPath();
		trace(ctx, 0, c.nowX, c.ly);
		ctx.stroke();
		ctx.fillStyle = INK(0.5);
		const hour = Math.max(5, v.dw * 0.011) / v.dw;
		for (let m = Math.ceil(c.u(0) / hour); ; m++) {
			const x = v.ox + (m * hour - c.u(v.ox)) * v.dw;
			if (x > c.nowX - hour * v.dw * 0.5) break;
			dot(ctx, x, c.ly(x), 1.1);
		}
		nowMark(ctx, c, 0.22);
		// the readings: from each roof a loose cloud of dots, rising and drawing in to now
		let arrived = 0;
		for (const m of up) {
			const r = roofs[m.r];
			const ctrl = bowUp(r, c.to);
			// still: each roof's grain on the last part of its way, drawing in to now
			const p = calm ? 0.62 + ((m.ph / TAU) % 1) * 0.34 : (k - m.delay) / m.dur;
			if (p <= 0) continue;
			if (p < 1) {
				const e = soft(p);
				// loose in the middle of the way, gathered at both ends
				const [x, y] = aside(r, ctrl, c.to, e, m.off * Math.sin(Math.PI * e) ** 0.7);
				const w = calm ? 0 : Math.sin(k * 1.3 + m.ph) * 1.2 * Math.sin(Math.PI * e);
				spot(ctx, MIST_1, (calm ? 0.3 : 0.44) * clamp(p * 5) * out, x + w, y, m.size);
			} else if (!calm) {
				arrived++;
				// gathered: a small knot at now that thins as it becomes the forecast
				const since = k - m.delay - m.dur;
				const rad = 3 + 6 * Math.exp(-since * 1.4);
				const a = 0.16 * (1 - ease((k - 3.0) / 1.4));
				if (a <= 0) continue;
				spot(ctx, MIST_1, a, c.nowX + m.jx * rad, c.nowY + m.jy * rad * 0.8, m.size * 0.9);
			}
		}
		ctx.globalAlpha = 1;
		// the forecast: the gathered dots spread out to the right, each to its place in the distribution
		const right = v.W - 4;
		for (const s of specks) {
			const p = calm ? 1 : settle((k - s.delay) / s.dur);
			if (p <= 0) continue;
			const x = c.nowX + 2 + s.h * (right - c.nowX - 2);
			const y = c.ly(x) + s.z * c.sd(x) + (calm ? 0 : Math.sin(k * 0.8 + s.ph) * 0.6 * p);
			spot(ctx, BLUE_1, (0.56 - 0.16 * Math.abs(s.z)) * (0.35 + 0.65 * p) * out, c.nowX + (x - c.nowX) * p, c.nowY + (y - c.nowY) * p, s.size);
		}
		ctx.globalAlpha = 1;
		model(ctx, c, calm ? 0.3 : Math.min(1, arrived / Math.max(1, up.length)) * (1 - ease((k - 3.2) / 1.2)));
		// the decisions: a few dots drift back down to each machine, on the loop's inner side
		for (const m of down) {
			const r = roofs[m.r];
			// still: each machine's grain on the last part of its way, settling on it
			const p = calm ? 0.72 + ((m.ph / TAU) % 1) * 0.24 : (k - m.delay) / m.dur;
			if (p <= 0 || p >= 1) continue;
			const e = soft(p);
			const [x, y] = aside(c.to, bowDown(r, c.to), r, e, m.off * Math.sin(Math.PI * e) ** 0.7);
			// each grain comes to rest on the machine, smaller as it lands, and is taken in by its light
			spot(ctx, BLUE_1, 0.7 * clamp((1 - p) * 5) * clamp(p * 6), x, y, m.size * (0.55 + 0.45 * clamp((1 - p) * 4)));
		}
		ctx.globalAlpha = 1;
		roofs.forEach((r, i) => {
			const sent = calm ? 0 : Math.sin(Math.PI * clamp((k - i * 0.14 + 0.1) / 1.4)) * 0.4;
			const told = calm ? 1 : ease((k - (6.5 + i * 0.12)) / 0.9) * out;
			machine(ctx, r, Math.max(sent, told));
		});
	};

	// ── e · threads ────────────────────────────────────────────────────────────────────────────────
	/** `e`: threads grow up (0–2.3 s) · futures grow (2–4.4) · the middle (3.3–4.6) · threads let go (3.9–5.3) · decisions grow down (4.8–6.6) · hold · fade */
	const drawE = (ctx: Ctx, v: View, t: number, calm: boolean) => {
		const T = CYCLE.e;
		const n = Math.floor(t / T);
		const k = calm ? 7.6 : t - n * T;
		const c = chart(v, (n + ease((k - 9.0) / 1.0)) * STEP);
		const out = 1 - ease((k - 8.2) / 1.2);
		pastLine(ctx, c, 1.25, 0.62);
		nowMark(ctx, c, 0.2);
		ctx.lineCap = 'round';
		// the readings: two hairlines (one in a small box) from each roof up the loop's outer side, in
		// mist, grown up to now; then they let go of the roof
		const spr = Math.max(4, v.W * 0.009);
		const threads = v.W < 600 ? 1 : 2;
		ctx.lineWidth = 0.8;
		roofs.forEach((r, i) => {
			const base = bowUp(r, c.to);
			const outward = -inward(r, c.to);
			for (let j = 0; j < threads; j++) {
				const from: P = [r[0] + (j - 0.5) * 1.5 * (threads - 1), r[1]];
				const ctrl: P = [base[0] + outward * j * spr, base[1] - j * spr * 0.5];
				const grow = calm ? 1 : ease((k - i * 0.12 - j * 0.16) / 1.8);
				// still: the threads whole and faint, under the decisions
				const loose = calm ? 0 : ease((k - 3.9 - i * 0.08 - j * 0.06) / 1.2);
				ctx.strokeStyle = MIST((calm ? 0.22 : 0.42) * out);
				ctx.beginPath();
				qpart(ctx, from, ctrl, c.to, loose, grow);
				ctx.stroke();
			}
		});
		// the futures: a veil of hairlines from now, each a possible load; together they make the band
		const right = v.W;
		ctx.lineWidth = 0.75;
		for (const s of strands) {
			const grow = calm ? 1 : soft((k - 2.0 - s.delay) / 1.9);
			if (grow <= 0) continue;
			ctx.strokeStyle = BLUE(0.26 * out);
			ctx.beginPath();
			trace(ctx, c.nowX, c.nowX + (right - c.nowX) * grow, (x) => {
				const w = (x - c.nowX) / (right - c.nowX);
				return c.ly(x) + (s.z + 0.35 * Math.sin(w * s.f + s.ph) * Math.min(1, w * 4)) * c.sd(x);
			});
			ctx.stroke();
		}
		// the forecast's middle, drawn through the veil
		const mid = calm ? 1 : soft((k - 3.3) / 1.3);
		if (mid > 0) {
			ctx.lineWidth = 1.4;
			ctx.strokeStyle = BLUE(0.75 * out);
			ctx.beginPath();
			trace(ctx, c.nowX, c.nowX + (right - c.nowX) * mid, c.ly);
			ctx.stroke();
		}
		model(ctx, c, calm ? 0.25 : Math.sin(Math.PI * clamp((k - 1.6) / 1.8)));
		// the decisions: one hairline grown from now down to each machine, on the loop's inner side
		ctx.lineWidth = 1;
		roofs.forEach((r, i) => {
			const grow = calm ? 1 : ease((k - 4.8 - i * 0.1) / 1.3);
			ctx.strokeStyle = BLUE(0.6 * out);
			ctx.beginPath();
			qpart(ctx, c.to, bowDown(r, c.to), r, 0, grow);
			ctx.stroke();
		});
		// each machine takes the light as its line reaches it, a little wider than the others' so that the arrival reads
		roofs.forEach((r, i) => machine(ctx, r, calm ? 1 : ease((k - 5.9 - i * 0.1) / 0.8) * out, 1.3));
	};

	// ── f · rings over flowing time ────────────────────────────────────────────────────────────────
	/** the forecast as a soft density: nested bands, each paler away from now, so that the middle is deepest */
	const haze = (ctx: Ctx, v: View, c: Chart, a: number) => {
		const levels = 9;
		for (let q = levels; q >= 1; q--) {
			const z = (q / levels) * 2.1;
			const g = ctx.createLinearGradient(c.nowX, 0, v.W, 0);
			g.addColorStop(0, BLUE(0.075 * a));
			g.addColorStop(0.35, BLUE(0.05 * a));
			g.addColorStop(1, BLUE(0.03 * a));
			ctx.fillStyle = g;
			ctx.beginPath();
			trace(ctx, c.nowX, v.W, (x) => c.ly(x) - z * c.sd(x));
			for (let x = v.W; x > c.nowX; x -= 3) ctx.lineTo(x, c.ly(x) + z * c.sd(x));
			ctx.lineTo(c.nowX, c.nowY);
			ctx.closePath();
			ctx.fill();
		}
	};
	/** `f`, at each reading (4.6 s apart): grains rise from the machines to now (the 2.5 s before it),
	 *  the reading settles as a dot; rings open out to the machines (0.45–2.9 s after), which take the light */
	const drawF = (ctx: Ctx, v: View, t: number, calm: boolean) => {
		const c = chart(v, (calm ? 0 : t) * FLOW);
		const un = c.u(c.nowX);
		const last = Math.floor(un / TICK);
		/** s since the last reading, and until the next */
		const age = (un - last * TICK) / FLOW;
		const until = ((last + 1) * TICK - un) / FLOW;
		const xOf = (m: number) => v.ox + (m * TICK - c.u(v.ox)) * v.dw;
		/** a reading's dot: smaller where the readings are closer together */
		const bead = clamp(TICK * v.dw * 0.065, 1.1, 1.7);
		haze(ctx, v, c, 1);
		ctx.lineWidth = 1;
		ctx.strokeStyle = BLUE(0.5);
		ctx.beginPath();
		trace(ctx, c.nowX, v.W, c.ly);
		ctx.stroke();
		// the past: a faint line and a dot at each reading; the newest settles at now as it is taken
		ctx.strokeStyle = INK(0.2);
		ctx.beginPath();
		trace(ctx, 0, c.nowX, c.ly);
		ctx.stroke();
		for (let m = Math.floor(c.u(0) / TICK); m <= last; m++) {
			const x = xOf(m);
			if (x < -4) continue;
			const fresh = m === last && !calm ? settle(age / 0.8) : 1;
			ctx.fillStyle = INK(0.58 * fresh);
			dot(ctx, x, c.ly(x), bead * (0.6 + 0.4 * fresh));
		}
		nowMark(ctx, c, 0.22);
		// the gathering: before each reading a few grains rise from each machine up the loop's outer
		// side and reach now as the reading is taken (still: on the upper part of the way, drawing in to now)
		for (const m of up) {
			const r = roofs[m.r];
			const p = calm ? 0.55 + ((m.ph / TAU) % 1) * 0.38 : 1 - (until - m.delay) / m.dur;
			if (p <= 0 || p >= 1) continue;
			const e = soft(p);
			const [x, y] = aside(r, bowUp(r, c.to), c.to, e, m.off * Math.sin(Math.PI * e) ** 0.7);
			ctx.fillStyle = MIST(0.46 * clamp(p * 6) * clamp((1 - p) * 8));
			dot(ctx, x, y, m.size);
		}
		// the answer, as soft rings round now on the roofs' side: after each reading two open out from
		// now (blue, faint), and each machine takes the light as they reach it
		// a frame so short that it keeps no roof has no machine for the rings to reach: none are drawn
		const rings = roofs.length > 0;
		const dist = roofs.map((r) => Math.hypot(r[0] - c.nowX, r[1] - c.nowY));
		const far = Math.max(60, ...dist) + 24;
		const angles = roofs.map((r) => Math.atan2(r[1] - c.nowY, r[0] - c.nowX));
		const a0 = rings ? Math.max(0.06 * Math.PI, Math.min(...angles) - 0.3) : 0;
		const a1 = rings ? Math.min(0.94 * Math.PI, Math.max(...angles) + 0.3) : 0;
		/** how far a point of the ring's outer edge, at angle `s`, is from the nearest side of the canvas but the top */
		const room = (radius: number, s: number) => {
			const x = c.nowX + radius * Math.cos(s);
			return Math.min(x, v.W - x, v.H - (c.nowY + radius * Math.sin(s)));
		};
		/** a soft ring round now, `w` px wide, on the roofs' side only, fading towards both ends and
		 *  away before it would meet the canvas's edge, so that no ring is ever seen cut */
		const ring = (radius: number, colour: (a: number) => string, a: number, w: number) => {
			if (!rings || radius < 4 || a <= 0.003) return;
			const g = ctx.createRadialGradient(c.nowX, c.nowY, Math.max(0, radius - w), c.nowX, c.nowY, radius + w);
			g.addColorStop(0, colour(0));
			g.addColorStop(0.5, colour(1));
			g.addColorStop(1, colour(0));
			ctx.fillStyle = g;
			const pieces = 24;
			for (let i = 0; i < pieces; i++) {
				const f = (i + 0.5) / pieces;
				const s0 = a0 + (a1 - a0) * (i / pieces);
				const s1 = a0 + (a1 - a0) * ((i + 1) / pieces) + 0.003;
				const edge = Math.min(room(radius + w, s0), room(radius + w, s1), room(radius + w, (s0 + s1) / 2));
				ctx.globalAlpha = a * Math.sin(Math.PI * f) ** 0.9 * ease((edge - 3) / (2 * w));
				ctx.beginPath();
				ctx.arc(c.nowX, c.nowY, radius + w, s0, s1);
				ctx.arc(c.nowX, c.nowY, Math.max(0, radius - w), s1, s0, true);
				ctx.closePath();
				ctx.fill();
			}
			ctx.globalAlpha = 1;
		};
		const RUN = 2.2;
		/** the opening arcs' radii, as shares of the way out (0 at now); still: one on its way to the roofs */
		const opening = [0, 1].map((j) => (calm ? (j ? 2 : 0.72) : (age - 0.45 - j * 0.26) / RUN));
		const w = Math.max(5, v.W * 0.011);
		opening.forEach((p, j) => {
			if (p <= 0 || p >= 1) return;
			ring(far * ease(p), BLUE, calm ? 0.14 : (0.15 - j * 0.05) * Math.sin(Math.PI * p) ** 0.5, w * (0.6 + 0.4 * p));
		});
		model(ctx, c, calm ? 0.3 : Math.exp(-age * 1.4) * 0.9);
		roofs.forEach((r, i) => {
			const share = dist[i] / far;
			// a machine brightens a little as its grains leave; the decision arrives with the opening ring
			const sent = calm ? 0 : Math.sin(Math.PI * clamp((2.6 - until) / 1.0)) * 0.4;
			const reached = (age - 0.45) / RUN;
			const told = calm ? 0.85 : ease((ease(clamp(reached)) - share) / 0.06) * (reached > 0 ? 1 : 0) * Math.exp(-Math.max(0, age - 0.45 - RUN) * 0.9);
			machine(ctx, r, Math.max(sent, told));
		});
	};

	// ── g · light ──────────────────────────────────────────────────────────────────────────────────
	/** a soft round light, drawn once and scaled */
	let blob: HTMLCanvasElement | OffscreenCanvas | undefined;
	/** the layer the light is painted on before it is tinted */
	let scratch: HTMLCanvasElement | OffscreenCanvas | undefined;
	let sctx: Ctx | undefined;
	const canvas = (w: number, h: number) => {
		if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h);
		const c = document.createElement('canvas');
		c.width = w;
		c.height = h;
		return c;
	};
	const blobOf = () => {
		if (blob) return blob;
		const cv = canvas(64, 64);
		const g = cv.getContext('2d') as Ctx | null;
		if (!g) return undefined;
		const rg = g.createRadialGradient(32, 32, 0, 32, 32, 32);
		// a gaussian-like falloff, so that overlapping lights blend without edges
		for (let i = 0; i <= 8; i++) rg.addColorStop(i / 8, `rgba(255,255,255,${(Math.exp(-((i / 8) ** 2) * 4.2) * (1 - i / 8)).toFixed(4)})`);
		g.fillStyle = rg;
		g.fillRect(0, 0, 64, 64);
		blob = cv;
		return blob;
	};
	/**
	 * Soft light along a way, `a(s)` strong (s 0–1) and `w(s)` px wide. The lights are laid closer where
	 * the way is narrow and each gives its share of the strength (they overlap about 2r / step times), so
	 * that the way is as strong where it is wide as where it is narrow, and shows no beads.
	 */
	const lightAlong = (g: Ctx, at: (s: number) => P, length: number, w: (s: number) => number, a: (s: number) => number) => {
		const b = blobOf();
		if (!b) return;
		let s = 0;
		while (s <= 1) {
			const r = w(s);
			const step = clamp(r * 0.45, 1.2, 5);
			const each = Math.min(1, (a(s) * step) / (0.7 * r));
			if (each > 0.001 && r > 0.5) {
				const [x, y] = at(s);
				g.globalAlpha = each;
				g.drawImage(b, x - r, y - r, r * 2, r * 2);
			}
			s += step / Math.max(1, length);
		}
	};
	/** paint white light on a layer of its own, tint it one colour, and lay it over the scene */
	const lightLayer = (ctx: Ctx, v: View, colour: string, paint: (g: Ctx) => void) => {
		const W = front.canvas.width;
		const H = front.canvas.height;
		if (!scratch || scratch.width !== W || scratch.height !== H) {
			scratch = canvas(W, H);
			sctx = (scratch.getContext('2d') ?? undefined) as Ctx | undefined;
		}
		if (!sctx) return;
		const g = sctx;
		g.setTransform(1, 0, 0, 1, 0, 0);
		g.globalCompositeOperation = 'source-over';
		g.globalAlpha = 1;
		g.clearRect(0, 0, W, H);
		const d = W / v.W;
		g.setTransform(d, 0, 0, d, 0, 0);
		paint(g);
		g.globalAlpha = 1;
		g.globalCompositeOperation = 'source-in';
		g.fillStyle = colour;
		g.fillRect(0, 0, v.W, v.H);
		g.globalCompositeOperation = 'source-over';
		ctx.save();
		ctx.setTransform(1, 0, 0, 1, 0, 0);
		ctx.drawImage(scratch, 0, 0);
		ctx.restore();
	};
	/** `g`: inhale (the light fills the ways up and gathers, 0–3.4 s, dimming until 5) · the forecast's glow (2.8–5, held until 8) · exhale (back down, 4.5–6.6) · the chart moves on (8–9) */
	const drawG = (ctx: Ctx, v: View, t: number, calm: boolean) => {
		const T = CYCLE.g;
		const n = Math.floor(t / T);
		const k = calm ? 7.0 : t - n * T;
		const c = chart(v, (n + ease((k - 8.0) / 1.0)) * STEP);
		pastLine(ctx, c, 1.2, 0.55);
		nowMark(ctx, c, 0.18);
		const w0 = Math.max(6, v.W * 0.014);
		/** each roof's way, up (outer) or down (inner), lit behind a front (from the roof, or from now) */
		const ways = (g: Ctx, bow: (r: P, to: P) => P, width: number, front: number, fromNow: boolean, a: number) =>
			roofs.forEach((r) => {
				const ctrl = bow(r, c.to);
				const length = Math.hypot(r[0] - c.nowX, r[1] - c.nowY) * 1.15;
				const lit = (s: number) => ease(((fromNow ? s - (1 - front) : front - s) + 0.1) / 0.22);
				lightAlong(g, (s) => qp(r, ctrl, c.to, s), length, (s) => 2 + width * (1 - s) ** 0.8, (s) => a * lit(s));
			});
		// inhale: the light fills the ways from the roofs up to now
		const rise = calm ? 1 : soft(k / 2.6) * 1.1;
		// the ways up stay lit, dimming, until the light starts back down, so that the breath has no gap
		const held = calm ? 0.55 : 1 - ease((k - 3.2) / 1.8);
		lightLayer(ctx, v, GLOW(1), (g) => ways(g, bowUp, w0, rise, false, 0.2 * held));
		// the forecast: a glow from now to the right, as wide as the band and paler as it widens
		const reach = calm ? 1 : soft((k - 2.8) / 2.2);
		// the forecast stays until the chart moves on, so that the breath has no empty pause
		const stay = calm ? 1 : 1 - ease((k - 8.0) / 1.0);
		const ref = c.sd(c.nowX + (v.W - c.nowX) * 0.15);
		const end = c.nowX + (v.W - c.nowX) * reach;
		lightLayer(ctx, v, BLUE(1), (g) => {
			if (reach > 0 && stay > 0)
				lightAlong(
					g,
					(s) => {
						const x = c.nowX + (end - c.nowX) * s;
						return [x, c.ly(x)];
					},
					end - c.nowX,
					(s) => 4 + 2.8 * c.sd(c.nowX + (end - c.nowX) * s),
					(s) => 0.36 * Math.min(1, Math.sqrt(ref / Math.max(1, c.sd(c.nowX + (end - c.nowX) * s)))) * stay
				);
			// exhale: the light falls back down to the machines, on the loop's inner side, as a fine
			// bright line, not the wide soft light that went up, so that the two ways read apart
			const fall = calm ? 1.1 : soft((k - 4.5) / 2.0) * 1.1;
			const on = calm ? 0.8 : clamp((k - 4.5) * 3) * (1 - ease((k - 7.0) / 1.0));
			if (on > 0) ways(g, bowDown, w0 * 0.16, fall, true, 0.34 * on);
		});
		// the line through the forecast's middle, faint, as far as the glow has reached
		if (reach > 0 && stay > 0) {
			ctx.lineWidth = 1;
			ctx.strokeStyle = BLUE(0.45 * stay);
			ctx.beginPath();
			trace(ctx, c.nowX, end, c.ly);
			ctx.stroke();
		}
		model(ctx, c, calm ? 0.4 : Math.sin(Math.PI * clamp((k - 2.0) / 2.4)));
		roofs.forEach((r, i) => {
			const sent = calm ? 0 : Math.sin(Math.PI * clamp(k / 1.8)) * 0.35;
			const told = calm ? 1 : ease((k - 6.2 - i * 0.06) / 0.9) * (1 - ease((k - 8.0) / 1.0));
			machine(ctx, r, Math.max(sent, told), 1.4);
		});
	};

	const draw = (t: number, calm = false) => {
		clear();
		if (!view) return;
		const ctx = front;
		ctx.save();
		if (kind === 'd') drawD(ctx, view, t, calm);
		else if (kind === 'e') drawE(ctx, view, t, calm);
		else if (kind === 'f') drawF(ctx, view, t, calm);
		else drawG(ctx, view, t, calm);
		ctx.restore();
	};

	return {
		resize(v) {
			view = v;
			layout(v);
		},
		frame(_t, dt) {
			if (!view) return;
			clock += dt;
			draw(clock);
		},
		still() {
			draw(0, true);
		}
	};
};
