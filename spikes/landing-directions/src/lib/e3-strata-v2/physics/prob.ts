// Probabilistic decision making: two houses, two options, each with an uncertain outcome. Samples
// fall out of the sky and stack above each house into a histogram that grows into its
// distribution; one option is sure, the other is not. When both are full, the share of each
// beyond the same limit is shaded — the risk a decision weighs — and the stacks clear for the next run.
import type { MakePainter, Pt, View } from '../scenes.js';
import { px } from '../scenes.js';
import { makeProbOdds } from './prob-odds.js';
import { makeProbYard } from './prob-yard.js';

type Option = { centre: Pt; base: number; spread: number; peak: number };

const PLACES: Record<'L' | 'V', Option[]> = {
	L: [
		{ centre: [0.265, 0], base: 0.5, spread: 0.045, peak: 0.2 },
		{ centre: [0.75, 0], base: 0.515, spread: 0.085, peak: 0.2 }
	],
	V: [
		{ centre: [0.27, 0], base: 0.615, spread: 0.06, peak: 0.19 },
		{ centre: [0.73, 0], base: 0.625, spread: 0.105, peak: 0.19 }
	]
};

const HUE = 262;
const ink = (a: number) => `hsla(${HUE}, 34%, 30%, ${a})`;
const tint = (a: number) => `hsla(${HUE}, 52%, 46%, ${a})`;

/** a standard normal draw */
const normal = () => {
	let u = 0;
	while (!u) u = Math.random();
	return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * Math.random());
};

export const makeProb: MakePainter = (stage) => {
	if (stage.trial === 'a') return makeProbOdds(stage);
	if (stage.trial === 'b') return makeProbYard(stage);
	const { front, frame } = stage;
	const options = PLACES[frame];
	let view: View | undefined;
	// per option: bin counts, the falling samples, and the run's size
	type Fall = { bin: number; x: number; y: number; vy: number };
	type Run = { counts: number[]; falling: Fall[]; total: number; made: number; bins: number; binW: number; dot: number; x0: number; base: number; sigma: number; peak: number; centre: number };
	let runs: Run[] = [];
	let clock = 0;
	let phase: 'fill' | 'hold' | 'clear' = 'fill';
	let hold = 0;
	let alpha = 1;

	const setup = () => {
		if (!view) return;
		const v = view;
		runs = options.map((o) => {
			const [cx] = px(v, [o.centre[0], o.base]);
			const base = px(v, [0, o.base])[1];
			const sigma = o.spread * v.dw;
			const peak = o.peak * v.dh;
			const dot = Math.max(3, Math.min(6, v.dw / 260));
			const binW = dot * 1.18;
			const bins = Math.ceil((sigma * 6) / binW);
			const x0 = cx - (bins * binW) / 2;
			// enough samples that the narrow one's tallest stack meets its curve
			const narrow = options[0].spread * v.dw;
			const total = Math.round((peak * narrow * Math.sqrt(2 * Math.PI)) / (binW * dot));
			return { counts: new Array(bins).fill(0), falling: [], total, made: 0, bins, binW, dot, x0, base, sigma, peak: (peak * narrow) / sigma, centre: cx };
		});
		phase = 'fill';
		alpha = 1;
	};

	const curve = (r: Run, x: number) => r.peak * Math.exp(-0.5 * ((x - r.centre) / r.sigma) ** 2);

	const draw = (shade: number) => {
		const ctx = front;
		ctx.save();
		ctx.setTransform(1, 0, 0, 1, 0, 0);
		ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
		ctx.restore();
		if (!view) return;
		ctx.globalAlpha = alpha;
		for (const r of runs) {
			const left = r.centre - 3 * r.sigma;
			const right = r.centre + 3 * r.sigma;
			// the limit both options are held to
			const limit = r.centre + 2 * runs[0].sigma;
			if (shade > 0) {
				ctx.beginPath();
				ctx.moveTo(limit, r.base);
				for (let x = limit; x <= right; x += 2) ctx.lineTo(x, r.base - curve(r, x));
				ctx.lineTo(right, r.base);
				ctx.closePath();
				ctx.fillStyle = tint(0.32 * shade);
				ctx.fill();
				ctx.strokeStyle = ink(0.55 * shade);
				ctx.lineWidth = 1;
				ctx.setLineDash([3, 3]);
				ctx.beginPath();
				ctx.moveTo(limit, r.base + 6);
				ctx.lineTo(limit, r.base - r.peak * 1.08);
				ctx.stroke();
				ctx.setLineDash([]);
			}
			// the stacks
			ctx.fillStyle = tint(0.88);
			for (let b = 0; b < r.bins; b++) {
				const cx = r.x0 + (b + 0.5) * r.binW;
				for (let c = 0; c < r.counts[b]; c++) {
					ctx.beginPath();
					ctx.arc(cx, r.base - r.dot * (c + 0.5) - 1.5, r.dot * 0.42, 0, Math.PI * 2);
					ctx.fill();
				}
			}
			ctx.fillStyle = tint(0.7);
			for (const f of r.falling) {
				ctx.beginPath();
				ctx.arc(f.x, f.y, r.dot * 0.42, 0, Math.PI * 2);
				ctx.fill();
			}
			// the distribution the stacks grow into, and the line they stand on
			ctx.strokeStyle = ink(0.78);
			ctx.lineWidth = 1.4;
			ctx.beginPath();
			for (let x = left; x <= right; x += 2) {
				const y = r.base - curve(r, x);
				if (x === left) ctx.moveTo(x, y);
				else ctx.lineTo(x, y);
			}
			ctx.stroke();
			ctx.strokeStyle = ink(0.45);
			ctx.lineWidth = 1;
			ctx.beginPath();
			ctx.moveTo(left - 8, r.base);
			ctx.lineTo(right + 8, r.base);
			ctx.stroke();
			// the expected outcome
			ctx.beginPath();
			ctx.moveTo(r.centre, r.base);
			ctx.lineTo(r.centre, r.base + 7);
			ctx.stroke();
		}
		ctx.globalAlpha = 1;
	};

	return {
		resize(v) {
			view = v;
			setup();
		},
		frame(_t, dt) {
			if (!view) return;
			clock += dt;
			const g = view.dh * 1.6;
			if (phase === 'fill') {
				let done = true;
				for (const r of runs) {
					// release samples at a pace that fills a run in about nine seconds
					const want = Math.min(r.total, Math.floor((clock / 9) * r.total));
					while (r.made < want) {
						const x = r.centre + normal() * r.sigma;
						const bin = Math.floor((x - r.x0) / r.binW);
						r.made++;
						if (bin < 0 || bin >= r.bins) continue;
						r.falling.push({ bin, x: r.x0 + (bin + 0.5) * r.binW, y: view.oy + view.dh * 0.02 - Math.random() * 40, vy: 0 });
					}
					r.falling = r.falling.filter((f) => {
						f.vy += g * dt;
						f.y += f.vy * dt;
						const top = r.base - r.dot * (r.counts[f.bin] + 0.5) - 1.5;
						if (f.y >= top) {
							r.counts[f.bin]++;
							return false;
						}
						return true;
					});
					if (r.made < r.total || r.falling.length) done = false;
				}
				if (done) {
					phase = 'hold';
					hold = 0;
				}
				draw(0);
			} else if (phase === 'hold') {
				hold += dt;
				draw(Math.min(1, hold / 1.2));
				if (hold > 4.2) phase = 'clear';
			} else {
				alpha -= dt / 0.9;
				draw(1);
				if (alpha <= 0) {
					clock = 0;
					setup();
				}
			}
		},
		still() {
			if (!view) return;
			for (const r of runs) {
				r.counts = r.counts.map((_, b) => {
					const x = r.x0 + (b + 0.5) * r.binW;
					return Math.round(curve(r, x) / r.dot);
				});
				r.falling = [];
			}
			draw(1);
		}
	};
};
