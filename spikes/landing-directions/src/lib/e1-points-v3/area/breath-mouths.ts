// What comes out of everybody’s mouth, as it is seen on a cold day: while somebody breathes out, a puff of fine red dots
// leaves that mouth, goes forwards, widens, slows down, rises, and is lost in the air of the room. Each breathes in a time
// of their own, as their chest sinks (breath-room.ts). Most of the class sit with their back to the eye: of their breath
// one sees what rises over them.
import type { Room } from './breath-room.js';
import { clamp, seeded, smooth } from './math.js';
import { GLOW_FROM, tint, type RGB, type Stipple } from './stipple.js';

const OLD: RGB = tint([236, 92, 66], [255, 170, 134], 0.42);
/** for how much of a breath it goes on, and for how much of one a dot of it is seen */
const BLOWS = 0.36, SEEN = 0.6;

export class Breaths {
	private s!: Stipple;
	private room!: Room;
	private first = 0;
	/** dots to a mouth */
	private many = 0;
	/** of each dot: when it leaves the mouth, where in the puff it goes, across and up, and how far it gets */
	private own!: Float32Array;
	private size = 1;
	/** the mist of each puff, from this dot on */
	private mist = 0;

	lay(s: Stipple, room: Room, small: boolean) {
		const many = small ? 30 : 64, n = room.mouths.length * many, next = seeded(31);
		Object.assign(this, { s, room, many, mist: s.n, first: s.n + room.mouths.length, own: new Float32Array(4 * n), size: 1.05 * (room.eye.s / 616) ** 0.5 });
		for (let i = 0; i < room.mouths.length; i++) s.put(0, 0, 1, OLD, 0, 0.5, 60);
		for (let i = 0; i < n; i++) {
			const w = 2 * Math.PI * next(), r = Math.sqrt(next());
			this.own.set([BLOWS * next(), r * Math.cos(w), r * Math.sin(w), 0.5 + 0.5 * next()], 4 * i);
			s.put(0, 0, 1, OLD, 0, next(), 60);
		}
	}
	/** how much of a place in the air is seen past everybody, 0…1 */
	private seen(x: number, y: number, away: number, out: number) {
		const { sight } = this.room;
		return sight.shown(x, y) * (sight.all.hides(x, y, away, 0.02) ? (sight.stay.hides(x, y, away, 0.02) ? 0 : clamp(out)) : 1);
	}
	/** `t`: s; `out`: how far those who go in a break are gone, 0…1 */
	live(t: number, out: number, still: boolean) {
		const { s, room, many, own, first, size, mist } = this, { eye, mouths } = room;
		let i = 0;
		mouths.forEach(([mx, my, mz], who) => {
			const p = still ? 0.34 + 0.2 * ((who * 0.618) % 1) : room.breath(who, t), here = room.here(who), to = room.looks(who);
			// where a dot is that has been out for a part of its time: how far ahead of the mouth and how high
			const way = (u: number) => [0.52 * (1 - Math.exp(-3.2 * u)), 0.36 * u ** 1.7] as const;
			{
				const u = clamp((p - 0.4 * BLOWS) / 0.62), [far, up] = way(u), [x, y, away] = eye.at([mx, my + to * (0.04 + 0.75 * far), mz - 0.03 - 0.09 * far + up]), r = (0.05 + 0.4 * far) * (eye.s / away);
				let a = 0;
				for (const [i, j] of [[0, 0], [-0.7, 0], [0.7, 0], [0, -0.7], [0, 0.7]]) a += this.seen(x + i * r, y + j * r, away, out) / 5;
				// it has no edge: a small one is drawn as large as a glow has to be, and as much fainter
				const wide = Math.max(GLOW_FROM + 0.1, r);
				s.r[mist + who] = s.tr[mist + who] = wide;
				s.set(mist + who, x, y, 0.42 * (r / wide) ** 2 * a * here * smooth(6 * u) * (1 - u) ** 1.2);
			}
			for (let j = 0; j < many; j++, i++) {
				const d = first + i, since = p - own[4 * i], u = (since < 0 ? since + 1 : since) / SEEN;
				if (u >= 1 || here < 0.01) {
					s.a[d] = s.ta[d] = 0;
					continue;
				}
				const [ahead, up] = way(u), far = ahead * own[4 * i + 3], wide = 0.012 + 0.3 * far;
				const [x, y, away] = eye.at([mx + wide * own[4 * i + 1], my + to * (0.04 + far), mz - 0.03 - 0.12 * far + wide * own[4 * i + 2] + up]), near = Math.min(5 / away, 1.9);
				s.r[d] = s.tr[d] = size * near ** 0.9 * (0.78 + 0.5 * u);
				s.set(d, x, y, here * this.seen(x, y, away, out) * smooth(12 * u) * (1 - u) ** 0.9);
			}
		});
	}
}
