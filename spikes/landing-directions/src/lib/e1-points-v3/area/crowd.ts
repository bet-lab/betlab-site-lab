// Dots that stand in numbered places, as electricity does in the hours of a day. When the places change, the
// dots whose place is still there stay in it; the others fly to the places that are new, the first to the first.
import type { Flock } from './ink.js';
import type { RGB, Stipple } from './stipple.js';

export type Place = { x: number; y: number; c: RGB };

export class Crowd {
	/** who stands where, and who is out of sight */
	private readonly at = new Map<number, number>();
	private spare: number[] = [];
	constructor(
		private readonly s: Stipple,
		private readonly flock: Flock
	) {}
	/** forgets everybody and makes `n` dots; `pull`: how quickly each goes (1/s); `vary`: how much larger or smaller than `r` one can be, a part of it */
	gather(n: number, r: number, a: number, next: () => number, pull: readonly [number, number], vary = 0) {
		this.at.clear();
		this.strong = a;
		this.spare = Array.from({ length: n }, () => {
			const i = this.s.put(0, 0, vary ? r * (1 + vary * (2 * next() - 1)) : r, [0, 0, 0], 0, next(), 6);
			this.flock.add(i, pull[0] + (pull[1] - pull[0]) * next());
			return i;
		});
	}
	private strong = 1;
	send(places: Map<number, Place>) {
		const { s, at, spare } = this, free: [number, number][] = [], fresh: number[] = [];
		for (const [key, i] of at) if (!places.has(key)) free.push([key, i]);
		for (const key of places.keys()) if (!at.has(key)) fresh.push(key);
		for (const [key] of free) at.delete(key);
		free.sort((a, b) => a[0] - b[0]);
		fresh.sort((a, b) => a - b);
		const n = Math.min(free.length, fresh.length), used = new Set<number>();
		// as many as can fly: spread over those that have to go, and over the places there are to go to
		for (let j = 0; j < n; j++) {
			const f = Math.floor((j * free.length) / n), i = free[f][1], key = fresh[Math.floor((j * fresh.length) / n)];
			used.add(f);
			at.set(key, i);
		}
		free.forEach(([, i], f) => {
			if (used.has(f)) return;
			s.ta[i] = 0;
			spare.push(i);
		});
		for (const key of fresh) {
			if (at.has(key)) continue;
			const i = spare.shift();
			if (i === undefined) break;
			const p = places.get(key)!;
			s.x[i] = p.x;
			s.y[i] = p.y;
			s.a[i] = s.dy[i] = 0;
			[s.cr[i], s.cg[i], s.cb[i]] = p.c;
			at.set(key, i);
		}
		for (const [key, i] of at) {
			const p = places.get(key)!;
			s.tx[i] = p.x;
			s.ty[i] = p.y;
			s.ink(i, p.c, this.strong);
		}
	}
}
