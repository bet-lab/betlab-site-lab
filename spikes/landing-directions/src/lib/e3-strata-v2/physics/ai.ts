// AI-driven forecasting and control: the machines on the roofs (heat pumps, fans, solar panels)
// report to a network drawn in the sky above them; it gathers into one point on a forecast of the
// block's load (the past solid, the future a widening band) and sends its decisions back down,
// where each machine answers with a ripple.
import type { MakePainter, Pt, View } from '../scenes.js';
import { px } from '../scenes.js';
import { QUIET, makeQuiet, type Quiet } from './ai-quiet.js';
import { makeAIIso } from './ai-iso.js';
import { makeAIDepth } from './ai-depth.js';
import { makeAIWarm } from './ai-warm.js';
import { claimAI } from './ai-owner.js';
import { makeAIDust } from './ai-dust.js';
import { makeAITransfer } from './ai-transfer.js';
import { makeAITransfer2 } from './ai-transfer-2.js';
import { makeAITwin } from './ai-twin.js';
import { makeAITwin2 } from './ai-twin-2.js';
import { makeAIOccupancy } from './ai-occupancy.js';

type Layout = { roofs: Pt[]; a: Pt[]; b: Pt[]; out: Pt; line: { y: number; amp: number } };

const row = (y: number, xs: number[]): Pt[] => xs.map((x) => [x, y] as const);

const LAYOUT: Record<'L' | 'V', Layout> = {
	L: {
		roofs: [
			[0.14, 0.612],
			[0.215, 0.63],
			[0.186, 0.433],
			[0.5, 0.396],
			[0.76, 0.486],
			[0.856, 0.616],
			[0.936, 0.656]
		],
		a: row(0.29, [0.13, 0.28, 0.43, 0.58, 0.73, 0.88]),
		b: row(0.19, [0.24, 0.42, 0.6, 0.78]),
		out: [0.52, 0.092],
		line: { y: 0.092, amp: 0.028 }
	},
	V: {
		roofs: [
			[0.045, 0.608],
			[0.105, 0.648],
			[0.07, 0.463],
			[0.49, 0.426],
			[0.705, 0.496],
			[0.95, 0.617],
			[0.9, 0.668]
		],
		a: row(0.33, [0.1, 0.26, 0.42, 0.58, 0.74, 0.9]),
		b: row(0.235, [0.2, 0.4, 0.6, 0.8]),
		out: [0.52, 0.12],
		line: { y: 0.12, amp: 0.024 }
	}
};

const HUE = 214;
const ink = (a: number) => `hsla(${HUE}, 46%, 28%, ${a})`;
const lit = (a: number) => `hsla(${HUE}, 78%, 46%, ${a})`;

type Pulse = { path: [number, number][]; at: number; up: boolean; roof: number };
type Ripple = { x: number; y: number; t: number };

export const makeAI: MakePainter = (setup) => {
	claimAI(setup.front.canvas);
	// the forecast in the photograph's own perspective (physics/ai-depth.ts)
	if (setup.layer !== 'line' && (setup.trial === 'k' || setup.trial === 'l')) return makeAIDepth(setup);
	if (setup.layer !== 'line' && setup.trial === 'm') return makeAIWarm(setup);
	if (setup.layer !== 'line' && setup.trial === 'n') return makeAIDust(setup);
	if (setup.layer !== 'line' && setup.trial === 's') return makeAITransfer(setup);
	if (setup.layer !== 'line' && setup.trial === 's2') return makeAITransfer2(setup);
	if (setup.layer !== 'line' && setup.trial === 't') return makeAITwin(setup);
	if (setup.layer !== 'line' && (setup.trial === 't2' || setup.trial === 't3')) return makeAITwin2(setup);
	if (setup.layer !== 'line' && setup.trial === 'u') return makeAIOccupancy(setup);
	if (setup.layer !== 'line') return makeForecast(setup);
	const { front, frame } = setup;
	const L = LAYOUT[frame];
	let view: View | undefined;
	let roofs: [number, number][] = [];
	let a: [number, number][] = [];
	let b: [number, number][] = [];
	let out: [number, number] = [0, 0];
	let links: number[][] = [];
	let pulses: Pulse[] = [];
	let ripples: Ripple[] = [];
	let shift = 0;
	let flash = 0;
	let since = 0;

	const pick = <T>(xs: T[]) => xs[Math.floor(Math.random() * xs.length)];

	const layout = (v: View) => {
		roofs = L.roofs.map((p) => px(v, p));
		a = L.a.map((p) => px(v, p));
		b = L.b.map((p) => px(v, p));
		out = px(v, L.out);
		// each machine talks to the two nearest nodes of the first layer
		links = roofs.map(([x]) =>
			a
				.map((p, i) => [Math.abs(p[0] - x), i] as const)
				.sort((m, n) => m[0] - n[0])
				.slice(0, 2)
				.map(([, i]) => i)
		);
	};

	const send = (up: boolean) => {
		const r = Math.floor(Math.random() * roofs.length);
		const ai = pick(links[r]);
		const bi = Math.floor(Math.random() * b.length);
		const path = [roofs[r], a[ai], b[bi], out];
		pulses.push({ path: up ? path : [...path].reverse(), at: 0, up, roof: r });
	};

	/** the block's load: a daily rhythm with a slower drift */
	const load = (x: number) => Math.sin(x * 9.5 + shift) * 0.62 + Math.sin(x * 23 + shift * 1.7) * 0.22 + Math.sin(x * 4.1 - shift * 0.6) * 0.3;

	const draw = () => {
		const ctx = front;
		ctx.save();
		ctx.setTransform(1, 0, 0, 1, 0, 0);
		ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
		ctx.restore();
		if (!view) return;
		const v = view;
		const ly = (x: number) => px(v, [0, L.line.y])[1] - load((x - v.ox) / v.dw) * L.line.amp * v.dh;
		const nowX = out[0];
		const x0 = Math.max(0, v.ox);
		const x1 = Math.min(v.W, v.ox + v.dw);
		// the forecast's band widens with the distance from now
		ctx.beginPath();
		for (let x = nowX; x <= x1; x += 4) ctx.lineTo(x, ly(x) - ((x - nowX) / v.dw) * v.dh * 0.09);
		for (let x = x1; x >= nowX; x -= 4) ctx.lineTo(x, ly(x) + ((x - nowX) / v.dw) * v.dh * 0.09);
		ctx.closePath();
		ctx.fillStyle = lit(0.1);
		ctx.fill();
		ctx.lineWidth = 1.5;
		ctx.strokeStyle = ink(0.75);
		ctx.beginPath();
		for (let x = x0; x <= nowX; x += 3) (x === x0 ? ctx.moveTo : ctx.lineTo).call(ctx, x, ly(x));
		ctx.stroke();
		ctx.setLineDash([4, 4]);
		ctx.strokeStyle = lit(0.85);
		ctx.beginPath();
		for (let x = nowX; x <= x1; x += 3) (x === nowX ? ctx.moveTo : ctx.lineTo).call(ctx, x, ly(x));
		ctx.stroke();
		ctx.setLineDash([]);
		// the network's lines
		ctx.lineWidth = 1;
		ctx.strokeStyle = ink(0.16);
		ctx.beginPath();
		roofs.forEach((r, i) =>
			links[i].forEach((j) => {
				ctx.moveTo(r[0], r[1]);
				ctx.lineTo(a[j][0], a[j][1]);
			})
		);
		for (const p of a)
			for (const q of b) {
				ctx.moveTo(p[0], p[1]);
				ctx.lineTo(q[0], q[1]);
			}
		for (const q of b) {
			ctx.moveTo(q[0], q[1]);
			ctx.lineTo(out[0], ly(out[0]));
		}
		ctx.stroke();
		// the pulses, each with a short tail
		// the out node rides on the forecast line
		const outY = ly(out[0]);
		const at = (q: [number, number]) => (q === out ? ([out[0], outY] as const) : q);
		for (const p of pulses) {
			const seg = Math.min(p.path.length - 2, Math.floor(p.at));
			const f = p.at - seg;
			const [ax, ay] = at(p.path[seg]);
			const [bx, by] = at(p.path[seg + 1]);
			const x = ax + (bx - ax) * f;
			const y = ay + (by - ay) * f;
			const tx = ax + (bx - ax) * Math.max(0, f - 0.22);
			const ty = ay + (by - ay) * Math.max(0, f - 0.22);
			ctx.strokeStyle = p.up ? ink(0.5) : lit(0.55);
			ctx.lineWidth = 1.6;
			ctx.beginPath();
			ctx.moveTo(tx, ty);
			ctx.lineTo(x, y);
			ctx.stroke();
			ctx.fillStyle = p.up ? ink(0.9) : lit(0.95);
			ctx.beginPath();
			ctx.arc(x, y, 2.4, 0, Math.PI * 2);
			ctx.fill();
		}
		// nodes
		const node = (x: number, y: number, r: number, fill: string) => {
			ctx.beginPath();
			ctx.arc(x, y, r, 0, Math.PI * 2);
			ctx.fillStyle = fill;
			ctx.fill();
			ctx.lineWidth = 1.2;
			ctx.strokeStyle = ink(0.7);
			ctx.stroke();
		};
		for (const p of a) node(p[0], p[1], 3.4, 'rgba(255,255,255,0.92)');
		for (const p of b) node(p[0], p[1], 3.4, 'rgba(255,255,255,0.92)');
		node(out[0], outY, 4.6 + flash * 2.5, lit(0.85));
		for (const r of roofs) node(r[0], r[1], 3, lit(0.9));
		for (const r of ripples) {
			ctx.strokeStyle = lit(0.7 * (1 - r.t));
			ctx.lineWidth = 1.3;
			ctx.beginPath();
			ctx.ellipse(r.x, r.y, 4 + r.t * 26, (4 + r.t * 26) * 0.42, 0, 0, Math.PI * 2);
			ctx.stroke();
		}
	};

	return {
		resize(v) {
			view = v;
			layout(v);
		},
		frame(_t, dt) {
			if (!view) return;
			shift += dt * 0.12;
			since += dt;
			if (since > 0.32) {
				since = 0;
				send(true);
			}
			flash = Math.max(0, flash - dt * 2.4);
			for (const p of pulses) p.at += dt * 1.45;
			const done = pulses.filter((p) => p.at >= p.path.length - 1);
			pulses = pulses.filter((p) => p.at < p.path.length - 1);
			for (const p of done) {
				if (p.up) {
					flash = 1;
					if (Math.random() < 0.7) send(false);
				} else {
					const [x, y] = p.path[p.path.length - 1];
					ripples.push({ x, y, t: 0 });
				}
			}
			for (const r of ripples) r.t += dt / 1.3;
			ripples = ripples.filter((r) => r.t < 1);
			draw();
		},
		still() {
			if (!view) return;
			for (let i = 0; i < 5; i++) {
				send(true);
				pulses[pulses.length - 1].at = 0.4 + i * 0.5;
			}
			send(false);
			pulses[pulses.length - 1].at = 1.6;
			draw();
		}
	};
};

/**
 * The same block drawn around its forecast (`field`, the landing's: a fan chart in the sky). The
 * measured past is a heavy line, the future a band of 50, 80 and 95 % that widens with the distance
 * from now. The block's machines feed the forecast and take its decisions back, and that loop is what
 * moves; nothing crawls along the lines — a stroke fills from one end to the other, or brightens as a
 * whole. Three trial versions (`?ai=`, scenes.ts `Trial`):
 * - `a` the loop, step by step: the machines' readings fill in towards now, the model there swells,
 *   the forecast unfurls to the right, and its decisions fill back down to the machines, which glow
 * - `b` a rolling horizon: time advances in steps; at each, every machine's stroke brightens at once
 *   (a new reading), the chart slides left by the step, the forecast is redrawn from the new now and
 *   the machines answer
 * - `c` the sum: each machine's load is a layer of the block's load, stacked as it arrives from its
 *   roof; the forecast grows from the top of the stack, and its decisions go back to the machines
 * Quieter versions, `d` to `g`, are drawn by physics/ai-quiet.ts.
 */
const FAN: Record<'L' | 'V', { y: number; amp: number; now: number; spread: number }> = {
	L: { y: 0.15, amp: 0.05, now: 0.5, spread: 0.11 },
	V: { y: 0.17, amp: 0.04, now: 0.55, spread: 0.08 }
};
const Z = [0.674, 1.282, 1.96];
/** the version shown when the landing names none (or one this scene has not drawn) */
const AI_DEFAULT = 'a';
/** one turn of the loop, s, and the moment the still composition shows (everything in place) */
const CYCLE = { a: 7, b: 1.8, c: 8 } as const;
/**
 * The still's moment, once every decision has reached its machine (`a`: the last at 5.38 s, its glow
 * full at 5.58 s; `c`: 6.38 and 6.58 s; `b`: the machines' answer at its height). The still also keeps
 * the readings faintly drawn, so that it shows the whole loop at once: gathered, the model, the
 * forecast and the decisions.
 */
const STILL_AT = { a: 5.65, b: 1.1, c: 6.65 } as const;
/** how strongly the still keeps the readings and the machines' answer */
const STILL_READ = 0.32;
/** a machine is drawn only inside the box, and no closer to the chart's foot than this, px */
const CLEAR = 28;
/** how far the chart moves at each step, in widths of the photograph */
const STEP = 0.022;

const clamp = (x: number) => Math.max(0, Math.min(1, x));
const ease = (x: number) => {
	const k = clamp(x);
	return k * k * (3 - 2 * k);
};
/** 0 → 1 → 0 over [a, b] */
const bump = (x: number, a: number, b: number) => Math.sin(Math.PI * clamp((x - a) / (b - a)));

const makeForecast: MakePainter = (setup) => {
	const { front, frame, trial } = setup;
	const L = LAYOUT[frame];
	const F = FAN[frame];
	// the quieter versions (physics/ai-quiet.ts); a letter drawn by neither is drawn as the default
	if (QUIET.includes(trial)) return makeQuiet(setup, trial as Quiet, L.roofs, F);
	if (trial === 'i' || trial === 'j') return makeAIIso(setup);
	const kind: 'a' | 'b' | 'c' = trial === 'b' || trial === 'c' ? trial : AI_DEFAULT;
	let view: View | undefined;
	let roofs: [number, number][] = [];
	let clock = 0;

	/** the block's load at u (photograph widths), a sum of slow waves */
	const load = (u: number) => Math.sin(u * 9.5) * 0.62 + Math.sin(u * 23 + 1.1) * 0.22 + Math.sin(u * 4.1 - 0.4) * 0.3;
	/** `c`: machine i's share of the load at u, 0.2–0.8 */
	const share = (i: number, u: number) => 0.5 + 0.3 * Math.sin(u * (6 + i * 1.7) + i * 1.9);

	/**
	 * The machines in view: a box that crops the photograph (a landscape tablet, 1024 × 768: 686px of a
	 * 1,032px wide photograph) leaves some roofs outside, and a low box (820 × 600) can bring the highest
	 * roof up to the chart; those are not drawn, nor their strokes.
	 */
	const layout = (v: View) => {
		roofs = L.roofs.map((p) => px(v, p));
		const c = chart(v, 0);
		const pad = 10;
		roofs = roofs.filter(([x, y]) => x >= pad && x <= v.W - pad && y >= c.foot + CLEAR && y <= v.H - pad);
	};

	/** the chart's frame at a moment: where now is, its base line and size (no taller than the canvas) */
	const chart = (v: View, drift: number) => {
		const nowX = v.W * F.now;
		// The forecast's size follows the photograph, but no more than the canvas: a box much wider
		// than the photograph crops its sky away (900 × 900: the tall photograph, about 1022px, in a 493px
		// box), and the forecast would sit above the box.
		const sc = Math.min(v.dh, v.H);
		const amp = F.amp * sc;
		const reach = (1 - F.now) * sc * F.spread;
		/** how far the forecast reaches above and below its base line: the now mark and the widest band */
		// (`c`: the stack stands on a foot 3 amp below its middle, its top about the base line)
		const above = Math.max(amp * 1.9, amp * (kind === 'c' ? 1.3 : 1.15) + reach);
		const below = kind === 'c' ? amp * 3 : Math.max(amp * 1.6, amp * 1.15 + reach);
		const pad = Math.max(14, v.H * 0.035);
		const base = Math.min(v.H - pad - below, Math.max(pad + above, px(v, [0, F.y])[1]));
		const u = (x: number) => (x - v.ox) / v.dw + drift;
		const foot = base + amp * (kind === 'c' ? 3 : 1.6);
		/** `c`: the height of one unit of share in the stack */
		const unit = (amp * 3) / (Math.max(1, roofs.length) * 0.5);
		const stack = (x: number, n: number) => {
			let h = 0;
			for (let i = 0; i < n; i++) h += share(i, u(x));
			return foot - h * unit;
		};
		const ly = kind === 'c' ? (x: number) => stack(x, roofs.length) : (x: number) => base - load(u(x)) * amp;
		/** half the band's width at x for the quantile z */
		const half = (x: number, z: number) => Math.max(0, (x - nowX) / v.W) * sc * F.spread * (z / 1.96);
		return { nowX, nowY: ly(nowX), amp, base, foot, ly, half, stack, u };
	};
	type Chart = ReturnType<typeof chart>;

	/** a stroke from a to b, bowed like the drops from the sky, filled from a for the share f */
	const strand = (ctx: CanvasRenderingContext2D, a: [number, number], b: [number, number], ctrl: [number, number], f: number) => {
		if (f <= 0) return;
		let len = 0;
		let [px0, py0] = a;
		for (let k = 1; k <= 16; k++) {
			const t = k / 16;
			const x = (1 - t) ** 2 * a[0] + 2 * (1 - t) * t * ctrl[0] + t * t * b[0];
			const y = (1 - t) ** 2 * a[1] + 2 * (1 - t) * t * ctrl[1] + t * t * b[1];
			len += Math.hypot(x - px0, y - py0);
			px0 = x;
			py0 = y;
		}
		ctx.setLineDash(f >= 1 ? [] : [f * len, len * 2]);
		ctx.beginPath();
		ctx.moveTo(a[0], a[1]);
		ctx.quadraticCurveTo(ctrl[0], ctrl[1], b[0], b[1]);
		ctx.stroke();
		ctx.setLineDash([]);
	};
	const ctrlOf = (r: [number, number], to: [number, number]): [number, number] => [r[0], (r[1] + to[1]) / 2];

	/** the past: its line (and, but for `c`, its area filled down to the foot) */
	const past = (ctx: CanvasRenderingContext2D, c: Chart, fill: boolean) => {
		if (fill) {
			ctx.beginPath();
			ctx.moveTo(0, c.foot);
			for (let x = 0; x <= c.nowX; x += 3) ctx.lineTo(x, c.ly(x));
			ctx.lineTo(c.nowX, c.foot);
			ctx.closePath();
			const pg = ctx.createLinearGradient(0, c.base - c.amp, 0, c.foot);
			pg.addColorStop(0, ink(0.2));
			pg.addColorStop(1, ink(0));
			ctx.fillStyle = pg;
			ctx.fill();
		}
		ctx.lineJoin = 'round';
		ctx.lineCap = 'round';
		ctx.lineWidth = 3.5;
		ctx.strokeStyle = ink(0.88);
		ctx.beginPath();
		for (let x = 0; x <= c.nowX; x += 3) (x === 0 ? ctx.moveTo : ctx.lineTo).call(ctx, x, c.ly(x));
		ctx.lineTo(c.nowX, c.nowY);
		ctx.stroke();
	};

	/** the future: three bands and the middle line, drawn out from now for the share f; `bend` reshapes it */
	const future = (ctx: CanvasRenderingContext2D, v: View, c: Chart, f: number, a = 1, bend = (_x: number) => 0) => {
		if (f <= 0 || a <= 0) return;
		const end = c.nowX + (v.W - c.nowX) * f;
		const mid = (x: number) => c.ly(x) + bend(x);
		for (let q = Z.length - 1; q >= 0; q--) {
			ctx.beginPath();
			for (let x = c.nowX; x <= end; x += 4) ctx.lineTo(x, mid(x) - c.half(x, Z[q]));
			ctx.lineTo(end, mid(end) - c.half(end, Z[q]));
			ctx.lineTo(end, mid(end) + c.half(end, Z[q]));
			for (let x = end; x >= c.nowX; x -= 4) ctx.lineTo(x, mid(x) + c.half(x, Z[q]));
			ctx.closePath();
			ctx.fillStyle = lit([0.36, 0.22, 0.13][q] * a);
			ctx.fill();
		}
		ctx.lineWidth = 3;
		ctx.lineCap = 'round';
		ctx.strokeStyle = lit(0.95 * a);
		ctx.beginPath();
		for (let x = c.nowX; x <= end; x += 3) (x === c.nowX ? ctx.moveTo : ctx.lineTo).call(ctx, x, mid(x));
		ctx.lineTo(end, mid(end));
		ctx.stroke();
	};

	/** now: a mark across the chart and the model's point, swollen by `swell` (0–1) */
	const present = (ctx: CanvasRenderingContext2D, c: Chart, swell: number) => {
		ctx.strokeStyle = ink(0.5);
		ctx.lineWidth = 2;
		ctx.beginPath();
		ctx.moveTo(c.nowX, Math.min(c.base - c.amp * 1.9, c.nowY - c.amp));
		ctx.lineTo(c.nowX, c.foot);
		ctx.stroke();
		if (swell > 0) {
			const r = 10 + 26 * swell;
			const g = ctx.createRadialGradient(c.nowX, c.nowY, 0, c.nowX, c.nowY, r);
			g.addColorStop(0, lit(0.45 * swell));
			g.addColorStop(1, lit(0));
			ctx.fillStyle = g;
			ctx.beginPath();
			ctx.arc(c.nowX, c.nowY, r, 0, Math.PI * 2);
			ctx.fill();
		}
		ctx.fillStyle = lit(1);
		ctx.beginPath();
		ctx.arc(c.nowX, c.nowY, 6 + 4 * swell, 0, Math.PI * 2);
		ctx.fill();
		ctx.lineWidth = 2;
		ctx.strokeStyle = 'rgba(255,255,255,0.95)';
		ctx.stroke();
	};

	/** a machine: its mark, and a glow as strong as `a` (wider as it takes a decision, `answer`) */
	const machine = (ctx: CanvasRenderingContext2D, [rx, ry]: [number, number], a: number, answer = 0) => {
		const r = 14 + 12 * a + 10 * answer;
		const g = ctx.createRadialGradient(rx, ry, 0, rx, ry, r);
		g.addColorStop(0, lit(0.2 + 0.65 * a));
		g.addColorStop(1, lit(0));
		ctx.fillStyle = g;
		ctx.beginPath();
		ctx.arc(rx, ry, r, 0, Math.PI * 2);
		ctx.fill();
		ctx.fillStyle = lit(0.95);
		ctx.beginPath();
		ctx.arc(rx, ry, 3.6 + 1.4 * a, 0, Math.PI * 2);
		ctx.fill();
	};

	/** `a`: gather (0–1.6 s) · the model (1.3–2.4) · the forecast (2.2–3.8) · decisions (3.8–5.2) · hold */
	const drawA = (ctx: CanvasRenderingContext2D, v: View, t: number, calm: boolean) => {
		const n = Math.floor(t / CYCLE.a);
		const k = t - n * CYCLE.a;
		// each turn reads the next step: the chart moves on while the model works
		const c = chart(v, (n + ease((k - 1.3) / 1.0)) * STEP);
		const to: [number, number] = [c.nowX, c.nowY];
		past(ctx, c, true);
		// last turn's forecast fades as the new readings come in; the new one unfurls from now
		future(ctx, v, c, 1, 1 - ease(k / 0.9));
		future(ctx, v, c, ease((k - 2.2) / 1.6));
		const fade = 1 - ease((k - 5.8) / 1.0);
		// the readings fade once the model has taken them, so the decisions read as their own stroke
		const taken = calm ? STILL_READ : 1 - ease((k - 2.6) / 1.0);
		ctx.lineCap = 'round';
		roofs.forEach((r, i) => {
			const ctrl = ctrlOf(r, to);
			ctx.lineWidth = 6;
			ctx.strokeStyle = lit(0.08);
			strand(ctx, r, to, ctrl, 1);
			// the readings: from the roof up to now
			ctx.strokeStyle = lit(0.55 * taken);
			strand(ctx, r, to, ctrl, ease((k - i * 0.1) / 1.2));
			// the decisions: from now down to the roof, after the forecast
			ctx.lineWidth = 5;
			ctx.strokeStyle = ink(0.8 * fade);
			strand(ctx, to, r, ctrl, ease((k - 3.8 - i * 0.08) / 1.1));
		});
		present(ctx, c, calm ? STILL_READ : bump(k, 1.3, 2.6));
		roofs.forEach((r, i) => {
			const sent = 1 - ease((k - i * 0.1) / 0.8);
			const told = ease((k - 4.7 - i * 0.08) / 0.4) * fade;
			machine(ctx, r, Math.max(sent * 0.6, told), told);
		});
	};

	/** `b`: a step every CYCLE.b s — readings brighten together, the chart slides, the forecast is redrawn */
	const drawB = (ctx: CanvasRenderingContext2D, v: View, t: number, calm: boolean) => {
		const n = Math.floor(t / CYCLE.b);
		const k = t - n * CYCLE.b;
		const slide = ease(k / 0.7);
		const c = chart(v, (n + slide) * STEP);
		const to: [number, number] = [c.nowX, c.nowY];
		// the forecast is remade at each step: a small change in its shape, eased in as the chart slides
		const tilt = (m: number) => 0.5 * Math.sin(m * 1.7) + 0.5 * Math.sin(m * 0.6 + 1);
		const bend = (x: number) => ((x - c.nowX) / (v.W - c.nowX)) * c.amp * 0.9 * (tilt(n) + (tilt(n + 1) - tilt(n)) * slide);
		past(ctx, c, true);
		future(ctx, v, c, 1, 1, bend);
		const read = calm ? STILL_READ * 1.4 : Math.exp(-k * 2.6);
		ctx.lineCap = 'round';
		roofs.forEach((r) => {
			ctx.lineWidth = 6;
			ctx.strokeStyle = lit(0.12 + 0.6 * read);
			strand(ctx, r, to, ctrlOf(r, to), 1);
		});
		present(ctx, c, calm ? STILL_READ : bump(k, 0.15, 0.9));
		const told = bump(k, 0.6, 1.6);
		roofs.forEach((r) => machine(ctx, r, 0.25 + 0.7 * told));
	};

	/** `c`: each machine's layer arrives from its roof (0–3.4 s) · the forecast (3.2–4.8) · decisions (4.8–6.2) · hold */
	const drawC = (ctx: CanvasRenderingContext2D, v: View, t: number, calm: boolean) => {
		const n = Math.floor(t / CYCLE.c);
		const k = t - n * CYCLE.c;
		const c = chart(v, n * STEP * 2);
		const fade = 1 - ease((k - 7) / 1);
		const m = roofs.length;
		// the layers, from the bottom: each fills in across the past as its reading arrives
		for (let i = 0; i < m; i++) {
			const a = ease((k - (0.5 + i * 0.4)) / 0.5) * fade;
			if (a <= 0) continue;
			ctx.beginPath();
			for (let x = 0; x <= c.nowX; x += 3) ctx.lineTo(x, c.stack(x, i + 1));
			ctx.lineTo(c.nowX, c.stack(c.nowX, i + 1));
			for (let x = c.nowX; x >= 0; x -= 3) ctx.lineTo(x, c.stack(x, i));
			ctx.lineTo(0, c.stack(0, i));
			ctx.closePath();
			ctx.fillStyle = lit((i % 2 ? 0.4 : 0.24) * a);
			ctx.fill();
		}
		past(ctx, c, false);
		future(ctx, v, c, ease((k - 3.2) / 1.6));
		ctx.lineCap = 'round';
		roofs.forEach((r, i) => {
			// each roof's reading goes to its own layer at now
			const at: [number, number] = [c.nowX, (c.stack(c.nowX, i) + c.stack(c.nowX, i + 1)) / 2];
			const ctrl = ctrlOf(r, at);
			ctx.lineWidth = 6;
			ctx.strokeStyle = lit(0.07);
			strand(ctx, r, at, ctrl, 1);
			ctx.strokeStyle = lit(0.55 * (calm ? STILL_READ : 1 - ease((k - 3.4) / 1.0)));
			strand(ctx, r, at, ctrl, ease((k - i * 0.4) / 0.6));
			ctx.lineWidth = 5;
			ctx.strokeStyle = ink(0.8 * fade);
			strand(ctx, [c.nowX, c.nowY], r, ctrlOf(r, [c.nowX, c.nowY]), ease((k - 4.8 - i * 0.08) / 1.1));
		});
		present(ctx, c, calm ? STILL_READ : bump(k, 3, 4));
		roofs.forEach((r, i) => {
			const sent = bump(k, i * 0.4 - 0.1, i * 0.4 + 0.7);
			const told = ease((k - 5.7 - i * 0.08) / 0.4) * fade;
			machine(ctx, r, Math.max(sent * 0.6, told), told);
		});
	};

	const draw = (t: number, calm = false) => {
		const ctx = front;
		ctx.save();
		ctx.setTransform(1, 0, 0, 1, 0, 0);
		ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
		ctx.restore();
		if (!view) return;
		if (kind === 'a') drawA(ctx, view, t, calm);
		else if (kind === 'b') drawB(ctx, view, t, calm);
		else drawC(ctx, view, t, calm);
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
			draw(STILL_AT[kind], true);
		}
	};
};
