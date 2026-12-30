// The ways that the air takes through a town in a computed turbulent flow, as they are written down for the pictures of the
// wind (homes-wind.ts, gusts-wind.ts), and the threads that are made of them.
import type { Ink } from './ink.js';
import { clamp, mix, smooth } from './math.js';
import { Threads } from './model.js';
import type { Label } from './scene.js';
import { tint, type RGB } from './stipple.js';

const PALE: RGB = [184, 208, 240], WARM: RGB = [240, 184, 119], RED: RGB = [255, 122, 92];
/** which colour the air has near the ground when it goes at `v` m/s: 0 pale, 1 warm, 2 red, from 10 m/s on, which is a gust */
const hue = (v: number) => clamp((v - 4.5) / 2.5) + clamp((v - 8) / 2);
/** how strong its thread is then */
const strength = (v: number) => mix(0.09, 1, smooth((v - 1) / 8.5));
/** What the colours of the threads say: a bar on which each speed has its colour, as many px for a metre a second from its one
 *  end to the other; over it what such a wind is called, each name over a third of it, and under it how fast that is. `x`,
 *  `y`: its left end, and the middle of the names, px; `w`: how long it is */
export function speeds(ink: Ink, x: number, y: number, w: number): Label[] {
	const FAST = 15, n = 61, bar = y + 16, pts = Array.from({ length: n }, (_, i) => [x + (w * i) / (n - 1), bar] as const);
	// the red, the green and the blue of the thread's colour lie on one another: lines of other colours would darken where the
	// one goes over into the other. (What is slow is lit up a little, to be seen)
	([[255, 0, 0], [0, 255, 0], [0, 0, 255]] as RGB[]).forEach((c, k) => {
		const s = ink.rule(pts, c, 1, 4);
		for (let i = 0; i < n; i++) {
			const v = (FAST * i) / (n - 1), t = hue(v);
			s.a[i] = (tint(tint(PALE, WARM, clamp(t)), RED, clamp(t - 1))[k] / 255) * mix(0.34, 1, strength(v));
		}
	});
	const at = (v: number) => x + (w * v) / FAST;
	for (const v of [5, 10]) ink.rule([[at(v), bar + 5], [at(v), bar + 9]], PALE, 0.6, 1);
	return [
		...['wind', 'strong', 'gust'].map((text, i): Label => ({ key: text, x: at(2.5 + 5 * i), y: y - 9, text, at: 'middle', kind: 'mark' })),
		...['5', '10 m/s'].map((says, i): Label => ({ key: `v${i}`, x: at(5 + 5 * i), y: bar + 11, text: '', says, at: 'middle', kind: 'mark', tone: 'quiet' }))
	];
}

/** The ways that bits of the air have taken, as they are written down: how many, through how many places each, how many s from
 *  one place to the next, in what steps of s they begin, and after how many s it all begins again. */
export type Flights = { readonly many: number; readonly places: number; readonly step: number; readonly birth: number; readonly loop: number; readonly ways: string };

/** Threads along them on which light runs so that each light is where its bit of the air is at the time: together they go as
 *  the air went, with all its eddies. `quantum`: the step of their places, m; `share`: how many of them are taken (0…1);
 *  `pace`: how many times as fast as it was; `px`: px for a metre. Near the ground they are warm where the air is fast there
 *  and then, and red from 10 m/s on, which is a gust. Over the roofs they are faint, but for those that fall. */
export function flights({ many, places: n, step, birth, loop, ways }: Flights, quantum: number, { share, pace, px, tail, width, swell }: { share: number; pace: number; px: number; tail: number; width: number; swell: number }): Threads {
	const t = Object.assign(new Threads(), { rest: 0, run: 1, pale: PALE, warm: WARM, red: RED, every: loop / pace, tail: (tail * pace) / loop, width, swell });
	const at = [new Float32Array(n), new Float32Array(n), new Float32Array(n)], [x, y, z] = at, fast = new Float32Array(n), a = new Float32Array(n), c = new Float32Array(n);
	let i = 0;
	const next = () => {
		const k = ways.charCodeAt(i++);
		return k < 92 ? k - 40 : k - 41;
	};
	const two = () => next() * 85 + next();
	const delta = () => (ways.charCodeAt(i) === 126 ? (i++, two() - 3600) : next() - 42);
	/** between its places the way is a curve through them */
	const curve = (p: Float32Array, k: number, u: number) => {
		const e = p[k], f = p[k + 1], d = k ? p[k - 1] : 2 * e - f, g = k < n - 2 ? p[k + 2] : 2 * f - e;
		return 0.5 * (2 * e + (f - d) * u + (2 * d - 5 * e + 4 * f - g) * u * u + (3 * e - d - 3 * f + g) * u * u * u);
	};
	t.have(Math.round(many * share * (n - 1) * 1.8));
	for (let w = 0, due = 0; w < many; w++) {
		const born = two() * birth;
		for (const p of at) p[0] = two() - 3600;
		for (const p of at) {
			let v = p[0], d = 0;
			for (let k = 1; k < n; k++) {
				d += delta();
				p[k] = v += d;
			}
			for (let k = 0; k < n; k++) p[k] *= quantum;
		}
		due += share;
		if (due < 1) continue;
		due -= 1;
		for (let k = 0; k < n; k++) {
			const p = Math.max(0, k - 1), q = Math.min(n - 1, k + 1), v = Math.hypot(x[q] - x[p], y[q] - y[p], z[q] - z[p]) / ((q - p) * step);
			fast[k] = v;
			const falls = (z[p] - z[q]) / ((q - p) * step);
			a[k] = clamp(smooth(k / 3) * smooth((n - 1 - k) / 3) * strength(v) * mix(1, 0.26, clamp((z[k] - 8) / 12) * (1 - clamp((falls - 1) / 2))));
			c[k] = clamp((10 - z[k]) / 4) * hue(v);
		}
		for (let k = 0; k < n - 1; k++) {
			const m = clamp(Math.round((fast[k] * step * px) / 9), 1, 4) | 0, s = (born + k * step) / pace, h = step / pace / m;
			let ox = x[k], oy = y[k], oz = Math.max(0.2, z[k]);
			for (let j = 1; j <= m; j++) {
				const u = j / m, b = (j - 1) / m, qx = curve(x, k, u), qy = curve(y, k, u), qz = Math.max(0.2, curve(z, k, u));
				t.piece(ox, oy, oz, s + (j - 1) * h, qx, qy, qz, s + j * h, mix(a[k], a[k + 1], b), mix(a[k], a[k + 1], u), mix(c[k], c[k + 1], b), mix(c[k], c[k + 1], u));
				ox = qx;
				oy = qy;
				oz = qz;
			}
		}
	}
	return t;
}

/** The winds of the states of a picture. Each is made when it is first asked for, and shows when that which it blows round
 *  stands. */
export class Winds<K extends string> {
	private readonly made = new Map<K, Threads>();
	/** `make`: the threads of one of them */
	constructor(private readonly make: (k: K) => Threads) {}
	get all(): Threads[] {
		return [...this.made.values()];
	}
	/** that of a state is there from now on; whether it has just been made */
	ask(k: K) {
		if (this.made.has(k)) return false;
		const t = this.make(k);
		// the first is seen from the start; another comes when what it blows round has risen
		t.on = this.made.size ? 0 : 1;
		this.made.set(k, t);
		return true;
	}
	/** `dt` s on, or as they are to be at once: that of the state shows, if `stands`, and the others go */
	live(dt: number, still: boolean, k: K, stands: boolean) {
		for (const [is, t] of this.made) t.on = still ? (is === k ? 1 : 0) : clamp(t.on + (is === k && stands ? dt / 0.7 : -dt / 0.45));
	}
	/** whether that of the state is there and the others are gone */
	there(k: K) {
		return [...this.made].every(([is, t]) => t.on === (is === k ? 1 : 0));
	}
}
