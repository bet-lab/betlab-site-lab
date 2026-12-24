// Exergy analysis: the terraces of a stepped building as a ladder of temperatures, drawn as a band (a
// Grassmann diagram laid on the terraces). Energy runs down the terraces' edges — as much leaves each
// step as arrived, so the band keeps one width all the way down — while its quality falls at every
// step: electricity at the top, then heat at 90, 45 and 22 °C, and at the ground the surroundings
// (10 °C), where the same energy is worth nothing. The band's red core, the exergy, narrows at every
// fall to the step's Carnot factor (1 → 0.22 → 0.11 → 0.04 → 0); the rest of the band is grey. No
// readout: the narrowing is the reading.
// `?ex=a` tells the same ladder with the building itself, at nightfall (exergy-dusk.ts); `?ex=room` and `?ex=eve` are a kitchen by
// what its energy is good for, by day and in the evening (exergy-room.ts); `?ex=18a`, `18b` and `18c` are films of their own
// (exergy-film.ts).
import type { MakePainter, Pt, View } from '../scenes.js';
import { px } from '../scenes.js';
import { makeExergyDusk } from './exergy-dusk.js';
import { FILMS, makeExergyFilm } from './exergy-film.js';
import { makeExergyRoom } from './exergy-room.js';
import { FACTOR, STEPS } from './exergy-steps.js';

/** the path down each step: along the tread to its corner, then the fall to the next one */
const PATHS: Record<'L' | 'V', Pt[][]> = {
	L: [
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
	V: [
		[
			[0.13, 0.32],
			[0.57, 0.448],
			[0.57, 0.49]
		],
		[
			[0.58, 0.4975],
			[0.685, 0.524],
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
	]
};

/** the thinnest core a step with exergy left is drawn with, px */
const CORE = 1.5;
const RED = 'hsla(8, 84%, 49%, 0.96)';
const GREY = 'hsla(212, 9%, 46%, 0.62)';
const INK = 'rgba(23,24,27,0.78)';
/** the names of the steps, in the size of the page's small words and the face of its figures */
const FONT = '500 15px "JetBrains Mono Variable", "Pretendard Variable", ui-monospace, monospace';
/** px between a step's name and what it stands clear of: the coping over the edge, the fall before it */
const CLEAR = 6;
/** the same where the frame's top leaves a name little room */
const TIGHT = 2;
/** the baseline of a name that has the frame's top close over it */
const HIGHEST = 14;
/** the pale coping that lies over the edge (the top one is under the band), as a share of the photograph's height */
const COPING = 0.009;

/** The band brightens once in this many seconds, from the top to the ground: a slow, wide swell of light, nothing that travels. */
const SWELL = 16;
/** how wide the swell is, as a share of the way down (to where it has faded out, each side) */
const REACH = 0.42;
const GLOW = 0.2;

export const makeExergy: MakePainter = (stage) => {
	if (stage.layer !== 'line' && stage.trial === 'a') return makeExergyDusk(stage);
	if (stage.layer !== 'line' && FILMS[stage.trial]) return makeExergyFilm(stage);
	if (stage.layer !== 'line' && (stage.trial === 'room' || stage.trial === 'eve')) return makeExergyRoom(stage.trial === 'eve' ? 'eve' : 'day')(stage);
	const { front: ctx, frame, lang } = stage;
	const steps = PATHS[frame];
	let view: View | undefined;
	/** the band's width (the energy), px */
	let band = 12;
	/** samples along the band's middle, every 2px: place, and the core's share there */
	let samples: { x: number; y: number; q: number }[] = [];
	/** the picture stands still: nothing draws it again by itself */
	let resting = false;
	/** how far the buildings can go up before a name meets the frame's edge (names) */
	let room = Infinity;

	const build = (v: View) => {
		band = Math.max(9, Math.min(22, v.dw * 0.015));
		// the band lies on the parapet: its middle a little under the edge the path follows
		const sink = band * 0.5 + 1;
		const pts = steps.flatMap((step, k) => step.map((p) => ({ at: px(v, p), k })));
		samples = [];
		let owed = 0;
		for (let i = 1; i < pts.length; i++) {
			const [a, b] = [pts[i - 1], pts[i]];
			const [dx, dy] = [b.at[0] - a.at[0], b.at[1] - a.at[1]];
			const len = Math.hypot(dx, dy);
			let s = owed;
			for (; s < len; s += 2) {
				const f = s / len;
				samples.push({ x: a.at[0] + dx * f, y: a.at[1] + dy * f + sink, q: FACTOR[a.k] + (FACTOR[b.k] - FACTOR[a.k]) * f });
			}
			owed = s - len;
		}
	};

	/** each step's name stands on its own tread, over the tread's outer corner */
	const names = (v: View) => {
		ctx.font = FONT;
		ctx.textBaseline = 'alphabetic';
		ctx.fillStyle = INK;
		/** the name of the step below: where it starts, and the top of its letters */
		let below = [Infinity, Infinity];
		/** the least that lies between a name and a side of the frame */
		let side = v.W / 2;
		for (let k = steps.length - 2; k >= 0; k--) {
			const { name, c } = STEPS[k];
			const label = name ? name[lang] : `${c} °C`;
			// its width, and how far its letters reach over and under the baseline
			const { width: w, actualBoundingBoxAscent: up, actualBoundingBoxDescent: down } = ctx.measureText(label);
			const [from, corner, foot] = steps[k].map((p) => px(v, p));
			// a step whose corner is out of the frame has no name in it
			if (corner[1] < 0 || corner[0] > v.W) continue;
			// over the corner; on a tread shorter than the name, clear of the fall that ends on it
			const clear = k ? px(v, steps[k - 1][2])[0] + band / 2 + CLEAR : 2;
			let x = Math.max(corner[0] - w, clear);
			// the tread falls to the right: the name clears the coping at its left end
			const fall = (corner[1] - from[1]) / (corner[0] - from[0]);
			const edge = from[1] - (k ? COPING * v.dh : 0);
			const over = (at: number) => edge + fall * (Math.max(at, from[0]) - from[0]);
			let y = over(x) - CLEAR;
			if (y < HIGHEST) {
				// where the frame's top would cut it, it goes nearer and down the tread, as far as its corner
				x = Math.max(x, Math.min(from[0] + (HIGHEST + TIGHT - edge) / fall, corner[0]));
				y = Math.min(HIGHEST, over(x) - TIGHT);
			}
			x = Math.min(x, v.W - w - 2);
			// and where it would lie on the name below, it stands over that one instead
			if (x + w > below[0]) y = Math.min(y, below[1] - 0.5 - down);
			if (y < up) {
				// no room over the corner: beside the fall, clear of the tread below and of the name on it
				x = corner[0] + band / 2 + CLEAR;
				y = Math.max(HIGHEST, corner[1] + up);
				if (y > foot[1] - COPING * v.dh - TIGHT || (x + w + CLEAR > below[0] && y + 2 * CLEAR > below[1])) continue;
			}
			// a name the frame would still cut is left out rather than cut
			if (y > v.H - 6 || x < 0 || x + w > v.W) continue;
			ctx.fillText(label, x, y);
			below = [x, y - up];
			side = Math.min(side, x, v.W - x - w);
		}
		// going up by n the picture grows by n / H from the middle of its top (Stage), so a name nears the
		// frame's top by n at the most, and a side of it by its distance from the middle times n / H
		room = Math.max(0, Math.min(below[1], (side * v.H) / (v.W / 2 - side)));
	};

	const trace = () => {
		ctx.beginPath();
		samples.forEach((h, i) => (i ? ctx.lineTo(h.x, h.y) : ctx.moveTo(h.x, h.y)));
	};
	/** `at`: where the swell of light is on the way down, 0 → 1 (undefined: none) */
	const draw = (at?: number) => {
		ctx.save();
		ctx.setTransform(1, 0, 0, 1, 0, 0);
		ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
		ctx.restore();
		if (!view || samples.length < 2) return;
		// the energy: one width all the way down
		ctx.lineCap = 'butt';
		ctx.lineJoin = 'round';
		ctx.strokeStyle = GREY;
		ctx.lineWidth = band;
		trace();
		ctx.stroke();
		// the exergy: the core, as wide as the step's share of the energy
		ctx.lineCap = 'round';
		ctx.strokeStyle = RED;
		for (let i = 1; i < samples.length; i++) {
			const [a, b] = [samples[i - 1], samples[i]];
			// a step with exergy left keeps a core that can be seen (22 °C: 0.04 of a 14px band is
			// 0.56px): the width runs from 1.5px at the least to the band at a share of 1, so the steps
			// keep their order (a 13.8px band: 90 °C 4.2, 45 °C 2.8, 22 °C 2.0px); only the surroundings,
			// with none, have no core
			if (b.q <= 0) continue;
			ctx.lineWidth = CORE + (band - CORE) * b.q;
			ctx.beginPath();
			ctx.moveTo(a.x, a.y);
			ctx.lineTo(b.x, b.y);
			ctx.stroke();
		}
		if (at !== undefined) {
			// the light, along the straight line from the band's start to its end
			const [a, b] = [samples[0], samples[samples.length - 1]];
			const on = (f: number) => [a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f] as const;
			const g = ctx.createLinearGradient(...on(at - REACH), ...on(at + REACH));
			for (let i = 0; i <= 8; i++) g.addColorStop(i / 8, `rgba(255,244,236,${(GLOW * Math.sin((i / 8) * Math.PI) ** 2).toFixed(4)})`);
			ctx.lineCap = 'round';
			ctx.strokeStyle = g;
			ctx.lineWidth = band;
			trace();
			ctx.stroke();
		}
		names(view);
	};

	// a still drawn before its faces have come in is drawn again in them (where they do not come, it stands as it is)
	document.fonts?.load(FONT, `90 °C ${STEPS[0].name?.[lang] ?? ''}`).then(
		() => resting && draw(),
		() => {}
	);

	return {
		get room() {
			return room;
		},
		resize(v) {
			view = v;
			build(v);
		},
		frame(t) {
			resting = false;
			const f = (t % SWELL) / SWELL;
			draw(-REACH + f * (1 + 2 * REACH));
		},
		still() {
			resting = true;
			draw();
		},
		dispose() {
			resting = false;
		}
	};
};
