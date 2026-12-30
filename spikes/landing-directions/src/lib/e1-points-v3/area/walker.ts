// Someone who walks through a town, in dots, seen from the side: coat, legs and arms as they go, hair and a long scarf that
// stream where the wind takes them, and a body that leans against it the more the harder it blows.
import { clamp, mix } from './math.js';
import type { Motes } from './model.js';
import type { RGB } from './stipple.js';

const COAT: RGB = [206, 220, 240], SKIN: RGB = [250, 236, 214], LEG: RGB = [150, 172, 206], SCARF: RGB = [240, 178, 104];
type P = [x: number, y: number];

export type Gait = {
	/** which way they face in the picture: 1 to the right, −1 to the left */
	side: number;
	/** how far on they are in their steps (rad), and how much of a walk it is: 0 they stand, 1 they walk */
	step: number;
	going: number;
	/** where the wind goes in the picture: to the right and up, as parts of its strength; and how hard it blows, 0…1 */
	wind: P;
	blow: number;
	/** the time, s, and how large a dot is, px */
	t: number;
	px: number;
};

/** draws them anew, standing at a place on the ground; their size is `motes.life` */
export function walker(m: Motes, x: number, y: number, g: Gait) {
	m.clear();
	const { side, step, going, blow, t, px } = g, gust = blow * (1 + 0.16 * Math.sin(t * 2.3) + 0.08 * Math.sin(t * 5.1 + 1));
	// against the wind, a little into the walk
	const against = -Math.sign(g.wind[0] || 1) * 0.3 * clamp(gust) ** 1.5 * Math.min(1, 1.6 * Math.abs(g.wind[0])), lean = against + side * 0.05 * going;
	const at = (u: number, v: number): P => [u + lean * Math.max(0, v - 0.45) * 0.9, v - 0.12 * Math.abs(lean) * v];
	const put = ([u, v]: P, c: RGB, a: number, r = 1) => m.mote(x, y, 0, px * r, c, a, u, v);
	const limb = (a: P, b: P, w0: number, w1: number, c: RGB, k: number) => {
		const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, n = Math.max(2, Math.round(d / 0.062)), ox = -(b[1] - a[1]) / d, oy = (b[0] - a[0]) / d;
		for (let i = 0; i <= n; i++) {
			const u = i / n, w = mix(w0, w1, u), across = Math.max(1, Math.round((2 * w) / 0.066));
			for (let j = 0; j < across; j++) {
				const o = across > 1 ? ((j + 0.5) / across - 0.5) * 2 * w : 0;
				put([mix(a[0], b[0], u) + ox * o, mix(a[1], b[1], u) + oy * o], c, k * (0.72 + 0.28 * Math.sin(i * 2.4 + j * 1.9)));
			}
		}
	};
	const bob = 0.02 * going * Math.cos(2 * step), hip = at(0, 0.88 + bob), neck = at(0, 1.43 + bob);
	// the legs, the far one first
	for (const far of [1, 0]) {
		const p = step + far * Math.PI, swing = 0.5 * going * Math.sin(p), bend = 0.62 * going * Math.max(0, Math.cos(p)) + 0.04, stand = (far ? -0.07 : 0.07) * (1 - going);
		const knee: P = [hip[0] + side * 0.44 * Math.sin(swing) + stand, hip[1] - 0.44 * Math.cos(swing)], low = swing - bend, foot: P = [knee[0] + side * 0.42 * Math.sin(low) + stand * 0.3, Math.max(0.03, knee[1] - 0.42 * Math.cos(low))];
		limb(hip, knee, 0.075, 0.055, LEG, far ? 0.5 : 0.8);
		limb(knee, foot, 0.05, 0.035, LEG, far ? 0.5 : 0.8);
		limb(foot, [foot[0] + side * 0.13, foot[1]], 0.02, 0.02, LEG, far ? 0.5 : 0.8);
	}
	// the coat, its hem blown aside
	const blown = clamp(gust) * g.wind[0], hem = at(0, 0.58 + bob);
	limb(neck, at(0, 0.98 + bob), 0.17, 0.15, COAT, 0.95);
	limb(at(0, 0.98 + bob), [hem[0] + 0.24 * blown, hem[1] + 0.05 * Math.abs(blown)], 0.16, 0.22, COAT, 0.9);
	for (const [o, k] of [[-0.12, 0.8], [0.1, 0.55]]) {
		const flap = 0.05 * gust * Math.sin(t * 11 + o * 20);
		limb([hem[0] + 0.2 * blown + o, hem[1] + 0.03], [hem[0] + 0.5 * blown + o, hem[1] - 0.02 + 0.2 * Math.abs(blown) + flap], 0.05, 0.02, COAT, k * clamp(gust * 1.6));
	}
	// the arms: one swings with the far leg, the other holds the collar where it blows hard
	const arm = 0.5 * going * Math.sin(step + Math.PI), hold = clamp((gust - 0.55) * 3);
	const free: P = [neck[0] + side * 0.3 * Math.sin(arm), neck[1] - 0.08 - 0.3 * Math.cos(arm)], held: P = [neck[0] + side * 0.17, neck[1] - 0.3];
	const elbow: P = [mix(free[0], held[0], hold), mix(free[1], held[1], hold)], hang: P = [elbow[0] + side * (0.06 + 0.12 * going + 0.1 * Math.sin(arm)), elbow[1] - 0.24], up: P = [neck[0] + side * 0.12, neck[1] - 0.03];
	limb([neck[0], neck[1] - 0.08], elbow, 0.045, 0.04, COAT, 0.75);
	limb(elbow, [mix(hang[0], up[0], hold), mix(hang[1], up[1], hold)], 0.036, 0.03, COAT, 0.8);
	// the head, and the hair that the wind takes
	const head = at(side * 0.02, 1.6 + bob);
	for (let i = 0; i < 15; i++) {
		const r = 0.098 * Math.sqrt((i + 0.5) / 15), a = i * 2.39996;
		put([head[0] + r * Math.cos(a), head[1] + r * 1.15 * Math.sin(a)], SKIN, 1);
	}
	for (let i = 0; i < 9; i++) {
		const a = Math.PI / 2 + side * (-0.5 + 0.24 * i), r = 0.12, out = clamp(gust) * 0.13 * ((i % 3) + 1) * 0.5;
		put([head[0] + r * Math.cos(a) + out * g.wind[0], head[1] + r * 1.12 * Math.sin(a) + out * 0.25 * Math.sin(t * 9 + i)], LEG, 0.8);
	}
	// the scarf: each of its links hangs, or stands out in the wind, and a wave runs along it
	let [u, v] = [neck[0] - side * 0.03, neck[1] + 0.02];
	limb([neck[0] - 0.09, neck[1] + 0.02], [neck[0] + 0.09, neck[1] + 0.02], 0.045, 0.045, SCARF, 1);
	const pull = Math.max(0.001, gust) ** 2 * 5.2;
	for (let i = 0; i < 17; i++) {
		const wave = (0.1 + 0.4 * clamp(gust)) * Math.sin(t * (5 + 7 * gust) - i * 0.62) * Math.min(1, i / 5), dx = pull * g.wind[0], dy = pull * g.wind[1] * 0.6 - 1, d = Math.hypot(dx, dy);
		u += 0.066 * (dx / d - (dy / d) * wave * 0.55);
		v += 0.066 * (dy / d + (dx / d) * wave * 0.55);
		for (const o of [-0.03, 0.03]) put([u - (dy / d) * o, Math.max(0.04, v + (dx / d) * o)], SCARF, 0.98 - 0.02 * i, 1.05);
	}
}
