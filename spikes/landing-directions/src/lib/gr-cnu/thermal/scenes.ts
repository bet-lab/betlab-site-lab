// The five scenes and the closing picture, each in two cuts: `d` for a screen wider than it is tall,
// `p` for a phone held upright. Each scene is a photograph and the same frame as a thermal camera sees
// it; the lens opens where the problem is (a window's edge, the cold glass, an outdoor unit, a bare
// roof, the asphalt). The screen of the camera in the closing picture was measured on its pixels.
import type { Pic } from './stage.js';

const d = (n: number, focus: [number, number], lens: [number, number]): Pic => ({
	photo: `d/s${n}.webp`,
	heat: `d/s${n}-heat.webp`,
	ratio: 2720 / 1530,
	focus,
	lens
});
const p = (n: number, focus: [number, number], lens: [number, number]): Pic => ({
	photo: `p/s${n}.webp`,
	heat: `p/s${n}-heat.webp`,
	ratio: 1530 / 2720,
	focus,
	lens
});

export type Cut = 'd' | 'p';

export const PICS: Record<Cut, Pic[]> = {
	d: [
		d(1, [0.62, 0.5], [0.476, 0.39]),
		d(2, [0.45, 0.5], [0.3, 0.34]),
		d(3, [0.6, 0.5], [0.69, 0.36]),
		d(4, [0.5, 0.6], [0.47, 0.79]),
		d(5, [0.5, 0.55], [0.5, 0.86]),
		{ photo: 'd/s6.webp', ratio: 2720 / 1530, focus: [0.6, 0.5], screen: [0.605, 0.379, 0.696, 0.54] }
	],
	p: [
		p(1, [0.5, 0.42], [0.47, 0.44]),
		p(2, [0.5, 0.45], [0.46, 0.34]),
		p(3, [0.55, 0.42], [0.6, 0.4]),
		p(4, [0.5, 0.5], [0.52, 0.66]),
		p(5, [0.5, 0.5], [0.52, 0.84]),
		{ photo: 'p/s6.webp', ratio: 1530 / 2720, focus: [0.62, 0.5], screen: [0.633, 0.476, 0.842, 0.58] }
	]
};

/** The still pictures (photograph and coloured heat) for the layout without motion and the strips. */
export const still = (cut: Cut, n: number, heat = false) => `still/${cut}${n}${heat ? '-heat' : ''}.webp`;
