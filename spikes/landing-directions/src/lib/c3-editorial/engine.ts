// Draws the bundle: every line is interpolated between two formations with a per-line delay and
// a small lag along the line, so a rearrangement travels through the bundle instead of jumping.
import { COPPER, INK, M, N, PAPER, ss, type Formation } from './formations.js';
import { mulberry32 as mulberry } from './load.js';

export type FrameState = {
	/** formation index we are leaving (or holding) */
	k: number;
	/** morph progress toward k + 1, 0..1 */
	t: number;
	/** hold progress of formation k and k + 1 */
	pA: number;
	pB: number;
	/** ms, for idle motion */
	time: number;
	/** ms since the field appeared; Infinity draws everything */
	since: number;
	compact: boolean;
	/** run idle motion (wobble, pulses) */
	live: boolean;
};

const SPREAD = 0.3; // per-line delay range within a morph
const LAG = 0.22; // delay from the first to the last point of a line
const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

export class Engine {
	forms: Formation[] = [];
	readonly cur = new Float32Array(N * M * 2);
	private delay = new Float32Array(N);
	constructor(private ctx: CanvasRenderingContext2D) {
		const rand = mulberry(11);
		for (let i = 0; i < N; i++) this.delay[i] = SPREAD * (0.75 * (i / (N - 1)) + 0.25 * rand());
	}

	draw(st: FrameState, W: number, H: number, dpr: number) {
		const ctx = this.ctx;
		ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
		ctx.clearRect(0, 0, W, H);
		if (!this.forms.length) return;
		const last = this.forms.length - 1;
		const A = this.forms[Math.min(st.k, last)];
		const B = this.forms[Math.min(st.k + 1, last)];
		const t = st.t;
		const cur = this.cur;
		ctx.lineJoin = 'round';
		ctx.lineCap = 'butt';
		const wobA = st.live ? A.wobble : 0;
		const wobB = st.live ? B.wobble : 0;
		const sec = st.time / 1000;

		for (let i = 0; i < N; i++) {
			const ti = t <= 0 ? 0 : t >= 1 ? 1 : Math.min(1, Math.max(0, (t - this.delay[i]) / (1 - SPREAD)));
			const wA = A.alt && A.altW ? A.altW(i, st.pA) : 0;
			const wB = B.alt && B.altW && ti > 0 ? B.altW(i, st.pB) : 0;
			const o = i * M * 2;
			const wob = wobA * (1 - ti) + wobB * ti;
			for (let j = 0; j < M; j++) {
				const q = o + 2 * j;
				let ax = A.pos[q];
				let ay = A.pos[q + 1];
				if (wA > 0 && A.alt) {
					ax += (A.alt[q] - ax) * wA;
					ay += (A.alt[q + 1] - ay) * wA;
				}
				let x = ax;
				let y = ay;
				if (ti > 0) {
					let bx = B.pos[q];
					let by = B.pos[q + 1];
					if (wB > 0 && B.alt) {
						bx += (B.alt[q] - bx) * wB;
						by += (B.alt[q + 1] - by) * wB;
					}
					const tt = ti * (1 + LAG) - (LAG * j) / (M - 1);
					const e = tt <= 0 ? 0 : tt >= 1 ? 1 : ease(tt);
					x += (bx - ax) * e;
					y += (by - ay) * e;
				}
				if (wob > 0) y += wob * Math.sin(sec * 0.7 + i * 0.37 + j * 0.08) * Math.sin(sec * 0.31 + i * 0.11);
				cur[q] = x;
				cur[q + 1] = y;
			}

			// reveal at first paint: lines draw in from left, back rows first
			let count = M;
			if (st.since < 2600) {
				const r = (st.since - 120 - (1300 * i) / N) / 720;
				count = Math.floor(M * ss(0, 1, r));
				if (count < 2) continue;
			}

			const alpha = A.alpha[i] + (B.alpha[i] - A.alpha[i]) * ti;
			const width = A.width[i] + (B.width[i] - A.width[i]) * ti;
			const fill = A.fill[i] * (1 - ss(0, 0.45, ti)) + B.fill[i] * ss(0.55, 1, ti);
			const split = Math.min(count, ti < 0.5 ? A.split[i] : B.split[i]);
			const head = A.head[i] + (B.head[i] - A.head[i]) * ti;
			const tail = A.tail[i] + (B.tail[i] - A.tail[i]) * ti;

			if (fill > 0.01) {
				const floor = Math.min(H + 4, A.fill[i] > 0 ? A.floor[i] : B.floor[i]);
				ctx.beginPath();
				ctx.moveTo(cur[o], cur[o + 1]);
				for (let j = 1; j < count; j++) ctx.lineTo(cur[o + 2 * j], cur[o + 2 * j + 1]);
				ctx.lineTo(cur[o + 2 * (count - 1)], floor);
				ctx.lineTo(cur[o], floor);
				ctx.closePath();
				ctx.fillStyle = `rgba(${PAPER[0]},${PAPER[1]},${PAPER[2]},${fill})`;
				ctx.fill();
			}
			ctx.lineWidth = width;
			if (split > 1) {
				ctx.beginPath();
				ctx.moveTo(cur[o], cur[o + 1]);
				for (let j = 1; j < split; j++) ctx.lineTo(cur[o + 2 * j], cur[o + 2 * j + 1]);
				ctx.strokeStyle = color(head, alpha);
				ctx.stroke();
			}
			if (split < count) {
				const s0 = Math.max(0, split - 1);
				ctx.beginPath();
				ctx.moveTo(cur[o + 2 * s0], cur[o + 2 * s0 + 1]);
				for (let j = s0 + 1; j < count; j++) ctx.lineTo(cur[o + 2 * j], cur[o + 2 * j + 1]);
				ctx.strokeStyle = color(tail, alpha);
				ctx.stroke();
			}
		}

		const oA = 1 - ss(0, 0.3, t);
		const oB = ss(0.7, 1, t);
		if (st.live) {
			if (oA > 0.01) this.pulses(A, oA, st.time);
			if (oB > 0.01) this.pulses(B, oB, st.time);
		}
		const reveal = st.since === Infinity ? 1 : ss(1600, 2400, st.since);
		if (oA > 0.01 && A.decor) A.decor(ctx, { opacity: oA * reveal, p: st.pA, time: st.time, compact: st.compact });
		if (oB > 0.01 && B.decor) B.decor(ctx, { opacity: oB * reveal, p: st.pB, time: st.time, compact: st.compact });
	}

	private pulses(f: Formation, o: number, time: number) {
		const p = f.pulses;
		if (!p) return;
		const ctx = this.ctx;
		p.lines.forEach((i, k) => {
			const phase = ((time / p.period + k * 0.618) % 1 + 1) % 1;
			// ease in and out at the ends so a pulse never pops
			const vis = o * ss(0, 0.08, phase) * ss(1, 0.92, phase);
			if (vis < 0.02) return;
			const j = Math.round(p.from + (p.to - p.from) * phase);
			const q = i * M * 2 + 2 * j;
			const x = this.cur[q];
			const y = this.cur[q + 1];
			const c = p.tint ? COPPER : INK;
			ctx.fillStyle = `rgba(${c[0]},${c[1]},${c[2]},${vis})`;
			ctx.fillRect(x - p.size / 2, y - p.size / 2, p.size, p.size);
		});
	}
}

function color(tint: number, a: number) {
	const r = Math.round(INK[0] + (COPPER[0] - INK[0]) * tint);
	const g = Math.round(INK[1] + (COPPER[1] - INK[1]) * tint);
	const b = Math.round(INK[2] + (COPPER[2] - INK[2]) * tint);
	return `rgba(${r},${g},${b},${a})`;
}
