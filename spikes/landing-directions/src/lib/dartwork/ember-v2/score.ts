// The score: where the page is (`sigma`) decides which subject is on the stage and where it stands.
//
// `sigma` counts sections: 0–1 the opening, 1–2 Molecules, 2–3 Heat, 3–4 Inference, 4–5 Learning,
// 5–6 Control, 6– the close. It is measured at the middle of the viewport, so the page opens at 0.5
// and a section's words are on screen around n + 0.5. One subject gives way to the next around the
// whole numbers, between two sets of words.

import { PHOTOS } from './media.js';

const clamp = (x: number) => Math.max(0, Math.min(1, x));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const ramp = (a: number, b: number, x: number) => {
	const t = clamp((x - a) / (b - a));
	return t * t * (3 - 2 * t);
};

export type Placement = [number, number, number, number];

// A photograph placed so that its point (cx, cy) sits at (tx, ty) on screen, `s` viewport heights tall.
// Screen space is in viewport heights, origin at the centre, y up; uv = p * M.zw + M.xy.
const place = (ia: number, cx: number, cy: number, s: number, tx: number, ty: number): Placement => [
	cx - tx / (s * ia),
	cy + ty / s,
	1 / (s * ia),
	-1 / s
];
const at = (m: Placement, u: number, v: number): [number, number] => [(u - m[0]) / m[2], (v - m[1]) / m[3]];

export type Subject = {
	place: Placement;
	// breath of the warm parts, sway of the rising parts, crystal treatment, how lit the glass is
	look: [number, number, number, number];
	light: [number, number, number];
	// which side the words are on (-1 left, 1 right); the picture is quieter there, more so past 1
	side: number;
	embers: number;
};

// The part of the stage a subject may stand in, and the part of its photograph that has to be seen
// whole. Wide screens put the subject beside the words, tall ones above them; either way the
// subject is fitted into what is left, so the layout follows the screen's proportions continuously.
type Zone = { x0: number; x1: number; y0: number; y1: number };
type Box = [number, number, number, number]; // u0, v0, u1, v1

export const TALL = 1; // below this aspect the words go under the subject
export const SPLIT = 0.38; // on a tall screen, the share of the height kept for the words

const zone = (aspect: number, side: number, words: number): Zone => {
	if (aspect < TALL) return { x0: -aspect / 2, x1: aspect / 2, y0: SPLIT - 0.5, y1: 0.42 };
	const free = aspect * (1 - words) - 0.04;
	return side < 0
		? { x0: aspect / 2 - 0.02 - free, x1: aspect / 2 - 0.02, y0: -0.46, y1: 0.41 }
		: { x0: -aspect / 2 + 0.02, x1: -aspect / 2 + 0.02 + free, y0: -0.46, y1: 0.41 };
};
// The share of the width the words take beside the subject.
const column = (aspect: number) => mix(0.42, 0.35, ramp(1, 1.6, aspect));

// Scale and position that show the whole box inside the zone. On a tall screen the box rests on the
// lower edge of the zone, next to the words.
const fit = (ia: number, box: Box, z: Zone, pad: number, rest: boolean) => {
	const w = (box[2] - box[0]) * ia;
	const h = box[3] - box[1];
	const s = Math.min((z.x1 - z.x0) / w, (z.y1 - z.y0) / h) * pad;
	return { s, x: (z.x0 + z.x1) / 2, y: rest ? z.y0 + (h * s) / 2 + 0.01 : (z.y0 + z.y1) / 2 };
};
const centre = (box: Box): [number, number] => [(box[0] + box[2]) / 2, (box[1] + box[3]) / 2];

const CRYSTAL: Box = [0.355, 0.03, 0.905, 0.9];
const PLUME: Box = [0.46, 0.0, 0.89, 0.97];
const GYRO: Box = [0.47, 0.09, 0.83, 0.86];

function subject(index: number, sigma: number, aspect: number): Subject {
	const tall = aspect < TALL;
	const ia = PHOTOS[index].aspect;
	const cover = Math.max(1, aspect / ia);
	const words = column(aspect);

	if (index === 0) {
		// The crystal: at the opening it stands right of the middle; for Molecules the view moves in
		// and it crosses to the left.
		const m = ramp(0.6, 1.4, sigma);
		const open = fit(ia, CRYSTAL, zone(aspect, -1, words + 0.11), tall ? 0.86 : 0.95, tall);
		const near = fit(ia, CRYSTAL, zone(aspect, 1, words), tall ? 1 : 0.97, tall);
		const [cx, cy] = centre(CRYSTAL);
		const p = place(ia, cx, cy, mix(open.s, near.s, m), mix(open.x, near.x, m), mix(open.y, near.y, m));
		return {
			place: p,
			look: [1, 0, 1, mix(0.5, 1, m)],
			light: [...at(p, 0.645, 0.61), mix(0.75, 1, m)],
			side: mix(-1, 1, m),
			embers: 0.8
		};
	}
	if (index === 1) {
		const z = zone(aspect, -1, words);
		const [cx, cy] = centre(PLUME);
		let p: Placement;
		if (tall) {
			const f = fit(ia, PLUME, z, 1, true);
			p = place(ia, cx, cy, f.s, f.x, f.y);
		} else {
			// The photograph fills the stage; only its column is moved clear of the words.
			p = place(ia, cx, 0.5, cover, (z.x0 + z.x1) / 2, mix(0.02, -0.03, ramp(2, 3, sigma)));
		}
		return { place: p, look: [1, 1, 0, 0], light: [...at(p, 0.627, 0.78), 1], side: -1, embers: 1 };
	}
	if (index === 2) {
		// The view climbs from the loose bundle to the point where it becomes one line.
		const cy = mix(0.62, 0.4, ramp(3.12, 3.9, sigma));
		const z = zone(aspect, 1, words);
		const p = tall
			? place(ia, 0.541, cy, 0.8, 0, (z.y0 + z.y1) / 2)
			: place(ia, 0.541, cy, 1.3 * cover, -aspect * mix(0.17, 0.1, ramp(1, 1.6, aspect)), 0);
		return { place: p, look: [0.5, 0.25, 0, 0], light: [...at(p, 0.541, 0.27), 0.7], side: 1, embers: 0 };
	}
	if (index === 3) {
		const z = zone(aspect, -1, words);
		const p = tall
			? place(ia, 0.55, 0.5, Math.max(z.y1 - z.y0 + 0.12, aspect / ia), 0, (z.y0 + z.y1) / 2)
			: place(ia, 0.9, 0.5, Math.max(1, (0.97 * aspect) / ia), aspect / 2, 0);
		return { place: p, look: [0, 0, 0, 0], light: [...at(p, 0.52, 0.5), 0.4], side: -1.45, embers: 0 };
	}
	const z = zone(aspect, -1, words);
	const [cx, cy] = centre(GYRO);
	let p: Placement;
	if (tall) {
		const f = fit(ia, GYRO, z, 0.95, true);
		p = place(ia, cx, cy, f.s, f.x, f.y);
	} else {
		p = place(ia, cx, 0.5, cover * mix(1, 1.06, ramp(1.2, 1.6, aspect)), (z.x0 + z.x1) / 2, 0);
	}
	return { place: p, look: [0, 0, 0, 0], light: [...at(p, 0.64, 0.45), 0.6], side: -1, embers: 0 };
}

// The direction each change sweeps across the stage.
const SWEEP: [number, number][] = [
	[0, 1],
	[0, 1],
	[1, 0],
	[-1, 0]
];

export type Frame = {
	portrait: boolean;
	a: number;
	b: number;
	k: number;
	from: Subject;
	to: Subject;
	sweep: [number, number];
	light: [number, number, number];
	side: number;
	embers: number;
};

export function frame(sigma: number, aspect: number): Frame {
	const portrait = aspect < TALL;
	const u = sigma - 1.5;
	const a = Math.max(0, Math.min(3, Math.floor(u)));
	const b = a + 1;
	const k = ramp(0.29, 0.71, u - a);
	const from = subject(a, sigma, aspect);
	const to = subject(b, sigma, aspect);
	// Between two subjects the room goes quiet: the light dips while one leaves and the next arrives.
	const dip = 1 - 0.55 * Math.sin(Math.PI * k);
	return {
		portrait,
		a,
		b,
		k,
		from,
		to,
		sweep: portrait ? [0, 1] : SWEEP[a],
		light: [
			mix(from.light[0], to.light[0], k),
			mix(from.light[1], to.light[1], k),
			mix(from.light[2], to.light[2], k) * dip
		],
		side: mix(from.side, to.side, k),
		embers: mix(from.embers, to.embers, k) * dip
	};
}

export function seeds(count: number, seed: number) {
	const rand = () => {
		seed = (seed * 1664525 + 1013904223) >>> 0;
		return seed / 4294967296;
	};
	const data = new Float32Array(count * 4);
	for (let i = 0; i < data.length; i++) data[i] = rand();
	return { data, count };
}
