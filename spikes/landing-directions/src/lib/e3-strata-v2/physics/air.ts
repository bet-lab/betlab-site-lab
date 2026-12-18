// Air moving over the buildings: the opening street (wind only, drawn as pale streaks) and the
// street canyon of the indoor and urban environment (wind and warm air rising from the street,
// with the temperature drawn as a wash and the streaks coloured by it). Both run the same flow
// (fluid.ts) on the scene's open air; the buildings are its solid cells.
import { Flow, gridOf } from './fluid.js';
import type { FrameId, MakePainter, Painter, View } from '../scenes.js';

type Kind = 'open' | 'env';

const SETTINGS = {
	open: { wind: 0.62, buoyancy: 0, swirl: 0.22, cooling: 0, iterations: 16 },
	env: { wind: 0.5, buoyancy: 0.016, swirl: 0.3, cooling: 0.006, iterations: 18 }
} as const;

/** cool air → warm air, for the streaks and the wash */
const cool = [56, 128, 124];
const warm = [214, 96, 36];
const mix = (t: number) => cool.map((c, i) => Math.round(c + (warm[i] - c) * t));

type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
/** a drawing surface off the page: an OffscreenCanvas where the browser has one, a canvas that is
 *  never put on the page where it does not */
const surface = (cw: number, ch: number): { canvas: CanvasImageSource; ctx: Ctx | null } => {
	if (typeof OffscreenCanvas !== 'undefined') {
		const c = new OffscreenCanvas(cw, ch);
		const ctx = c.getContext('2d');
		if (ctx) return { canvas: c, ctx };
	}
	const c = document.createElement('canvas');
	c.width = cw;
	c.height = ch;
	return { canvas: c, ctx: c.getContext('2d') };
};
/** the flow and the streaks advance in steps of this many seconds, whatever the display's rate */
const STEP = 1 / 60;

export const makeAir =
	(kind: Kind): MakePainter =>
	({ back, frame }) => {
		const flow = new Flow(gridOf(`${kind}${frame}`), { ...SETTINGS[kind] });
		const { w, h } = flow;
		const sources = kind === 'env' ? heatOf(flow, frame) : [];
		const heat = kind === 'env' ? (T: Float32Array) => {
			for (const [k, q] of sources) T[k] = Math.min(1, T[k] + q);
		} : undefined;

		let view: View | undefined;
		let dpr = 1;
		// the particles, in cell units
		let n = 0;
		let x = new Float32Array(0);
		let y = new Float32Array(0);
		let age = new Float32Array(0);
		let life = new Float32Array(0);
		// the warm-air wash, one pixel per cell
		const washLayer = kind === 'env' ? surface(w, h) : undefined;
		const wash = washLayer?.canvas;
		const washCtx = washLayer?.ctx;
		const washData = washCtx?.createImageData(w, h);
		// the streaks keep their own layer so the wash can be drawn under them each frame
		let trails: CanvasImageSource | undefined;
		let tctx: Ctx | null = null;
		// time not yet stepped through
		let owed = 0;

		const spawn = (p: number, anywhere: boolean) => {
			for (let tries = 0; tries < 24; tries++) {
				const px = anywhere ? Math.random() * w : Math.random() * 2;
				const py = Math.random() * h;
				if (flow.isOpen(px, py)) {
					x[p] = px;
					y[p] = py;
					age[p] = 0;
					life[p] = 70 + Math.random() * 170;
					return;
				}
			}
			x[p] = -1;
		};

		const seed = () => {
			if (!view) return;
			let open = 0;
			for (let k = 0; k < w * h; k++) if (!flow.solid[k]) open++;
			const area = (open / (w * h)) * view.dw * view.dh;
			n = Math.round(Math.min(kind === 'env' ? 2600 : 2200, Math.max(500, area / (kind === 'env' ? 260 : 330))));
			x = new Float32Array(n);
			y = new Float32Array(n);
			age = new Float32Array(n);
			life = new Float32Array(n);
			for (let p = 0; p < n; p++) {
				spawn(p, true);
				age[p] = Math.random() * life[p];
			}
		};

		// let the flow develop before anyone sees it
		for (let s = 0; s < 90; s++) flow.step(1, heat);

		const toScreen = (cx: number, cy: number): [number, number] => {
			const v = view!;
			return [v.ox + (cx / w) * v.dw, v.oy + (cy / h) * v.dh];
		};

		const drawWash = (ctx: Ctx) => {
			if (!washCtx || !washData || !view) return;
			const d = washData.data;
			const T = flow.T;
			for (let k = 0; k < w * h; k++) {
				const t = Math.min(1, T[k] * 1.6);
				const c = mix(Math.min(1, t * 1.25));
				d[k * 4] = c[0];
				d[k * 4 + 1] = c[1];
				d[k * 4 + 2] = c[2];
				d[k * 4 + 3] = flow.solid[k] ? 0 : Math.round(255 * Math.min(0.34, 0.035 + t * 0.4));
			}
			washCtx.putImageData(washData, 0, 0);
			ctx.imageSmoothingEnabled = true;
			ctx.imageSmoothingQuality = 'high';
			// a field, not cells: soften it by about a cell and a half
			ctx.filter = `blur(${((view.dw / w) * 1.4).toFixed(1)}px)`;
			ctx.drawImage(wash!, view.ox, view.oy, view.dw, view.dh);
			ctx.filter = 'none';
		};

		const BINS = 6;
		const paths: Path2D[] = [];
		const move = (draw: boolean, target: Ctx) => {
			for (let b = 0; b < BINS; b++) paths[b] = new Path2D();
			const speed = 0.62;
			for (let p = 0; p < n; p++) {
				if (x[p] < 0) {
					spawn(p, Math.random() < 0.3);
					continue;
				}
				const ux = flow.sample(flow.u, x[p], y[p]);
				const vy = flow.sample(flow.v, x[p], y[p]);
				const nx = x[p] + ux * speed;
				const ny = y[p] + vy * speed;
				age[p]++;
				if (!flow.isOpen(nx, ny) || nx >= w - 0.5 || age[p] > life[p]) {
					spawn(p, Math.random() < 0.3);
					continue;
				}
				if (draw) {
					const t = kind === 'env' ? Math.min(1, flow.sample(flow.T, nx, ny) * 2.2) : 0;
					const b = Math.min(BINS - 1, Math.floor(t * BINS));
					const [ax, ay] = toScreen(x[p], y[p]);
					const [bx, by] = toScreen(nx, ny);
					paths[b].moveTo(ax, ay);
					paths[b].lineTo(bx, by);
				}
				x[p] = nx;
				y[p] = ny;
			}
			if (!draw) return;
			target.lineCap = 'round';
			target.lineWidth = kind === 'env' ? 1.25 : 1.1;
			for (let b = 0; b < BINS; b++) {
				if (kind === 'open') target.strokeStyle = 'rgba(255,255,255,0.9)';
				else {
					const c = mix(b / (BINS - 1));
					target.strokeStyle = `rgba(${c[0]},${c[1]},${c[2]},0.85)`;
				}
				target.stroke(paths[b]);
			}
		};

		const fade = (ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D, a: number) => {
			ctx.save();
			ctx.setTransform(1, 0, 0, 1, 0, 0);
			ctx.globalCompositeOperation = 'destination-out';
			ctx.fillStyle = `rgba(0,0,0,${a})`;
			ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
			ctx.restore();
		};

		const painter: Painter = {
			resize(v) {
				view = v;
				dpr = back.canvas.width / Math.max(1, v.W);
				if (kind === 'env') {
					({ canvas: trails, ctx: tctx } = surface(back.canvas.width, back.canvas.height));
					tctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
				}
				seed();
			},
			frame(_t, dt) {
				if (!view) return;
				// as many steps as the time owes, rounded so that a 60 Hz display steps once a frame
				// through its jitter; at most three a frame, so a slow frame does not pile up work
				// (only time beyond those three is let go)
				owed += dt;
				let steps = Math.round(owed / STEP);
				if (steps > 3) {
					steps = 3;
					owed = 3 * STEP;
				}
				if (!steps) return;
				owed -= steps * STEP;
				const target = kind === 'open' ? back : tctx;
				if (!target) return;
				for (let k = 0; k < steps; k++) {
					flow.step(1, heat);
					fade(target, kind === 'open' ? 0.085 : 0.1);
					move(true, target);
				}
				if (kind === 'open' || !trails) return;
				back.save();
				back.setTransform(1, 0, 0, 1, 0, 0);
				back.clearRect(0, 0, back.canvas.width, back.canvas.height);
				back.restore();
				drawWash(back);
				back.save();
				back.setTransform(1, 0, 0, 1, 0, 0);
				back.drawImage(trails, 0, 0);
				back.restore();
			},
			still() {
				if (!view) return;
				for (let s = 0; s < 60; s++) flow.step(1, heat);
				back.save();
				back.setTransform(1, 0, 0, 1, 0, 0);
				back.clearRect(0, 0, back.canvas.width, back.canvas.height);
				back.restore();
				if (kind === 'env') drawWash(back);
				// streamlines traced through the settled flow
				back.lineCap = 'round';
				back.lineWidth = 1.1;
				const lines = Math.round(n / 7);
				for (let l = 0; l < lines; l++) {
					let cx = Math.random() * w;
					let cy = Math.random() * h;
					if (!flow.isOpen(cx, cy)) continue;
					const t = kind === 'env' ? Math.min(1, flow.sample(flow.T, cx, cy) * 2.2) : 0;
					const c = mix(t);
					back.strokeStyle = kind === 'open' ? 'rgba(255,255,255,0.7)' : `rgba(${c[0]},${c[1]},${c[2]},0.6)`;
					back.beginPath();
					back.moveTo(...toScreen(cx, cy));
					for (let s = 0; s < 18; s++) {
						const ux = flow.sample(flow.u, cx, cy);
						const vy = flow.sample(flow.v, cx, cy);
						cx += ux * 0.9;
						cy += vy * 0.9;
						if (!flow.isOpen(cx, cy)) break;
						back.lineTo(...toScreen(cx, cy));
					}
					back.stroke();
				}
			}
		};
		return painter;
	};

/** Where the canyon scene warms the air: the street seen between the buildings, and the roofs. */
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
