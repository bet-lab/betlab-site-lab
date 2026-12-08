// The five drawings, one per field. Each is laid over footage of a real subject and fitted to it:
// the coordinates below are stage coordinates (1600 × 900) measured against the bars of the
// framework, the pipes of the exchanger, the horizon, the roofs and the tank. They are data, not
// taste: change the footage and they have to be measured again.
//
// White is what was measured; amber is what was computed or planned. Heat alone speaks in the depth
// of one orange.
//
// An engine draws one field into the canvases it is given. `View` says which stretch of the stage
// those canvases show: the whole stage on a wide screen, a tall cut of it on a narrow one.

export const W = 1600;
export const H = 900;

export type Topic = 'mol' | 'heat' | 'forecast' | 'ml' | 'mpc';

export type View = {
	/** The stretch of the stage on show, left and right edge. */
	x0: number;
	x1: number;
	/** How far the composition keeps from those edges (100 on the whole stage). */
	margin: number;
	/** Words left out of the picture, by their text. */
	skip: ReadonlySet<string>;
	/** Whether the picture keeps the ground clear where the field's name is set over it. */
	words: boolean;
	/** No words or figures in the picture at all: it is shown too small for them to be read. */
	mute?: boolean;
};

export const WHOLE: View = { x0: 0, x1: W, margin: 100, skip: new Set(), words: true };

export type Layers = {
	/** The drawing itself. */
	draw: HTMLCanvasElement;
	/** A layer under it that tints the footage: the sea's reflection, the heat in the metal. */
	under?: HTMLCanvasElement | null;
};

export type Engine = {
	/**
	 * Device pixels per stage pixel, and how much larger the words in the picture are set (1 as
	 * drawn; more where the stage is shown small). Clears the canvases.
	 */
	size(ratio: number, text?: number): void;
	/** The picture as it stands `time` seconds in. */
	frame(time: number): void;
	/** Work ahead for at most `ms`, so the first frame does not have to. True once there is none left. */
	warm(ms: number): boolean;
	/** Give the canvas memory back. `size` takes it again. */
	release(): void;
	/**
	 * How much lines of text are set over the lower left of the picture (the opening's), 0 to 1:
	 * what the picture has under them steps back by as much. Seen from the next frame.
	 */
	hush(amount: number): void;
	/**
	 * The stretch of the stage that is on show, where a box shows less of it than the canvases hold
	 * (a band on the last screen): what the picture has as whole pieces is left out where the edge
	 * of that stretch would cut through one. Seen from the next frame.
	 */
	within(box: Box | null): void;
};

/** A stretch of the stage. */
export type Box = { x0: number; y0: number; x1: number; y1: number };

type Ctx = CanvasRenderingContext2D;

const WARM = [245, 181, 110];
const warm = (a: number) => `rgba(${WARM[0]},${WARM[1]},${WARM[2]},${a})`;
const white = (a: number) => `rgba(255,255,255,${a})`;
const HOT = [255, 124, 36];
const hot = (a: number) => `rgba(${HOT[0]},${HOT[1]},${HOT[2]},${a})`;
const FONT = `'Archivo Variable', 'Helvetica Neue', Arial, sans-serif`;

const ease = (x: number) => x * x * (3 - 2 * x);
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const hash = (n: number) => {
	const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
	return s - Math.floor(s);
};

/* ---------- Probabilistic forecasting: the series ---------- */
const F = { speed: 0.5, past: 14, ahead: 18, start: 40 };
const truth = (t: number) =>
	0.5 + 0.2 * Math.sin(0.21 * t + 1.3) + 0.12 * Math.sin(0.47 * t + 0.4) + 0.065 * Math.sin(1.13 * t + 2.1) + 0.03 * Math.sin(2.3 * t + 0.7);
const seen = (k: number) => truth(k) + (hash(k) - 0.5) * 0.04;
function forecastFrom(tau: number, k: number): [number, number] {
	const lead = Math.max(0, tau - k),
		w = 1 - Math.exp(-lead / 12);
	const drift = (truth(tau) - truth(k)) * (1 - 0.5 * w);
	const bias = (hash(k * 3.7 + 1) - 0.5) * 0.2 * (1 - Math.exp(-lead / 5));
	const m = (seen(k) + drift + bias) * (1 - 0.5 * w) + 0.5 * 0.5 * w;
	const s = 0.01 + 0.15 * (1 - Math.exp(-lead / 6.5));
	return [m, s];
}

/* ---------- Model predictive control: the plant ---------- */
// A heat store through its days. One step is an hour and a day is `period` of them: heat is drawn
// off in a large peak and a small one, and energy costs most a little ahead of the large one.
const T = {
	speed: 1.1,
	n: 32,
	show: 30,
	start: 96,
	period: 24,
	NX: 81,
	NU: 9,
	umax: 0.1,
	lo: 0.12,
	hi: 0.9,
	base: 0.01,
	peak: 0.11,
	wide: 2.8,
	second: 0.03,
	wide2: 2,
	cheap: 0.62,
	dear: 1,
	lead: 1.2,
	pw: 4.6,
	on: 0.6,
	smooth: 4.8,
	worth: 0.7,
	drift: 0.007,
	morph: 0.45
};
const bump = (t: number, at: number, w: number) => {
	const p = (((((t - at) / T.period) % 1) + 1.5) % 1) - 0.5;
	return Math.exp(-(((p * T.period) / w) ** 2));
};
const drawnOff = (t: number) => T.base + T.peak * bump(t, 0, T.wide) + T.second * bump(t, T.period / 2, T.wide2);
const price = (t: number) => T.cheap + (T.dear - T.cheap) * bump(t, -T.lead, T.pw);
// What the controller expects to be drawn off drifts from what will be, the further ahead it looks.
// The hour being taken is known exactly, so the store lands where the plan said it would.
const expectedFrom = (tau: number, hour: number) =>
	Math.max(0, drawnOff(tau) + T.drift * (Math.sin(0.85 * tau) + Math.sin(0.45 * tau + 2)) * clamp((tau - hour - 0.5) / T.n, 0, 1));
/** The store at one hour, run by the plan (x, spent) and by the rule (rx, rspent), and the plan made then. */
type Hour = { x: number; spent: number; rx: number; ron: boolean; ru: number; rspent: number; plan: number[]; path: number[] };
// A smooth line through values one step apart that never swings past them.
function through(v: number[]) {
	const n = v.length,
		m = new Float64Array(n);
	for (let i = 0; i < n; i++) {
		const a = i > 0 ? v[i] - v[i - 1] : v[1] - v[0],
			b = i < n - 1 ? v[i + 1] - v[i] : a;
		m[i] = a * b <= 0 ? 0 : (2 * a * b) / (a + b);
	}
	return (t: number) => {
		const i = clamp(Math.floor(t), 0, n - 2),
			u = t - i,
			u2 = u * u,
			u3 = u2 * u;
		return (2 * u3 - 3 * u2 + 1) * v[i] + (u3 - 2 * u2 + u) * m[i] + (3 * u2 - 2 * u3) * v[i + 1] + (u3 - u2) * m[i + 1];
	};
}
// The tank in the footage, measured from a frame: its two edges, and how a level ring on its shell
// bends. A ring that meets the edges at height y is the near half of an ellipse whose rise at the
// middle shrinks toward eye level, as the seams between the courses of the shell do.
const TANK = { left: 295.83, right: 471.77, rightK: 0.0074, lean: -0.006, rise: 19.445, riseAt: 386.3, riseK: -0.04407 };
function ring(y: number, n = 56) {
	const xl = TANK.left,
		xr = TANK.right + TANK.rightK * y,
		xc = (xl + xr) / 2,
		a = (xr - xl) / 2,
		b = TANK.rise + TANK.riseK * (y - TANK.riseAt);
	const pts: [number, number][] = [];
	for (let i = 0; i <= n; i++) {
		const u = -Math.cos((Math.PI * i) / n);
		pts.push([xc + a * u, y + TANK.lean * a * u - b * Math.sqrt(Math.max(0, 1 - u * u))]);
	}
	return pts;
}

/* ---------- Molecular chemistry: the framework ---------- */
const L = { xs: [446, 649, 842, 1036, 1230, 1422, 1614], ys: [-103, 95, 293, 492, 693, 873, 1071], node: 32, bar: [9, 7] };
function rng(seed: number) {
	let a = seed >>> 0;
	return () => {
		a = (a + 0x6d2b79f5) | 0;
		let t = Math.imul(a ^ (a >>> 15), 1 | a);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}
type Site = { x: number; y: number; by: Mol | null };
type Mol = {
	kind: 'a' | 'b';
	x: number;
	y: number;
	vx: number;
	vy: number;
	a: number;
	w: number;
	ph: number;
	z: number;
	state: 0 | 1 | 2;
	site: Site | null;
	t0: number;
	until: number;
	fx: number;
	fy: number;
};
/** One molecule of the legend: drawn like a held one, but it belongs to no stream. */
type Key = { kind: 'a' | 'b'; x: number; y: number; a: number; z: number; key: 1 };

/* ---------- Thermodynamics · Heat transfer: the exchanger ---------- */
type Route = { pts: number[][]; w: number };
const HX = {
	body: [600, 1370, 441, 603],
	caps: [69, 71],
	ends: [531, 1441],
	cold: 18,
	speed: 150,
	fall: 0.78,
	hotIn: { pts: [[-30, 480], [388, 480], [424, 487], [448, 510], [474, 520], [540, 520]], w: 34 } as Route,
	hotOut: { pts: [[1434, 524], [1630, 524]], w: 42 } as Route,
	coldIn: { pts: [[1630, 739], [972, 739], [942, 730], [928, 704], [928, 598]], w: 18 } as Route,
	warmOut: { pts: [[826, 598], [826, 724], [836, 752], [866, 768], [1630, 768]], w: 38 } as Route
};
const hotAt = (t: number) => 86 + 4 * Math.sin(0.33 * t) + 1.5 * Math.sin(0.71 * t + 1);
function shell(g: Ctx) {
	const [x0, x1, y0, y1] = HX.body,
		cy = (y0 + y1) / 2,
		ry = (y1 - y0) / 2;
	g.beginPath();
	g.moveTo(x0, y0);
	g.lineTo(x1, y0);
	g.ellipse(x1, cy, HX.caps[1], ry, 0, -Math.PI / 2, Math.PI / 2);
	g.lineTo(x0, y1);
	g.ellipse(x0, cy, HX.caps[0], ry, 0, Math.PI / 2, Math.PI * 1.5);
	g.closePath();
}
function route(g: Ctx, p: Route) {
	g.beginPath();
	p.pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
}

/* ---------- Machine learning · AI: the buildings ---------- */
type Building = { x: number; y: number; stem: number; src?: 1; amp: number; r: number; ph: number; base: number; top: number };
const N = { w: 168, h: 44, days: 2, speed: 0.085, slot: 4.8, hold: 4.5, out: 1.4 };
const B: Building[] = (
	[
		{ x: 195, y: 374, stem: 60, src: 1 },
		{ x: 555, y: 354, stem: 84 },
		{ x: 905, y: 354, stem: 84 },
		{ x: 1222, y: 370, stem: 70 },
		{ x: 1490, y: 406, stem: 60 },
		{ x: 735, y: 404, stem: 40, src: 1 },
		{ x: 300, y: 478, stem: 50 },
		{ x: 1330, y: 548, stem: 56, src: 1 }
	] as { x: number; y: number; stem: number; src?: 1 }[]
).map((b, i) => ({
	...b,
	amp: 0.62 + 0.38 * hash(i * 3.1 + 1),
	r: 0.45 + 0.75 * hash(i * 5.3 + 2),
	ph: (hash(i * 7.7 + 3) - 0.5) * 0.16,
	base: 0.08 + 0.14 * hash(i * 2.3 + 5),
	top: b.y - b.stem - N.h
}));
const hump = (f: number, r: number) => Math.exp(-(((f - 0.36) / 0.11) ** 2)) + r * Math.exp(-(((f - 0.63) / 0.1) ** 2));
const own = (b: Building, tau: number) => {
	const t = tau + b.ph,
		f = t - Math.floor(t);
	return b.base + b.amp * (1 - b.base) * hump(f, b.r) * (0.88 + 0.12 * Math.sin(1.9 * Math.floor(t) + b.ph * 40));
};
const SRC = B.filter((b) => b.src),
	NEW = B.filter((b) => !b.src);
const prior = (tau: number) => SRC.reduce((s, b) => s + own(b, tau), 0) / SRC.length;

/**
 * An engine for one field. `still` says the clock is being held at one time, not run: the stream of
 * molecules is then taken all the way to that time, however far.
 */
export function createEngine(topic: Topic, layers: Layers, view: View = WHOLE, still = false): Engine | null {
	const cv = layers.draw;
	const found = cv.getContext('2d');
	if (!found) return null;
	const ctx: Ctx = found;
	const under = layers.under ?? null;
	const span = view.x1 - view.x0;
	let k = 1;
	let hushed = 0;
	let shown: Box | null = null;
	const inset = view.margin / 100;
	let ratio = 1;
	// Stage coordinates, with the left edge of the view at the left edge of the canvas.
	const stage = (g: Ctx) => g.setTransform(ratio, 0, 0, ratio, -view.x0 * ratio, 0);

	function label(text: string, x: number, y: number, alpha = 0.72, align: CanvasTextAlign = 'left', size = 13) {
		if (view.mute || view.skip.has(text)) return;
		ctx.font = `500 ${size * k}px ${FONT}`;
		// On a cut of the stage, a word that would run off either edge is left out whole. (Some
		// words follow what is active in the picture, and are inside the cut only part of the time.)
		if (view.x0 > 0 || view.x1 < W) {
			const w = ctx.measureText(text).width;
			const left = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
			if (left < view.x0 + 6 || left + w > view.x1 - 6) return;
		}
		ctx.textAlign = align;
		ctx.textBaseline = 'alphabetic';
		ctx.fillStyle = white(alpha);
		ctx.fillText(text, x, y);
	}
	// Fade everything drawn so far toward the two ends of the time axis.
	function fadeEnds(x0: number, x1: number, left: number, right: number) {
		const g = ctx.createLinearGradient(x0, 0, x1, 0);
		const w = x1 - x0;
		g.addColorStop(0, 'rgba(0,0,0,0)');
		g.addColorStop(Math.min(0.49, left / w), '#000');
		g.addColorStop(Math.max(0.51, 1 - right / w), '#000');
		g.addColorStop(1, 'rgba(0,0,0,0)');
		ctx.save();
		ctx.globalCompositeOperation = 'destination-in';
		ctx.fillStyle = g;
		ctx.fillRect(0, 0, W, H);
		ctx.restore();
	}

	/* ---------- Probabilistic forecasting ---------- */
	// A measured series runs in from the left; ahead of "now" the forecast is a range, not a line.
	// Each new measurement lands on the now line and the range re-anchors on it.
	function drawForecast(time: number) {
		const R = { x: view.x0 + view.margin, y: 130, w: span - 2 * view.margin, h: 500 };
		const now = F.start + time * F.speed,
			k0 = Math.floor(now),
			since = (now - k0) / F.speed;
		const e = ease(clamp(since / 0.7, 0, 1));
		const reach = F.past + F.ahead;
		const X = (tau: number) => R.x + ((tau - (now - F.past)) / reach) * R.w;
		const Y = (v: number) => R.y + (1 - v) * R.h;
		const at = (tau: number): [number, number] => {
			const a = forecastFrom(tau, k0 - 1),
				b = forecastFrom(tau, k0);
			return [lerp(a[0], b[0], e), lerp(a[1], b[1], e)];
		};
		const end = now + F.ahead,
			step = 0.25;
		const xNow = X(now);

		// The range: three nested bands, brighter toward the middle, dissolving into the distance.
		const fade = ctx.createLinearGradient(X(k0), 0, X(end), 0);
		fade.addColorStop(0, warm(1));
		fade.addColorStop(0.7, warm(0.85));
		fade.addColorStop(1, warm(0));
		for (const [z, a] of [
			[1.64, 0.2],
			[1.0, 0.22],
			[0.45, 0.3]
		]) {
			ctx.beginPath();
			for (let tau = k0; tau <= end + 1e-6; tau += step) {
				const [m, s] = at(tau);
				ctx.lineTo(X(tau), Y(m + z * s));
			}
			for (let tau = end; tau >= k0 - 1e-6; tau -= step) {
				const [m, s] = at(tau);
				ctx.lineTo(X(tau), Y(m - z * s));
			}
			ctx.closePath();
			ctx.globalAlpha = a;
			ctx.fillStyle = fade;
			ctx.fill();
		}
		ctx.globalAlpha = 1;
		// Possible futures inside the range.
		for (let j = 0; j < 11; j++) {
			const a = -1.5 + (3 * j) / 10,
				ph = hash(j * 9.1 + k0 * 0.0) * 6.28;
			ctx.beginPath();
			for (let tau = k0; tau <= end + 1e-6; tau += step) {
				const [m, s] = at(tau),
					z = a + 0.4 * Math.sin(0.55 * tau + ph);
				ctx.lineTo(X(tau), Y(m + z * s));
			}
			ctx.strokeStyle = fade;
			ctx.globalAlpha = 0.22;
			ctx.lineWidth = 1;
			ctx.stroke();
		}
		// The most likely path.
		ctx.beginPath();
		for (let tau = k0; tau <= end + 1e-6; tau += step) ctx.lineTo(X(tau), Y(at(tau)[0]));
		ctx.globalAlpha = 0.95;
		ctx.strokeStyle = fade;
		ctx.lineWidth = 2;
		ctx.setLineDash([7, 6]);
		ctx.stroke();
		ctx.setLineDash([]);
		ctx.globalAlpha = 1;

		// What was measured.
		const first = Math.ceil(now - F.past) - 1;
		ctx.beginPath();
		for (let i = first; i <= k0; i++) {
			const x = X(i),
				y = Y(seen(i));
			if (i === first) ctx.moveTo(x, y);
			else {
				const px = X(i - 1),
					py = Y(seen(i - 1));
				ctx.bezierCurveTo(px + (x - px) * 0.5, py, px + (x - px) * 0.5, y, x, y);
			}
		}
		ctx.strokeStyle = white(0.95);
		ctx.lineWidth = 2.2;
		ctx.lineJoin = 'round';
		ctx.stroke();
		for (let i = first; i <= k0; i++) {
			const x = X(i),
				y = Y(seen(i)),
				fresh = i === k0 ? clamp(since / 0.9, 0, 1) : 1;
			ctx.beginPath();
			ctx.arc(x, y, 3.6, 0, 6.2832);
			ctx.fillStyle = white(1);
			ctx.fill();
			if (fresh < 1) {
				ctx.beginPath();
				ctx.arc(x, y, 4 + 22 * ease(fresh), 0, 6.2832);
				ctx.strokeStyle = white(0.7 * (1 - fresh));
				ctx.lineWidth = 1.5;
				ctx.stroke();
			}
		}
		fadeEnds(R.x, R.x + R.w, 150, 40);
		if (under) {
			// The sea returns the drawing, flattened and softened, below the horizon.
			const g = under.getContext('2d'),
				HZ = 702,
				K = 0.34;
			if (g) {
				g.setTransform(1, 0, 0, 1, 0, 0);
				g.clearRect(0, 0, under.width, under.height);
				g.setTransform(ratio, 0, 0, -K * ratio, -view.x0 * ratio, (HZ + K * HZ) * ratio);
				g.drawImage(cv, view.x0, 0, span, H);
			}
		}
		// now
		ctx.beginPath();
		ctx.moveTo(xNow, R.y - 26);
		ctx.lineTo(xNow, 702);
		ctx.strokeStyle = white(0.42);
		ctx.lineWidth = 1;
		ctx.stroke();
		label('now', xNow, R.y - 36, 0.8, 'center');
		let top = 0;
		for (let i = Math.round(now - 11); i <= Math.round(now - 8); i++) top = Math.max(top, seen(i));
		label('measured', X(now - 9.5), Y(top) - 20, 0.72, 'center');
		const [mf] = at(now + 9);
		label('forecast', X(now + 9), Y(mf) - 12, 0.86, 'center');
		label('likely range', X(now + 12.5), Y(at(now + 12.5)[0] - 1.64 * at(now + 12.5)[1]) + 24 * k, 0.66, 'center');
	}

	/* ---------- Model predictive control ---------- */
	// A heat store is kept between full and a minimum while heat is drawn off and the price of energy
	// moves. Every hour the controller plans the charging for the hours it can see, takes only the
	// first hour of that plan, and plans again. Beside it the same store is run by a fixed rule (fill
	// up whenever it runs low), and what each has spent on energy is kept.
	const TV = new Float32Array(topic === 'mpc' ? (T.n + 1) * T.NX * T.NU : 0);
	function solve(x0: number, j0: number, hour: number) {
		const { n, NX, NU, umax, lo, hi } = T;
		const us = (j: number) => (umax * j) / (NU - 1),
			xs = (i: number) => i / (NX - 1);
		const cost = (x: number, j: number, jp: number, d: number, p: number): [number, number] => {
			const xn = x + us(j) - d,
				over = Math.max(0, xn - hi),
				below = Math.max(0, lo - xn);
			return [p * us(j) + T.smooth * (us(j) - us(jp)) ** 2 + 400 * (over * over + below * below) + 6 * (over + below), clamp(xn, 0, 1)];
		};
		const val = (s: number, xn: number, j: number) => {
			const f = xn * (NX - 1),
				i = Math.min(NX - 2, Math.floor(f)),
				t = f - i,
				o = (s * NX + i) * NU + j;
			return TV[o] * (1 - t) + TV[o + NU] * t;
		};
		// Heat left at the end of the plan is worth an ordinary hour's price, so the plan fills up on cheaper ones.
		for (let i = 0; i < NX; i++) for (let j = 0; j < NU; j++) TV[(n * NX + i) * NU + j] = -T.worth * xs(i);
		for (let s = n - 1; s >= 0; s--) {
			const d = expectedFrom(hour + s + 0.5, hour),
				p = price(hour + s + 0.5);
			for (let i = 0; i < NX; i++)
				for (let jp = 0; jp < NU; jp++) {
					let best = Infinity;
					for (let j = 0; j < NU; j++) {
						const [c, xn] = cost(xs(i), j, jp, d, p);
						const v = c + val(s + 1, xn, j);
						if (v < best) best = v;
					}
					TV[(s * NX + i) * NU + jp] = best;
				}
		}
		const plan: number[] = [],
			path = [x0];
		let x = x0,
			jp = j0;
		for (let s = 0; s < n; s++) {
			const d = expectedFrom(hour + s + 0.5, hour),
				p = price(hour + s + 0.5);
			let best = Infinity,
				bj = 0,
				bx = x;
			for (let j = 0; j < NU; j++) {
				const [c, xn] = cost(x, j, jp, d, p);
				const v = c + val(s + 1, xn, j);
				if (v < best) {
					best = v;
					bj = j;
					bx = xn;
				}
			}
			plan.push(bj);
			path.push(bx);
			x = bx;
			jp = bj;
		}
		return { plan, path };
	}
	const run: Hour[] = []; // run[hour], for every hour simulated so far
	function next() {
		const i = run.length,
			prev = run[i - 1];
		if (!prev) {
			run.push({ x: 0.5, spent: 0, rx: 0.5, ron: false, ru: 0, rspent: 0, ...solve(0.5, 0, 0) });
			return;
		}
		const d = drawnOff(i - 0.5),
			p = price(i - 0.5),
			u = (T.umax * prev.plan[0]) / (T.NU - 1);
		const x = clamp(prev.x + u - d, 0, 1);
		// The rule: once the store is down to `on`, charge at full power until it is full.
		const ron = prev.rx <= T.on ? true : prev.rx >= T.hi - 0.02 ? false : prev.ron;
		const ru = ron ? Math.min(T.umax, Math.max(0, T.hi - prev.rx + d)) : 0;
		run.push({ x, spent: prev.spent + p * u, rx: clamp(prev.rx + ru - d, 0, 1), ron, ru, rspent: prev.rspent + p * ru, ...solve(x, prev.plan[0], i) });
	}
	function upTo(hour: number) {
		while (run.length <= hour) next();
		return run[hour];
	}
	// The light under a line: strongest at the line, gone a little way below it.
	const FALL = 104;
	const fall = topic === 'mpc' ? document.createElement('canvas') : null;
	if (fall) {
		fall.width = 1;
		fall.height = FALL * 2;
		const g = fall.getContext('2d');
		if (g)
			for (let i = 0; i < FALL * 2; i++) {
				g.fillStyle = warm(0.3 * (1 - i / (FALL * 2)) ** 1.7);
				g.fillRect(0, i, 1, 1);
			}
	}
	function drawMpc(time: number) {
		// Time runs left to right from the tank, which stands at "now".
		const xNow = 476,
			right = view.x1 - view.margin;
		const now = T.start + time * T.speed,
			k0 = Math.floor(now),
			frac = now - k0,
			e = ease(clamp(frac / T.speed / T.morph, 0, 1));
		upTo(k0 + 1);
		const cur = run[k0],
			old = run[k0 - 1],
			ahead = run[k0 + 1];
		// The rows are named beside them where there is room for that, across and (at the size the
		// names are set in) between the rows; the hours take the rest.
		ctx.font = `500 ${13 * k}px ${FONT}`;
		const names = ['expected demand', 'full', 'minimum', 'energy price', 'planned charging', 'planned stored heat'];
		const wNames = Math.max(...names.map((t) => ctx.measureText(t).width));
		const beside = k <= 1.15 && right - wNames - 20 - xNow >= 16 * T.show;
		const xMax = beside ? right - wNames - 20 : right,
			xLab = xMax + 20,
			step = (xMax - xNow) / T.show;
		// Where the hours stand close, every second one carries a point and a tick.
		const every = step < 16 ? 2 : 1;
		const X = (tau: number) => xNow + (tau - now) * step;
		const yHi = 306,
			yLo = 486;
		// Under lines set over the picture, the rows below the store and their words step back:
		// the store, its plan and the two bills are left.
		const loud = 1 - hushed;
		const Yx = (v: number) => lerp(yLo, yHi, (v - T.lo) / (T.hi - T.lo));
		const uOf = (j: number) => (T.umax * j) / (T.NU - 1);
		// The plan's points, each sliding from where the last plan had it to where this one has it.
		const was = (i: number) => (i + 1 <= T.n ? old.path[i + 1] : clamp(2 * old.path[T.n] - old.path[T.n - 1], 0, 1));
		const P = (i: number) => lerp(was(i), cur.path[i], e);
		// One line through the last hour, this one and the plan; the level in the tank rides it.
		const knots = [old.x, cur.x];
		for (let i = 1; i <= T.n; i++) knots.push(P(i));
		const curve = through(knots),
			at = (tau: number) => curve(tau - k0 + 1);
		const xAt = at(now);
		const U = (i: number) => lerp(i + 1 < T.n ? uOf(old.plan[i + 1]) : uOf(cur.plan[i]), uOf(cur.plan[i]), e);
		const D = (tau: number) => lerp(expectedFrom(tau, k0 - 1), expectedFrom(tau, k0), e);
		const line = (x0: number, y0: number, x1: number, y1: number, style: string, w = 1) => {
			ctx.beginPath();
			ctx.moveTo(x0, y0);
			ctx.lineTo(x1, y1);
			ctx.strokeStyle = style;
			ctx.lineWidth = w;
			ctx.stroke();
		};
		const trace = (pts: [number, number][]) => {
			ctx.beginPath();
			pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
		};
		// Rows: what is drawn off above the store, what energy costs and what the plan buys under it.
		// Where they are not named beside them, each is named over its right end and makes room for that.
		const cap = 9.2 * k; // how tall a capital of a name stands
		const SD = { top: 276, bot: 290 },
			SP = beside ? { top: 502, bot: 514 } : { top: yLo + 15 + cap, bot: yLo + 27 + cap },
			SC = beside ? { top: 520, bot: 534 } : { top: SP.bot + 15 + cap, bot: SP.bot + 29 + cap };
		const yRule = SC.bot + 12,
			yHead = SD.top - 12;

		ctx.save();
		ctx.beginPath();
		ctx.rect(xNow, 0, xMax - xNow, H);
		ctx.clip();
		// The range the store may use.
		ctx.fillStyle = white(0.045);
		ctx.fillRect(xNow, yHi, xMax - xNow, yLo - yHi);
		ctx.setLineDash([2, 6]);
		line(xNow, yHi, xMax, yHi, white(0.55), 1.2);
		line(xNow, yLo, xMax, yLo, white(0.55), 1.2);
		ctx.setLineDash([]);
		// The stored heat the plan leads to, lit from the line down as the tank is.
		const yAt = (x: number) => Yx(at(now + (x - xNow) / step));
		if (fall) {
			ctx.save();
			ctx.beginPath();
			ctx.rect(xNow, yHi, xMax - xNow, yLo - yHi);
			ctx.clip();
			for (let x = xNow; x < xMax; x += 0.5) ctx.drawImage(fall, x, yAt(x), 0.5, FALL);
			ctx.restore();
		}
		const pts: [number, number][] = [[xNow, Yx(xAt)]];
		for (let x = xNow + 3; x < xMax + 3; x += 3) pts.push([x, yAt(x)]);
		trace(pts);
		const gp = ctx.createLinearGradient(xNow, 0, xMax, 0);
		gp.addColorStop(0, warm(1));
		gp.addColorStop(1, warm(0.7));
		ctx.strokeStyle = gp;
		ctx.lineWidth = 1.8;
		ctx.lineJoin = 'round';
		ctx.stroke();
		// The plan's own points, on the line through them. One coming into view grows out of the edge.
		ctx.fillStyle = warm(1);
		for (let i = 1; i <= T.n; i++) {
			if ((k0 + i) % every) continue;
			const x = X(k0 + i),
				r = 2.9 * clamp((xMax - x) / 9, 0, 1);
			if (r <= 0) continue;
			ctx.beginPath();
			ctx.arc(x, Yx(P(i)), r, 0, 6.2832);
			ctx.fill();
		}
		// The rows, one cell an hour.
		const dTop = T.base + T.peak;
		for (let i = 0; i < T.n; i++) {
			const x0 = X(k0 + i) + 1,
				x1 = X(k0 + i + 1) - 1,
				tau = k0 + i + 0.5;
			ctx.fillStyle = white(0.06 + 0.8 * clamp(D(tau) / dTop, 0, 1) ** 1.15);
			ctx.fillRect(x0, SD.top, x1 - x0, SD.bot - SD.top);
			if (loud <= 0) continue;
			ctx.fillStyle = white(loud * (0.06 + 0.5 * clamp((price(tau) - T.cheap) / (T.dear - T.cheap), 0, 1) ** 1.2));
			ctx.fillRect(x0, SP.top, x1 - x0, SP.bot - SP.top);
			ctx.fillStyle = white(loud * 0.07);
			ctx.fillRect(x0, SC.top, x1 - x0, SC.bot - SC.top);
			ctx.fillStyle = warm(loud * clamp(U(i) / T.umax, 0, 1) * (i === 0 ? 1 : 0.88));
			ctx.fillRect(x0, SC.top, x1 - x0, SC.bot - SC.top);
		}
		// The ruler.
		line(xNow, yRule, xMax, yRule, white(loud * 0.36));
		for (let s = k0 + 1; s <= k0 + T.n; s++) if (s % every === 0) line(X(s), yRule, X(s), yRule + 5, white(loud * 0.36));
		ctx.restore();
		line(xMax, yRule, xMax, yRule + 9, white(loud * 0.5));

		// The stored heat on the tank that holds it: a ring of the shell at that height, lit from the ring down.
		const y = Yx(xAt),
			lvl = ring(y),
			deep = 170;
		const gl = ctx.createLinearGradient(0, y - 18, 0, y + deep);
		gl.addColorStop(0, warm(0.36));
		gl.addColorStop(0.5, warm(0.13));
		gl.addColorStop(1, warm(0));
		trace(lvl);
		ctx.lineTo(TANK.right + TANK.rightK * (y + deep), y + deep);
		ctx.lineTo(TANK.left, y + deep);
		ctx.closePath();
		ctx.fillStyle = gl;
		ctx.fill();
		ctx.setLineDash([2, 6]);
		ctx.strokeStyle = white(0.55);
		ctx.lineWidth = 1.2;
		for (const yy of [yHi, yLo]) {
			trace(ring(yy));
			ctx.stroke();
		}
		ctx.setLineDash([]);
		trace(lvl);
		ctx.strokeStyle = warm(1);
		ctx.lineWidth = 2.4;
		ctx.lineJoin = 'round';
		ctx.stroke();
		label('stored heat', (lvl[0][0] + lvl[lvl.length - 1][0]) / 2, yLo + 11 + 13 * k, loud * 0.9, 'center');

		// now, and what the rows are
		line(xNow, yHead, xNow, lerp(yRule + 9, yLo, hushed), white(0.5));
		ctx.beginPath();
		ctx.arc(xNow, y, 4.4, 0, 6.2832);
		ctx.fillStyle = white(1);
		ctx.fill();
		label('now', xNow, yHead - 10, 0.82, 'center');
		label('what it can see ahead', (xNow + xMax) / 2, yRule + 17 + 13 * k, loud * 0.68, 'center');
		if (beside) {
			const mid = 4.5 * k;
			label('expected demand', xLab, (SD.top + SD.bot) / 2 + mid, 0.7);
			label('full', xLab, yHi + mid, 0.62);
			label('minimum', xLab, yLo + mid, 0.62);
			label('energy price', xLab, (SP.top + SP.bot) / 2 + mid, loud * 0.7);
			label('planned charging', xLab, (SC.top + SC.bot) / 2 + mid, loud * 0.7);
			// The plan is named where it ends, kept clear of the names of the two limits.
			label('planned stored heat', xLab, clamp(Yx(at(now + T.show)), yHi + 22 * k, yLo - 22 * k) + mid, 0.9);
		} else {
			label('expected demand', xMax, yHead - 10, 0.7, 'right');
			label('energy price', xMax, SP.top - 7, loud * 0.7, 'right');
			label('planned charging', xMax, SC.top - 7, loud * 0.7, 'right');
		}

		// The two bills as they run: what each way of running the store has spent on energy so far.
		// A bar grows while that way is buying.
		const paid = (rule: boolean) => {
			const p = price(k0 + 0.5);
			return rule ? cur.rspent + frac * p * ahead.ru : cur.spent + frac * p * uOf(cur.plan[0]);
		};
		const spent = paid(false),
			rspent = paid(true);
		// The track holds a little more than the rule had spent when the scene opened; whenever the
		// longer bar fills it, the scale doubles over about a second.
		const C0 = run[T.start].rspent * 1.3,
			L = Math.log2((rspent * 1.02) / C0);
		let C = C0;
		if (L > 0) {
			const m = Math.ceil(L),
				th = (C0 * 2 ** (m - 1)) / 1.02;
			let h = k0;
			while (h > T.start && run[h].rspent > th) h--;
			const tc = h + (th - run[h].rspent) / Math.max(1e-9, run[h + 1].rspent - run[h].rspent);
			C = C0 * 2 ** (m - 1 + ease(clamp((now - tc) / T.speed / 1.2, 0, 1)));
		}
		// Set from the right edge in: the figure, as tall as a bar is thick; the bars; their names.
		const figure = `600 ${18 * k}px ${FONT}`;
		ctx.font = figure;
		const wFig = ctx.measureText('−30%').width;
		ctx.font = `500 ${13 * k}px ${FONT}`;
		const wRow = Math.max(ctx.measureText('fixed rule').width, ctx.measureText('planned ahead').width);
		// On the whole stage it stands by the field's line, bottom right; on a cut of the stage it
		// runs the width of the cut, in the sky over the tanks.
		const cut = view.x0 > 0 || view.x1 < W;
		const tx = cut ? view.x0 + view.margin : right - wFig - 20 - 240 - 24 - wRow,
			bx = tx + wRow + 24,
			bw = right - wFig - 20 - bx;
		const r2 = cut ? 150 : 835,
			r1 = r2 - 22 * k,
			thick = 12.5 * k;
		{
			label('energy cost so far', tx, r1 - 22 * k, 0.68);
			label('fixed rule', tx, r1, 0.7);
			label('planned ahead', tx, r2, 0.9);
			const bar = (r: number, len: number, body: string, buying: number) => {
				const top = r - 11 * k;
				ctx.fillStyle = white(0.1);
				ctx.fillRect(bx, top, bw, thick);
				ctx.fillStyle = body;
				ctx.fillRect(bx, top, len, thick);
				if (buying > 0.02) {
					ctx.fillStyle = white(clamp(buying * 1.4, 0, 1));
					ctx.fillRect(bx + len - 3, top - 2, 3, thick + 4);
				}
			};
			bar(r1, (bw * rspent) / C, white(0.5), ahead.ru / T.umax);
			bar(r2, (bw * spent) / C, warm(1), uOf(cur.plan[0]) / T.umax);
			if (!view.mute) {
				ctx.font = figure;
				ctx.textAlign = 'right';
				ctx.textBaseline = 'alphabetic';
				ctx.fillStyle = warm(1);
				ctx.fillText(`−${Math.round((1 - spent / rspent) * 100)}%`, right, r2 + 1.5 * k);
			}
		}
	}

	/* ---------- Molecular chemistry ---------- */
	// A gas mixture streams into a porous framework. One kind of molecule is held in the pores, near
	// the nodes; everything else passes through. The pores fill from the side the gas comes in.
	const G = { rand: rng(11), t: -75, lag: 0, n: 0, mols: [] as Mol[], sites: [] as Site[], nextA: -75, nextB: -75 };
	for (let i = 0; i < 6; i++)
		for (let j = 0; j < 6; j++)
			for (const [fx, fy] of [
				[0.28, 0.28],
				[0.72, 0.28],
				[0.28, 0.72],
				[0.72, 0.72]
			]) {
				const x = lerp(L.xs[i], L.xs[i + 1], fx),
					y = lerp(L.ys[j], L.ys[j + 1], fy);
				if (y > 24 && y < 880 && x < 1585) G.sites.push({ x, y, by: null });
			}
	// Molecules move behind the front face of the framework: drawn apart, then cut by its bars.
	const deep = topic === 'mol' ? document.createElement('canvas') : null;
	function stepMol(dt: number) {
		const r = G.rand;
		G.t += dt;
		const add = (kind: 'a' | 'b') =>
			G.mols.push({ kind, x: -40, y: 24 + r() * 852, vx: 46 + r() * 30, vy: 0, a: r() * 6.2832, w: (r() - 0.5) * 1.8, ph: r() * 6.2832, z: r(), state: 0, site: null, t0: 0, until: 0, fx: 0, fy: 0 });
		if (G.t >= G.nextA) {
			add('a');
			G.nextA = G.t + 0.22 + r() * 0.3;
		}
		if (G.t >= G.nextB) {
			add('b');
			G.nextB = G.t + 0.3 + r() * 0.34;
		}
		for (const m of G.mols) {
			if (m.state === 0) {
				m.vy += (5 * Math.sin(G.t * 0.6 + m.ph) - m.vy) * 0.8 * dt;
				m.x += m.vx * dt;
				m.y += m.vy * dt;
				m.a += m.w * dt;
				if (m.kind === 'a' && m.x > 440 && G.t > m.until)
					for (const s of G.sites) {
						if (s.by || s.x < m.x || s.x - m.x > 64 || Math.abs(s.y - m.y) > 62 || r() > 2 * dt) continue;
						s.by = m;
						m.site = s;
						m.state = 1;
						m.t0 = G.t;
						m.fx = m.x;
						m.fy = m.y;
						break;
					}
			} else if (m.state === 1 && m.site) {
				const u = ease(clamp((G.t - m.t0) / 1.2, 0, 1));
				m.x = lerp(m.fx, m.site.x, u);
				m.y = lerp(m.fy, m.site.y, u);
				m.a += m.w * dt * (1 - u);
				if (u >= 1) {
					m.state = 2;
					m.until = G.t + 20 + r() * 18;
				}
			} else if (m.site) {
				m.x = m.site.x + 2.4 * Math.sin(G.t * 3.1 + m.ph);
				m.y = m.site.y + 2.4 * Math.cos(G.t * 2.6 + 1.7 * m.ph);
				m.a += 0.5 * Math.sin(G.t * 1.9 + m.ph) * dt;
				if (G.t > m.until) {
					m.site.by = null;
					m.site = null;
					m.state = 0;
					m.until = G.t + 3;
				}
			}
		}
		if (++G.n % 90 === 0) G.mols = G.mols.filter((m) => m.x <= W + 60);
	}
	function molTo(time: number) {
		// The stream runs on its own clock, one fixed step at a time; a tab that was away is not caught up.
		let goal = time - G.lag;
		if (!still && G.t > -1 && goal - G.t > 0.25) {
			G.lag += goal - G.t - 1 / 60;
			goal = time - G.lag;
		}
		while (G.t < goal) stepMol(1 / 60);
	}
	function molecule(g: Ctx, m: Mol | Key) {
		// Held molecules stand out; the ones still drifting sit back.
		const held = 'key' in m ? 1 : m.state === 2 ? 1 : m.state === 1 ? ease(clamp((G.t - m.t0) / 1.2, 0, 1)) : 0;
		const s = lerp(0.74 + 0.3 * (1 - m.z), 1.16, held);
		g.save();
		g.translate(m.x, m.y);
		g.rotate(m.a);
		g.scale(s, s);
		g.globalAlpha = lerp(m.kind === 'a' ? 0.7 : 0.46 + 0.3 * (1 - m.z), 1, held);
		if (m.kind === 'a') {
			g.fillStyle = warm(1);
			g.fillRect(-10, -1.5, 20, 3);
			for (const [x, rad] of [
				[-10, 4.4],
				[0, 5.6],
				[10, 4.4]
			]) {
				g.beginPath();
				g.arc(x, 0, rad, 0, 6.2832);
				g.fill();
			}
		} else {
			g.fillStyle = white(0.8);
			for (const x of [-4.4, 4.4]) {
				g.beginPath();
				g.arc(x, 0, 4.1, 0, 6.2832);
				g.fill();
			}
		}
		g.restore();
	}
	function lattice(g: Ctx) {
		const { xs, ys, node, bar } = L;
		for (const x of xs) g.fillRect(x - bar[0], 0, 2 * bar[0], H);
		for (const y of ys) g.fillRect(xs[0], y - bar[1], W - xs[0], 2 * bar[1]);
		for (const x of xs)
			for (const y of ys) {
				g.beginPath();
				g.arc(x, y, node, 0, 6.2832);
				g.fill();
			}
	}
	function drawMol(time: number) {
		molTo(time);
		const g = deep?.getContext('2d');
		if (!deep || !g) return;
		stage(g);
		g.clearRect(0, 0, W, H);
		// A held molecule warms its pore.
		for (const m of G.mols)
			if (m.state && m.site) {
				const heat = m.state === 2 ? clamp((m.until - G.t) / 1.2, 0, 1) : ease(clamp((G.t - m.t0) / 1.2, 0, 1));
				const rg = g.createRadialGradient(m.site.x, m.site.y, 0, m.site.x, m.site.y, 78);
				rg.addColorStop(0, warm(0.34 * heat));
				rg.addColorStop(1, warm(0));
				g.fillStyle = rg;
				g.fillRect(m.site.x - 78, m.site.y - 78, 156, 156);
			}
		for (const m of G.mols) molecule(g, m);
		// The front face of the framework stands in front of all of it.
		g.save();
		g.globalCompositeOperation = 'destination-out';
		g.fillStyle = '#000';
		g.shadowColor = '#000';
		g.shadowBlur = 2.5 * ratio;
		lattice(g);
		// The words keep their ground clear.
		// (Only the soft shadow of the block is used: the block itself is drawn off the canvas.)
		if (view.words) {
			g.shadowBlur = 44 * ratio;
			g.shadowOffsetX = 4000 * ratio;
			g.fillRect(96 - 4000, 738, 720, 104);
		}
		g.restore();
		ctx.drawImage(deep, view.x0, 0, span, H);

		if (!view.mute && !view.skip.has('legend')) {
			molecule(ctx, { kind: 'a', x: 112, y: 150, a: 0, z: 0, key: 1 });
			label('the molecule to capture', 136, 155, 0.82);
			molecule(ctx, { kind: 'b', x: 112, y: 184, a: 0, z: 0, key: 1 });
			label('everything else in the gas', 136, 189, 0.7);
		}
		label('held in the pores', 548, 398, 0.9, 'center', 14);
		label('passes through', 1326, 398, 0.78, 'center', 14);
	}

	/* ---------- Thermodynamics · Heat transfer ---------- */
	// A hot stream runs through the exchanger and leaves cooler; a cold stream comes in beside it and
	// leaves warm. The metal carries the warmth of what is inside it, as a thermal camera would see it.
	function drawHeat(time: number) {
		const [xa, xb] = HX.ends,
			Tc = HX.cold;
		// Along the shell the stream is what came in a moment ago, less what it has handed over since.
		const along = (x: number) => Tc + (hotAt(time - (x - xa) / HX.speed) - Tc) * Math.exp((-HX.fall * (x - xa)) / (xb - xa));
		const Tin = hotAt(time + 1.2),
			Tout = along(xb);
		const Twarm = Tc + ((hotAt(time - 3) - Tc) * (1 - Math.exp(-HX.fall))) / 1.05;
		const strength = (T: number) => clamp((T - Tc) / (92 - Tc), 0, 1) ** 1.8;
		const ramp = (g: Ctx, ink: (a: number) => string, amount = 1) => {
			const lg = g.createLinearGradient(xa, 0, xb, 0);
			for (let i = 0; i <= 24; i++) lg.addColorStop(i / 24, ink(amount * strength(along(lerp(xa, xb, i / 24)))));
			return lg;
		};

		const g = under?.getContext('2d');
		if (g) {
			stage(g);
			g.clearRect(0, 0, W, H);
			g.lineJoin = 'round';
			for (const [p, T] of [
				[HX.hotIn, Tin],
				[HX.hotOut, Tout],
				[HX.warmOut, Twarm]
			] as [Route, number][]) {
				route(g, p);
				g.lineWidth = p.w;
				g.strokeStyle = hot(strength(T));
				g.stroke();
			}
			shell(g);
			g.fillStyle = ramp(g, hot);
			g.fill();
		}

		// What is hot enough also glows a little into the air around it. (Only the soft shadow of each
		// shape is used: the shape itself is drawn off the canvas.)
		ctx.save();
		ctx.shadowOffsetX = 4000 * ratio;
		ctx.shadowBlur = 30 * ratio;
		ctx.translate(-4000, 0);
		ctx.lineJoin = 'round';
		route(ctx, HX.hotIn);
		ctx.lineWidth = HX.hotIn.w;
		ctx.shadowColor = hot(0.5 * strength(Tin) ** 2);
		ctx.stroke();
		for (let i = 0; i < 10; i++) {
			const x0 = lerp(xa, xb, i / 10),
				x1 = lerp(xa, xb, (i + 1) / 10);
			ctx.shadowColor = hot(0.5 * strength(along((x0 + x1) / 2)) ** 2);
			ctx.fillRect(x0, HX.body[2] + 10, x1 - x0, HX.body[3] - HX.body[2] - 20);
		}
		ctx.restore();

		// The streams themselves.
		const flow = (p: Route, colour: string, speed: number, width = 2) => {
			route(ctx, p);
			ctx.setLineDash([12, 30]);
			ctx.lineDashOffset = -time * speed;
			ctx.lineCap = 'round';
			ctx.lineJoin = 'round';
			ctx.strokeStyle = colour;
			ctx.lineWidth = width;
			ctx.stroke();
			ctx.setLineDash([]);
			ctx.lineCap = 'butt';
		};
		flow(HX.hotIn, warm(0.35 + 0.6 * strength(Tin)), HX.speed);
		flow(HX.hotOut, warm(0.35 + 0.6 * strength(Tout)), HX.speed);
		flow(HX.coldIn, white(0.62), HX.speed * 0.8, 1.6);
		flow(HX.warmOut, warm(0.35 + 0.6 * strength(Twarm)), HX.speed * 0.8);
		ctx.save();
		shell(ctx);
		ctx.clip();
		for (let i = 0; i < 9; i++) {
			const y = 458 + i * 16;
			ctx.beginPath();
			ctx.moveTo(xa, y);
			ctx.lineTo(xb, y);
			ctx.setLineDash([14, 38 + 14 * hash(i)]);
			ctx.lineDashOffset = -time * HX.speed * (0.85 + 0.3 * hash(i + 7)) + 120 * hash(i + 3);
			ctx.lineCap = 'round';
			ctx.strokeStyle = ramp(ctx, (a) => warm(0.25 + 0.75 * a));
			ctx.lineWidth = 1.6;
			ctx.stroke();
		}
		ctx.restore();
		ctx.setLineDash([]);
		ctx.lineCap = 'butt';

		const port = (T: number, word: string, x: number, y: number, align: CanvasTextAlign) => {
			if (view.mute || view.skip.has(word)) return;
			ctx.font = `500 ${26 * k}px ${FONT}`;
			ctx.textAlign = align;
			ctx.textBaseline = 'alphabetic';
			ctx.fillStyle = white(0.96);
			ctx.fillText(`${Math.round(T)}°`, x, y);
			label(word, x, y + 21 * k, 0.72, align);
		};
		port(Tin, 'hot in', view.x0 + 118 * inset, 420, 'left');
		port(Tout, 'leaves cooler', view.x1 - 52 * inset, 462, 'right');
		port(Tc, 'cold in', view.x1 - 52 * inset, 690, 'right');
		port(Twarm, 'leaves warm', view.x1 - 52 * inset, 826, 'right');
		label('heat handed over', 985, 418, 0.8, 'center');
	}

	/* ---------- Machine learning · AI ---------- */
	// Three buildings have a measured history. A model learns from them and writes the expected
	// pattern over each of the others; a few readings from the new place are enough to settle it.
	function drawMl(time: number) {
		const cycle = NEW.length * N.slot + N.hold + N.out;
		const tc = ((time % cycle) + cycle) % cycle,
			born = time - tc,
			now = 100 + time * N.speed;
		const stay = 1 - ease(clamp((tc - (cycle - N.out)) / N.out, 0, 1));
		const X = (b: Building, tau: number) => b.x - N.w / 2 + ((tau - (now - N.days)) / N.days) * N.w;
		const Y = (b: Building, v: number) => b.top + (1 - v) * N.h;
		const plate = (b: Building, a: number) => {
			ctx.save();
			ctx.shadowColor = 'rgba(6,9,14,0.9)';
			ctx.shadowBlur = 16;
			ctx.fillStyle = `rgba(6,9,14,${0.4 * a})`;
			ctx.fillRect(b.x - N.w / 2 - 8, b.top - 8, N.w + 16, N.h + 14);
			ctx.restore();
		};
		const stem = (b: Building, colour: string, a: number) => {
			ctx.beginPath();
			ctx.moveTo(b.x, b.y - 6);
			ctx.lineTo(b.x, b.top + N.h + 6);
			ctx.strokeStyle = white(0.4 * a);
			ctx.lineWidth = 1;
			ctx.stroke();
			ctx.beginPath();
			ctx.arc(b.x, b.y, 4.5, 0, 6.2832);
			ctx.strokeStyle = colour;
			ctx.lineWidth = 1.8;
			ctx.stroke();
		};
		const trace = (b: Building, fn: (tau: number) => number, upto: number) => {
			ctx.beginPath();
			const end = now - N.days + N.days * upto;
			for (let tau = now - N.days; tau <= end + 1e-6; tau += N.days / 66) ctx.lineTo(X(b, tau), Y(b, fn(tau)));
			ctx.lineJoin = 'round';
			ctx.stroke();
		};

		// A place's chart, its stem and its mark are one piece: where the edge of what is on show
		// would cut through it, it is left out, and so is what is carried from it.
		const cut = (b: Building) => {
			if (!shown) return false;
			const x0 = b.x - N.w / 2 - 8,
				x1 = b.x + N.w / 2 + 8,
				y0 = b.top - 8,
				y1 = b.y + 6;
			const out = x1 <= shown.x0 || x0 >= shown.x1 || y1 <= shown.y0 || y0 >= shown.y1;
			return !out && !(x0 >= shown.x0 && x1 <= shown.x1 && y0 >= shown.y0 && y1 <= shown.y1);
		};

		// Measured: a history that keeps arriving.
		for (const b of SRC) {
			if (cut(b)) continue;
			const i = B.indexOf(b),
				seenAt = (tau: number) => own(b, tau) + 0.03 * Math.sin(37 * tau + i) + 0.02 * Math.sin(91 * tau + 2 * i);
			plate(b, 1);
			stem(b, white(0.9), 1);
			ctx.strokeStyle = white(0.95);
			ctx.lineWidth = 1.8;
			trace(b, seenAt, 1);
			const beat = (now * 8) % 1,
				x = b.x + N.w / 2,
				y = Y(b, seenAt(now));
			ctx.beginPath();
			ctx.arc(x, y, 3, 0, 6.2832);
			ctx.fillStyle = white(1);
			ctx.fill();
			ctx.beginPath();
			ctx.arc(x, y, 3 + 12 * beat, 0, 6.2832);
			ctx.strokeStyle = white(0.5 * (1 - beat));
			ctx.lineWidth = 1.2;
			ctx.stroke();
		}

		// Carried over, one place at a time.
		NEW.forEach((b, i) => {
			const at = tc - i * N.slot;
			if (at <= 0 || stay <= 0 || cut(b)) return;
			const active = at < N.slot,
				link = ease(clamp(at / 1.2, 0, 1)),
				write = clamp((at - 0.9) / 1.5, 0, 1),
				fit = ease(clamp((at - 3.3) / 0.9, 0, 1));
			const rest = active ? 1 : lerp(1, 0.16, ease(clamp((at - N.slot) / 1.2, 0, 1)));
			for (const s of SRC) {
				if (cut(s)) continue;
				const x0 = s.x,
					y0 = s.top - 10,
					x1 = b.x,
					y1 = b.top - 10,
					d = Math.hypot(x1 - x0, y1 - y0);
				const cx = (x0 + x1) / 2,
					cy = Math.max(44, Math.min(y0, y1) - 30 - 0.24 * d);
				const P = (u: number): [number, number] => [
					(1 - u) * (1 - u) * x0 + 2 * u * (1 - u) * cx + u * u * x1,
					(1 - u) * (1 - u) * y0 + 2 * u * (1 - u) * cy + u * u * y1
				];
				ctx.beginPath();
				for (let u = 0; u <= link + 1e-6; u += 1 / 48) ctx.lineTo(...P(u));
				ctx.strokeStyle = warm(0.62 * rest * stay);
				ctx.lineWidth = 1.2;
				ctx.stroke();
				if (active && at < 3.4)
					for (let j = 0; j < 3; j++) {
						const u = (at * 0.55 + j / 3) % 1;
						if (u > link) continue;
						const [px, py] = P(u);
						ctx.beginPath();
						ctx.arc(px, py, 2.4, 0, 6.2832);
						ctx.fillStyle = warm(0.95 * Math.sin(Math.PI * u));
						ctx.fill();
					}
			}
			if (write <= 0) return;
			const smooth = (tau: number) => own(b, tau),
				guess = (tau: number) => lerp(prior(tau), smooth(tau), fit);
			plate(b, stay);
			stem(b, warm(0.95 * stay), stay);
			ctx.strokeStyle = warm(0.98 * stay);
			ctx.lineWidth = 1.8;
			ctx.setLineDash(fit >= 1 ? [] : [5, 4 * (1 - fit) + 0.01]);
			trace(b, guess, write);
			ctx.setLineDash([]);
			// The few readings from the new place.
			for (let j = 0; j < 3; j++) {
				const land = at - (2.7 + 0.25 * j);
				if (land <= 0) continue;
				const tau = 100 + (born + i * N.slot + 2.7 + 0.25 * j) * N.speed - 0.04 - 0.1 * j;
				const x = X(b, tau),
					y = Y(b, smooth(tau));
				if (x < b.x - N.w / 2) continue;
				const pop = clamp(land / 0.6, 0, 1);
				ctx.beginPath();
				ctx.arc(x, y, 3, 0, 6.2832);
				ctx.fillStyle = white(stay);
				ctx.fill();
				if (pop < 1) {
					ctx.beginPath();
					ctx.arc(x, y, 3 + 16 * ease(pop), 0, 6.2832);
					ctx.strokeStyle = white(0.7 * (1 - pop));
					ctx.lineWidth = 1.3;
					ctx.stroke();
				}
			}
			if (active) label(at < 2.7 ? 'predicted from the others' : 'a few readings settle it', b.x, b.top - 18, 0.86 * clamp((at - 1) / 0.5, 0, 1), 'center');
		});
		label('measured', SRC[0].x + N.w / 2 + 16, SRC[0].top + 22, 0.74);
	}

	const draw = { forecast: drawForecast, mpc: drawMpc, mol: drawMol, heat: drawHeat, ml: drawMl }[topic];
	const sheets = [cv, under, deep].filter((c): c is HTMLCanvasElement => !!c);
	let held = false;
	// A canvas that has just been sized has lost what the last frame left on its context (the fill
	// and the stroke last used). Some soft shadows take their strength from that, so the first frame
	// on a new canvas would stand out from every one after it. It is drawn twice instead, and so is
	// the same as the rest.
	let fresh = false;

	return {
		size(next, text = 1) {
			ratio = next;
			k = text;
			for (const c of sheets) {
				c.width = Math.round(span * ratio);
				c.height = Math.round(H * ratio);
			}
			held = fresh = true;
		},
		frame(time) {
			if (!held) return;
			for (let pass = fresh ? 2 : 1; pass > 0; pass--) {
				stage(ctx);
				ctx.clearRect(0, 0, W, H);
				draw(time);
			}
			fresh = false;
		},
		warm(ms) {
			const until = performance.now() + ms;
			if (topic === 'mol') {
				// The framework is already half full when the stream is first seen.
				while (G.t < 0 && performance.now() < until) stepMol(1 / 60);
				return G.t >= 0;
			}
			if (topic === 'mpc') {
				const first = T.start + 1;
				while (run.length <= first && performance.now() < until) next();
				return run.length > first;
			}
			return true;
		},
		release() {
			for (const c of sheets) c.width = c.height = 0;
			held = false;
		},
		hush(amount) {
			hushed = clamp(amount, 0, 1);
		},
		within(box) {
			shown = box;
		}
	};
}
