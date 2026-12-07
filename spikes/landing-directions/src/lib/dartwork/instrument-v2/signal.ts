// The one signal of the page. It is a function of the sample number alone, so the record drawn on
// the server, the first frame in the browser and every later frame agree.
//
// x[n] = drift(t) + lines(t) + noise[n],  t = n / FS
//   drift: three very slow sinusoids (a wandering level)
//   lines: four steady tones; the last two are close together and beat against each other
//   noise: white, Gaussian, from an integer hash of n

export const FS = 16; // samples per second

type Tone = { f: number; a: number; p: number };

export const DRIFT: Tone[] = [
	{ f: 0.0105, a: 0.5, p: 1.3 },
	{ f: 0.0235, a: 0.3, p: 0.4 },
	{ f: 0.0415, a: 0.18, p: 2.1 }
];
export const LINES: Tone[] = [
	{ f: 0.155, a: 0.4, p: 0.6 },
	{ f: 0.37, a: 0.25, p: 2.2 },
	{ f: 0.685, a: 0.2, p: 4.0 },
	{ f: 0.73, a: 0.17, p: 1.1 }
];
export const TONES: Tone[] = [...DRIFT, ...LINES];
export const NOISE = 0.085;

const TAU = Math.PI * 2;

/** The part of the signal that is not noise, at time t (seconds). */
export function model(t: number): number {
	let v = 0;
	for (let i = 0; i < TONES.length; i++) v += TONES[i].a * Math.sin(TAU * TONES[i].f * t + TONES[i].p);
	return v;
}

function hash(n: number): number {
	let h = (n | 0) ^ 0x9e3779b9;
	h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
	h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
	return (h ^ (h >>> 16)) >>> 0;
}

/** A uniform number in [0, 1) tied to an integer (and a stream id). */
export function uniform(n: number, stream = 0): number {
	return hash(n * 2 + stream * 0x632be5ab + 1) / 4294967296;
}

/** A standard normal number tied to the sample number. */
export function gauss(n: number): number {
	const u = Math.max(uniform(n, 1), 1e-12);
	const v = uniform(n, 2);
	return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * v);
}

/** Sample n of the signal. */
export function sample(n: number): number {
	return model(n / FS) + NOISE * gauss(n);
}

/** The record so far: a ring of the most recent samples. `head` is the newest sample number. */
export class Stream {
	readonly size: number;
	private readonly mask: number;
	private readonly buf: Float32Array;
	head: number;

	constructor(t0: number, log2size = 15) {
		this.size = 1 << log2size;
		this.mask = this.size - 1;
		this.buf = new Float32Array(this.size);
		this.head = Math.floor(t0 * FS);
		for (let n = this.head - this.size + 1; n <= this.head; n++) this.buf[n & this.mask] = sample(n);
	}

	/** Take in every sample up to time t. Returns how many arrived. */
	advance(t: number): number {
		const to = Math.floor(t * FS);
		let k = 0;
		// After a long pause only the part the ring can hold is worth computing.
		if (to - this.head > this.size) this.head = to - this.size;
		while (this.head < to) {
			this.head++;
			this.buf[this.head & this.mask] = sample(this.head);
			k++;
		}
		return k;
	}

	at(n: number): number {
		return this.buf[n & this.mask];
	}
}
