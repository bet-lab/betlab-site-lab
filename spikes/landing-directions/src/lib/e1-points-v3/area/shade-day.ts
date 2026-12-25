// The sun over the street at an hour, and what it reaches: from every place the way towards it is followed past the
// houses and through the crowns, which are taken for the round bodies the model takes them for.
import { smooth } from './math.js';
import { crown } from './shade-tree.js';
import { STREET, sun } from './shade.js';

/** how much of the light on leaves other crowns take on its way, by how much of them it goes through (their half width: 1) */
const VEIL = 0.42;
/** where the rows stand, m from the middle, and where the first tree in sight does, m from the eye */
export const HALF = STREET.wide / 2, ROW = HALF - STREET.rows[0];

export class Day {
	h = 15;
	/** as parts of a step towards the sun */
	e = 0;
	u = 1;
	n = 0;
	/** how much of its light there is: none before it is over the edge of the land */
	strong = 1;
	private a = 1;
	private b = 1;
	private c = 1;
	/** `first`: where a tree of the rows stands, m from the eye */
	first = 0;
	set(h: number, y: number) {
		const s = sun(h), c = crown(y);
		Object.assign(this, { h, e: s.east, u: s.high, n: s.north, strong: smooth((s.up - 0.04) / 0.2), a: c.r, b: c.up, c: c.low + c.up });
	}
	/** how much of the sun comes to a place over the roofs, 0…1, crowns or none */
	open(x: number, h: number): number {
		const { e, u, strong } = this;
		if (u < 0.03) return 0;
		// the edge of a roof's shadow is a little soft
		return Math.abs(e) > 1e-4 ? strong * smooth(0.5 + (h + (u * ((e > 0 ? HALF : -HALF) - x)) / e - STREET.high) / 0.5) : strong;
	}
	/** how much of the sun a place has, 0…1; `own`: for a leaf the tree it is on, whose crown does not count (its row, its
	 *  number), while the others let some light through to it */
	at(x: number, h: number, z: number, row = 0, own = -99): number {
		const { e, u, n, a, b, c, first } = this;
		let on = this.open(x, h);
		if (on < 0.01) return 0;
		const dx = e / a, dh = u / b, dz = n / a, dd = dx * dx + dh * dh + dz * dz, oh = (h - c) / b;
		for (let r = -1; r < 2; r += 2) {
			const ox = (x - r * ROW) / a, t = -(ox * dx + oh * dh) / (dx * dx + dh * dh), k0 = Math.round((z + n * t - first) / STREET.apart);
			for (let k = k0 - 1; k <= k0 + 1; k++) {
				if (r === row && k === own) continue;
				const oz = (z - first - k * STREET.apart) / a, od = ox * dx + oh * dh + oz * dz, oo = ox * ox + oh * oh + oz * oz;
				if (od > 0 && oo > 1) continue;
				const m = oo - (od * od) / dd;
				if (row) on *= m < 1 ? Math.exp(-2 * VEIL * Math.sqrt(1 - m)) : 1;
				else if (m < 1.12) on *= smooth((m - 0.86) / 0.26);
			}
			if (on < 0.01) return 0;
		}
		return on;
	}
	/** how far a line that comes down from the sun to a place `x`, `h`, `z` on the level of the roofs gets before something
	 *  stops it, m; and what does: a crown, a wall or the ground; `clear`: as if there were no crowns */
	stop(x: number, h: number, z: number, clear = false): [far: number, by: 'crown' | 'wall' | 'ground'] {
		const { e, u, n, a, b, c, first } = this;
		let best = h / u, by: 'crown' | 'wall' | 'ground' = 'ground';
		if (Math.abs(e) > 1e-4) {
			const t = (x + (e > 0 ? HALF : -HALF)) / e;
			if (t < best) [best, by] = [t, 'wall'];
		}
		if (clear) return [best, by];
		const dx = -e / a, dh = -u / b, dz = -n / a, dd = dx * dx + dh * dh + dz * dz, oh = (h - c) / b;
		for (let r = -1; r < 2; r += 2) {
			const ox = (x - r * ROW) / a, mid = -(ox * dx + oh * dh) / (dx * dx + dh * dh), k0 = Math.round((z - n * mid - first) / STREET.apart);
			for (let k = k0 - 1; k <= k0 + 1; k++) {
				const oz = (z - first - k * STREET.apart) / a, od = ox * dx + oh * dh + oz * dz, q = od * od - dd * (ox * ox + oh * oh + oz * oz - 1);
				if (q <= 0) continue;
				const t = (-od - Math.sqrt(q)) / dd;
				if (t > 0 && t < best) [best, by] = [t, 'crown'];
			}
		}
		return [best, by];
	}
}
