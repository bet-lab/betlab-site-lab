// Probabilistic decision making as the weather to come (`?prob=a`, scenes.ts `Trial`). One view of the two houses,
// photographed in four weathers from the same tripod (`prob-odds-*`, MEDIA.md), and a forecast made of fifty runs.
// Nothing is drawn over the photographs but the weather itself, how likely it is and how many days ahead:
//
// 1. near: the four weathers stand side by side, each as wide as it is likely. The day comes closer and the runs draw
//    together, forecast after forecast, until one weather has the whole frame: the day is here, and it is the next
//    forecast's today;
// 2. part: the runs set out from it and drift apart, day by day: the frame is fifty upright strips, one a run, and each
//    strip turns, as a board on its axis, to the weather its run has come to;
// 3. sort: the strips slide beside their like. A strip is a window on its weather wherever it stands, so the houses hold
//    still while the strips pass over them.
//
// And what the chances are for: once rain or snow is as likely as not, the houses close their shutters for that day; when
// it is not, they stand open.
//
// Where the story goes with the reader's scroll it is one day, told once (`BEATS`): the runs set out, sort, and the day comes
// as near as tomorrow, with all four weathers still standing and the houses closed for it. Clouds, rain and snow go by time.
import type { Text } from '#lib/site/topics.js';
import { ownMedia, type FrameId, type MakePainter, type View } from '../scenes.js';
import { claimAI, leaveAI, ownsAI } from './ai-owner.js';
import { makePlate, picture, scaleOf } from './ai-plate.js';
import { clamp, ease } from './depth-cam.js';
import { HOUSES } from './prob-odds-house.js';
import { storyOf, watch } from './sight.js';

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
	{ mean: [0.95, 2.6], wide: [1, 2.6], comes: [1.9, 6], seed: 270711 },
	{ mean: [0.3, 2.2], wide: [1, 2.6], comes: [-1.2, 8], seed: 370180 },
	{ mean: [1, 1.2], wide: [0.95, 2.4], comes: [1.9, -4], seed: 64177 },
	{ mean: [0.55, 2.2], wide: [1.05, 2.6], comes: [0.5, 5], seed: 21588 }
];
/** the one day told with the scroll: out of a clear one, like the third, and all four weathers may come of it to the last */
const ONCE: (typeof DAYS)[number] = { mean: [0.953, 2.021], wide: [1.872, 2.907], comes: [1.923, -1.654], seed: 35265 };
/** the forecasts: how far the runs still are from the day (as the root of the days to go), and how many days those are */
const APART = [1, 0.72, 0.45, 0];
const DUE = [5, 3, 1, 0];
/** what the days ahead are called */
const AHEAD: readonly Text[] = [
	{ en: 'Today', ko: '오늘' },
	{ en: 'Tomorrow', ko: '내일' },
	{ en: 'In 2 days', ko: '모레' },
	{ en: 'In 3 days', ko: '사흘 뒤' },
	{ en: 'In 4 days', ko: '나흘 뒤' },
	{ en: 'In 5 days', ko: '닷새 뒤' }
];

/** one day, s: the runs drift apart; the strips slide; each new forecast; the shares fade; the day stays */
const PART = [0.7, 3.1] as const;
const SORT = 4.1;
const SLIDE = 2.4;
const LAG = 0.8;
const SORTED = SORT + SLIDE + LAG;
const NAMED = SORTED - 0.15;
const NEW = [10.7, 14.1, 16.8] as const;
const HERE = 18.5;
const CYCLE = 20.8;
/** a strip turns to a new weather in this long */
const TURN = 0.62;
/** the weathers' shares go from one forecast to the next in this long */
const PASS = 1.5;
/** the shutters move in this long, and when: once a forecast has settled */
const SHUT = 1.3;
const SETTLED = [NAMED + 0.5, ...NEW.map((t) => t + PASS + 0.05)];
/** the loop begins with the four weathers standing; the still (reduced motion) shows them too */
const FIRST = NAMED + 0.4;
const STILL_T = 9.8;

type Run = {
	/** its place while the runs drift apart, and its place among its like, in strips */
	seat: number;
	rank: number;
	/** the weathers it goes through as the runs drift apart, and from when */
	path: readonly { at: number; sky: number }[];
	/** its weather at each forecast */
	seen: readonly number[];
};
type Plan = {
	today: number;
	runs: readonly Run[];
	/** the runs in the order they are drawn while they slide, the farthest going on top */
	over: readonly Run[];
	/** of each forecast: each weather's chance in twos of a hundred (a run of fifty is one), all the ways to it from the one
	 *  before and last itself, and whether the shutters are to be closed */
	told: readonly (readonly (readonly number[])[])[];
	shut: readonly boolean[];
};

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

/** the chances told on the way from one forecast to the next: two in a hundred at a time go from a weather that loses to one
 *  that gains, each at an even pace, so that none is told up and down again and the four always make a hundred */
const waysTo = (was: readonly number[], now: readonly number[]) => {
	const moves = (sign: number) =>
		SKIES.flatMap((_, k) => {
			const many = Math.max(0, sign * (now[k] - was[k]));
			return Array.from({ length: many }, (_, i) => [(i + 0.5) / many, k]);
		})
			.sort((a, b) => a[0] - b[0])
			.map(([, k]) => k);
	const gains = moves(1);
	const told = [was];
	moves(-1).forEach((from, i) => told.push(told[i].map((x, k) => x - Number(k === from) + Number(k === gains[i]))));
	return told;
};

/** a day's forecast in `n` runs; under 0, the one told with the scroll */
const planOf = (d: number, n: number): Plan => {
	const { mean, wide, comes, seed } = d < 0 ? ONCE : DAYS[d];
	const from = DAYS[d < 0 ? 1 : (d + DAYS.length - 1) % DAYS.length].comes;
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
			if (at - last.at < TURN) last.sky = sky;
			else path.push({ at, sky });
		}
		path = path.filter((p, i) => !i || p.sky !== path[i - 1].sky);
		const far = [mean[0] + wide[0] * z[0], mean[1] + wide[1] * z[1]];
		// and together again on the day that comes
		const seen = APART.map((g) => skyOf(comes[0] + (far[0] - comes[0]) * g, comes[1] + (far[1] - comes[1]) * g));
		return { seat, rank: 0, path, seen };
	});
	[...runs].sort((a, b) => a.seen[0] - b.seen[0] || a.seat - b.seat).forEach((r, i) => (r.rank = i));
	const twos = APART.map((_, i) => SKIES.map((_, k) => (runs.filter((r) => r.seen[i] === k).length * 50) / n));
	return {
		today,
		runs,
		over: [...runs].sort((a, b) => Math.abs(a.rank - a.seat) - Math.abs(b.rank - b.seat)),
		told: twos.map((c, i) => (i ? waysTo(twos[i - 1], c) : [c])),
		shut: twos.map((c) => c[RAIN] + c[SNOW] >= 25)
	};
};

/** the forecast of a moment, how long it has been the newest, and how much of the way to it from the one before is done */
const newest = (t: number) => {
	const i = NEW.filter((at) => t >= at).length;
	const since = i ? t - NEW[i - 1] : Infinity;
	return { i, since, done: ease(since / PASS) };
};
/** each weather's chance in a forecast, in twos of a hundred */
const chancesIn = ({ told }: Plan, i: number) => told[i][told[i].length - 1];
/** where the weathers part at a moment of the forecasts (shares of the frame, from the left) */
const bordersOf = (plan: Plan, t: number) => {
	const { i, done } = newest(t);
	const [was, now] = [chancesIn(plan, Math.max(0, i - 1)), chancesIn(plan, i)];
	const xs = [0];
	SKIES.forEach((_, k) => xs.push(xs[k] + (was[k] + (now[k] - was[k]) * done) / 50));
	return xs;
};

/** how many days ahead the picture is, moment by moment: up a day at a stroke as the runs drift apart, and down as the day
 *  nears, where one word goes before the next comes */
type Call = { at: number; days: number; fade: number };
const OUT: readonly Call[] = [1, 2, 3, 4, 5].map((days) => ({ at: PART[0] + ((PART[1] - PART[0]) * (days - 0.5)) / 5, days, fade: 0 }));
const CALLS: readonly Call[] = [...OUT, ...NEW.map((t, i) => ({ at: t - 0.3, days: DUE[i + 1], fade: 0.5 }))];

// ---- the same day by the reader's scroll -----------------------------------------------------------------------------------------
/** what is told from where to where of the story (0–1), and from when to when of the day (s): the times nothing moves in are left out */
const BEATS: readonly (readonly [from: number, to: number, t0: number, t1: number])[] = [
	[0, 0.29, PART[0], PART[1] + TURN],
	[0.29, 0.54, SORT, SORTED],
	[0.56, 0.79, NEW[0], NEW[0] + PASS + 0.45],
	[0.79, 0.98, NEW[1], NEW[1] + PASS]
];
const momentOf = (tell: number) => {
	const [from, to, t0, t1] = BEATS[Math.max(0, BEATS.filter((b) => tell >= b[0]).length - 1)];
	return t0 + (t1 - t0) * clamp((tell - from) / (to - from));
};
/** the days ahead are counted down as they were counted up, so that a word stands wherever the reader stops */
const COUNTED: readonly Call[] = [...OUT, ...[4, 3, 2, 1].map((days, i) => ({ at: NEW[i >> 1] + PASS * (i % 2 ? 0.7 : 0.25), days, fade: 0 }))];
/** when in a day the shutters begin to close there: as rain and snow, on their way to a forecast, come to be as likely as not */
const closesAt = (plan: Plan) => {
	const i = plan.shut.indexOf(true);
	if (i < 1) return i ? Infinity : -Infinity;
	const ways = plan.told[i];
	const half = ways.findIndex((c) => c[RAIN] + c[SNOW] >= 25) / (ways.length - 1);
	let p = 0;
	while (p < 1 && ease(p) < half) p += 0.01;
	return NEW[i - 1] + p * PASS;
};
/** the names come and go in so long, s, once the strips have come to rest: none is left half there where the reader stops */
const NAMING = 0.18;

const frac = (x: number) => x - Math.floor(x);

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

/** the clouds go from right to left, as the rain does: how long one passage takes (s), and how far it is (share of the photograph) */
const WIND = [36, 32, 20, 44];
const REACH = 0.13;
/** the sky is drawn this much larger, about its foot, so that its sides stay out of the frame on the way */
const LARGER = 1.16;

const FACE = '"Bricolage Grotesque Variable", "Pretendard Variable", system-ui, sans-serif';
const NAME = (px: number) => `500 ${px}px ${FACE}`;
const SHARE = (px: number) => `${px < 26 ? 400 : 300} ${px}px ${FACE}`;
const INK = '23, 24, 27';
const PAPER = '255, 255, 255';
const SHADE = '18, 24, 32';

/** a frame narrower than this (CSS px) has half the runs */
const NARROW = 520;

/** what stands where, from left to right (canvas px) */
type Part = { sky: number; x0: number; x1: number };
/** a weather's land as this box shows it, its shutters as they last were, and the rows of the windows without them */
type Land = { c: HTMLCanvasElement; ctx: CanvasRenderingContext2D; bare: HTMLCanvasElement; shut: number };

const sheet = (w: number, h: number) => {
	const c = document.createElement('canvas');
	c.width = Math.max(1, w);
	c.height = Math.max(1, h);
	return c;
};
/** a canvas gives its memory back at once when it has no size */
const drop = (c?: HTMLCanvasElement) => {
	if (c) c.width = c.height = 0;
};

export const makeProbOdds: MakePainter = ({ front: ctx, back, frame, lang }) => {
	const me = claimAI(ctx.canvas);
	const active = () => ownsAI(ctx.canvas, me);
	const house = HOUSES[frame];
	let view: View | undefined;
	/** the loop goes on where it was: on a turned screen, and on the page its link leads to */
	const story = storyOf<{ at: number; told?: number }>(ctx.canvas, 'the odds of tomorrow');
	let clock = story.from?.at ?? FIRST;
	const eye = watch(ctx.canvas);
	/** the photographs of the four weathers come up together over the stage's own; at once, if the forecast was under way
	 *  before and they are at hand (the page in the other language, the page its link leads to) */
	let veil = 0;
	let seen = false;
	const again = story.from !== undefined && typeof performance !== 'undefined' ? performance.now() + 250 : 0;
	let calm = false;
	/** how far the story is told, where it goes with the scroll; and how far its names have come */
	let told = story.from?.told;
	let named: number | undefined;
	let room = Infinity;
	/** whose strip a column of the canvas shows while they slide, and the weather in it */
	let whose = new Uint8Array(0);
	let shown = new Uint8Array(0);
	const plans = new Map<string, Plan>();
	const plan = (d: number, n: number) => {
		const key = `${d}/${n}`;
		let p = plans.get(key);
		if (!p) plans.set(key, (p = planOf(d, n)));
		return p;
	};

	// --- the photographs: of each weather its land, with the skyline cut out of it, and the sky that moves behind it -------

	const arrived = () => {
		if (!seen && lands.every((p) => p.img()) && skies.every((p) => p.img())) {
			seen = true;
			if (performance.now() < again) veil = 1;
		}
		draw();
	};
	const lands = SKIES.map((s, i) => makePlate(frame, 'prob-odds', `${s}-land`, active, () => (lift(i), arrived()), 1817));
	/** a file that comes in one size */
	const only = (name: string, ready: () => void) => {
		let im: HTMLImageElement | undefined;
		let asked = false;
		return {
			img: () => im,
			want() {
				if (asked || typeof Image === 'undefined') return;
				asked = true;
				picture(
					ownMedia(`prob-odds${frame === 'V' ? '-v' : ''}-${name}.webp`),
					(it) => {
						if (!active()) return;
						im = it;
						ready();
					},
					// as the land is: asked for again at the box's next change
					() => (asked = false)
				);
			}
		};
	};
	const skies = SKIES.map((s) => only(`${s}-sky-${frame === 'V' ? 1000 : 1400}`, arrived));
	/** neither is waited for: without them the lawn stays dry and the shutters open */
	const water = only('water', () => calm && draw());
	const panels = only('shutters', () => calm && draw());

	const field: (Land | undefined)[] = SKIES.map(() => undefined);
	const air: (HTMLCanvasElement | undefined)[] = SKIES.map(() => undefined);
	let pond: HTMLCanvasElement | undefined;
	/** whether a weather's sky asks for white words */
	const dark = SKIES.map((_, i) => i === RAIN);
	/** the canvas's row the land begins at, and the px of the canvas to a px of the photograph */
	let top = 0;
	let scale: readonly [number, number] = [1, 1];
	/** no room for a canvas: the stage's own photograph stands alone until the box changes */
	let short = false;
	/** all of them are laid for this box, and the words' colours read off them */
	let laid = false;

	const lift = (i: number) => {
		drop(field[i]?.c);
		drop(field[i]?.bare);
		field[i] = undefined;
		laid = false;
	};
	const empty = () => {
		SKIES.forEach((_, i) => {
			lift(i);
			drop(air[i]);
			air[i] = undefined;
		});
		drop(pond);
		pond = undefined;
	};
	const leaf = (w: number, h: number) => {
		const c = sheet(w, h);
		const x = c.getContext('2d');
		if (x) return { c, x };
		drop(c);
		empty();
		short = true;
	};
	/** the rows of the canvas (from the land's first) the windows are in */
	const band = () => {
		const ys = house.shutters.flatMap((s) => s.q.map((p) => p[1]));
		const y = (v: number) => (view!.oy + (v / house.photo[1]) * view!.dh) * (ctx.canvas.height / view!.H) - top;
		return [Math.max(0, Math.floor(y(Math.min(...ys))) - 2), Math.ceil(y(Math.max(...ys))) + 3];
	};
	/** the photographs as this box shows them, so that a strip is a plain cut of one; whether all are there. As long as none
	 *  of them has been seen, one more is laid a call (a frame): all at once they would hold the page up */
	const lay = () => {
		if (!view || short || typeof document === 'undefined') return false;
		if (laid) return true;
		if (lands.some((p) => !p.img()) || skies.some((p) => !p.img())) return false;
		const whole = calm || veil > 0;
		const { width, height } = ctx.canvas;
		const [kx, ky] = [width / view.W, height / view.H];
		top = Math.max(0, Math.floor((view.oy + house.land * view.dh) * ky));
		scale = [(view.dw / house.photo[0]) * kx, (view.dh / house.photo[1]) * ky];
		for (let i = 0; i < SKIES.length; i++) {
			if (!air[i]) {
				const im = skies[i].img()!;
				const s = leaf(im.naturalWidth, im.naturalHeight);
				if (!s) return false;
				s.x.drawImage(im, 0, 0);
				air[i] = s.c;
				if (!whole) return false;
			}
			if (field[i]) continue;
			const [y0, y1] = band();
			const bare = leaf(width, y1 - y0);
			const l = bare && leaf(width, height - top);
			if (!l) {
				drop(bare?.c);
				return false;
			}
			l.x.imageSmoothingQuality = 'high';
			l.x.drawImage(lands[i].img()!, view.ox * kx, (view.oy + house.land * view.dh) * ky - top, view.dw * kx, (1 - house.land) * view.dh * ky);
			bare.x.drawImage(l.c, 0, -y0);
			field[i] = { c: l.c, ctx: l.x, bare: bare.c, shut: 0 };
			if (!whole) return false;
		}
		read();
		return (laid = true);
	};

	/** the shutters of a weather's houses at `shut`: 0 open, 1 closed, between them how far they are on the way to it, below 0 on the way back */
	const dress = (sky: number, shut: number) => {
		const l = field[sky];
		const im = panels.img();
		if (!l || !im || l.shut === shut) return;
		l.shut = shut;
		const c = l.ctx;
		const [y0] = band();
		const [sx, sy] = scale;
		const ox = view!.ox * (ctx.canvas.width / view!.W);
		const oy = view!.oy * (ctx.canvas.height / view!.H) - top;
		c.setTransform(1, 0, 0, 1, 0, 0);
		// the skyline beside the houses is half clear: it is put back, not laid over itself
		c.clearRect(0, y0, l.bare.width, l.bare.height);
		c.drawImage(l.bare, 0, y0);
		if (!shut) return;
		c.save();
		c.setTransform(sx, 0, 0, sy, ox, oy);
		c.beginPath();
		for (const { q, snow } of house.shutters) {
			c.moveTo(...q[0]);
			c.lineTo(...q[1]);
			for (const p of sky === SNOW && snow ? snow : [q[2], q[3]]) c.lineTo(...p);
			c.closePath();
		}
		c.clip();
		c.imageSmoothingQuality = 'high';
		house.shutters.forEach(({ q, at, size, way }, i) => {
			// one after the other, from the left
			const go = ease(Math.abs(shut) * 1.5 - (0.5 * i) / (house.shutters.length - 1));
			const p = shut > 0 ? go : 1 - go;
			if (p < 0.002) return;
			const w = q[1][0] - q[0][0];
			const lean = (q[1][1] - q[0][1]) / w;
			for (const side of way ? [way] : [-1, 1]) {
				const wide = way ? w : w / 2;
				const from = way ? 0 : side < 0 ? 0 : wide;
				const x = from + side * (1 - p) * wide;
				c.save();
				c.transform(1, lean, 0, 1, q[0][0], q[0][1] - house.pad);
				// the two leaves come from their own sides, neither over the other's half
				c.beginPath();
				c.rect(from - 1, -8, wide + (way || side > 0 ? 2 : 1), size[1] + 16);
				c.clip();
				const cut = way ? size[0] : wide;
				c.drawImage(im, at[0] + from, at[1] + sky * house.row, cut, size[1], x, 0, cut, size[1]);
				if (p < 0.998) {
					// what its edge throws on the glass
					const e = side < 0 ? x + wide : x;
					const g = c.createLinearGradient(e, 0, e - side * 5, 0);
					g.addColorStop(0, `rgba(${SHADE}, 0.6)`);
					g.addColorStop(1, `rgba(${SHADE}, 0)`);
					c.fillStyle = g;
					c.fillRect(Math.min(e, e - side * 5), 0, 5, size[1]);
				}
				c.restore();
			}
		});
		c.restore();
	};

	/** a weather's sky over a part of the frame: two passages of the same clouds, the one coming in as the other goes out */
	const heaven = (sky: number, x0: number, x1: number, a: number) => {
		const s = air[sky]!;
		const v = view!;
		const [kx, ky] = [ctx.canvas.width / v.W, ctx.canvas.height / v.H];
		const foot = Math.min(ctx.canvas.height, Math.ceil((v.oy + house.sky * v.dh) * ky));
		if (foot < 1) return;
		const p = frac(clock / WIND[sky] + sky * 0.29);
		const second = ease(Math.abs(2 * p - 1));
		const wide = LARGER * v.dw * kx;
		const high = LARGER * house.sky * v.dh * ky;
		// while the pictures come up (a < 1) the two together cover no more than the land does
		const under = (a * (1 - second)) / Math.max(1e-6, 1 - a * second);
		for (const [q, w] of second > 0.996 ? [[frac(p + 0.5), a]] : [[p, under], [frac(p + 0.5), a * second]]) {
			if (w < 0.004) continue;
			const left = (v.ox + (0.5 - LARGER / 2 + (0.5 - q) * REACH) * v.dw) * kx;
			const up = (v.oy + house.sky * v.dh) * ky - high;
			ctx.globalAlpha = w;
			ctx.drawImage(s, ((x0 - left) / wide) * s.width, (-up / high) * s.height, ((x1 - x0) / wide) * s.width, (foot / high) * s.height, x0, 0, x1 - x0, foot);
		}
		ctx.globalAlpha = a;
	};

	/** a weather's part of the frame, from one column to another */
	const pane = ({ sky, x0, x1 }: Part, a: number) => {
		const l = field[sky];
		if (!l || x1 <= x0) return;
		heaven(sky, x0, x1, a);
		ctx.drawImage(l.c, x0, 0, x1 - x0, l.c.height, x0, top, x1 - x0, l.c.height);
	};

	/** a soft edge of shade, from `x` out to `x + r` */
	const shade = (x: number, r: number, a: number) => {
		if (a < 0.01) return;
		const g = ctx.createLinearGradient(x, 0, x + r, 0);
		g.addColorStop(0, `rgba(${SHADE}, ${a})`);
		g.addColorStop(0.4, `rgba(${SHADE}, ${a * 0.33})`);
		g.addColorStop(1, `rgba(${SHADE}, 0)`);
		ctx.fillStyle = g;
		ctx.fillRect(Math.min(x, x + r), 0, Math.abs(r), ctx.canvas.height);
	};

	// --- what comes down ----------------------------------------------------------------------------------------------------

	/** drops and flakes, the far ones many and fine, the near ones few and soft: where along the top each sets out, where in
	 *  its way it is, and how near it is among its own */
	const drops: { x: number; y: number; z: number }[][] = [[], [], []];
	/** what is near is out of focus: a drop and a flake to stamp */
	let blots: readonly [HTMLCanvasElement, HTMLCanvasElement] | undefined;
	const soft = () => {
		if (blots || typeof document === 'undefined') return blots;
		const [a, b] = [sheet(8, 96), sheet(48, 48)];
		const [ca, cb] = [a.getContext('2d'), b.getContext('2d')];
		if (!ca || !cb) return;
		for (let x = 0; x < 8; x++) {
			const g = ca.createLinearGradient(0, 0, 0, 96);
			const k = Math.sin((Math.PI * (x + 0.5)) / 8) ** 2;
			for (const [at, w] of [[0, 0], [0.5, 0.5], [0.88, 1], [1, 0]]) g.addColorStop(at, `rgba(236, 241, 245, ${k * w})`);
			ca.fillStyle = g;
			ca.fillRect(x, 0, 1, 96);
		}
		const g = cb.createRadialGradient(24, 24, 0, 24, 24, 24);
		for (const [at, w] of [[0, 1], [0.35, 0.92], [0.65, 0.42], [0.85, 0.1], [1, 0]]) g.addColorStop(at, `rgba(255, 255, 255, ${w})`);
		cb.fillStyle = g;
		cb.fillRect(0, 0, 48, 48);
		return (blots = [a, b]);
	};

	/** where the drops meet the water: rings that open and are gone, flat as the lawn is seen */
	const rings = (much: number) => {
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
			ctx.strokeStyle = `rgba(226, 235, 241, ${0.55 * much * (1 - p) ** 1.4})`;
			ctx.beginPath();
			ctx.ellipse(v.ox + x * v.dw, v.oy + (far + (near - far) * deep) * v.dh, r, r * 0.21, 0, 0, Math.PI * 2);
			ctx.stroke();
		}
	};

	/** the water on the lawn, once a day's rain has come (`much`, 0–1) */
	const puddle = (much: number, a: number) => {
		const im = water.img();
		if (!im || much < 0.01) return;
		const v = view!;
		const [kx, ky] = [ctx.canvas.width / v.W, ctx.canvas.height / v.H];
		const [l, t, r, b] = house.water;
		const box = [(v.ox + l * v.dw) * kx, (v.oy + t * v.dh) * ky, (r - l) * v.dw * kx, (b - t) * v.dh * ky] as const;
		if (!pond) {
			pond = sheet(Math.ceil(box[2]), Math.ceil(box[3]));
			const c = pond.getContext('2d');
			if (c) c.imageSmoothingQuality = 'high';
			c?.drawImage(im, 0, 0, pond.width, pond.height);
		}
		ctx.globalAlpha = a * much;
		ctx.drawImage(pond, ...box);
		ctx.globalAlpha = a;
	};

	/** rain and snow come down only where it is raining and snowing */
	const fall = (sky: number, parts: readonly Part[], wet: number, a: number) => {
		const where = parts.filter((p) => p.sky === sky);
		if (!where.length || !view) return;
		const { W, H } = view;
		const d = ctx.canvas.width / W;
		const [streak, flake] = soft() ?? [];
		ctx.save();
		ctx.beginPath();
		for (const { x0, x1 } of where) ctx.rect(x0, 0, x1 - x0, ctx.canvas.height);
		ctx.clip();
		if (sky === RAIN) puddle(wet, a);
		ctx.setTransform(d, 0, 0, d, 0, 0);
		if (sky === RAIN) {
			if (wet > 0.3 && water.img()) rings((wet - 0.3) / 0.7);
			for (let g = 0; g < 3; g++) {
				if (g < 2) ctx.beginPath();
				for (const p of drops[g]) {
					const len = [8 + 5 * p.z, 20 + 12 * p.z, 60 + 46 * p.z][g];
					const way = H + len;
					const turns = p.y + (clock * [520 + 160 * p.z, 860 + 260 * p.z, 1500 + 420 * p.z][g]) / way;
					const x = frac(p.x + Math.floor(turns) * 0.618034) * (W + 30) - 8;
					const y = frac(turns) * way - len;
					if (g < 2) {
						ctx.moveTo(x + len * 0.11, y);
						ctx.lineTo(x, y + len);
					} else if (streak) {
						ctx.save();
						ctx.transform(1, 0, -0.11, 1, x, y);
						ctx.globalAlpha = a * (0.15 + 0.1 * p.z);
						ctx.drawImage(streak, 0, 0, 2.4 + 1.8 * p.z, len);
						ctx.restore();
					}
				}
				if (g > 1) continue;
				ctx.lineWidth = [0.55, 0.9][g];
				ctx.strokeStyle = `rgba(232, 238, 243, ${[0.3, 0.26][g]})`;
				ctx.stroke();
			}
		} else if (flake) {
			for (let g = 0; g < 3; g++)
				for (const p of drops[g]) {
					const r = [0.9 + 0.5 * p.z, 1.6 + 0.9 * p.z, 3.4 + 2.6 * p.z][g];
					const way = H + 24;
					const turns = p.y + (clock * [19 + 9 * p.z, 34 + 14 * p.z, 66 + 26 * p.z][g]) / way;
					const y = frac(turns) * way - 12;
					const x = frac(p.x + Math.floor(turns) * 0.618034) * (W + 30) - 15 + Math.sin(clock * (0.45 + 0.8 * p.x) + p.y * 40) * [3, 6, 11][g];
					ctx.globalAlpha = a * [0.62, 0.8, 0.5][g];
					ctx.drawImage(flake, x - r * 1.6, y - r * 1.6, r * 3.2, r * 3.2);
				}
		}
		ctx.restore();
	};

	// --- the words ------------------------------------------------------------------------------------------------------------

	/** the words' sizes, their distance from the frame's side, and their lines (baselines), CSS px */
	const type = () => {
		const { W, H } = view!;
		const narrow = W < NARROW;
		const day = Math.round(clamp(W * 0.021, 16, 21));
		const small = W < 370 ? 12 : narrow ? 13 : 15;
		const side = Math.round(narrow ? clamp(W * 0.023, 8, 10) : clamp(W * 0.017, 10, 20));
		// the least likely weather a forecast comes to rest with (three runs of twenty-five, five of fifty) still carries its
		// chance: two figures and the sign are 1.88 of their size long
		const big = Math.max(9, Math.floor(Math.min(clamp(W * 0.031, 22, 34), (W * (narrow ? 0.12 : 0.1) - side - 2) / 1.88)));
		const first = Math.round(clamp(H * 0.045, 13, 38) + day * 0.76);
		const name = first + Math.round(day * 1.2 + small * 1.05);
		return { day, small, big, side, first, name, share: name + Math.round(big * 0.98 + 2) };
	};

	/** ink or white on each sky, read off it once for a box: ink where even its darkest place behind the words carries it, or
	 *  else white, and then the top of that sky is made as dark as its lightest place there asks for (4.5 : 1) */
	const read = () => {
		if (!view || !air.every(Boolean)) return;
		const { first, day, share } = type();
		const c = sheet(24, 2);
		const cc = c.getContext('2d', { willReadFrequently: true });
		if (!cc) return;
		const high = LARGER * house.sky * view.dh;
		const up = view.oy + house.sky * view.dh - high;
		SKIES.forEach((_, i) => {
			const s = air[i]!;
			const [y0, y1] = [first - day, share].map((y) => clamp((y - up) / high) * s.height);
			try {
				cc.drawImage(s, s.width * 0.08, y0, s.width * 0.84, Math.max(1, y1 - y0), 0, 0, 24, 2);
				const px = cc.getImageData(0, 0, 24, 2).data;
				const light = Array.from({ length: 48 }, (_, k) => [0.2126, 0.7152, 0.0722].reduce((l, w, j) => l + w * (px[4 * k + j] / 255) ** 2.2, 0));
				dark[i] = (Math.min(...light) + 0.05) / 0.059 < 4.5;
				const v = Math.max(...light) ** (1 / 2.2);
				const k = dark[i] ? clamp((v - 0.46) / (v - 0.09), 0, 0.5) : 0;
				const x = k && s.getContext('2d');
				if (!x) return;
				const foot = y1 + 1.6 * (y1 - y0);
				const g = x.createLinearGradient(0, 0, 0, foot);
				for (let q = 0; q <= 1; q += 0.125) g.addColorStop(q, `rgba(${SHADE}, ${k * (1 - ease((q * foot - y1) / (foot - y1)))})`);
				x.fillStyle = g;
				x.fillRect(0, 0, s.width, foot);
			} catch {
				// the picture may not be read: the rain's words stay white
			}
		});
		drop(c);
	};

	/** each weather's name and chance, in its own sky and never outside it; `sides` are its sides (canvas px). The words go with
	 *  the side as it moves. They are there for the forecasts in which the weather comes to rest wide enough to carry them,
	 *  and on the way to and from these as far as it has the room */
	const chances = (sides: readonly number[], plan: Plan, t: number, a: number) => {
		const { W, H } = view!;
		const d = ctx.canvas.width / W;
		const { big, small, side, name, share: line } = type();
		const { i, since, done } = newest(t);
		const ways = plan.told[i];
		const last = ways.length - 1;
		// a hundred only once the others are gone
		const chance = ways[done < 1 ? Math.max(0, Math.min(last - 1, Math.round(done * last))) : last];
		ctx.save();
		ctx.setTransform(d, 0, 0, d, 0, 0);
		for (let k = 0; k < SKIES.length; k++) {
			ctx.font = NAME(small);
			const long = ctx.measureText(NAMES[k][lang]).width;
			ctx.font = SHARE(big);
			/** its chance at rest in a forecast, the room its words ask for there, and whether it has that much */
			const rest = (f: number) => chancesIn(plan, f)[k];
			const asks = (f: number) => side + 1 + Math.max(long, ctx.measureText(`${2 * rest(f)}%`).width);
			const carries = (f: number) => (rest(f) * W) / 50 >= asks(f);
			const x0 = sides[k] / d;
			const wide = sides[k + 1] / d - x0;
			const room = (f: number) => ease((wide / asks(f) - 0.7) / 0.3);
			const now = carries(i);
			const was = i ? carries(i - 1) : now;
			const on = a * (now ? (was ? 1 : room(i)) : was ? room(i - 1) * (1 - ease((since - 0.5 * PASS) / (0.5 * PASS))) : 0);
			if (on < 0.01 || !chance[k]) continue;
			ctx.save();
			ctx.beginPath();
			ctx.rect(x0, 0, wide, H);
			ctx.clip();
			ctx.fillStyle = `rgba(${dark[k] ? PAPER : INK}, ${0.98 * on})`;
			ctx.fillText(`${2 * chance[k]}%`, x0 + side - big * 0.045, line);
			ctx.font = NAME(small);
			ctx.fillText(NAMES[k][lang], x0 + side, name);
			ctx.restore();
		}
		ctx.restore();
	};

	/** how far ahead the day in the picture is, at the top left: ink or white, as each sky behind it asks for */
	const ahead = (t: number, parts: readonly Part[], a: number, calls: readonly Call[]) => {
		if (a < 0.01) return;
		const d = ctx.canvas.width / view!.W;
		const { day, side, first } = type();
		const i = calls.filter((c) => t >= c.at).length;
		const now = i ? calls[i - 1] : undefined;
		const p = now?.fade ? clamp((t - now.at) / now.fade) : 1;
		const gone = p < 0.4;
		const word = AHEAD[(gone ? calls[i - 2]?.days : now?.days) ?? 0][lang];
		const k = gone ? 1 - ease(p / 0.4) : ease((p - 0.4) / 0.6);
		ctx.font = NAME(day);
		const end = (side + ctx.measureText(word).width + 2) * d;
		const over = parts.filter((q) => q.x0 < end && dark[q.sky]);
		for (const white of [false, true]) {
			if (white && !over.length) continue;
			ctx.save();
			ctx.beginPath();
			if (!white) ctx.rect(0, 0, ctx.canvas.width, ctx.canvas.height);
			for (const { x0, x1 } of over) ctx.rect(x0, 0, x1 - x0, ctx.canvas.height);
			ctx.clip('evenodd');
			ctx.setTransform(d, 0, 0, d, 0, 0);
			ctx.fillStyle = `rgba(${white ? PAPER : INK}, ${0.98 * k * a})`;
			ctx.fillText(word, side, first);
			ctx.restore();
		}
	};

	// --- one moment -----------------------------------------------------------------------------------------------------------

	/** how the shutters stand (`dress`): they change once a forecast has settled, if it asks for it */
	const shutters = (t: number, before: Plan, now: Plan) => {
		let shut = before.shut[before.shut.length - 1];
		for (let i = 0; i < SETTLED.length && t >= SETTLED[i]; i++) {
			if (now.shut[i] === shut) continue;
			const g = Math.round(((t - SETTLED[i]) / SHUT) * 1000) / 1000;
			if (g < 1) return now.shut[i] ? g : -Math.max(g, 0.001);
			shut = now.shut[i];
		}
		return shut ? 1 : 0;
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
		const alpha = ease(veil);
		ctx.globalAlpha = alpha;
		ctx.textBaseline = 'alphabetic';
		ctx.textAlign = 'left';
		// going up, the stage grows from the middle of its top: the words stay under its edge, and off its left side
		const { first, day, side } = type();
		const half = view.W / 2;
		room = Math.max(0, Math.min(first - day - 4, view.H * ((half - side * 0.5) / Math.max(1, half - side) - 1)));
		const n = view.W < NARROW ? 25 : 50;
		const days = Math.floor(clock / CYCLE);
		const t = told === undefined ? clock - days * CYCLE : momentOf(told);
		const now = plan(told === undefined ? days % DAYS.length : -1, n);
		const { today, runs, over } = now;
		const at = (x: number) => Math.round((x * W) / n);
		const sides = bordersOf(now, t).map((x) => Math.round(x * W));
		const shut = told === undefined ? shutters(t, plan((days + DAYS.length - 1) % DAYS.length, n), now) : clamp(Math.round(((t - closesAt(now)) / SHUT) * 1000) / 1000);

		/** what stands where, and the shades on it: [from, how far, how dark] */
		const parts: Part[] = [];
		const put = (sky: number, x0: number, x1: number) => {
			if (x1 <= x0) return;
			const last = parts[parts.length - 1];
			if (last && last.sky === sky && last.x1 === x0) last.x1 = x1;
			else parts.push({ sky, x0, x1 });
		};
		const shades: [number, number, number][] = [];
		const turned: [number, number, number][] = [];
		if (t < PART[0]) put(today, 0, W);
		else if (t < SORT) {
			for (const r of runs) {
				const [x0, x1] = [at(r.seat), at(r.seat + 1)];
				let i = r.path.length - 1;
				while (i > 0 && r.path[i].at > t) i--;
				const q = i ? (Math.PI / 2) * ease((t - r.path[i].at) / TURN) : Math.PI / 2;
				if (q > Math.PI / 2 - 1e-3) {
					put(r.path[i].sky, x0, x1);
					continue;
				}
				// a square post that turns a quarter: both its sides are seen, each the narrower and the darker the more it is turned away
				// (none of them so narrow that it is a line across the picture and not a side)
				const [c, s] = [Math.cos(q), Math.sin(q)];
				const least = (3 * W) / view.W;
				const e = x0 + ((x1 - x0) * c) / (c + s);
				const x = e - x0 < least ? x0 : x1 - e < least ? x1 : Math.round(e);
				put(r.path[i - 1].sky, x0, x);
				put(r.path[i].sky, x, x1);
				turned.push([x0, x, 0.34 * (1 - c)], [x, x1, 0.36 * (1 - s)]);
			}
		} else if (t < SORTED) {
			// under the strips on their way the weathers already stand side by side
			for (let k = 0; k < SKIES.length; k++) shown.fill(k, sides[k], sides[k + 1]);
			whose.fill(255);
			const up = new Float32Array(n);
			const order = new Uint8Array(256);
			over.forEach((r, i) => {
				const k = clamp((t - SORT - (LAG * r.seat) / n) / SLIDE);
				const [x0, x1] = [0, 1].map((e) => clamp(Math.round(at(r.seat + e) + (at(r.rank + e) - at(r.seat + e)) * ease(k)), 0, W));
				up[r.seat] = Math.sin(Math.PI * k) * clamp(Math.abs(r.rank - r.seat) / 4);
				order[r.seat] = i + 1;
				shown.fill(r.seen[0], x0, x1);
				whose.fill(r.seat, x0, x1);
			});
			for (let x = 1, from = 0; x <= W; x++) {
				if (x < W && whose[x] === whose[x - 1] && shown[x] === shown[x - 1]) continue;
				if (x === W || shown[x] !== shown[x - 1]) {
					put(shown[from], from, x);
					from = x;
					if (x === W) continue;
					// the one above throws a shade on the other
					const left = order[whose[x - 1]] > order[whose[x]];
					shades.push([x, (left ? 3 : -3) * (W / view.W), 0.22 * (up[left ? whose[x - 1] : whose[x]] ?? 0)]);
				}
			}
		} else {
			for (let k = 0; k < SKIES.length; k++) put(k, sides[k], sides[k + 1]);
			// a weather that grows goes over the one that gives way
			const [soon, late] = [0.05, -0.05].map((e) => bordersOf(now, t + e));
			for (let k = 1; k < SKIES.length; k++) {
				const pace = soon[k] - late[k];
				if (sides[k] > 0 && sides[k] < W) shades.push([sides[k], Math.sign(pace) * 8 * (W / view.W), 0.34 * clamp(Math.abs(pace) * 22)]);
			}
		}

		for (const p of parts) {
			dress(p.sky, shut);
			pane(p, alpha);
		}
		for (const [x0, x1, a] of turned) {
			if (a < 0.01 || x1 <= x0) continue;
			ctx.fillStyle = `rgba(${SHADE}, ${a})`;
			ctx.fillRect(x0, 0, x1 - x0, H);
		}
		for (const [x, r, a] of shades) shade(x, r, a);
		// the day's rain leaves water on the lawn; it has run off by the time the runs have parted
		const wet = Math.max(today === RAIN ? 1 - ease((t - PART[0] - 0.4) / 2) : 0, runs[0].seen[3] === RAIN ? ease((t - NEW[2] - 0.8) / 2.4) : 0);
		fall(RAIN, parts, wet, alpha);
		fall(SNOW, parts, 0, alpha);
		const names = told === undefined ? ease((t - NAMED) / 0.5) * (1 - ease((t - HERE) / 0.6)) : ease(named ?? Number(t >= NAMED));
		if (names > 0) chances(sides, now, t, names);
		ahead(t, parts, 1, told === undefined ? CALLS : COUNTED);
		ctx.restore();
	};

	if (typeof document !== 'undefined')
		for (const f of [NAME(15), SHARE(22), SHARE(30)])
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
			short = false;
			empty();
			whose = new Uint8Array(ctx.canvas.width);
			shown = new Uint8Array(ctx.canvas.width);
			[1900, 5600, 24000].forEach((area, g) => {
				const many = Math.round(clamp((v.W * v.H) / area, [90, 34, 9][g], [640, 220, 52][g]));
				while (drops[g].length < many) drops[g].push({ x: Math.random(), y: Math.random(), z: Math.random() });
				drops[g].length = many;
			});
			back.save();
			back.setTransform(1, 0, 0, 1, 0, 0);
			back.clearRect(0, 0, back.canvas.width, back.canvas.height);
			back.restore();
			for (const p of lands) p.want(v, scaleOf(ctx.canvas, v));
			for (const p of [...skies, water, panels]) p.want();
			draw();
		},
		get waits() {
			return !laid && !short;
		},
		frame(_, dt, tell) {
			calm = false;
			told = tell;
			if (tell !== undefined) {
				if (!view || !lay()) return;
				clock += dt;
				veil = Math.min(1, veil + dt / 0.5);
				const to = Number(momentOf(tell) >= NAMED);
				named = named === undefined ? to : clamp(named + (to ? dt : -dt) / NAMING);
				story.keep({ at: clock, told });
				draw();
				return;
			}
			// a visit begins where the first did, with the next day's forecast, and not behind another scene
			const at = eye.step(dt);
			if (at !== 'on') clock = FIRST + Math.ceil((clock - FIRST) / CYCLE - 1e-9) * CYCLE;
			// the forecast waits for its photographs
			if (!view || !lay()) return;
			if (at !== 'away') clock += dt;
			veil = Math.min(1, veil + dt / 0.5);
			story.keep({ at: clock });
			draw();
		},
		still() {
			calm = true;
			told = named = undefined;
			veil = 1;
			// the next such moment, never an earlier one
			const mark = Math.floor(clock / CYCLE) * CYCLE + STILL_T;
			clock = clock <= mark + 1e-6 ? mark : mark + CYCLE;
			story.keep({ at: clock });
			draw();
		},
		dispose() {
			leaveAI(ctx.canvas, me);
			empty();
			blots?.forEach(drop);
		}
	};
};
