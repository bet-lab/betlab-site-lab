// Probabilistic decision making as the weather to come (`?prob=a`, scenes.ts `Trial`). One view of the two houses,
// photographed in four weathers from the same tripod (`prob-odds-*`, MEDIA.md), and a forecast made of fifty runs.
// Nothing is drawn over the photographs but the weather itself, how likely it is and how many days ahead:
//
// 1. part: the picture is today's. The runs set out from it and drift apart, day by day: the frame is fifty upright
//    strips, one a run, and each strip turns on its axis, the top first, to the weather its run has come to;
// 2. sort: the strips slide beside their like. A strip is a window on its weather wherever it stands, so the houses hold
//    still while the strips pass over them. Side by side, a weather is as wide as it is likely;
// 3. near: the day comes closer and the runs draw together, forecast after forecast, until one weather has the whole
//    frame: the day is here, and it is the next forecast's today.
import type { Text } from '#lib/site/topics.js';
import type { FrameId, MakePainter, View } from '../scenes.js';
import { claimAI, leaveAI, ownsAI } from './ai-owner.js';
import { makePlate, scaleOf } from './ai-plate.js';
import { clamp, ease } from './depth-cam.js';

/** the weathers from left to right as they stand sorted: each is what its neighbours may still turn into */
const SKIES = ['clear', 'cloud', 'rain', 'snow'] as const;
const [CLEAR, CLOUD, RAIN, SNOW] = [0, 1, 2, 3];
const NAMES: readonly Text[] = [
	{ en: 'Clear', ko: '맑음' },
	{ en: 'Cloudy', ko: '흐림' },
	{ en: 'Rain', ko: '비' },
	{ en: 'Snow', ko: '눈' }
];

/** the air of a run: how wet it is (clear under 0, cloud, and from 1 on it comes down) and how warm, °C */
type Air = readonly [wet: number, warm: number];
const skyOf = (wet: number, warm: number) => (wet < 0 ? CLEAR : wet < 1 ? CLOUD : warm < 1 ? SNOW : RAIN);

/** the days, each the next one's today: where its forecast leans far off and how wide it is there, and the air it comes with */
const DAYS: readonly { mean: Air; wide: Air; comes: Air; seed: number }[] = [
	{ mean: [0.95, 2.6], wide: [1, 2.6], comes: [1.9, 6], seed: 18 },
	{ mean: [0.3, 2.2], wide: [1, 2.6], comes: [-1.2, 8], seed: 370 },
	{ mean: [1.05, 1], wide: [0.95, 2.4], comes: [1.9, -4], seed: 70 },
	{ mean: [0.55, 2.2], wide: [1.05, 2.6], comes: [0.5, 5], seed: 142 }
];
/** the forecasts: how far the runs still are from the day (as the root of the days to go), and what those are called */
const APART = [1, 0.72, 0.45, 0];
const AHEAD: readonly Text[] = [
	{ en: 'In 5 days', ko: '닷새 뒤' },
	{ en: 'In 3 days', ko: '사흘 뒤' },
	{ en: 'Tomorrow', ko: '내일' },
	{ en: 'Today', ko: '오늘' }
];

/** one day, s: the runs drift apart; the strips slide; each new forecast; the shares fade; the day stays */
const PART = [0.7, 3.9] as const;
const SORT = 5;
const SLIDE = 1.5;
const LAG = 0.45;
const SORTED = SORT + SLIDE + LAG;
const NAMED = SORTED - 0.15;
const NEW = [9.7, 11.4, 13.1] as const;
const HERE = 14.6;
const CYCLE = 17.4;
/** a strip turns to a new weather in this long, its foot this much after its top */
const TURN = 0.62;
const FOOT = 0.46;
/** a strip's width of one weather goes over to the next one in this long */
const PASS = 0.5;
/** how long all the runs that change take to begin, at a new forecast */
const SPREAD = 0.65;
/** the still (reduced motion): the shares of the far forecast */
const STILL_T = 8.5;

type Run = {
	/** its place while the runs drift apart, and its place among its like, in strips */
	seat: number;
	rank: number;
	/** how late in a new forecast it changes (0–1) */
	late: number;
	/** the weathers it goes through as the runs drift apart, and from when */
	path: readonly { at: number; sky: number }[];
	/** its weather at each forecast */
	seen: readonly number[];
};
/** `over`: the runs in the order they are drawn while they slide, the farthest going on top */
type Plan = { today: number; runs: readonly Run[]; over: readonly Run[] };

const random = (seed: number) => () => {
	seed = (seed + 0x6d2b79f5) | 0;
	let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
	t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
	return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
/** two standard normal draws */
const normals = (r: () => number): Air => {
	const u = Math.sqrt(-2 * Math.log(1 - r()));
	const v = 2 * Math.PI * r();
	return [u * Math.cos(v), u * Math.sin(v)];
};

/** a day's forecast in `n` runs */
const planOf = (d: number, n: number): Plan => {
	const { mean, wide, comes, seed } = DAYS[d];
	const from = DAYS[(d + DAYS.length - 1) % DAYS.length].comes;
	const next = random(seed);
	const today = skyOf(...from);
	const runs: Run[] = Array.from({ length: n }, (_, seat) => {
		const z = normals(next);
		// out from today: the lean grows with the time ahead, the spread with its root
		const out = (s: number) => skyOf(from[0] + (mean[0] - from[0]) * s + wide[0] * z[0] * Math.sqrt(s), from[1] + (mean[1] - from[1]) * s + wide[1] * z[1] * Math.sqrt(s));
		let path = [{ at: -Infinity, sky: today }];
		for (let i = 1; i <= 240; i++) {
			const sky = out(i / 240);
			const last = path[path.length - 1];
			if (sky === last.sky) continue;
			const at = PART[0] + ((PART[1] - PART[0]) * i) / 240;
			// a change before the strip has turned all the way takes the last one's place
			if (at - last.at < TURN + FOOT) last.sky = sky;
			else path.push({ at, sky });
		}
		path = path.filter((p, i) => !i || p.sky !== path[i - 1].sky);
		const far = [mean[0] + wide[0] * z[0], mean[1] + wide[1] * z[1]];
		// and together again on the day that comes
		const seen = APART.map((g) => skyOf(comes[0] + (far[0] - comes[0]) * g, comes[1] + (far[1] - comes[1]) * g));
		return { seat, rank: 0, late: (seat * 0.618034) % 1, path, seen };
	});
	[...runs].sort((a, b) => a.seen[0] - b.seen[0] || a.seat - b.seat).forEach((r, i) => (r.rank = i));
	return { today, runs, over: [...runs].sort((a, b) => Math.abs(a.rank - a.seat) - Math.abs(b.rank - b.seat)) };
};

/** where the weathers part at a moment of the forecasts (strips from the left): a run between two weathers counts to both */
const bordersOf = (runs: readonly Run[], t: number) => {
	const share = [0, 0, 0, 0];
	for (const r of runs) {
		let i = 0;
		while (i < NEW.length && t >= NEW[i] + SPREAD * r.late) i++;
		const p = i ? ease((t - NEW[i - 1] - SPREAD * r.late) / PASS) : 1;
		share[r.seen[i]] += p;
		if (i) share[r.seen[i - 1]] += 1 - p;
	}
	const xs = [0];
	for (const s of share) xs.push(xs[xs.length - 1] + s);
	return { share, xs };
};

/** slow at both ends, quick in the middle */
const glide = (x: number) => {
	const k = clamp(x);
	return k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2;
};
const frac = (x: number) => x - Math.floor(x);

/** the roofs' top and the walls' foot (share of the photograph): snowflakes are pale before the walls, grey before the sky */
const HOUSES: Record<FrameId, readonly [number, number]> = { L: [0.565, 0.86], V: [0.7, 0.875] };
/** the water the rain leaves on the lawn, across: its far and its near edge (shares of the photograph) */
const WATER: Record<FrameId, readonly (readonly [x: number, far: number, near: number])[]> = {
	L: [
		[0, 0.922, 0.934],
		[0.094, 0.914, 0.93],
		[0.171, 0.907, 0.921],
		[0.235, 0.903, 0.916],
		[0.3, 0.898, 0.912],
		[0.364, 0.893, 0.904],
		[0.407, 0.887, 0.893]
	],
	V: [
		[0, 0.932, 0.944],
		[0.088, 0.924, 0.938],
		[0.165, 0.917, 0.93],
		[0.248, 0.91, 0.921],
		[0.33, 0.901, 0.909],
		[0.407, 0.894, 0.902],
		[0.54, 0.891, 0.897]
	]
};

const FACE = '"Bricolage Grotesque Variable", "Pretendard Variable", system-ui, sans-serif';
const NAME = (px: number) => `500 ${px}px ${FACE}`;
const SHARE = (px: number) => `300 ${px}px ${FACE}`;
const INK = '23, 24, 27';
const PAPER = '255, 255, 255';
const SHADE = '18, 24, 32';

type Rect = readonly [x0: number, x1: number, y0: number, y1: number];

/** the loop goes on where it was when the stage makes a new painter on the same canvas (a turn of the screen) */
const CLOCKS = new WeakMap<HTMLCanvasElement, number>();

export const makeProbOdds: MakePainter = ({ front: ctx, back, frame, lang }) => {
	const me = claimAI(ctx.canvas);
	const active = () => ownsAI(ctx.canvas, me);
	let view: View | undefined;
	let clock = CLOCKS.get(ctx.canvas) ?? 0;
	/** the photographs of the four weathers come up together over the stage's own; at once, if the forecast was under way
	 *  on this canvas and they are at hand (the page in the other language) */
	let veil = 0;
	let seen = false;
	const again = clock > 0 && typeof performance !== 'undefined' ? performance.now() + 250 : 0;
	let calm = false;
	let room = Infinity;
	/** drops and flakes: where along the top each sets out, where in its way it is, how near it falls */
	const drops: { x: number; y: number; z: number }[] = [];
	const plans = new Map<string, Plan>();
	const plan = (d: number, n: number) => {
		const key = `${d}/${n}`;
		let p = plans.get(key);
		if (!p) plans.set(key, (p = planOf(d, n)));
		return p;
	};

	const plates = SKIES.map((s, i) =>
		makePlate(
			frame,
			'prob-odds',
			s,
			active,
			() => {
				lift(i);
				if (!seen && plates.every((p) => p.img())) {
					seen = true;
					if (performance.now() < again) veil = 1;
				}
				draw();
			},
			1817
		)
	);
	/** the photographs as this box shows them, so that a strip is a plain cut of one */
	const sheets: (HTMLCanvasElement | undefined)[] = SKIES.map(() => undefined);
	/** one is laid anew, or none is kept (a canvas gives its memory back at once when it has no size) */
	const lift = (i: number) => {
		const c = sheets[i];
		if (c) c.width = c.height = 0;
		sheets[i] = undefined;
	};
	/** whether all four are there */
	const lay = () => {
		if (!view || typeof document === 'undefined') return false;
		if (sheets.every(Boolean)) return true;
		const ims = plates.map((p) => p.img());
		if (ims.some((im) => !im)) return false;
		const { width, height } = ctx.canvas;
		// a very large box keeps them a little smaller than its canvas
		const q = Math.min(1, Math.sqrt(5.4e6 / Math.max(1, width * height)));
		for (let i = 0; i < ims.length; i++) {
			if (sheets[i]) continue;
			const c = document.createElement('canvas');
			c.width = Math.max(1, Math.round(width * q));
			c.height = Math.max(1, Math.round(height * q));
			const cc = c.getContext('2d');
			// no room for one: the stage's own photograph stands alone
			if (!cc) return false;
			const [kx, ky] = [c.width / view.W, c.height / view.H];
			cc.imageSmoothingQuality = 'high';
			cc.drawImage(ims[i]!, view.ox * kx, view.oy * ky, view.dw * kx, view.dh * ky);
			sheets[i] = c;
		}
		return true;
	};

	/** a weather's part of the frame (canvas px) */
	const pane = (sky: number, [x0, x1, y0, y1]: Rect) => {
		const s = sheets[sky];
		if (!s || x1 <= x0 || y1 <= y0) return;
		const kx = s.width / ctx.canvas.width;
		const ky = s.height / ctx.canvas.height;
		ctx.drawImage(s, x0 * kx, y0 * ky, (x1 - x0) * kx, (y1 - y0) * ky, x0, y0, x1 - x0, y1 - y0);
	};

	/**
	 * A strip on its way from one weather to the next: a square post that turns a quarter, its top ahead of its foot. Both
	 * its sides are seen, each the narrower and the darker the more it is turned away. Gives how far down it has turned all
	 * the way, and how far down it has begun to.
	 */
	const twist = (was: number, now: number, x0: number, x1: number, since: number): [number, number] => {
		const H = ctx.canvas.height;
		const done = Math.round(clamp((since - TURN) / FOOT) * H);
		const begun = Math.round(clamp(since / FOOT) * H);
		pane(now, [x0, x1, 0, begun]);
		pane(was, [x0, x1, begun, H]);
		if (begun - done < 2) return [done, begun];
		const dark = [ctx.createLinearGradient(0, done, 0, begun), ctx.createLinearGradient(0, done, 0, begun)];
		// the corner between the two sides, from where the strip has turned down to where it has not
		const corner: [number, number][] = [];
		for (let i = 0; i <= 14; i++) {
			const y = done + ((begun - done) * i) / 14;
			const q = (Math.PI / 2) * glide((since - (FOOT * y) / H) / TURN);
			const [c, s] = [Math.cos(q), Math.sin(q)];
			corner.push([x0 + ((x1 - x0) * c) / (c + s), y]);
			dark[0].addColorStop(i / 14, `rgba(${SHADE}, ${0.4 * (1 - c)})`);
			dark[1].addColorStop(i / 14, `rgba(${SHADE}, ${0.42 * (1 - s)})`);
		}
		[x0, x1].forEach((x, side) => {
			ctx.save();
			ctx.beginPath();
			ctx.moveTo(x, done);
			for (const p of corner) ctx.lineTo(...p);
			ctx.lineTo(x, begun);
			ctx.clip();
			if (!side) pane(was, [x0, x1, done, begun]);
			ctx.fillStyle = dark[side];
			ctx.fillRect(x0, done, x1 - x0, begun - done);
			ctx.restore();
		});
		return [done, begun];
	};

	/** the shadow a pane on its way throws on what it passes over, out from its side `x` to the right (1) or to the left (−1) */
	const shadow = (x: number, way: number, a: number) => {
		if (a < 0.02) return;
		const r = (ctx.canvas.width / view!.W) * 11 * way;
		const g = ctx.createLinearGradient(x, 0, x + r, 0);
		g.addColorStop(0, `rgba(${SHADE}, ${0.42 * a})`);
		g.addColorStop(0.4, `rgba(${SHADE}, ${0.14 * a})`);
		g.addColorStop(1, `rgba(${SHADE}, 0)`);
		ctx.fillStyle = g;
		ctx.fillRect(Math.min(x, x + r), 0, Math.abs(r), ctx.canvas.height);
	};

	/** where the drops meet the water: rings that open and are gone, flat as the lawn is seen */
	const rings = () => {
		const v = view!;
		const line = WATER[frame];
		ctx.lineWidth = 0.9;
		for (let i = 0; i < 15; i++) {
			const turns = clock / (0.75 + 0.35 * frac(i * 0.37)) + i * 0.618034;
			const p = frac(turns);
			const x = frac(Math.floor(turns) * 0.754878 + i * 0.56984) * line[line.length - 1][0];
			let k = 1;
			while (k < line.length - 1 && line[k][0] < x) k++;
			const [a, b] = [line[k - 1], line[k]];
			const f = (x - a[0]) / (b[0] - a[0]);
			const far = a[1] + (b[1] - a[1]) * f;
			const near = a[2] + (b[2] - a[2]) * f;
			const deep = 0.2 + 0.6 * frac(i * 0.31 + Math.floor(turns) * 0.43);
			// no wider than the water is there
			const r = Math.min(v.dw * 0.0125, (near - far) * v.dh * 2.4) * (0.6 + 0.4 * deep) * (1 - (1 - p) ** 2);
			ctx.strokeStyle = `rgba(226, 235, 241, ${0.55 * (1 - p) ** 1.4})`;
			ctx.beginPath();
			ctx.ellipse(v.ox + x * v.dw, v.oy + (far + (near - far) * deep) * v.dh, r, r * 0.21, 0, 0, Math.PI * 2);
			ctx.stroke();
		}
	};

	/** rain and snow come down only where it is raining and snowing */
	const fall = (sky: number, where: readonly Rect[]) => {
		if (!where.length || !view) return;
		const { W, H } = view;
		const d = ctx.canvas.width / W;
		ctx.save();
		ctx.beginPath();
		for (const [x0, x1, y0, y1] of where) ctx.rect(x0, y0, x1 - x0, y1 - y0);
		ctx.clip();
		ctx.setTransform(d, 0, 0, d, 0, 0);
		if (sky === RAIN) {
			rings();
			// three depths: far drops short, fine and dense, near ones long, fast and faint
			for (let g = 0; g < 3; g++) {
				ctx.beginPath();
				for (let i = g; i < drops.length; i += 3) {
					const p = drops[i];
					const z = (g + p.z) / 3;
					const len = 9 + 40 * z * z;
					const way = H + len;
					const turns = p.y + (clock * (620 + 900 * z)) / way;
					const x = frac(p.x + Math.floor(turns) * 0.618034) * (W + 20) - 4;
					const y = frac(turns) * way - len;
					ctx.moveTo(x + len * 0.11, y);
					ctx.lineTo(x, y + len);
				}
				ctx.lineWidth = [0.7, 0.95, 1.3][g];
				ctx.strokeStyle = `rgba(232, 238, 243, ${[0.3, 0.24, 0.17][g]})`;
				ctx.stroke();
			}
		} else {
			const [top, foot] = HOUSES[frame].map((y) => view!.oy + y * view!.dh);
			for (const p of drops) {
				const r = 0.55 + 1.75 * p.z * p.z;
				const way = H + 12;
				const turns = p.y + (clock * (20 + 52 * p.z)) / way;
				const y = frac(turns) * way - 6;
				const x = frac(p.x + Math.floor(turns) * 0.618034) * (W + 20) - 10 + Math.sin(clock * (0.5 + p.x) + p.y * 40) * (3 + 9 * p.z);
				// pale before the walls and the windows, a soft grey before the bright sky and the snow
				const w = ease((y - top) / 40) * (1 - ease((y - foot + 20) / 40));
				ctx.fillStyle = `rgba(${Math.round(138 + 117 * w)}, ${Math.round(149 + 106 * w)}, ${Math.round(163 + 92 * w)}, ${0.34 + 0.5 * w})`;
				ctx.beginPath();
				ctx.arc(x, y, r, 0, Math.PI * 2);
				ctx.fill();
			}
		}
		ctx.restore();
	};

	/** the words' sizes and their distance from the frame's sides and top, CSS px */
	const type = () => {
		const { W, H } = view!;
		return { big: Math.round(clamp(W * 0.043, 23, 48)), small: W < 520 ? 13 : 15, day: Math.round(clamp(W * 0.021, 15, 22)), side: clamp(W * 0.017, 8, 20), top: clamp(H * 0.055, 14, 52) };
	};

	/** each weather's name and chance, in its own sky; `xs` its sides (canvas px), `share` its runs of `n`: the number goes
	 *  with the side as it moves, and says all or none only when it is */
	const chances = (xs: readonly number[], share: readonly number[], n: number, a: number) => {
		const d = ctx.canvas.width / view!.W;
		const { big, small, side, top } = type();
		ctx.save();
		ctx.setTransform(d, 0, 0, d, 0, 0);
		for (let k = 0; k < SKIES.length; k++) {
			const part = (100 * share[k]) / n;
			const chance = `${part > 100 - 1e-6 ? 100 : clamp(Math.round(part), part > 1e-6 ? 1 : 0, 99)}%`;
			ctx.font = NAME(small);
			const w1 = ctx.measureText(NAMES[k][lang]).width;
			ctx.font = SHARE(big);
			const w2 = ctx.measureText(chance).width;
			// only while its weather is wide enough to carry it
			const free = (xs[k + 1] - xs[k]) / d - side * 1.5 - Math.max(w1, w2);
			const on = a * clamp(1 + free / 14);
			if (on < 0.01) continue;
			const x = xs[k] / d + side;
			ctx.fillStyle = `rgba(${k === RAIN ? PAPER : INK}, ${(k === RAIN ? 0.96 : 0.9) * on})`;
			ctx.fillText(chance, x - big * 0.04, top + small + big * 0.98);
			ctx.font = NAME(small);
			ctx.fillText(NAMES[k][lang], x, top + small * 0.86);
		}
		ctx.restore();
	};

	/**
	 * How far ahead the day in the picture is, on the lawn at the left: in white, the corner a little darker under it, and in
	 * ink where snow lies (`snow`). It is there while the picture rests and while the chances stand, and gone while the
	 * strips are on their way.
	 */
	const ahead = (t: number, snow: readonly Rect[], a: number) => {
		const on = t < NAMED ? 1 - ease((t - PART[0]) / 0.4) : ease((t - NAMED) / 0.5) * NEW.reduce((k, at) => k * clamp(Math.abs(t - at) / 0.16), 1);
		if (on * a < 0.01) return;
		const { W, H } = view!;
		const d = ctx.canvas.width / W;
		const { day, side } = type();
		const words = AHEAD[t < NAMED ? 3 : NEW.filter((at) => t >= at).length][lang];
		ctx.font = NAME(day);
		const long = ctx.measureText(words).width;
		for (const white of [true, false]) {
			ctx.save();
			ctx.beginPath();
			if (white) ctx.rect(0, 0, ctx.canvas.width, ctx.canvas.height);
			for (const [x0, x1, y0, y1] of snow) ctx.rect(x0, y0, x1 - x0, y1 - y0);
			ctx.clip('evenodd');
			ctx.setTransform(d, 0, 0, d, 0, 0);
			if (white) {
				// the corner a little darker, as a lens leaves it
				const r = long + day * 8;
				const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
				for (const [at, k] of [[0, 1], [0.25, 0.9], [0.5, 0.6], [0.75, 0.2], [0.9, 0.04], [1, 0]]) g.addColorStop(at, `rgba(${SHADE}, ${0.4 * k * on * a})`);
				ctx.save();
				ctx.translate(0, H);
				ctx.scale(1, (day * 7.5) / r);
				ctx.fillStyle = g;
				ctx.fillRect(0, -r, r, r);
				ctx.restore();
			}
			ctx.fillStyle = `rgba(${white ? PAPER : INK}, ${(white ? 0.98 : 0.9) * on * a})`;
			ctx.fillText(words, side, H - side - day * 0.2);
			ctx.restore();
		}
	};

	const draw = () => {
		if (!active()) return;
		const { width: W, height: H } = ctx.canvas;
		ctx.save();
		ctx.setTransform(1, 0, 0, 1, 0, 0);
		ctx.clearRect(0, 0, W, H);
		if (!view || view.W < 2 || view.H < 2 || !lay()) {
			ctx.restore();
			return;
		}
		ctx.globalAlpha = ease(veil);
		ctx.textBaseline = 'alphabetic';
		ctx.textAlign = 'left';
		room = type().top - 4;
		const days = Math.floor(clock / CYCLE);
		const t = clock - days * CYCLE;
		const n = view.W < 520 ? 25 : 50;
		const { today, runs, over } = plan(days % DAYS.length, n);
		const at = (x: number) => Math.round((x * W) / n);
		/** where it rains and snows now */
		const wet: Record<number, Rect[]> = { [RAIN]: [], [SNOW]: [] };
		const lie = (sky: number, r: Rect) => {
			if (r[1] > r[0] && r[3] > r[2]) wet[sky]?.push(r);
		};
		const { share, xs } = bordersOf(runs, t);
		const sides = xs.map(at);

		if (t < PART[0]) {
			pane(today, [0, W, 0, H]);
			lie(today, [0, W, 0, H]);
		} else if (t < SORT) {
			for (const r of runs) {
				const [x0, x1] = [at(r.seat), at(r.seat + 1)];
				let i = r.path.length - 1;
				while (i > 0 && r.path[i].at > t) i--;
				const now = r.path[i].sky;
				const since = i ? t - r.path[i].at : Infinity;
				if (since >= TURN + FOOT) {
					pane(now, [x0, x1, 0, H]);
					lie(now, [x0, x1, 0, H]);
					continue;
				}
				const was = r.path[i - 1].sky;
				const [done, begun] = twist(was, now, x0, x1, since);
				lie(now, [x0, x1, 0, done]);
				lie(was, [x0, x1, begun, H]);
			}
		} else if (t < SORTED) {
			// today shows between the strips while they are on their way
			pane(today, [0, W, 0, H]);
			const own = new Uint8Array(W).fill(today);
			for (const r of over) {
				const k = clamp((t - SORT - (LAG * r.seat) / n) / SLIDE);
				const [x0, x1] = [0, 1].map((e) => Math.round(at(r.seat + e) + (at(r.rank + e) - at(r.seat + e)) * glide(k)));
				const up = Math.sin(Math.PI * k) * clamp(Math.abs(r.rank - r.seat) / 4);
				shadow(x0, -1, up);
				shadow(x1, 1, up);
				pane(r.seen[0], [x0, x1, 0, H]);
				own.fill(r.seen[0], Math.max(0, x0), Math.max(0, x1));
			}
			for (let x = 0, from = 0; x <= W; x++) {
				if (x < W && own[x] === own[from]) continue;
				lie(own[from], [from, x, 0, H]);
				from = x;
			}
		} else {
			for (let k = 0; k < SKIES.length; k++) {
				const r: Rect = [sides[k], sides[k + 1], 0, H];
				pane(k, r);
				lie(k, r);
			}
			// a weather that grows goes over the one that gives way
			const [soon, late] = [0.05, -0.05].map((e) => bordersOf(runs, t + e).xs);
			for (let k = 1; k < SKIES.length; k++) {
				const pace = (soon[k] - late[k]) / n;
				if (sides[k] > 0 && sides[k] < W) shadow(sides[k], Math.sign(pace), clamp(Math.abs(pace) * 22));
			}
		}
		fall(RAIN, wet[RAIN]);
		fall(SNOW, wet[SNOW]);
		if (t >= NAMED) chances(sides, share, n, ease((t - NAMED) / 0.5) * (1 - ease((t - HERE) / 0.6)) * ease(veil));
		ahead(t, wet[SNOW], ease(veil));
		ctx.restore();
	};

	if (typeof document !== 'undefined')
		for (const f of [NAME(15), SHARE(40)])
			document.fonts?.load(f, `0123456789% ${[...NAMES, ...AHEAD].map((x) => x[lang]).join('')}`).then(
				() => calm && draw(),
				() => {}
			);

	return {
		get room() {
			return room;
		},
		resize(v) {
			view = v;
			SKIES.forEach((_, i) => lift(i));
			const many = Math.round(clamp((v.W * v.H) / 1900, 130, 620));
			while (drops.length < many) drops.push({ x: Math.random(), y: Math.random(), z: Math.random() });
			drops.length = many;
			back.save();
			back.setTransform(1, 0, 0, 1, 0, 0);
			back.clearRect(0, 0, back.canvas.width, back.canvas.height);
			back.restore();
			for (const p of plates) p.want(v, scaleOf(ctx.canvas, v));
			draw();
		},
		frame(_t, dt) {
			calm = false;
			// the forecast waits for its photographs
			if (!view || !sheets.every(Boolean)) return;
			clock += dt;
			veil = Math.min(1, veil + dt / 0.5);
			CLOCKS.set(ctx.canvas, clock);
			draw();
		},
		still() {
			calm = true;
			veil = 1;
			// the next such moment, never an earlier one, and the day goes on from it when the motion comes back
			const mark = Math.floor(clock / CYCLE) * CYCLE + STILL_T;
			clock = clock <= mark + 1e-6 ? mark : mark + CYCLE;
			CLOCKS.set(ctx.canvas, clock);
			draw();
		},
		dispose() {
			leaveAI(ctx.canvas, me);
			SKIES.forEach((_, i) => lift(i));
		}
	};
};
