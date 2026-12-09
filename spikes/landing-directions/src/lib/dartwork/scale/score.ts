// The score: where the scroll puts the camera, and what each width of view shows.
// `s` is log10 of the width of the view in metres, from one nanometre (-9) to ten kilometres (4).

export const S_PORE = -9;
export const S_GRAIN = -3.3; // 500 µm across the frame that holds the grain
export const S_CITY = 4;

/** Scroll progress (0–1 along the track) to `s`. The three photographs get the slow stretches. */
const KEYS: [number, number][] = [
	[0, -9],
	[0.12, -8.5],
	[0.22, -7.2],
	[0.31, -4.6],
	[0.41, -3.42],
	[0.5, -3.3],
	[0.58, -1.3],
	[0.66, 0.4],
	[0.75, 2.0],
	[0.83, 3.1],
	[0.93, 3.94],
	[1, 4]
];

// Monotone cubic interpolation (Fritsch–Carlson): the camera never moves back in.
const N = KEYS.length;
const slopes = (() => {
	const d: number[] = [];
	for (let i = 0; i < N - 1; i++)
		d.push((KEYS[i + 1][1] - KEYS[i][1]) / (KEYS[i + 1][0] - KEYS[i][0]));
	const m = [d[0]];
	for (let i = 1; i < N - 1; i++) m.push(d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2);
	m.push(d[N - 2]);
	for (let i = 0; i < N - 1; i++) {
		if (d[i] === 0) {
			m[i] = m[i + 1] = 0;
			continue;
		}
		const a = m[i] / d[i];
		const b = m[i + 1] / d[i];
		const h = Math.hypot(a, b);
		if (h > 3) {
			m[i] = (3 * a * d[i]) / h;
			m[i + 1] = (3 * b * d[i]) / h;
		}
	}
	return m;
})();

export function widthAt(t: number): number {
	const x = Math.min(1, Math.max(0, t));
	let i = 0;
	while (i < N - 2 && x > KEYS[i + 1][0]) i++;
	const [x0, y0] = KEYS[i];
	const [x1, y1] = KEYS[i + 1];
	const h = x1 - x0;
	const u = (x - x0) / h;
	const u2 = u * u;
	const u3 = u2 * u;
	return (
		(2 * u3 - 3 * u2 + 1) * y0 +
		(u3 - 2 * u2 + u) * h * slopes[i] +
		(-2 * u3 + 3 * u2) * y1 +
		(u3 - u2) * h * slopes[i + 1]
	);
}

/** The scroll progress at which the view is `s` wide (for the links that jump along the track). */
export function progressAt(s: number): number {
	let lo = 0;
	let hi = 1;
	for (let i = 0; i < 30; i++) {
		const mid = (lo + hi) / 2;
		if (widthAt(mid) < s) lo = mid;
		else hi = mid;
	}
	return (lo + hi) / 2;
}

const UNITS: [number, string][] = [
	[-9, 'nm'],
	[-6, 'µm'],
	[-3, 'mm'],
	[0, 'm'],
	[3, 'km']
];

/** The width as an instrument shows it: two significant figures. */
export function readout(s: number): { value: string; unit: string } {
	let k = 0;
	while (k < UNITS.length - 1 && s >= UNITS[k + 1][0] - 1e-6) k++;
	const v = Math.pow(10, s - UNITS[k][0]);
	let text: string;
	if (v < 9.95) text = v.toFixed(1);
	else if (v < 99.5) text = String(Math.round(v));
	else text = String(Math.min(990, Math.round(v / 10) * 10));
	return { value: text, unit: UNITS[k][1] };
}

/** The decades on the dial. */
export const DECADES = Array.from({ length: 14 }, (_, i) => {
	const s = -9 + i;
	let k = 0;
	while (k < UNITS.length - 1 && s >= UNITS[k + 1][0]) k++;
	return { s, label: `${Math.pow(10, s - UNITS[k][0])} ${UNITS[k][1]}` };
});

export const MINOR = [2, 3, 4, 5, 6, 7, 8, 9].map((n) => Math.log10(n));

export type Line = {
	id: string;
	name: string;
	text: string;
	/** fully shown between `from` and `to`; fades over `ease` on each side */
	from: number;
	to: number;
	ease: number;
};

export const opening = {
	title: 'No problem is the wrong size.',
	text: 'dartwork solves engineering problems on contract, from a single molecule to a whole city.',
	to: -8.82,
	ease: 0.16
};

export const lines: Line[] = [
	{
		id: 'molecules',
		name: 'Molecules',
		text: 'Materials designed one pore, one molecule at a time.',
		from: -8.5,
		to: -7.55,
		ease: 0.14
	},
	{
		id: 'learning',
		name: 'Learning',
		text: 'Models that carry what they learn from one system to the next.',
		from: -6.9,
		to: -5.2,
		ease: 0.3
	},
	{
		id: 'inference',
		name: 'Inference',
		text: 'What cannot be measured directly, estimated with its uncertainty.',
		from: -3.85,
		to: -2.6,
		ease: 0.3
	},
	{
		id: 'heat',
		name: 'Heat',
		text: 'Where the energy goes in a device, a room, a building.',
		from: -0.5,
		to: 2.1,
		ease: 0.3
	},
	{
		id: 'control',
		name: 'Control',
		text: 'Systems that hold a building, a plant, a grid in balance, hour by hour.',
		from: 3.25,
		to: 5,
		ease: 0.2
	}
];

export const site = {
	title: 'dartwork — engineering at every scale',
	description:
		'dartwork solves engineering problems on contract: molecules, heat, inference, learning and control, from a single pore to a whole city.',
	email: 'contact@dartwork.io',
	closing: 'Bring us the problem, whatever its size.',
	method: 'We work with AI agents, and we check every result ourselves.',
	open: [
		{
			name: 'dartwork-mpl',
			href: 'https://mpl.dartwork.io/',
			text: 'Matplotlib styles and helpers for figures that go to print.',
			licence: 'MIT'
		},
		{
			name: 'Limn',
			href: 'https://github.com/dartworklabs/limn',
			text: 'A browser viewer that turns marks on a manuscript PDF into edits in its source.',
			licence: ''
		}
	]
};
