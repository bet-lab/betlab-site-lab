// Wind over the buildings of the opening street, drawn as pale streaks that fade behind
// themselves. The flow (fluid.ts) runs on the scene's open air; the buildings are its solid cells.
import { Flow, gridOf } from './fluid.js';
import type { MakePainter, Painter, View } from '../scenes.js';

const SETTINGS = { wind: 0.62, buoyancy: 0, swirl: 0.22, cooling: 0, iterations: 16 };

/** the flow and the streaks advance in steps of this many seconds, whatever the display's rate */
const STEP = 1 / 60;
/** how far a streak travels in one step, against the flow's own */
const PACE = 0.62;

export const makeAir: MakePainter = ({ back, frame }) => {
	const flow = new Flow(gridOf(`open${frame}`), { ...SETTINGS });
	const { w, h } = flow;

	let view: View | undefined;
	// the particles, in cell units
	let n = 0;
	let x = new Float32Array(0);
	let y = new Float32Array(0);
	let age = new Float32Array(0);
	let life = new Float32Array(0);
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
		n = Math.round(Math.min(2200, Math.max(500, area / 330)));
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
	for (let s = 0; s < 90; s++) flow.step();

	const toScreen = (cx: number, cy: number): [number, number] => {
		const v = view!;
		return [v.ox + (cx / w) * v.dw, v.oy + (cy / h) * v.dh];
	};

	const move = () => {
		const path = new Path2D();
		for (let p = 0; p < n; p++) {
			if (x[p] < 0) {
				spawn(p, Math.random() < 0.3);
				continue;
			}
			const nx = x[p] + flow.sample(flow.u, x[p], y[p]) * PACE;
			const ny = y[p] + flow.sample(flow.v, x[p], y[p]) * PACE;
			age[p]++;
			if (!flow.isOpen(nx, ny) || nx >= w - 0.5 || age[p] > life[p]) {
				spawn(p, Math.random() < 0.3);
				continue;
			}
			path.moveTo(...toScreen(x[p], y[p]));
			path.lineTo(...toScreen(nx, ny));
			x[p] = nx;
			y[p] = ny;
		}
		back.lineCap = 'round';
		back.lineWidth = 1.1;
		back.strokeStyle = 'rgba(255,255,255,0.9)';
		back.stroke(path);
	};

	const fade = (a: number) => {
		back.save();
		back.setTransform(1, 0, 0, 1, 0, 0);
		back.globalCompositeOperation = 'destination-out';
		back.fillStyle = `rgba(0,0,0,${a})`;
		back.fillRect(0, 0, back.canvas.width, back.canvas.height);
		back.restore();
	};

	const painter: Painter = {
		resize(v) {
			view = v;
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
			for (let k = 0; k < steps; k++) {
				flow.step();
				fade(0.085);
				move();
			}
		},
		still() {
			if (!view) return;
			for (let s = 0; s < 60; s++) flow.step();
			back.save();
			back.setTransform(1, 0, 0, 1, 0, 0);
			back.clearRect(0, 0, back.canvas.width, back.canvas.height);
			back.restore();
			// streamlines traced through the settled flow
			back.lineCap = 'round';
			back.lineWidth = 1.1;
			back.strokeStyle = 'rgba(255,255,255,0.7)';
			const lines = Math.round(n / 7);
			for (let l = 0; l < lines; l++) {
				let cx = Math.random() * w;
				let cy = Math.random() * h;
				if (!flow.isOpen(cx, cy)) continue;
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
