// Renewable energy systems: houses with solar roofs share a shallow ground loop. Short, thin
// boreholes under each house reach into the cut-away ground; one pipe joins them. While one house
// heats it draws warmth out of the ground under it and the ground there cools; a neighbour that
// cools puts its heat into the ground under it — the network carries the difference across, so
// the warm and the cool ground balance over the cycle.
import type { MakePainter, View } from '../scenes.js';
import { px } from '../scenes.js';

type Place = { houses: number[][]; top: number; pipe: number; bottom: number; risers: number[] };

const PLACES: Record<'L' | 'V', Place> = {
	L: {
		houses: [
			[0.09, 0.145, 0.2, 0.255],
			[0.415, 0.47, 0.525, 0.58],
			[0.735, 0.79, 0.845, 0.9]
		],
		top: 0.69,
		pipe: 0.725,
		bottom: 0.905,
		risers: [0.175, 0.5, 0.82]
	},
	V: {
		houses: [
			[0.13, 0.2, 0.27, 0.34],
			[0.6, 0.67, 0.74, 0.81]
		],
		top: 0.705,
		pipe: 0.738,
		bottom: 0.93,
		risers: [0.26, 0.73]
	}
};

const WARM = 24;
const COOL = 198;
const warm = (a: number) => `hsla(${WARM}, 88%, 56%, ${a})`;
const cool = (a: number) => `hsla(${COOL}, 70%, 62%, ${a})`;

export const makeRenew: MakePainter = ({ front, frame }) => {
	const P = PLACES[frame];
	let view: View | undefined;
	let clock = 0;
	type Bit = { s: number; speed: number; from: number };
	let bits: Bit[] = [];
	let xs: number[][] = [];
	let y = { top: 0, pipe: 0, bottom: 0 };
	let ends: [number, number] = [0, 0];

	const layout = (v: View) => {
		xs = P.houses.map((h) => h.map((u) => px(v, [u, 0])[0]));
		y = { top: px(v, [0, P.top])[1], pipe: px(v, [0, P.pipe])[1], bottom: px(v, [0, P.bottom])[1] };
		ends = [xs[0][0], xs[xs.length - 1][xs[0].length - 1]];
		bits = Array.from({ length: Math.round((ends[1] - ends[0]) / 9) }, () => ({ s: Math.random(), speed: 0.05 + Math.random() * 0.03, from: Math.random() }));
	};

	/** each house's demand over the cycle: + heating (draws heat), − cooling (gives heat) */
	const demand = (h: number, t: number) => {
		const n = P.houses.length;
		return Math.sin(t * 0.55 + (h / Math.max(1, n - 1)) * Math.PI);
	};

	const draw = (t: number) => {
		const ctx = front;
		ctx.save();
		ctx.setTransform(1, 0, 0, 1, 0, 0);
		ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
		ctx.restore();
		if (!view) return;
		const depth = y.bottom - y.pipe;
		// the ground around each borehole: cooler where heat is drawn, warmer where it is put
		xs.forEach((row, h) => {
			const d = demand(h, t);
			row.forEach((x, i) => {
				const local = d * (0.85 + 0.15 * Math.sin(t * 1.3 + i));
				const r = depth * (0.2 + 0.22 * Math.abs(local));
				const g = ctx.createRadialGradient(x, y.pipe + depth * 0.55, 0, x, y.pipe + depth * 0.55, r);
				const a = 0.5 * Math.abs(local);
				const c = local > 0 ? cool : warm;
				g.addColorStop(0, c(a));
				g.addColorStop(1, c(0));
				ctx.save();
				ctx.translate(x, y.pipe + depth * 0.55);
				ctx.scale(0.62, 1.35);
				ctx.translate(-x, -(y.pipe + depth * 0.55));
				ctx.fillStyle = g;
				ctx.beginPath();
				ctx.arc(x, y.pipe + depth * 0.55, r, 0, Math.PI * 2);
				ctx.fill();
				ctx.restore();
			});
		});
		// the boreholes and the shared pipe
		ctx.lineCap = 'round';
		ctx.strokeStyle = 'rgba(250,248,242,0.85)';
		ctx.lineWidth = 1.6;
		ctx.beginPath();
		for (const row of xs)
			for (const x of row) {
				ctx.moveTo(x, y.pipe);
				ctx.lineTo(x, y.bottom);
			}
		ctx.moveTo(ends[0] - 6, y.pipe);
		ctx.lineTo(ends[1] + 6, y.pipe);
		for (const u of P.risers) {
			const x = px(view, [u, 0])[0];
			ctx.moveTo(x, y.top);
			ctx.lineTo(x, y.pipe);
		}
		ctx.stroke();
		ctx.fillStyle = 'rgba(250,248,242,0.95)';
		for (const row of xs)
			for (const x of row) {
				ctx.beginPath();
				ctx.arc(x, y.bottom, 1.8, 0, Math.PI * 2);
				ctx.fill();
			}
		// what the pipe carries: heat moves from the houses that give it to the ones that draw it
		const net = xs.map((_, h) => demand(h, t));
		for (const b of bits) {
			const x = ends[0] + b.s * (ends[1] - ends[0]);
			// the direction of flow at this point: towards the houses that draw heat
			let nearest = 0;
			let best = Infinity;
			xs.forEach((row, h) => {
				const c = (row[0] + row[row.length - 1]) / 2;
				if (Math.abs(c - x) < best) {
					best = Math.abs(c - x);
					nearest = h;
				}
			});
			const heat = -net[nearest];
			ctx.fillStyle = heat > 0 ? warm(0.4 + 0.5 * Math.abs(heat)) : cool(0.4 + 0.5 * Math.abs(heat));
			ctx.beginPath();
			ctx.arc(x, y.pipe, 2.1, 0, Math.PI * 2);
			ctx.fill();
		}
	};

	return {
		resize(v) {
			view = v;
			layout(v);
		},
		frame(_t, dt) {
			if (!view) return;
			clock += dt;
			// the pipe's contents drift from the givers towards the takers
			const n = P.houses.length;
			const flowDir = Math.sign(demand(n - 1, clock) - demand(0, clock)) || 1;
			for (const b of bits) {
				b.s += flowDir * b.speed * dt;
				if (b.s > 1) b.s -= 1;
				if (b.s < 0) b.s += 1;
			}
			draw(clock);
		},
		still() {
			draw(0.9);
		}
	};
};
