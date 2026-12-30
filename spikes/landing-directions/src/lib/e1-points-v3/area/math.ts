// The small mathematics the pictures of the area pages share.

export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;
export const smooth = (k: number) => {
	k = clamp(k);
	return k * k * (3 - 2 * k);
};

/** A value on its way to where it is sent: it sets off gently, and comes to rest there without going past it. Sent elsewhere on
 *  the way it keeps the speed it has, and then may go a little past the new place before it comes back. The larger its `pace`,
 *  the sooner: at a pace of 4.5 nine tenths of the way take 0.9 s. */
export class Glide {
	private speed = 0;
	constructor(
		public at = 0,
		private readonly pace = 4.5
	) {}
	put(at: number) {
		[this.at, this.speed] = [at, 0];
	}
	/** how much of the way there is left, with the speed it has counted in: whatever way it goes at first, this only gets less */
	far(to: number) {
		return Math.abs(this.at - to + this.speed / this.pace);
	}
	/** `dt` s on towards `to`; whether it still has some way to go. It is there when no more than `near` is left */
	go(to: number, dt: number, near: number): boolean {
		const off = this.at - to, push = (this.speed + this.pace * off) * dt, left = Math.exp(-this.pace * dt);
		[this.at, this.speed] = [to + (off + push) * left, (this.speed - this.pace * push) * left];
		if (Math.abs(this.at - to) > near || Math.abs(this.speed) > near * this.pace) return true;
		this.put(to);
		return false;
	}
}

/** A row of numbers in 0…1 that is the same on every visit (mulberry32). */
export function seeded(seed: number): () => number {
	let a = seed >>> 0;
	return () => {
		a = (a + 0x6d2b79f5) >>> 0;
		let t = a;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

/** The value a standard normal quantity stays under with probability `p` (Acklam's fit, |error| < 1.2e-9 relative). */
export function probit(p: number): number {
	const a = [-3.969683028665376e1, 2.209460984245205e2, -2.759285104469687e2, 1.38357751867269e2, -3.066479806614716e1, 2.506628277459239];
	const b = [-5.447609879822406e1, 1.615858368580409e2, -1.556989798598866e2, 6.680131188771972e1, -1.328068155288572e1];
	const c = [-7.784894002430293e-3, -3.223964580411365e-1, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
	const d = [7.784695709041462e-3, 3.224671290700398e-1, 2.445134137142996, 3.754408661907416];
	if (p <= 0) return -Infinity;
	if (p >= 1) return Infinity;
	if (p < 0.02425) {
		const q = Math.sqrt(-2 * Math.log(p));
		return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
	}
	if (p > 1 - 0.02425) return -probit(1 - p);
	const q = p - 0.5, r = q * q;
	return (
		((((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q) /
		(((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1)
	);
}
