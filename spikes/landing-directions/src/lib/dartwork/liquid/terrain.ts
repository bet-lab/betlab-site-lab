// The terrain of the "valley" state and the path of the stream that runs down it.
// Coordinates are relative to the focus point (the floor of the valley). The shader evaluates the
// same function; the path is what gradient descent with momentum does on it, from a start high
// up and far away.

/** Slope toward the floor, its reach, and the roundness of the floor. */
export const FALL = { slope: 0.09, reach: 4, round: 0.4 } as const;
/** The channel: wall steepness, wall reach, and how far and how often it swings sideways. */
export const CHANNEL = { wall: 0.16, reach: 1.1, swing: 0.7, turn: 1.7 } as const;
/** Hills beside the channel: x, z, radius, height. */
export const HILLS: [number, number, number, number][] = [
	[-1.9, 1.7, 0.9, 0.2],
	[2.5, 2.6, 1.0, 0.22]
];

export const PATH_POINTS = 24;
const START: [number, number] = [0.2, 3.9];

/** Height and slope of the terrain at (x, z). */
export function terrain(x: number, z: number): [number, number, number] {
	const q = Math.sqrt(z * z + FALL.round * FALL.round);
	const th = Math.tanh((q - FALL.round) / FALL.reach);
	let h = FALL.slope * FALL.reach * th;
	let gx = 0;
	let gz = (FALL.slope * (1 - th * th) * z) / q;

	const d = x - CHANNEL.swing * Math.sin(CHANNEL.turn * z);
	const den = 1 + (d * d) / (CHANNEL.reach * CHANNEL.reach);
	h += (CHANNEL.wall * d * d) / den;
	const gd = (CHANNEL.wall * 2 * d) / (den * den);
	gx += gd;
	gz -= gd * CHANNEL.swing * CHANNEL.turn * Math.cos(CHANNEL.turn * z);

	for (const [cx, cz, s, a] of HILLS) {
		const dx = x - cx;
		const dz = z - cz;
		const e = a * Math.exp(-(dx * dx + dz * dz) / (2 * s * s));
		h += e;
		gx -= (e * dx) / (s * s);
		gz -= (e * dz) / (s * s);
	}
	return [h, gx, gz];
}

/** The descent path, resampled to PATH_POINTS points evenly spaced along its length. */
export function descend(): { points: Float32Array; length: number } {
	const raw: [number, number][] = [START];
	let [x, z] = START;
	let vx = 0;
	let vz = 0;
	for (let i = 0; i < 4000; i++) {
		const [, gx, gz] = terrain(x, z);
		vx = 0.8 * vx - 0.05 * gx;
		vz = 0.8 * vz - 0.05 * gz;
		x += vx;
		z += vz;
		raw.push([x, z]);
		if (i > 200 && Math.hypot(vx, vz) < 1e-4) break;
	}
	const cum = [0];
	for (let i = 1; i < raw.length; i++) {
		cum.push(cum[i - 1] + Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1]));
	}
	const length = cum[cum.length - 1];
	const points = new Float32Array(PATH_POINTS * 2);
	let j = 1;
	for (let i = 0; i < PATH_POINTS; i++) {
		const at = (length * i) / (PATH_POINTS - 1);
		while (j < raw.length - 1 && cum[j] < at) j++;
		const span = cum[j] - cum[j - 1] || 1;
		const k = Math.min(1, Math.max(0, (at - cum[j - 1]) / span));
		points[i * 2] = raw[j - 1][0] + (raw[j][0] - raw[j - 1][0]) * k;
		points[i * 2 + 1] = raw[j - 1][1] + (raw[j][1] - raw[j - 1][1]) * k;
	}
	return { points, length };
}
