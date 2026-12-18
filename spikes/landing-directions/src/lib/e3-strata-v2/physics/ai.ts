// AI-driven forecasting and control: the machines on the roofs (heat pumps, fans, solar panels)
// report to a network drawn in the sky above them; it gathers into one point on a forecast of the
// block's load (the past solid, the future a widening band) and sends its decisions back down,
// where each machine answers with a ripple.
import type { MakePainter, Pt, View } from '../scenes.js';
import { px } from '../scenes.js';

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
 * The same block drawn around its forecast (`field`: a fan chart; `grain`: the fan as a cloud of
 * possible futures, grains). The forecast spans the frame's width in the sky: the measured past a
 * heavy line with its area filled down, the future a band that widens with the distance from now —
 * 50, 80 and 95 % — and moves on as time passes. The machines on the roofs feed it: soft, wide
 * strokes gather from them to the present; each machine glows as the forecast's decision reaches it
 * (the load ahead). The network's grid stays faint behind.
 */
const FAN: Record<'L' | 'V', { y: number; amp: number; now: number; spread: number }> = {
	L: { y: 0.15, amp: 0.05, now: 0.5, spread: 0.11 },
	V: { y: 0.17, amp: 0.04, now: 0.55, spread: 0.08 }
};
const Z = [0.674, 1.282, 1.96];

const makeForecast: MakePainter = ({ front, frame, layer }) => {
	const L = LAYOUT[frame];
	const F = FAN[frame];
	let view: View | undefined;
	let roofs: [number, number][] = [];
	let shift = 0;
	let glow = 0;
	/** fixed draws from a standard normal, per column, so the grains drift with the curve instead of flickering */
	let cloud: { x: number; z: number; r: number }[] = [];

	const load = (x: number) => Math.sin(x * 9.5 + shift) * 0.62 + Math.sin(x * 23 + shift * 1.7) * 0.22 + Math.sin(x * 4.1 - shift * 0.6) * 0.3;

	const layout = (v: View) => {
		roofs = L.roofs.map((p) => px(v, p));
		cloud = [];
		const cols = Math.ceil(v.W / 5);
		const gauss = () => {
			let u = 0;
			for (let i = 0; i < 6; i++) u += Math.random();
			return (u - 3) * 1.41;
		};
		for (let c = 0; c < cols; c++) for (let k = 0; k < 11; k++) cloud.push({ x: (c + Math.random()) * 5, z: gauss(), r: 1.1 + Math.random() * 0.9 });
	};

	const draw = () => {
		const ctx = front;
		ctx.save();
		ctx.setTransform(1, 0, 0, 1, 0, 0);
		ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
		ctx.restore();
		if (!view) return;
		const v = view;
		const x0 = 0;
		const x1 = v.W;
		const nowX = v.W * F.now;
		// The forecast's size follows the photograph, but no more than the canvas: a box much wider
		// than the photograph crops its sky away (900 × 900: the tall photograph, about 1022px, in a 493px
		// box), and the forecast would sit above the box.
		const sc = Math.min(v.dh, v.H);
		const amp = F.amp * sc;
		const reach = (1 - F.now) * sc * F.spread;
		/** how far the forecast reaches above and below its base line: the now mark and the widest band */
		const above = Math.max(amp * 1.9, amp * 1.15 + reach);
		const below = Math.max(amp * 1.6, amp * 1.15 + reach);
		const pad = Math.max(14, v.H * 0.035);
		const base = Math.min(v.H - pad - below, Math.max(pad + above, px(v, [0, F.y])[1]));
		const ly = (x: number) => base - load((x - v.ox) / v.dw) * amp;
		/** half the band's width at x for the quantile z */
		const half = (x: number, z: number) => Math.max(0, (x - nowX) / v.W) * sc * F.spread * (z / 1.96);
		const foot = base + amp * 1.6;

		// the machines feed the present: soft, wide strokes from each roof to the forecast's now
		const nowY = ly(nowX);
		ctx.lineCap = 'round';
		for (const [rx, ry] of roofs) {
			const g = ctx.createLinearGradient(rx, ry, nowX, nowY);
			g.addColorStop(0, lit(0.05));
			g.addColorStop(1, lit(0.22));
			ctx.strokeStyle = g;
			ctx.lineWidth = 7;
			ctx.beginPath();
			ctx.moveTo(rx, ry);
			ctx.quadraticCurveTo(rx, (ry + nowY) / 2, nowX, nowY);
			ctx.stroke();
		}

		if (layer === 'field') {
			// the past: its area filled down to the forecast's foot, and a heavy line
			ctx.beginPath();
			ctx.moveTo(x0, foot);
			for (let x = x0; x <= nowX; x += 3) ctx.lineTo(x, ly(x));
			ctx.lineTo(nowX, foot);
			ctx.closePath();
			const pg = ctx.createLinearGradient(0, base - amp, 0, foot);
			pg.addColorStop(0, ink(0.2));
			pg.addColorStop(1, ink(0));
			ctx.fillStyle = pg;
			ctx.fill();
			// the future: three bands, the widest faintest
			for (let q = Z.length - 1; q >= 0; q--) {
				ctx.beginPath();
				for (let x = nowX; x <= x1; x += 4) ctx.lineTo(x, ly(x) - half(x, Z[q]));
				for (let x = x1; x >= nowX; x -= 4) ctx.lineTo(x, ly(x) + half(x, Z[q]));
				ctx.closePath();
				ctx.fillStyle = lit([0.36, 0.22, 0.13][q]);
				ctx.fill();
			}
			ctx.lineJoin = 'round';
			ctx.lineWidth = 3.5;
			ctx.strokeStyle = ink(0.88);
			ctx.beginPath();
			for (let x = x0; x <= nowX; x += 3) (x === x0 ? ctx.moveTo : ctx.lineTo).call(ctx, x, ly(x));
			ctx.stroke();
			ctx.lineWidth = 3;
			ctx.strokeStyle = lit(0.95);
			ctx.beginPath();
			for (let x = nowX; x <= x1; x += 3) (x === nowX ? ctx.moveTo : ctx.lineTo).call(ctx, x, ly(x));
			ctx.stroke();
		} else {
			// the past as a dense run of grains on the measured line, the future as a cloud of possible loads
			ctx.fillStyle = ink(0.9);
			ctx.beginPath();
			for (const g of cloud) {
				const x = g.x;
				if (x > nowX || Math.abs(g.z) > 1.6) continue;
				const y = ly(x) + g.z * 1.4;
				ctx.moveTo(x + g.r, y);
				ctx.arc(x, y, g.r, 0, Math.PI * 2);
			}
			ctx.fill();
			ctx.fillStyle = lit(0.85);
			ctx.beginPath();
			for (const g of cloud) {
				const x = g.x;
				if (x <= nowX) continue;
				const y = ly(x) + g.z * (half(x, 1.96) / 1.96) + g.z * 1.2;
				ctx.moveTo(x + g.r, y);
				ctx.arc(x, y, g.r, 0, Math.PI * 2);
			}
			ctx.fill();
		}
		// now: a mark across the forecast
		ctx.strokeStyle = ink(0.5);
		ctx.lineWidth = 2;
		ctx.beginPath();
		ctx.moveTo(nowX, base - amp * 1.9);
		ctx.lineTo(nowX, foot);
		ctx.stroke();
		ctx.fillStyle = lit(1);
		ctx.beginPath();
		ctx.arc(nowX, nowY, 6, 0, Math.PI * 2);
		ctx.fill();
		ctx.lineWidth = 2;
		ctx.strokeStyle = 'rgba(255,255,255,0.95)';
		ctx.stroke();

		// each machine glows with the load the forecast sees for it
		roofs.forEach(([rx, ry], i) => {
			const ahead = load((nowX + ((i + 1) / roofs.length) * (x1 - nowX) * 0.6 - v.ox) / v.dw);
			const a = 0.25 + 0.55 * Math.max(0, Math.min(1, (ahead + 1.1) / 2.2)) * (0.75 + 0.25 * Math.sin(glow + i));
			const r = 18;
			const g = ctx.createRadialGradient(rx, ry, 0, rx, ry, r);
			g.addColorStop(0, lit(a));
			g.addColorStop(1, lit(0));
			ctx.fillStyle = g;
			ctx.beginPath();
			ctx.arc(rx, ry, r, 0, Math.PI * 2);
			ctx.fill();
			ctx.fillStyle = lit(0.95);
			ctx.beginPath();
			ctx.arc(rx, ry, 3.6, 0, Math.PI * 2);
			ctx.fill();
		});
	};

	return {
		resize(v) {
			view = v;
			layout(v);
		},
		frame(_t, dt) {
			if (!view) return;
			shift += dt * 0.12;
			glow += dt * 1.4;
			draw();
		},
		still() {
			draw();
		}
	};
};
