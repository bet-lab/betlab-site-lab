// Renewable energy systems: houses with solar roofs share a shallow ground loop. Short, thin
// boreholes under each house reach into the cut-away ground; one pipe joins them. While one house
// heats it draws warmth out of the ground under it and the ground there cools; a neighbour that
// cools puts its heat into the ground under it — the network carries the difference across, so
// the warm and the cool ground balance over the cycle.
import type { MakePainter, View } from '../scenes.js';
import { px } from '../scenes.js';
import { makeRenewIso } from './renew-iso.js';
import { makeRenewDepth } from './renew-depth.js';
import { makeRenewWarm } from './renew-warm.js';
import { makeRenewDust } from './renew-dust.js';
import { makeRenewNetO } from './renew-net-o.js';
import { makeRenewNetQ } from './renew-net-q.js';
import { makeRenewNetP } from './renew-net-p.js';
import { makeRenewNetR } from './renew-net-r.js';
import { makeRenewNetGlow } from './renew-net-glow.js';
import { makeRenewOne } from './renew-one.js';
import { makeRenewYear } from './renew-year.js';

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
	if (setup.layer !== 'line' && (setup.trial === 'i' || setup.trial === 'j')) return makeRenewIso(setup);
	// the ground in the photograph's own perspective (physics/renew-depth.ts)
	if (setup.layer !== 'line' && (setup.trial === 'k' || setup.trial === 'l')) return makeRenewDepth(setup);
	if (setup.layer !== 'line' && setup.trial === 'm') return makeRenewWarm(setup);
	if (setup.layer !== 'line' && setup.trial === 'n') return makeRenewDust(setup);
	if (setup.layer !== 'line' && setup.trial === 'o') return makeRenewNetO(setup);
	if (setup.layer !== 'line' && (setup.trial === 'q' || setup.trial === 'v' || setup.trial === 'w')) return makeRenewNetQ(setup);
	if (setup.layer !== 'line' && setup.trial === 'p') return makeRenewNetP(setup);
	if (setup.layer !== 'line' && setup.trial === 'r') return makeRenewNetR(setup);
	if (setup.layer !== 'line' && (setup.trial === 'x' || setup.trial === 'y')) return makeRenewNetGlow(setup);
	if (setup.layer !== 'line' && setup.trial === 'z1') return makeRenewOne(setup);
	if (setup.layer !== 'line' && setup.trial === 'z2') return makeRenewYear(setup);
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
 * The landing's ground (`field`): the cut-away ground as a temperature field and the boreholes as
 * pipes, over the seasons. In summer the houses' heat pumps put their heat into the ground; in winter
 * they take heat back out, and the ground round the boreholes warms and cools. Nothing moves inside
 * the pipes: what they carry shows as a pipe or the ground changing colour as a whole. Three trial
 * versions (`?geo=`, scenes.ts `Trial`):
 * - `a` the pipes: thick U-tubes that fill with the season's colour at each turn of the season, from
 *   the top down one leg and up the other; the ground close round each follows a moment later
 * - `b` the ground: heat spreads from the boreholes by conduction (the heat equation on the section),
 *   so each season's warmth or cold moves outwards while the next begins at the pipes, and the ground
 *   keeps rings of the seasons before; the pipes stay ink
 * - `c` the season: all the ground under the houses turns warm in summer and cool in winter, slowly,
 *   with the pipes in the season's colour and the season named above the cut
 */
const NX = 120;
const NY = 40;
/** cool – neutral – warm, as a thermal camera's diverging scale on the soil: the cool and warm ends */
const FIELD_COOL = [70, 150, 220] as const;
const FIELD_WARM = [240, 120, 50] as const;
const INK = [34, 36, 40] as const;
/** the version shown when the landing names none */
const GEO_DEFAULT = 'a';

/** a year, s */
const PERIOD = 10;
/** the season: +1 summer (heat into the ground), −1 winter; each held a while, then turning */
const season = (t: number) => Math.tanh(3 * Math.sin((2 * Math.PI * t) / PERIOD)) / Math.tanh(3);
/** the last turn of the season at or before t, and whether it turned to summer */
const turnOf = (t: number) => {
	const n = Math.floor(t / (PERIOD / 2));
	return { at: n * (PERIOD / 2), summer: n % 2 === 0 };
};
/**
 * The first composition's moment, per version: `a` and `c` in the middle of summer (the pipes full,
 * the ground warm); `b` just after summer has begun again, so the warmth at the pipes stands inside the
 * winter's cold, which has moved out.
 */
const STILL = { a: PERIOD + 2.6, b: 2 * PERIOD + 2, c: PERIOD + 2.6 } as const;
/** `a`: how long the season's colour takes to fill the pipes, s */
const FILL = 2.4;

const mix = (a: readonly number[], b: readonly number[], k: number) => a.map((x, i) => Math.round(x + (b[i] - x) * k));
const rgba = (c: readonly number[], a: number) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

const makeGround: MakePainter = ({ front, frame, lang, trial }) => {
	const P = PLACES[frame];
	// a letter this scene has not drawn is drawn as the default, as its label reads (copy.ts `trialLabel`)
	const kind: 'a' | 'b' | 'c' = trial === 'b' || trial === 'c' ? trial : GEO_DEFAULT;
	let view: View | undefined;
	let clock: number = STILL[kind];
	let xs: number[][] = [];
	let y = { top: 0, pipe: 0, bottom: 0, foot: 0 };
	let ends: [number, number] = [0, 0];
	let risers: number[] = [];
	/** the distance between neighbouring boreholes, px */
	let gap = 40;
	let T = new Float32Array(NX * NY);
	let U = new Float32Array(NX * NY);
	/** `a` · `c`: how much each cell feels the boreholes; `b`: the cells the boreholes pass through */
	let w = new Float32Array(NX * NY);
	const img = typeof document === 'undefined' ? null : document.createElement('canvas');
	if (img) {
		img.width = NX;
		img.height = NY;
	}
	const ictx = img?.getContext('2d');
	const data = ictx?.createImageData(NX, NY);
	const sans = '600 15px "Bricolage Grotesque Variable", "Pretendard Variable", system-ui, sans-serif';

	const rowY = (j: number) => y.top + (j / (NY - 1)) * (y.foot - y.top);

	const weigh = (v: View) => {
		w = new Float32Array(NX * NY);
		const all = xs.flat();
		if (kind === 'b') {
			for (const x of all) {
				const i = Math.round((x / v.W) * (NX - 1));
				if (i < 0 || i >= NX) continue;
				for (let j = 0; j < NY; j++) {
					const yy = rowY(j);
					if (yy >= y.pipe && yy <= y.bottom) w[j * NX + i] = 1;
				}
			}
			return;
		}
		// `a`: close round each borehole; `c`: the whole ground under the houses
		const sx = gap * (kind === 'a' ? 0.32 : 1.1);
		const mid = (y.pipe + y.bottom) / 2;
		const sy = (y.bottom - y.pipe) * (kind === 'a' ? 0.5 : 0.85);
		for (let j = 0; j < NY; j++) {
			const yy = rowY(j);
			const fy = Math.exp(-((yy - mid) ** 2) / (2 * sy * sy));
			if (fy < 0.01) continue;
			for (let i = 0; i < NX; i++) {
				const xx = (i / (NX - 1)) * v.W;
				let f = 0;
				for (const x of all) {
					const dx = xx - x;
					if (Math.abs(dx) < sx * 3) f += Math.exp(-(dx * dx) / (2 * sx * sx));
				}
				w[j * NX + i] = fy * Math.min(1, f * (kind === 'a' ? 1 : 0.55));
			}
		}
	};

	/** `b`: one step of the heat equation, the boreholes held at the season's temperature */
	const conduct = (t: number, dt: number) => {
		const v = view;
		if (!v) return;
		const dx = v.W / (NX - 1);
		const dy = Math.max(1, (y.foot - y.top) / (NY - 1));
		// spreads past the next borehole in a season
		const D = 0.09 * gap * gap;
		const n = Math.max(1, Math.ceil((D * dt * (2 / (dx * dx) + 2 / (dy * dy))) / 0.8));
		const h = dt / n;
		const ax = (D * h) / (dx * dx);
		const ay = (D * h) / (dy * dy);
		const s = season(t);
		const hold = Math.min(1, dt * 6);
		for (let k = 0; k < w.length; k++) if (w[k]) T[k] += (s - T[k]) * hold;
		for (let m = 0; m < n; m++) {
			for (let j = 0; j < NY; j++) {
				const up = j > 0 ? -NX : 0;
				const down = j < NY - 1 ? NX : 0;
				for (let i = 0; i < NX; i++) {
					const k = j * NX + i;
					const c = T[k];
					const l = i > 0 ? T[k - 1] : c;
					const r = i < NX - 1 ? T[k + 1] : c;
					U[k] = c + ax * (l + r - 2 * c) + ay * (T[k + up] + T[k + down] - 2 * c) - c * 0.025 * h;
				}
			}
			const swap = T;
			T = U;
			U = swap;
		}
	};

	/** `a` · `c`: the ground follows the season with its slowness */
	const follow = (t: number, k: number) => {
		const s = season(t);
		for (let i = 0; i < T.length; i++) T[i] += (s * w[i] - T[i]) * k;
	};

	const advance = (t: number, dt: number) => {
		if (kind === 'b') conduct(t, dt);
		else follow(t, Math.min(1, dt * (kind === 'a' ? 0.9 : 0.6)));
	};

	/** the ground as it stands at t, from a season before (or two, for the rings of `b`) */
	const settle = (t: number) => {
		T.fill(0);
		const from = t - (kind === 'b' ? 2 * PERIOD : PERIOD);
		const step = 1 / 20;
		for (let u = from; u < t; u += step) advance(u, step);
	};

	const layout = (v: View) => {
		xs = P.houses.map((h) => h.map((u) => px(v, [u, 0])[0]));
		y = { top: px(v, [0, P.top])[1], pipe: px(v, [0, P.pipe])[1], bottom: px(v, [0, P.bottom])[1], foot: v.H };
		gap = Math.max(12, xs[0][1] - xs[0][0]);
		ends = [xs[0][0], xs[xs.length - 1][xs[0].length - 1]];
		risers = P.risers.map((u) => px(v, [u, 0])[0]);
		weigh(v);
		settle(clock);
	};

	const field = (ctx: CanvasRenderingContext2D, v: View, most: number, gain: number) => {
		if (!img || !ictx || !data) return;
		const px4 = data.data;
		for (let i = 0; i < T.length; i++) {
			const c = Math.max(-1, Math.min(1, T[i]));
			const end = c < 0 ? FIELD_COOL : FIELD_WARM;
			px4[i * 4] = end[0];
			px4[i * 4 + 1] = end[1];
			px4[i * 4 + 2] = end[2];
			// the field fades in over the cut's top edge, under the grass line
			const j = Math.floor(i / NX);
			px4[i * 4 + 3] = Math.round(Math.min(most, Math.abs(c) * gain) * 255 * Math.min(1, j / 3));
		}
		ictx.putImageData(data, 0, 0);
		ctx.save();
		ctx.imageSmoothingEnabled = true;
		ctx.imageSmoothingQuality = 'high';
		ctx.drawImage(img, 0, y.top, v.W, y.foot - y.top);
		ctx.restore();
	};

	/** the U-tubes (legs `leg` px either side of the borehole's line) and the shared pipe */
	const tubes = (ctx: CanvasRenderingContext2D, leg: number) => {
		ctx.beginPath();
		for (const row of xs)
			for (const x of row) {
				ctx.moveTo(x - leg, y.pipe);
				ctx.lineTo(x - leg, y.bottom);
				ctx.lineTo(x + leg, y.bottom);
				ctx.lineTo(x + leg, y.pipe);
			}
	};
	const header = (ctx: CanvasRenderingContext2D) => {
		ctx.beginPath();
		ctx.moveTo(ends[0] - 10, y.pipe);
		ctx.lineTo(ends[1] + 10, y.pipe);
		for (const x of risers) {
			ctx.moveTo(x, y.top - 2);
			ctx.lineTo(x, y.pipe);
		}
	};

	const drawA = (ctx: CanvasRenderingContext2D, t: number) => {
		const { at, summer } = turnOf(t);
		const now = summer ? FIELD_WARM : FIELD_COOL;
		const was = summer ? FIELD_COOL : FIELD_WARM;
		const f = Math.max(0, Math.min(1, (t - at) / FILL));
		const leg = 5;
		ctx.lineJoin = 'round';
		// the casing
		ctx.lineCap = 'round';
		ctx.strokeStyle = rgba(INK, 0.82);
		ctx.lineWidth = 8;
		tubes(ctx, leg);
		ctx.stroke();
		ctx.lineWidth = 10;
		header(ctx);
		ctx.stroke();
		// the shared pipe turns first, evenly along its length (the first third of the fill)
		const fh = Math.min(1, f * 3);
		ctx.strokeStyle = rgba(mix(was, now, fh), 0.95);
		ctx.lineWidth = 6;
		header(ctx);
		ctx.stroke();
		// the U-tubes: last season's colour, then this season's filling in from the top, down and up
		ctx.lineCap = 'butt';
		ctx.lineWidth = 5;
		ctx.strokeStyle = rgba(was, 0.95);
		tubes(ctx, leg);
		ctx.stroke();
		const fu = Math.max(0, Math.min(1, (f - 0.25) / 0.75));
		if (fu > 0) {
			const len = 2 * (y.bottom - y.pipe) + 2 * leg;
			ctx.strokeStyle = rgba(now, 0.95);
			ctx.setLineDash([Math.max(0.01, fu * len), len * 2]);
			for (const row of xs)
				for (const x of row) {
					ctx.beginPath();
					ctx.moveTo(x - leg, y.pipe);
					ctx.lineTo(x - leg, y.bottom);
					ctx.lineTo(x + leg, y.bottom);
					ctx.lineTo(x + leg, y.pipe);
					ctx.stroke();
				}
			ctx.setLineDash([]);
		}
	};

	const drawB = (ctx: CanvasRenderingContext2D) => {
		ctx.lineJoin = 'round';
		ctx.lineCap = 'round';
		ctx.strokeStyle = rgba(INK, 0.78);
		ctx.lineWidth = 4;
		tubes(ctx, 3);
		ctx.stroke();
		ctx.lineWidth = 5;
		header(ctx);
		ctx.stroke();
	};

	const SEASON = {
		summer: { en: 'Summer: heat goes into the ground', ko: '여름 — 열을 땅에 넣어 둡니다' },
		winter: { en: 'Winter: heat comes back out of the ground', ko: '겨울 — 땅에서 열을 꺼내 씁니다' }
	};
	const drawC = (ctx: CanvasRenderingContext2D, v: View, t: number, calm: boolean) => {
		const s = season(t);
		const tone = mix(INK, s > 0 ? FIELD_WARM : FIELD_COOL, Math.abs(s));
		ctx.lineJoin = 'round';
		ctx.lineCap = 'round';
		ctx.strokeStyle = rgba(tone, 0.9);
		ctx.lineWidth = 5;
		tubes(ctx, 3.5);
		ctx.stroke();
		ctx.lineWidth = 6;
		header(ctx);
		ctx.stroke();
		// the season, named above the cut (fading out and in as it turns; a still names the season that
		// has begun, even at the moment it turns, when the moving caption is between the two)
		const a = calm ? 1 : Math.max(0, (Math.abs(s) - 0.35) / 0.65);
		if (a <= 0) return;
		const words = SEASON[(calm ? turnOf(t).summer : s > 0) ? 'summer' : 'winter'][lang];
		// 15px, smaller where the box is narrower than the words (320 × 568: 280px, the winter's ~308px)
		ctx.font = sans;
		const room = v.W - 28;
		const wide = ctx.measureText(words).width;
		if (wide > room) ctx.font = sans.replace('15px', `${Math.max(10, Math.floor((15 * room) / wide))}px`);
		ctx.textBaseline = 'alphabetic';
		const x = Math.max(14, Math.min(ends[0], v.W - ctx.measureText(words).width - 14));
		// above the cut, but never above the box's own top (a short box, 441 × 441: the cut is near the top)
		const size = Number(/(\d+(?:\.\d+)?)px/.exec(ctx.font)?.[1] ?? 15);
		const yy = Math.max(y.top - 12, size + 6);
		ctx.lineWidth = 4;
		ctx.strokeStyle = `rgba(255,255,255,${0.75 * a})`;
		ctx.strokeText(words, x, yy);
		ctx.fillStyle = rgba(INK, 0.95 * a);
		ctx.fillText(words, x, yy);
	};

	const draw = (t: number, calm = false) => {
		const ctx = front;
		ctx.save();
		ctx.setTransform(1, 0, 0, 1, 0, 0);
		ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
		ctx.restore();
		if (!view) return;
		const v = view;
		if (kind === 'a') {
			field(ctx, v, 0.62, 0.8);
			drawA(ctx, t);
		} else if (kind === 'b') {
			field(ctx, v, 0.72, 1.25);
			drawB(ctx);
		} else {
			field(ctx, v, 0.6, 0.75);
			drawC(ctx, v, t, calm);
		}
	};

	return {
		resize(v) {
			view = v;
			clock = STILL[kind];
			layout(v);
		},
		frame(_t, dt) {
			if (!view) return;
			clock += dt;
			advance(clock, dt);
			draw(clock);
		},
		still() {
			// the ground and the pipes stand at the same moment: the one the motion had reached, or the
			// first composition's (set on every resize)
			draw(clock, true);
		}
	};
};
