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

export const makeRenew: MakePainter = (setup) => {
	if (setup.layer !== 'line') return makeGround(setup);
	const { front, frame } = setup;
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

/**
 * The same loop with the whole cut-away ground as its temperature field (`field`: a smooth field
 * like a thermal image of the section; `grain`: the field stippled, each grain's size and colour its
 * temperature). The field follows each house's draw with the ground's slowness: it relaxes towards
 * what the boreholes put in or take out, so a cooled patch stays a while after its house stops.
 * The boreholes are pipes (U-tubes, 3px), the shared pipe 4px, and what they carry moves in them.
 */
const NX = 120;
const NY = 40;
/** cool – neutral – warm, as a thermal camera's diverging scale on the soil: the cool and warm ends */
const FIELD_COOL = [70, 150, 220] as const;
const FIELD_WARM = [240, 120, 50] as const;

/**
 * The first composition's moment. Every house has drawn (or given) the same way for the stretch the
 * ground settles over (0.3–2.4), so the field shows; at 0.9 the draws had just changed sign and the
 * settled field all but cancelled (two houses: about an eighth of the colour the motion shows).
 */
const STILL = 2.4;

const makeGround: MakePainter = ({ front, frame, layer }) => {
	const P = PLACES[frame];
	let view: View | undefined;
	let clock = 0;
	let xs: number[][] = [];
	let y = { top: 0, pipe: 0, bottom: 0, foot: 0 };
	let ends: [number, number] = [0, 0];
	let risers: number[] = [];
	const T = new Float32Array(NX * NY);
	const img = typeof document === 'undefined' ? null : document.createElement('canvas');
	if (img) {
		img.width = NX;
		img.height = NY;
	}
	const ictx = img?.getContext('2d');
	const data = ictx?.createImageData(NX, NY);
	let bits: { s: number; speed: number }[] = [];
	let tubes: { h: number; i: number; s: number }[] = [];
	let dots: { x: number; y: number; gx: number; gy: number; j: number }[] = [];

	/** per house, how much each cell of the field feels its boreholes (fixed for a box) */
	let reach: Float32Array[] = [];
	const weigh = (v: View) => {
		const sx = (xs[0][1] - xs[0][0] || 40) * 0.75;
		const mid = (y.pipe + y.bottom) / 2;
		const sy = (y.bottom - y.pipe) * 0.55;
		const across = new Float32Array(NY);
		for (let j = 0; j < NY; j++) {
			const yy = y.top + (j / (NY - 1)) * (y.foot - y.top);
			across[j] = Math.exp(-((yy - mid) ** 2) / (2 * sy * sy));
		}
		reach = xs.map((row) => {
			const w = new Float32Array(NX * NY);
			for (const x of row)
				for (let i = 0; i < NX; i++) {
					const dx = (i / (NX - 1)) * v.W - x;
					if (Math.abs(dx) > sx * 3) continue;
					const fx = Math.exp(-(dx * dx) / (2 * sx * sx)) * 0.62;
					for (let j = 0; j < NY; j++) if (across[j] >= 0.01) w[j * NX + i] += across[j] * fx;
				}
			return w;
		});
	};

	const layout = (v: View) => {
		xs = P.houses.map((h) => h.map((u) => px(v, [u, 0])[0]));
		y = { top: px(v, [0, P.top])[1], pipe: px(v, [0, P.pipe])[1], bottom: px(v, [0, P.bottom])[1], foot: v.H };
		weigh(v);
		ends = [xs[0][0], xs[xs.length - 1][xs[0].length - 1]];
		risers = P.risers.map((u) => px(v, [u, 0])[0]);
		const nb = Math.round((ends[1] - ends[0]) / 16);
		bits = Array.from({ length: nb }, (_, i) => ({ s: i / nb, speed: 0.06 }));
		tubes = xs.flatMap((row, h) => row.flatMap((_, i) => [0, 0.5].map((s) => ({ h, i, s }))));
		dots = [];
		const step = 6;
		for (let yy = y.top + 4; yy < y.foot; yy += step * 0.87)
			for (let xx = (Math.round(yy / step) % 2) * step * 0.5; xx < v.W; xx += step) {
				const jx = xx + (Math.random() - 0.5) * 2.4;
				const jy = yy + (Math.random() - 0.5) * 2.4;
				dots.push({ x: jx, y: jy, gx: (jx / v.W) * (NX - 1), gy: ((jy - y.top) / (y.foot - y.top)) * (NY - 1), j: Math.random() });
			}
		settle(STILL);
	};

	const demand = (h: number, t: number) => {
		const n = P.houses.length;
		return Math.sin(t * 0.55 + (h / Math.max(1, n - 1)) * Math.PI);
	};

	/** where the ground is heading: each borehole draws (heating: cooler) or gives (cooling: warmer) */
	const target = (t: number, out: Float32Array) => {
		out.fill(0);
		reach.forEach((w, h) => {
			const d = -demand(h, t);
			for (let k = 0; k < w.length; k++) out[k] += d * w[k];
		});
	};
	const goal = new Float32Array(NX * NY);
	const relax = (t: number, k: number) => {
		target(t, goal);
		for (let i = 0; i < T.length; i++) T[i] += (goal[i] - T[i]) * k;
	};
	const settle = (t: number) => {
		T.fill(0);
		for (let n = 0; n < 6; n++) relax(t - (6 - n) * 0.35, 0.45);
	};

	const sample = (gx: number, gy: number) => {
		const i = Math.max(0, Math.min(NX - 2, Math.floor(gx)));
		const j = Math.max(0, Math.min(NY - 2, Math.floor(gy)));
		const fx = gx - i;
		const fy = gy - j;
		const a = T[j * NX + i] * (1 - fx) + T[j * NX + i + 1] * fx;
		const b = T[(j + 1) * NX + i] * (1 - fx) + T[(j + 1) * NX + i + 1] * fx;
		return a * (1 - fy) + b * fy;
	};

	const draw = (t: number) => {
		const ctx = front;
		ctx.save();
		ctx.setTransform(1, 0, 0, 1, 0, 0);
		ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
		ctx.restore();
		if (!view || !img || !ictx || !data) return;
		const v = view;
		if (layer === 'field') {
			const px4 = data.data;
			for (let i = 0; i < T.length; i++) {
				const c = Math.max(-1, Math.min(1, T[i]));
				const end = c < 0 ? FIELD_COOL : FIELD_WARM;
				px4[i * 4] = end[0];
				px4[i * 4 + 1] = end[1];
				px4[i * 4 + 2] = end[2];
				// the field fades in over the cut's top edge, under the grass line
				const j = Math.floor(i / NX);
				px4[i * 4 + 3] = Math.round(Math.min(0.82, Math.abs(c) * 0.95) * 255 * Math.min(1, j / 3));
			}
			ictx.putImageData(data, 0, 0);
			ctx.save();
			ctx.imageSmoothingEnabled = true;
			ctx.imageSmoothingQuality = 'high';
			ctx.drawImage(img, 0, y.top, v.W, y.foot - y.top);
			ctx.restore();
		} else {
			for (const warmth of [false, true]) {
				ctx.fillStyle = warmth ? 'rgb(240,118,46)' : 'rgb(62,146,222)';
				ctx.beginPath();
				for (const d of dots) {
					const c = sample(d.gx, d.gy);
					if (c > 0 !== warmth) continue;
					const r = Math.min(2.6, Math.abs(c) * 3.1) * (0.85 + 0.3 * Math.sin(t * 2 + d.j * 6.28));
					if (r < 0.35) continue;
					ctx.moveTo(d.x + r, d.y);
					ctx.arc(d.x, d.y, r, 0, Math.PI * 2);
				}
				ctx.fill();
			}
		}
		// the pipes
		ctx.lineCap = 'round';
		ctx.strokeStyle = 'rgba(34,36,40,0.72)';
		ctx.lineWidth = 3;
		ctx.beginPath();
		for (const row of xs)
			for (const x of row) {
				ctx.moveTo(x - 2.5, y.pipe);
				ctx.lineTo(x - 2.5, y.bottom);
				ctx.lineTo(x + 2.5, y.bottom);
				ctx.lineTo(x + 2.5, y.pipe);
			}
		ctx.stroke();
		ctx.lineWidth = 4.5;
		ctx.beginPath();
		ctx.moveTo(ends[0] - 8, y.pipe);
		ctx.lineTo(ends[1] + 8, y.pipe);
		for (const x of risers) {
			ctx.moveTo(x, y.top - 2);
			ctx.lineTo(x, y.pipe);
		}
		ctx.stroke();
		// what the boreholes carry: down one leg, up the other, coloured by what it takes from the ground
		const len = 2 * (y.bottom - y.pipe);
		for (const b of tubes) {
			const d = -demand(b.h, t);
			const x = xs[b.h][b.i];
			const at = b.s * len;
			const [bx, by] = at < len / 2 ? [x - 2.5, y.pipe + at] : [x + 2.5, y.bottom - (at - len / 2)];
			ctx.fillStyle = d > 0 ? `rgba(244,124,52,${0.5 + 0.5 * Math.abs(d)})` : `rgba(70,152,226,${0.5 + 0.5 * Math.abs(d)})`;
			ctx.beginPath();
			ctx.arc(bx, by, 2.6, 0, Math.PI * 2);
			ctx.fill();
		}
		// the shared pipe carries the difference across
		const net = xs.map((_, h) => demand(h, t));
		for (const b of bits) {
			const x = ends[0] + b.s * (ends[1] - ends[0]);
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
			ctx.fillStyle = heat > 0 ? 'rgba(244,124,52,0.95)' : 'rgba(70,152,226,0.95)';
			ctx.beginPath();
			ctx.arc(x, y.pipe, 3.4, 0, Math.PI * 2);
			ctx.fill();
		}
	};

	return {
		resize(v) {
			view = v;
			layout(v);
			clock = STILL;
		},
		frame(_t, dt) {
			if (!view) return;
			clock += dt;
			relax(clock, Math.min(1, dt * 1.1));
			const n = P.houses.length;
			const dir = Math.sign(demand(n - 1, clock) - demand(0, clock)) || 1;
			for (const b of bits) {
				b.s += dir * b.speed * dt;
				if (b.s > 1) b.s -= 1;
				if (b.s < 0) b.s += 1;
			}
			for (const b of tubes) {
				b.s += dt * 0.35;
				if (b.s > 1) b.s -= 1;
			}
			draw(clock);
		},
		still() {
			// the ground and the pipes stand at the same moment: the one the motion had reached, or the
			// first composition's (STILL, set on every resize)
			draw(clock);
		}
	};
};
