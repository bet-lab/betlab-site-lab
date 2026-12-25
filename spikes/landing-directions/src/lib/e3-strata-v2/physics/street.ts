// The street canyon of the indoor and urban environment: wind over two blocks, and the warm air
// that stays in the street between them. The flow is the one the opening uses (fluid.ts); here it
// also carries a temperature. The warmth is a soft field and the wind is drawn as streamlines of
// one length, spread evenly over the open air and coloured by the air they are in.
import { Flow, gridOf } from './fluid.js';
import type { FrameId, MakePainter, Painter, View } from '../scenes.js';
import { makeStreetWind } from './street-wind.js';

const SETTINGS = { wind: 0.5, buoyancy: 0.016, swirl: 0.12, cooling: 0.006, iterations: 18 };

/** cool air → warm air, for the lines and the field */
const cool = [56, 128, 124];
const warm = [214, 96, 36];
const mix = (t: number) => cool.map((c, i) => Math.round(c + (warm[i] - c) * t));

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const smooth = (a: number, b: number, v: number) => {
	const t = clamp((v - a) / (b - a), 0, 1);
	return t * t * (3 - 2 * t);
};

/** the flow and the lines advance in steps of this many seconds, whatever the display's rate */
const STEP = 1 / 60;
/** the flow develops for this many of them before anyone sees it, a few a frame: all at once they would hold the page up */
const GROWN = 90;
const GROW = 5;
/** and comes up out of the photograph over so long, s */
const DAWN = 0.6;
/** a still is drawn after this many more */
const SETTLED = 60;
/** how far a line travels in one step, against the flow's own */
const PACE = 0.62;
/** a line lives this many steps, the first and last RAMP of them coming and going */
const LIFE = [150, 240];
const RAMP = 36;
/** how much of the warmth shows in front of the buildings, at its most */
const HAZE = 0.15;
/** a line's length and the open air each one has to itself, in CSS px and px² */
const LENGTH = 84;
const ROOM = 900;
/** the points along a line */
const POINTS = 15;
/** the lines are stroked in batches: this many colours by this many strengths */
const HUES = 6;
const DEPTHS = 5;

type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

export const makeStreet: MakePainter = (stage) => {
	if (stage.layer !== 'line' && stage.trial === 'a') return makeStreetWind(stage);
	const { back, front, frame } = stage;
	const flow = new Flow(gridOf(`env${frame}`), { ...SETTINGS });
	const { w, h, solid } = flow;
	const sources = heatOf(flow, frame);
	const heat = (T: Float32Array) => {
		for (const [k, q] of sources) T[k] = Math.min(1, T[k] + q);
	};
	let grown = 0;
	/** at most so many steps of its growing up; whether it has */
	const grow = (most: number) => {
		for (let k = 0; k < most && grown < GROWN; k++, grown++) flow.step(1, heat);
		return grown >= GROWN;
	};

	let view: View | undefined;
	/** how far it has come up, 0–1 */
	let dawn = 0;

	// ---- the warmth: one pixel per cell, softened on the grid and scaled up ----
	const field = document.createElement('canvas');
	field.width = w;
	field.height = h;
	const fctx = field.getContext('2d');
	const pixels = fctx?.createImageData(w, h);
	const open = Float32Array.from(solid, (s) => (s ? 0 : 1));
	const soften = blurOf(w, h);
	const share = soften(open.slice());
	const soft = new Float32Array(w * h);

	const drawField = (ctx: Ctx) => {
		if (!fctx || !pixels || !view) return;
		// the average of the open air around each cell; it runs on behind the buildings, which stand
		// in front of it, so the field ends at their outline and not at the edge of a cell
		soft.set(flow.T);
		soften(soft);
		const d = pixels.data;
		for (let k = 0; k < w * h; k++) {
			const t = share[k] > 1e-3 ? Math.min(1, (soft[k] / share[k]) * 1.6) : 0;
			const c = mix(Math.min(1, t * 1.25));
			d[k * 4] = c[0];
			d[k * 4 + 1] = c[1];
			d[k * 4 + 2] = c[2];
			d[k * 4 + 3] = share[k] > 1e-3 ? Math.round(255 * (0.035 + 0.17 * t)) : 0;
		}
		fctx.putImageData(pixels, 0, 0);
		ctx.imageSmoothingEnabled = true;
		ctx.imageSmoothingQuality = 'high';
		ctx.drawImage(field, view.ox, view.oy, view.dw, view.dh);
	};

	// the same warmth in front of the buildings: thin air over the far end of the street, so that it
	// lies between the walls and not only in the sky behind them. It does not move.
	const drawStreet = () => {
		if (!view) return;
		const [u, v0, rw, rh] = frame === 'L' ? [0.499, 0.83, 0.08, 0.24] : [0.502, 0.835, 0.115, 0.22];
		front.save();
		front.setTransform(1, 0, 0, 1, 0, 0);
		front.clearRect(0, 0, front.canvas.width, front.canvas.height);
		front.restore();
		front.save();
		front.translate(view.ox + u * view.dw, view.oy + v0 * view.dh);
		front.scale(rw * view.dw, rh * view.dh);
		const g = front.createRadialGradient(0, 0, 0, 0, 0, 1);
		for (let i = 0; i <= 8; i++) g.addColorStop(i / 8, `rgba(${warm.join()},${(HAZE * smooth(0, 1, dawn) * (1 - smooth(0, 1, i / 8))).toFixed(3)})`);
		front.fillStyle = g;
		front.fillRect(-1, -1, 2, 2);
		front.restore();
	};

	// ---- the wind: each line has a patch of open air it is born in, so they stay evenly spread ----
	let homes: [number, number][][] = [];
	let n = 0;
	let x = new Float32Array(0);
	let y = new Float32Array(0);
	let age = new Float32Array(0);
	let life = new Float32Array(0);
	/** a line's length in cells */
	let reach = 0;

	/** open air, going on past the left and right edges of the frame */
	const isOpen = (px: number, py: number) => py >= 0 && py < h && !solid[(py | 0) * w + clamp(px | 0, 0, w - 1)];

	// of a few places in its patch a line takes the one with the most room around it (the lines run
	// across, so what is above and below counts for more than what is ahead and behind)
	const bear = (p: number) => {
		const home = homes[p];
		let best = -1;
		for (let c = 0; c < 6; c++) {
			const [i, j] = home[(Math.random() * home.length) | 0];
			const cx = i + Math.random();
			const cy = j + Math.random();
			let room = Infinity;
			for (let q = 0; q < n; q++) {
				if (q === p) continue;
				const dx = Math.max(0, Math.abs(cx - x[q]) - reach / 2);
				room = Math.min(room, dx * dx + 4 * (cy - y[q]) ** 2);
			}
			if (room <= best) continue;
			best = room;
			x[p] = cx;
			y[p] = cy;
		}
		age[p] = 0;
		life[p] = LIFE[0] + Math.random() * (LIFE[1] - LIFE[0]);
	};

	const seed = () => {
		if (!view) return;
		const cell = view.dw / w;
		reach = clamp(LENGTH / cell, 10, 20);
		// the lines drift to the right as long as they live: as many again start outside the left edge
		const before = Math.ceil(SETTINGS.wind * PACE * LIFE[1]);
		const cells: [number, number, number][] = [];
		for (let j = 0; j < h; j++)
			for (let i = -before; i < w; i++) if (isOpen(i, j)) cells.push([i, j, order(i + before, j)]);
		cells.sort((a, b) => a[2] - b[2]);
		const per = clamp(ROOM / (cell * cell), 18, 60);
		n = Math.round(cells.length / per);
		homes = Array.from({ length: n }, (_, p) =>
			cells.slice(Math.floor((p * cells.length) / n), Math.floor(((p + 1) * cells.length) / n)).map(([i, j]) => [i, j])
		);
		x = new Float32Array(n).fill(-1e3);
		y = new Float32Array(n);
		age = new Float32Array(n);
		life = new Float32Array(n);
		for (let p = 0; p < n; p++) {
			bear(p);
			age[p] = Math.random() * life[p];
		}
	};

	const move = () => {
		for (let p = 0; p < n; p++) {
			if (++age[p] >= life[p] || x[p] - reach > w) {
				bear(p);
				continue;
			}
			const nx = x[p] + flow.sample(flow.u, x[p], y[p]) * PACE;
			const ny = Math.max(0, y[p] + flow.sample(flow.v, x[p], y[p]) * PACE);
			// at a wall a line stops and goes
			if (isOpen(nx, ny)) {
				x[p] = nx;
				y[p] = ny;
			} else age[p] = Math.max(age[p], life[p] - RAMP / 2);
		}
	};

	const px = new Float32Array(POINTS);
	const py = new Float32Array(POINTS);
	const drawLines = (ctx: Ctx) => {
		const v = view!;
		const paths = Array.from({ length: HUES * DEPTHS }, () => new Path2D());
		const ds = reach / (POINTS - 1);
		for (let p = 0; p < n; p++) {
			if (x[p] < 0) continue;
			// back along the flow from the line's head, point by point, the same length wherever it is
			let cx = x[p];
			let cy = y[p];
			let m = 0;
			let slowest = 1;
			for (; m < POINTS; m++) {
				px[m] = cx;
				py[m] = cy;
				let ux = flow.sample(flow.u, cx, cy);
				let vy = flow.sample(flow.v, cx, cy);
				let sp = Math.hypot(ux, vy);
				slowest = Math.min(slowest, sp);
				if (sp < 1e-3) break;
				const hx = cx - (ux / sp) * ds * 0.5;
				const hy = cy - (vy / sp) * ds * 0.5;
				ux = flow.sample(flow.u, hx, hy);
				vy = flow.sample(flow.v, hx, hy);
				sp = Math.hypot(ux, vy);
				if (sp < 1e-3) break;
				cx -= (ux / sp) * ds;
				cy -= (vy / sp) * ds;
				if (!isOpen(cx, cy)) {
					m++;
					break;
				}
			}
			if (m < 3) continue;
			// a line cut short by a wall, curled up in an eddy, or in air that hardly moves is left out
			const span = Math.hypot(px[m - 1] - px[0], py[m - 1] - py[0]) / reach;
			const show =
				smooth(0, RAMP, age[p]) *
				smooth(0, RAMP, life[p] - age[p]) *
				smooth(0.45, 0.75, span) *
				smooth(0.02, 0.1, slowest);
			if (show < 0.06) continue;
			for (let q = 1; q < m; q++) {
				// both ends thin out
				const s = (q - 0.5) / (m - 1);
				const a = show * Math.min(1, 1.5 * Math.sin(Math.PI * s));
				const deep = Math.min(DEPTHS, Math.round(a * DEPTHS));
				if (!deep) continue;
				const t = Math.min(1, flow.sample(flow.T, px[q], py[q]) * 2.2);
				const path = paths[Math.min(HUES - 1, Math.floor(t * HUES)) * DEPTHS + deep - 1];
				path.moveTo(v.ox + (px[q - 1] / w) * v.dw, v.oy + (py[q - 1] / h) * v.dh);
				path.lineTo(v.ox + (px[q] / w) * v.dw, v.oy + (py[q] / h) * v.dh);
			}
		}
		ctx.lineCap = 'butt';
		ctx.lineWidth = 1.25;
		for (let c = 0; c < HUES; c++) {
			const [r, g, b] = mix(c / (HUES - 1));
			for (let a = 0; a < DEPTHS; a++) {
				ctx.strokeStyle = `rgba(${r},${g},${b},${((0.8 * (a + 1)) / DEPTHS).toFixed(2)})`;
				ctx.stroke(paths[c * DEPTHS + a]);
			}
		}
	};

	const draw = () => {
		back.save();
		back.setTransform(1, 0, 0, 1, 0, 0);
		back.clearRect(0, 0, back.canvas.width, back.canvas.height);
		back.restore();
		back.save();
		back.globalAlpha = smooth(0, 1, dawn);
		drawField(back);
		drawLines(back);
		back.restore();
	};

	// time not yet stepped through
	let owed = 0;
	/** steps run so far: a still lets the flow settle once, and is only drawn again in a window of another size */
	let run = 0;
	const painter: Painter = {
		resize(v) {
			// in the same box again, the lines go on from where they are
			const same = view && (['W', 'H', 'dw', 'dh', 'ox', 'oy'] as const).every((k) => view![k] === v[k]);
			view = v;
			if (!same) seed();
			drawStreet();
		},
		frame(_t, dt) {
			if (!view || !grow(GROW)) return;
			// as many steps as the time owes, rounded so that a 60 Hz display steps once a frame
			// through its jitter; at most three a frame, so a slow frame does not pile up work
			// (only time beyond those three is let go)
			owed += dt;
			let steps = Math.round(owed / STEP);
			if (steps > 3) {
				steps = 3;
				owed = 3 * STEP;
			}
			// (by the clock, also on a screen that shows more frames than there are steps)
			if (dawn < 1) {
				dawn = Math.min(1, dawn + dt / DAWN);
				drawStreet();
			}
			if (!steps) return;
			owed -= steps * STEP;
			for (let k = 0; k < steps; k++) {
				flow.step(1, heat);
				move();
			}
			run += steps;
			draw();
		},
		still() {
			if (!view) return;
			grow(GROWN);
			for (; run < SETTLED; run++) flow.step(1, heat);
			dawn = 1;
			drawStreet();
			draw();
		},
		// nothing in it is said in words: the wind blows on
		speak() {}
	};
	return painter;
};

/** Cells in an order that keeps neighbours together (the bits of x and y interleaved), so that a
 *  run of them is a compact patch. */
const order = (x: number, y: number) => {
	let out = 0;
	for (let b = 0; b < 9; b++) out |= (((x >> b) & 1) << (2 * b)) | (((y >> b) & 1) << (2 * b + 1));
	return out;
};

/** A soft blur on the grid, in place: three passes of a running mean, which come close to a bell. */
const blurOf = (w: number, h: number, r = 2) => {
	const tmp = new Float32Array(w * h);
	const pass = (src: Float32Array, dst: Float32Array, lines: number, len: number, stride: number, step: number) => {
		for (let l = 0; l < lines; l++) {
			const o = l * stride;
			let sum = 0;
			for (let i = -r; i <= r; i++) sum += src[o + clamp(i, 0, len - 1) * step];
			for (let i = 0; i < len; i++) {
				dst[o + i * step] = sum / (2 * r + 1);
				sum += src[o + Math.min(len - 1, i + r + 1) * step] - src[o + Math.max(0, i - r) * step];
			}
		}
	};
	return (f: Float32Array) => {
		for (let k = 0; k < 3; k++) {
			pass(f, tmp, h, w, w, 1);
			pass(tmp, f, w, h, 1, w);
		}
		return f;
	};
};

/** Where the scene warms the air: the street seen between the buildings, and the roofs. */
const heatOf = (flow: Flow, frame: FrameId): [number, number][] => {
	const { w, h, solid } = flow;
	const out: [number, number][] = [];
	// the first solid row from the top in each column is the roofline (or the far street)
	const roofRow = (i: number) => {
		for (let j = 0; j < h; j++) if (solid[j * w + i]) return j;
		return h;
	};
	const gap = frame === 'L' ? [0.452, 0.528] : [0.44, 0.54];
	const roofs = frame === 'L' ? [0.55, 0.97] : [0.56, 0.98];
	for (let i = 0; i < w; i++) {
		const u = (i + 0.5) / w;
		const r = roofRow(i);
		if (r <= 0 || r >= h) continue;
		if (u > gap[0] && u < gap[1]) {
			for (let d = 1; d <= 2; d++) if (r - d >= 0) out.push([(r - d) * w + i, 0.09]);
		} else if (u > roofs[0] && u < roofs[1]) {
			out.push([(r - 1) * w + i, 0.012]);
		}
	}
	return out;
};
