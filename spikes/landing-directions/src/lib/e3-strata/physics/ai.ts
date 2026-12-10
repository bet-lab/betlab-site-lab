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

export const makeAI: MakePainter = ({ front, frame }) => {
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
