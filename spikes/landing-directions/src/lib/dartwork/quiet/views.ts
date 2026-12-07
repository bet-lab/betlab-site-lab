// Themes and the three framings of the stream.
import type { Theme, View } from './engine.js';

const hex = (v: string): [number, number, number] => [
	parseInt(v.slice(1, 3), 16) / 255,
	parseInt(v.slice(3, 5), 16) / 255,
	parseInt(v.slice(5, 7), 16) / 255
];

export const light: Theme = {
	bg: hex('#f4f5f7'),
	cloud: hex('#1b1e27'),
	order: hex('#1c32d6'),
	additive: false
};

export type Mode = 'hero' | 'flow' | 'cloud';

/** Framing for a canvas of the given CSS size. */
export function viewFor(mode: Mode, width: number, height: number): View {
	const portrait = width < height * 0.8;
	const area = width * height;
	// fewer dots on small canvases: the same density of ink per screen area
	const budget = Math.min(1, Math.max(0.45, area / (1440 * 900)));
	// screen position (fractions of the canvas, origin top-left) at depth z → view space
	const focal = 1.2;
	const at = (fx: number, fy: number, z: number): [number, number, number] => [
		((fx - 0.5) * width * z) / (focal * height),
		((0.5 - fy) * z) / focal,
		z
	];
	const base = {
		up: [0, 0.6, -0.8] as [number, number, number],
		bank: 1.1,
		width: 0.85,
		thick: 0.025,
		swell: 0.05,
		shapeMin: 0,
		focal,
		focus: 4.5,
		aperture: 0.013,
		s: [0, 1] as [number, number],
		dist: 1.25,
		flow: 0.012,
		warp: 0.6,
		dust: 0.03,
		freq: 1.4,
		front: [0.27, -0.45] as [number, number],
		frontW: 0.32,
		core: 1.2,
		gain: 0.38,
		count: Math.round(340000 * budget),
		lines: 4 * 40,
		shells: 4
	};

	if (mode === 'hero') {
		if (portrait) {
			return {
				...base,
				path: [at(0.6, 0.6, 10.5), at(0.78, 0.78, 7.4), at(0.5, 0.93, 4.8), at(-0.45, 1.04, 2.9)],
				freq: 1.9,
				warp: 0.7,
				count: Math.round(260000 * Math.max(budget, 0.8))
			};
		}
		return {
			...base,
			path: [at(0.73, 0.28, 7.5), at(0.78, 0.66, 5.6), at(0.5, 0.88, 3.6), at(-0.1, 1.02, 2.2)]
		};
	}

	// the ribbon alone, running across the band
	if (mode === 'flow') {
		return {
			...base,
			path: portrait
				? [at(1.5, 0.52, 7), at(0.9, 0.7, 5.6), at(0.3, 0.6, 4.6), at(-0.5, 0.86, 3.4)]
				: [at(1.25, 0.5, 6.4), at(0.8, 0.82, 5.2), at(0.3, 0.52, 4.2), at(-0.25, 0.8, 3.1)],
			shapeMin: 0.86,
			width: 0.62,
			swell: 0.16,
			thick: 0.02,
			bank: 0,
			focus: 4.4,
			aperture: 0.02,
			dist: 1,
			flow: 0.016,
			front: [-1, -1],
			gain: 0.62,
			count: Math.round(200000 * budget),
			lines: 4 * 30
		};
	}

	// the cloud again, its thread leaving the frame
	return {
		...base,
		path: portrait
			? [at(0.56, 0.66, 9), at(0.72, 0.9, 7), at(0.6, 1.5, 5.4), at(0.2, 2.2, 4)]
			: [at(0.72, 0.4, 6.6), at(0.76, 0.86, 5.5), at(0.62, 1.5, 4.2), at(0.3, 2.2, 3.2)],
		freq: portrait ? 1.7 : 1.4,
		count: Math.round(240000 * budget)
	};
}
