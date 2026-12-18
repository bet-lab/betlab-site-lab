// Exergy analysis: the terraces of a stepped building as a ladder of temperatures. Energy runs
// down the terraces' edges as a steady stream — as much leaves each step as arrived — while its
// quality falls at every step: electricity at the top, then heat at 90, 45 and 22 °C, and at the
// ground the surroundings (10 °C), where the same energy is worth nothing. One red that fades to
// grey carries the quality; the readout gives each step's exergy as a share of its energy.
import type { Lang } from '#lib/site/topics.js';
import type { MakePainter, Pt, View } from '../scenes.js';
import { px } from '../scenes.js';

/** the surroundings, K */
const T0 = 283.15;
const STEPS: { name: Record<Lang, string> | null; c: number | null }[] = [
	{ name: { en: 'Electricity', ko: '전기' }, c: null },
	{ name: null, c: 90 },
	{ name: null, c: 45 },
	{ name: null, c: 22 },
	{ name: { en: 'Surroundings', ko: '주변' }, c: 10 }
];
/** the share of each step's energy that is exergy (Carnot factor for heat, 1 for electricity) */
const FACTOR = STEPS.map((s) => (s.c === null ? 1 : Math.max(0, 1 - T0 / (s.c + 273.15))));

/** the path down each step: the tread, then the fall to the next one */
const PATHS: Record<'L' | 'V', { steps: Pt[][]; marks: Pt[]; panel: Pt }> = {
	L: {
		steps: [
			[
				[0.132, 0.173],
				[0.578, 0.355],
				[0.578, 0.402]
			],
			[
				[0.586, 0.418],
				[0.69, 0.455],
				[0.69, 0.5]
			],
			[
				[0.7, 0.526],
				[0.815, 0.56],
				[0.815, 0.61]
			],
			[
				[0.826, 0.658],
				[0.95, 0.68],
				[0.95, 0.73]
			],
			[
				[0.958, 0.842],
				[1.03, 0.858]
			]
		],
		marks: [
			[0.596, 0.338],
			[0.706, 0.44],
			[0.83, 0.545],
			[0.84, 0.638]
		],
		panel: [0.66, 0.085]
	},
	V: {
		steps: [
			[
				[0.13, 0.32],
				[0.57, 0.448],
				[0.57, 0.49]
			],
			[
				[0.58, 0.503],
				[0.685, 0.535],
				[0.685, 0.57]
			],
			[
				[0.695, 0.576],
				[0.81, 0.6],
				[0.81, 0.645]
			],
			[
				[0.82, 0.671],
				[0.95, 0.69],
				[0.95, 0.73]
			],
			[
				[0.958, 0.82],
				[1.03, 0.838]
			]
		],
		marks: [],
		panel: [0.08, 0.075]
	}
};

const HUE = 12;
/** one red whose strength follows the quality, down to grey */
const tone = (f: number, a = 1) => {
	const q = Math.sqrt(f);
	return `hsla(${HUE}, ${Math.round(80 * q)}%, ${Math.round(50 - 4 * (1 - q))}%, ${a})`;
};

export const makeExergy: MakePainter = (setup) => {
	if (setup.layer !== 'line') return makeLadder(setup);
	const { front, frame, lang } = setup;
	const P = PATHS[frame];
	let view: View | undefined;
	// the path in screen space, as points with the step each belongs to
	let pts: { x: number; y: number; step: number; s: number }[] = [];
	let length = 0;
	let flow: { s: number; off: number }[] = [];
	const mono = '500 11px "JetBrains Mono Variable", ui-monospace, monospace';
	const sans = '500 12.5px "Bricolage Grotesque Variable", "Pretendard Variable", system-ui, sans-serif';

	const build = (v: View) => {
		pts = [];
		let s = 0;
		let prev: [number, number] | null = null;
		P.steps.forEach((step, k) =>
			step.forEach((p) => {
				const [x, y] = px(v, p);
				if (prev) s += Math.hypot(x - prev[0], y - prev[1]);
				pts.push({ x, y, step: k, s });
				prev = [x, y];
			})
		);
		length = s;
		const n = Math.round(length / 7);
		flow = Array.from({ length: n }, (_, i) => ({ s: (i / n) * length, off: (Math.random() - 0.5) * 3 }));
	};

	/** where along the path, and how good the energy is there (it falls during each fall) */
	const at = (s: number) => {
		let i = 1;
		while (i < pts.length - 1 && pts[i].s < s) i++;
		const a = pts[i - 1];
		const b = pts[i];
		const f = b.s > a.s ? (s - a.s) / (b.s - a.s) : 0;
		const x = a.x + (b.x - a.x) * f;
		const y = a.y + (b.y - a.y) * f;
		const q = a.step === b.step ? FACTOR[a.step] : FACTOR[a.step] + (FACTOR[b.step] - FACTOR[a.step]) * f;
		const steep = Math.abs(b.y - a.y) > Math.abs(b.x - a.x);
		return { x, y, q, nx: -(b.y - a.y), ny: b.x - a.x, steep };
	};

	const draw = () => {
		const ctx = front;
		ctx.save();
		ctx.setTransform(1, 0, 0, 1, 0, 0);
		ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
		ctx.restore();
		if (!view) return;
		const v = view;
		// the stream
		ctx.lineCap = 'round';
		ctx.lineWidth = 2.2;
		for (const p of flow) {
			const h = at(p.s);
			const t = at(Math.max(0, p.s - 9));
			const n = Math.hypot(h.nx, h.ny) || 1;
			ctx.strokeStyle = tone(h.q, 0.92);
			ctx.beginPath();
			ctx.moveTo(t.x + (h.nx / n) * p.off, t.y + (h.ny / n) * p.off - 2);
			ctx.lineTo(h.x + (h.nx / n) * p.off, h.y + (h.ny / n) * p.off - 2);
			ctx.stroke();
		}
		// each step's temperature, next to the step (the wide frame has room)
		ctx.font = mono;
		ctx.textBaseline = 'alphabetic';
		P.marks.forEach((m, k) => {
			const [mx, y] = px(v, m);
			const label = STEPS[k].c === null ? (STEPS[k].name as Record<Lang, string>)[lang] : `${STEPS[k].c} °C`;
			const w = ctx.measureText(label).width;
			// a label the frame would cut is left out rather than cut
			if (y < 14 || y > v.H - 6 || mx > v.W - 10) return;
			const x = Math.min(mx, v.W - w - 12);
			ctx.fillStyle = tone(FACTOR[k], 1);
			ctx.fillText(label, x, y);
		});
		// the readout: per step, its energy as a bar and the exergy share of it in red
		const [px0, py0] = px(v, P.panel);
		const bar = 64;
		ctx.font = mono;
		const names = STEPS.map((step) => (step.name ? step.name[lang] + (step.c !== null ? ` ${step.c} °C` : '') : `${step.c} °C`));
		const wide = bar + 52 + Math.max(...names.map((n) => ctx.measureText(n).width));
		const x0 = Math.max(16, Math.min(px0, v.W - wide - 20));
		ctx.font = sans;
		ctx.fillStyle = 'rgba(23,24,27,0.78)';
		ctx.fillText(lang === 'ko' ? '에너지 중 엑서지의 몫' : 'Exergy as a share of energy', x0, py0);
		STEPS.forEach((step, k) => {
			const y = py0 + 22 + k * 19;
			ctx.fillStyle = 'rgba(23,24,27,0.16)';
			ctx.fillRect(x0, y - 6, bar, 4);
			ctx.fillStyle = tone(FACTOR[k]);
			ctx.fillRect(x0, y - 6, Math.max(FACTOR[k] > 0 ? 1.5 : 0, bar * FACTOR[k]), 4);
			ctx.font = mono;
			ctx.fillStyle = 'rgba(23,24,27,0.82)';
			ctx.fillText(FACTOR[k].toFixed(2), x0 + bar + 10, y);
			ctx.fillStyle = 'rgba(23,24,27,0.6)';
			ctx.fillText(names[k], x0 + bar + 52, y);
		});
	};

	return {
		resize(v) {
			view = v;
			build(v);
		},
		frame(_t, dt) {
			if (!view) return;
			for (const p of flow) {
				const h = at(p.s);
				p.s += dt * view.dw * (h.steep ? 0.11 : 0.05);
				if (p.s > length) p.s -= length;
			}
			draw();
		},
		still() {
			draw();
		}
	};
};

/**
 * The same ladder drawn as a band (`field`) or as grains (`grain`): a Grassmann diagram laid on the
 * terraces. The band keeps one width all the way down — the energy is conserved — while its red
 * core, the exergy, narrows at every fall to the step's Carnot factor (1 → 0.22 → 0.11 → 0.04 → 0);
 * the rest of the band is grey. As grains, each grain carries its place across the band: a grain in
 * the core is red, and turns grey at the fall where the core narrows past it. No readout: the
 * narrowing is the reading.
 */
/**
 * Where the bands' steps are named. The tall frame of the first version names them in its readout
 * panel instead, which these versions leave out, so they name its steps here: above each step's turn.
 */
const LABELS: Record<'L' | 'V', Pt[]> = {
	L: PATHS.L.marks,
	V: [
		[0.585, 0.43],
		[0.7, 0.517],
		[0.825, 0.582],
		[0.84, 0.655]
	]
};

/** the thinnest core a step with exergy left is drawn with, px */
const CORE = 1.5;
const RED = (a: number) => `hsla(8, 84%, 49%, ${a})`;
const GREY = (a: number) => `hsla(212, 9%, 46%, ${a})`;

const makeLadder: MakePainter = ({ front, frame, lang, layer }) => {
	const P = PATHS[frame];
	let view: View | undefined;
	let pts: { x: number; y: number; step: number; s: number }[] = [];
	let length = 0;
	/** the band's width (the energy), px */
	let band = 12;
	/** samples along the path, every 2px: place, the core's share and the direction */
	let samples: { x: number; y: number; q: number; tx: number; ty: number; steep: boolean }[] = [];
	let streaks: { s: number; u: number }[] = [];
	let grains: { s: number; u: number; r: number }[] = [];
	/** per sample, the band's middle (x, y) */
	let mid = new Float32Array(0);
	/** per grain: x, y and its radius, negative for a red grain */
	let spot = new Float32Array(0);
	const mono = '500 12px "JetBrains Mono Variable", ui-monospace, monospace';

	const build = (v: View) => {
		pts = [];
		let s = 0;
		let prev: [number, number] | null = null;
		P.steps.forEach((step, k) =>
			step.forEach((p) => {
				const [x, y] = px(v, p);
				if (prev) s += Math.hypot(x - prev[0], y - prev[1]);
				pts.push({ x, y, step: k, s });
				prev = [x, y];
			})
		);
		length = s;
		band = Math.max(9, Math.min(22, v.dw * 0.015)) * (layer === 'grain' ? 1.5 : 1);
		samples = [];
		for (let d = 0; d <= length; d += 2) samples.push(at(d));
		// the band's middle line is fixed for a box: placed once, read every frame
		mid = new Float32Array(samples.length * 2);
		samples.forEach((h, i) => {
			mid[i * 2] = h.x;
			mid[i * 2 + 1] = h.y + sink();
		});
		streaks = Array.from({ length: Math.round(length / 26) }, (_, i) => ({ s: (i / Math.round(length / 26)) * length, u: Math.random() - 0.5 }));
		const n = Math.round((length * band) / 6);
		grains = Array.from({ length: n }, () => ({ s: Math.random() * length, u: Math.random() - 0.5, r: 1.1 + Math.random() * 0.9 }));
		spot = new Float32Array(n * 3);
	};

	const at = (s: number) => {
		let i = 1;
		while (i < pts.length - 1 && pts[i].s < s) i++;
		const a = pts[i - 1];
		const b = pts[i];
		const f = b.s > a.s ? Math.min(1, Math.max(0, (s - a.s) / (b.s - a.s))) : 0;
		const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
		const q = a.step === b.step ? FACTOR[a.step] : FACTOR[a.step] + (FACTOR[b.step] - FACTOR[a.step]) * f;
		return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, q, tx: (b.x - a.x) / len, ty: (b.y - a.y) / len, steep: Math.abs(b.y - a.y) > Math.abs(b.x - a.x) };
	};
	/**
	 * The path at s, read from the samples (every 2px) into one reused place: the grains and streaks
	 * read it every frame, and a walk along the corners for each would be thousands of square roots.
	 */
	const here = { x: 0, y: 0, q: 0, tx: 1, ty: 0, steep: false };
	const look = (s: number) => {
		const f = Math.max(0, Math.min(samples.length - 1, s / 2));
		const i = Math.min(samples.length - 2, Math.floor(f));
		const a = samples[i];
		const b = samples[i + 1] ?? a;
		const k = f - i;
		here.x = a.x + (b.x - a.x) * k;
		here.y = a.y + (b.y - a.y) * k;
		here.q = a.q + (b.q - a.q) * k;
		here.tx = a.tx;
		here.ty = a.ty;
		here.steep = a.steep;
		return here;
	};
	/** the band lies on the parapet: its middle a little under the edge the path follows */
	const sink = () => band * 0.5 + 1;
	/** a place across the band (u from −½ to ½), written into one reused point */
	const spotAt = { x: 0, y: 0 };
	const place = (h: { x: number; y: number; tx: number; ty: number }, u: number) => {
		spotAt.x = h.x - h.ty * u * band;
		spotAt.y = h.y + h.tx * u * band + sink();
		return spotAt;
	};

	const clear = () => {
		front.save();
		front.setTransform(1, 0, 0, 1, 0, 0);
		front.clearRect(0, 0, front.canvas.width, front.canvas.height);
		front.restore();
	};

	const labels = (v: View) => {
		const ctx = front;
		ctx.font = mono;
		ctx.textBaseline = 'alphabetic';
		LABELS[frame].forEach((m, k) => {
			const [mx, y] = px(v, m);
			const label = STEPS[k].c === null ? (STEPS[k].name as Record<Lang, string>)[lang] : `${STEPS[k].c} °C`;
			const w = ctx.measureText(label).width;
			if (y < 14 || y > v.H - 6 || mx > v.W - 10) return;
			ctx.fillStyle = 'rgba(23,24,27,0.78)';
			ctx.fillText(label, Math.min(mx + 4, v.W - w - 12), y - 6);
		});
	};

	const drawField = () => {
		clear();
		if (!view) return;
		const ctx = front;
		ctx.lineCap = 'butt';
		ctx.lineJoin = 'round';
		// the energy: one width all the way down
		ctx.strokeStyle = GREY(0.62);
		ctx.lineWidth = band;
		ctx.beginPath();
		for (let i = 0; i < samples.length; i++) {
			if (i) ctx.lineTo(mid[i * 2], mid[i * 2 + 1]);
			else ctx.moveTo(mid[0], mid[1]);
		}
		ctx.stroke();
		// the exergy: the core, as wide as the step's share of the energy
		ctx.lineCap = 'round';
		ctx.strokeStyle = RED(0.96);
		for (let i = 1; i < samples.length; i++) {
			const b = samples[i];
			// a step with exergy left keeps a core that can be seen (22 °C: 0.04 of a 14px band is
			// 0.56px): the width runs from 1.5px at the least to the band at a share of 1, so the steps
			// keep their order (a 13.8px band: 90 °C 4.2, 45 °C 2.8, 22 °C 2.0px); only the surroundings,
			// with none, have no core
			if (b.q <= 0) continue;
			ctx.lineWidth = CORE + (band - CORE) * b.q;
			ctx.beginPath();
			ctx.moveTo(mid[i * 2 - 2], mid[i * 2 - 1]);
			ctx.lineTo(mid[i * 2], mid[i * 2 + 1]);
			ctx.stroke();
		}
		// what runs inside the band
		ctx.lineCap = 'round';
		ctx.lineWidth = Math.max(1.6, band * 0.16);
		for (const p of streaks) {
			const head = place(look(p.s), p.u * 0.8);
			const x1 = head.x;
			const y1 = head.y;
			const tail = place(look(Math.max(0, p.s - band * 1.4)), p.u * 0.8);
			const x0 = tail.x;
			const y0 = tail.y;
			ctx.strokeStyle = 'rgba(255,255,255,0.42)';
			ctx.beginPath();
			ctx.moveTo(x0, y0);
			ctx.lineTo(x1, y1);
			ctx.stroke();
		}
		labels(view);
	};

	const drawGrain = () => {
		clear();
		if (!view) return;
		const ctx = front;
		// each grain's place and colour once, then grey first and red over it
		const sink0 = sink();
		for (let i = 0; i < grains.length; i++) {
			const g = grains[i];
			const h = look(g.s);
			spot[i * 3] = h.x - h.ty * g.u * band;
			spot[i * 3 + 1] = h.y + h.tx * g.u * band + sink0;
			spot[i * 3 + 2] = Math.abs(g.u) < h.q / 2 ? -g.r * 1.15 : g.r;
		}
		for (const red of [false, true]) {
			ctx.fillStyle = red ? RED(0.95) : GREY(0.8);
			ctx.beginPath();
			for (let i = 0; i < grains.length; i++) {
				const r = spot[i * 3 + 2];
				if (r < 0 !== red) continue;
				const x = spot[i * 3];
				const y = spot[i * 3 + 1];
				const rr = Math.abs(r);
				ctx.moveTo(x + rr, y);
				ctx.arc(x, y, rr, 0, Math.PI * 2);
			}
			ctx.fill();
		}
		labels(view);
	};

	const draw = layer === 'grain' ? drawGrain : drawField;

	return {
		resize(v) {
			view = v;
			build(v);
		},
		frame(_t, dt) {
			if (!view) return;
			const v = view;
			const move = (p: { s: number }) => {
				p.s += dt * v.dw * (look(p.s).steep ? 0.1 : 0.045);
				if (p.s > length) p.s -= length;
			};
			if (layer === 'grain') grains.forEach(move);
			else streaks.forEach(move);
			draw();
		},
		still() {
			draw();
		}
	};
};
