// Draws the sculpture on a 2D canvas from picture frames, the way the scroll asks for it, and tells
// the page the colour of the backdrop it has just drawn.
//
// The playhead runs along one table, SPAN source frames per change of form:
//   0 … SPAN       the opening building warms into the leaking one: two stills of the same model,
//                  cross-faded (only the light changes, so a film would add nothing)
//   k·SPAN … (k+1)·SPAN  a short film of form k becoming form k+1, unpacked into frames (media/t{k})
// The scroll position is followed with a little lag, neighbouring frames are cross-faded so a slow
// scroll does not step, and a resting form breathes: the playhead drifts a few frames back and forth
// (the opening building warms faintly and cools; the leaking one's heat dims and returns; the others
// replay the last frames of the film that made them). Frames are fetched coarse to fine, nearest the
// playhead first, and only a handful are kept decoded at a time.
import { media } from './media.js';
import { STILL, run } from './tones.js';
import { COUNT } from './timeline.js';

const SPAN = 96;
/** How many frames a resting form drifts back through, and the seconds of one drift there and back. */
const IDLE = 15;
const IDLE_PERIOD = 8;
/** How far the opening building warms while it waits (frames into the first change). */
const WARM = 13;
/** Seconds the playhead takes to close most of the gap to where the scroll is. */
const FOLLOW = 0.09;

type Pic = ImageBitmap | HTMLImageElement;
type Frame = {
	g: number;
	url: string;
	level: number;
	state: 'new' | 'fetching' | 'ready' | 'failed';
	blob?: Blob;
	pic?: Pic;
	held?: string;
	decoding?: boolean;
};

export type Player = {
	/** 0…COUNT: the form to show (timeline.ts). */
	set(pos: number): void;
	resize(): void;
	run(on: boolean): void;
	destroy(): void;
};

type Options = {
	/** Small frames, for plates up to about 460 CSS px. */
	small: boolean;
	onready: () => void;
	onfail: () => void;
	/** The backdrop colour of what is on the canvas now. */
	ontone: (hex: string) => void;
};

const two = (n: number) => String(n).padStart(2, '0');
const levelOf = (i: number) => (i % 8 === 0 ? 0 : i % 4 === 0 ? 1 : i % 2 === 0 ? 2 : 3);

const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export function mix(a: string, b: string, t: number) {
	const x = rgb(a);
	const y = rgb(b);
	return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
}

/** The backdrop colour at playhead `g`. */
export function toneAt(g: number) {
	const G = Math.min(COUNT * SPAN, Math.max(0, g));
	if (G <= SPAN) return mix(STILL[0], STILL[1], G / SPAN);
	const k = Math.min(COUNT - 1, Math.floor(G / SPAN));
	const f = G - k * SPAN;
	const lo = Math.floor(f);
	return f === lo ? run(k, lo) : mix(run(k, lo), run(k, Math.min(96, lo + 1)), f - lo);
}

export function createPlayer(canvas: HTMLCanvasElement, { small, onready, onfail, ontone }: Options): Player {
	const ctx = canvas.getContext('2d');
	if (!ctx) {
		onfail();
		return { set() {}, resize() {}, run() {}, destroy() {} };
	}
	const make = (g: number, url: string, i: number): Frame => ({ g, url: media(url), level: levelOf(i), state: 'new' });

	const still = small ? 960 : 1536;
	const table: Frame[] = [
		{ g: 0, url: media(`s/s0-${still}.webp`), level: 0, state: 'new' },
		{ g: SPAN, url: media(`s/s1-${still}.webp`), level: 0, state: 'new' }
	];
	for (let k = 1; k < COUNT; k++) {
		const at = k * SPAN;
		for (let i = 1; i < 39; i++) table.push(make(at + 2 * i, `t${k}/${small ? 'pa' : 'a'}-${two(i)}.webp`, table.length));
		if (small) for (let j = 0; j < 10; j++) table.push(make(at + 78 + 2 * j, `t${k}/pb-${two(j)}.webp`, table.length));
		else for (let j = 0; j < 19; j++) table.push(make(at + 78 + j, `t${k}/b-${two(j)}.webp`, table.length));
	}

	const CAP = small ? 18 : matchMedia('(pointer: coarse)').matches ? 8 : 14;
	const abort = new AbortController();
	let dead = false;
	let pos = 0;
	let G = 0;
	let idleT = 0;
	let raf = 0;
	let last = 0;
	let dirty = true;
	let drawn = false;
	let fetching = 0;
	let decodingNow = 0;
	let settled = 0;
	let failures = 0;
	let toneNow = '';

	const fail = () => {
		if (dead || drawn) return;
		dead = true;
		onfail();
	};

	/** How far from the reader frames are fetched: the change in view and the next one, not the
	 *  whole film at once (the first screen would otherwise carry every frame). */
	const REACH = 1.6 * SPAN;

	function next(): Frame | undefined {
		let best: Frame | undefined;
		let bestScore = Infinity;
		const aim = pos * SPAN;
		for (const f of table) {
			if (f.state !== 'new') continue;
			const d = Math.min(Math.abs(f.g - G), Math.abs(f.g - aim));
			if (d > REACH) continue;
			const s = f.level * SPAN + Math.abs(f.g - G);
			if (s < bestScore) (best = f), (bestScore = s);
		}
		return best;
	}

	function pump() {
		while (!dead && fetching < 6) {
			const f = next();
			if (!f) return;
			f.state = 'fetching';
			fetching++;
			fetch(f.url, { signal: abort.signal })
				.then((r) => (r.ok ? r.blob() : Promise.reject(new Error(String(r.status)))))
				.then((blob) => {
					f.blob = blob;
					f.state = 'ready';
				})
				.catch(() => {
					f.state = 'failed';
					failures++;
				})
				.finally(() => {
					fetching--;
					settled++;
					if (settled >= 4 && fetching === 0 && failures >= settled) fail();
				});
		}
	}

	async function decode(f: Frame) {
		if (f.pic || f.decoding || !f.blob || decodingNow >= 4) return;
		f.decoding = true;
		decodingNow++;
		try {
			if ('createImageBitmap' in window) {
				f.pic = await createImageBitmap(f.blob);
			} else {
				const img = new Image();
				f.held = URL.createObjectURL(f.blob);
				img.src = f.held;
				await img.decode();
				f.pic = img;
			}
			dirty = true;
		} catch {
			// the frame was already counted as settled when its fetch ended; a frame that came but cannot
			// be decoded is one more failure, so all frames coming back unreadable still ends in the still
			// layout — but only once no frame is still on its way, as one of those may yet be good
			f.state = 'failed';
			failures++;
			if (settled >= 4 && fetching === 0 && failures >= settled) fail();
		} finally {
			f.decoding = false;
			decodingNow--;
		}
		if (dead) release(f);
	}

	function release(f: Frame) {
		if (f.pic && 'close' in f.pic) f.pic.close();
		if (f.held) URL.revokeObjectURL(f.held);
		f.pic = undefined;
		f.held = undefined;
	}

	function trim() {
		const held: [number, Frame][] = [];
		// the two stills of the opening stay: the page returns to them most often
		for (const f of table) if (f.pic && f.g > SPAN) held.push([Math.abs(f.g - G), f]);
		if (held.length <= CAP) return;
		held.sort((a, b) => b[0] - a[0]);
		for (let i = 0; i < held.length - CAP; i++) release(held[i][1]);
	}

	function around(g: number, ok: (f: Frame) => boolean): [Frame | undefined, Frame | undefined] {
		let lo: Frame | undefined;
		let hi: Frame | undefined;
		for (const f of table) {
			if (!ok(f)) continue;
			if (f.g <= g) lo = f;
			else if (!hi) hi = f;
		}
		return [lo, hi];
	}

	const ready = (f: Frame) => f.state === 'ready';
	const has = (f: Frame) => !!f.pic;

	function want(g: number, ahead: number) {
		const [lo, hi] = around(g, ready);
		if (lo) void decode(lo);
		if (hi) void decode(hi);
		const further = ahead >= 0 ? hi : lo;
		if (further) {
			const [a, b] = around(further.g + (ahead >= 0 ? 0.5 : -0.5), ready);
			const one = ahead >= 0 ? b : a;
			if (one) void decode(one);
		}
	}

	function draw() {
		const [lo, hi] = around(G, has);
		const a = lo ?? hi;
		if (!a?.pic) return;
		const w = canvas.width;
		ctx!.globalAlpha = 1;
		ctx!.drawImage(a.pic, 0, 0, w, w);
		let shown = a.g;
		if (lo && hi?.pic && hi !== lo) {
			const t = Math.min(1, Math.max(0, (G - lo.g) / (hi.g - lo.g)));
			if (t > 0.004) {
				ctx!.globalAlpha = t;
				ctx!.drawImage(hi.pic, 0, 0, w, w);
				ctx!.globalAlpha = 1;
			}
			shown = lo.g + (hi.g - lo.g) * t;
		}
		const tone = toneAt(shown);
		if (tone !== toneNow) {
			toneNow = tone;
			ontone(tone);
		}
		if (!drawn) {
			drawn = true;
			onready();
		}
	}

	function tick(now: number) {
		raf = requestAnimationFrame(tick);
		const dt = Math.min(0.1, (now - last) / 1000);
		last = now;

		let target = pos * SPAN;
		const rest = Number.isInteger(pos);
		if (rest && Math.abs(G - target) <= IDLE + WARM + 1) {
			idleT += dt;
			const swing = (1 - Math.cos((2 * Math.PI * idleT) / IDLE_PERIOD)) / 2;
			target += pos === 0 ? WARM * swing : -IDLE * swing;
		} else idleT = 0;

		const gap = target - G;
		if (Math.abs(gap) > 0.004) {
			G = Math.abs(gap) < 0.02 ? target : G + gap * (1 - Math.exp(-dt / FOLLOW));
			dirty = true;
		}

		pump();
		want(G, gap);
		if (dirty) {
			dirty = false;
			draw();
			trim();
		}
	}

	return {
		set(p) {
			pos = p;
		},
		resize() {
			const css = canvas.offsetWidth || canvas.getBoundingClientRect().width;
			const w = Math.max(1, Math.round(css * Math.min(devicePixelRatio || 1, 2)));
			if (canvas.width !== w) {
				canvas.width = w;
				canvas.height = w;
				ctx.imageSmoothingQuality = 'high';
				dirty = true;
			}
		},
		run(on) {
			if (dead) return;
			if (on && !raf) {
				last = performance.now();
				raf = requestAnimationFrame(tick);
			} else if (!on && raf) {
				cancelAnimationFrame(raf);
				raf = 0;
			}
		},
		destroy() {
			dead = true;
			if (raf) cancelAnimationFrame(raf);
			raf = 0;
			abort.abort();
			for (const f of table) release(f);
		}
	};
}
