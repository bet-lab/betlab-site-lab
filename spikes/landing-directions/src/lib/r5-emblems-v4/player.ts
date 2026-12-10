// Draws the sculpture on a 2D canvas from picture frames, the way the scroll asks for it.
//
// Each change of form is a short film unpacked into frames (media/t1 … t5). The canvas shows the
// frame the scroll position falls on, cross-faded with its neighbour so a slow scroll does not
// step. Every form has a loop of its own (media/h for the opening form, media/l1 … l5 for the
// areas') that plays by the clock while the form rests: a glow swells and eases, a flame sways,
// the air streams. A loop begins on the frame its form's change ends on, once that frame is in
// hand (or is plainly not coming), and it is off the canvas as soon as the playhead has left its
// form.
//
// Frames are fetched coarse to fine, nearest the scroll position first, and only a handful are
// kept decoded at a time.
import { media } from './forms.js';
import { COUNT } from './timeline.js';

/** Source frames in one change of form. */
const SPAN = 96;
/** Source frames in a resting form's loop, and how many it plays per second. */
const LOOP = 96;
const LOOP_RATE = 16;
/** Source frames the playhead may be from a form before that form's loop is off the canvas. */
const LEAVE = 6;
/** Seconds a loop waits for its first frame once other frames of it are in hand. */
const PATIENCE = 1;
/** Seconds the playhead takes to close most of the gap to where the scroll is. */
const FOLLOW = 0.09;
// The three limits below are seconds the player has run, by the clock (not the capped step the
// motion advances by, which falls behind the clock when frames come slowly; and not the time it
// stood stopped). Each is the least that is waited: the player gives up on a frame, after that
// frame's draw, so a picture that has decoded by the first frame past a limit still goes up.
/** Seconds the canvas may stay empty once four frames have come to nothing. */
const GRACE = 3;
/** Seconds the canvas may stay empty at all, whatever has or has not come. */
const STARTUP = 10;
/** Seconds past either limit that what is still on its way is waited for. */
const LAST = 1;

type Pic = ImageBitmap | HTMLImageElement;
type Frame = {
	/** Position on its sequence, in source frames. */
	g: number;
	url: string;
	/** Fetch order within the sequence: 0 first. */
	level: number;
	state: 'new' | 'fetching' | 'ready' | 'failed';
	blob?: Blob;
	pic?: Pic;
	/** An object URL to release with the picture (the fallback decoder's). */
	held?: string;
	decoding?: boolean;
};

export type Player = {
	/** 0…COUNT: the form to show (timeline.ts). */
	set(pos: number): void;
	/** The canvas's box changed. */
	resize(): void;
	/** Start or stop drawing (off screen, hidden tab). */
	run(on: boolean): void;
	destroy(): void;
};

type Options = {
	/** Small frames, for plates up to about 400 CSS px. */
	small: boolean;
	/** The first frame is on the canvas. */
	onready: () => void;
	/** Nothing could be drawn. */
	onfail: () => void;
};

const two = (n: number) => String(n).padStart(2, '0');
const levelOf = (i: number) => (i % 8 === 0 ? 0 : i % 4 === 0 ? 1 : i % 2 === 0 ? 2 : 3);

export function createPlayer(canvas: HTMLCanvasElement, { small, onready, onfail }: Options): Player {
	const ctx = canvas.getContext('2d');
	if (!ctx) {
		onfail();
		return { set() {}, resize() {}, run() {}, destroy() {} };
	}

	const make = (g: number, url: string, i: number): Frame => ({ g, url: media(url), level: levelOf(i), state: 'new' });

	// The changes, end to end: 0 is the opening form, SPAN the first area's, … Each film's first
	// frame repeats the one before it, so it is left out after the first film.
	const table: Frame[] = [];
	for (let k = 1; k <= COUNT; k++) {
		const base = (k - 1) * SPAN;
		for (let i = k === 1 ? 0 : 1; i < 39; i++) table.push(make(base + 2 * i, `t${k}/${small ? 'pa' : 'a'}-${two(i)}.webp`, table.length));
		// the frames a resting form drifts through are kept at full size
		if (small) for (let j = 0; j < 10; j++) table.push(make(base + 78 + 2 * j, `t${k}/pb-${two(j)}.webp`, table.length));
		else for (let j = 0; j < 19; j++) table.push(make(base + 78 + j, `t${k}/b-${two(j)}.webp`, table.length));
	}
	const loopStep = small ? 4 : 2;
	// one loop per form: 0 the opening form's, k the k-th area's
	const loops: Frame[][] = Array.from({ length: COUNT + 1 }, (_, k) =>
		Array.from({ length: LOOP / loopStep }, (_, i) => make(i * loopStep, `${k ? `l${k}` : 'h'}/${small ? 'p' : 'd'}-${two(i)}.webp`, i))
	);

	const frames = [...table, ...loops.flat()];

	// decoded frames kept at once: fewer of the large ones on a touch device, whose memory is the smaller
	const CAP = small ? 20 : matchMedia('(pointer: coarse)').matches ? 8 : 14;
	const abort = new AbortController();
	let dead = false;
	let pos = 0;
	/** Where the playhead is on the table, and on the loop. */
	let G = 0;
	let loopAt = 0;
	/** The form whose loop is on (or fading from) the canvas. */
	let cur = 0;
	/** 0…1: how much of the picture is that loop. */
	let heroMix = 0;
	/** The form whose loop is about to begin (the playhead rests on it or is nearly there), or -1. */
	let coming = -1;
	/** Seconds the loop the playhead rests on has had other frames in hand and not its first. */
	let waited = 0;
	let raf = 0;
	let last = 0;
	/** Seconds the player has run, by the clock, up to `last` (the last frame, or where it was stopped). */
	let ran = 0;
	/** … and up to this moment. */
	const clock = () => ran + (raf ? Math.max(0, performance.now() - last) / 1000 : 0);
	let dirty = true;
	let drawn = false;
	let fetching = 0;
	let decodingNow = 0;
	/** Frames that came to nothing: not fetched, or fetched and not a picture this browser decodes. */
	let lost = 0;
	/** What the player had run when the fourth of them did. */
	let lostAt = 0;
	const lose = () => {
		if (++lost === 4) lostAt = clock();
	};
	/** Frames decoded. */
	let decoded = 0;
	/** Until a frame is on the canvas: the frames that have arrived and not yet been through the decoder. */
	const untried: Frame[] = [];
	/** What the player had run at the frame that found a limit (below) passed; -1: none has been. */
	let overAt = -1;

	/** Nothing more is fetched, decoded or drawn, and the frames are let go. */
	const stop = () => {
		dead = true;
		if (raf) cancelAnimationFrame(raf);
		raf = 0;
		abort.abort();
		for (const f of frames) release(f);
	};
	const fail = () => {
		if (dead || drawn) return;
		stop();
		onfail();
	};
	/** Four frames have come to nothing and nothing is on the canvas: the frames may not be there,
	 * what arrives in their place may not be pictures, or what there is cannot be drawn here. */
	const suspect = () => lost >= 4 && !drawn;
	/** … and none has even decoded: no more frames are asked for. */
	const barred = () => suspect() && decoded === 0;

	/**
	 * Whether to give up, asked once a frame of running, after the draw, while the canvas is empty —
	 * so whatever has decoded, and wherever the playhead has got to, has had its turn first.
	 * `soon`: something in hand may still put a picture up within moments.
	 */
	function verdict(soon: boolean) {
		// suspicion is timed from the moment the fourth frame was lost, not from the frame before it
		const doubt = suspect() ? ran - lostAt : 0;
		// a picture may yet go up: `soon`, or a frame on its way, in the decoder, or arrived and about to be tried
		const near = soon || fetching > 0 || decodingNow > 0 || (suspect() && untried.length > 0);
		if (doubt > GRACE || ran > STARTUP) {
			// Time is up: GRACE seconds under suspicion, STARTUP seconds with or without it. What is
			// still on its way gets LAST seconds more and no longer: a request that neither arrives nor
			// fails is not waited on for ever. Those seconds count from the frame that finds the limit
			// passed, so that a long gap between frames does not use them up unseen.
			if (overAt < 0) overAt = ran;
			if (!near || ran - overAt > LAST) fail();
		} else if (suspect() && !near && (decoded === 0 || !next())) {
			// Before then: nothing is on its way and there is nothing left to ask for — none decoded
			// (no more are asked for), or some did, no use where the playhead is, and every frame is spent.
			fail();
		}
	}

	// ── fetching ────────────────────────────────────────────────────────────────────────────────
	function next(): Frame | undefined {
		let best: Frame | undefined;
		let bestScore = Infinity;
		// the loop of the form the playhead is nearest: ahead of the films' frames once it has arrived
		const near = Math.min(COUNT, Math.max(0, Math.round(G / SPAN)));
		for (const f of loops[near]) {
			if (f.state !== 'new') continue;
			const s = f.level * SPAN + 2 * Math.abs(near * SPAN - G) - 40;
			if (s < bestScore) (best = f), (bestScore = s);
		}
		for (const f of table) {
			if (f.state !== 'new') continue;
			const s = f.level * SPAN + Math.abs(f.g - G);
			if (s < bestScore) (best = f), (bestScore = s);
		}
		return best;
	}

	function pump() {
		while (!dead && fetching < 6 && !barred()) {
			const f = next();
			if (!f) return;
			f.state = 'fetching';
			fetching++;
			fetch(f.url, { signal: abort.signal })
				.then((r) => (r.ok ? r.blob() : Promise.reject(new Error(String(r.status)))))
				.then((blob) => {
					f.blob = blob;
					f.state = 'ready';
					if (!drawn) untried.push(f);
				})
				.catch(() => {
					f.state = 'failed';
					lose();
				})
				.finally(() => {
					fetching--;
				});
		}
	}

	// ── decoding ────────────────────────────────────────────────────────────────────────────────
	async function decode(f: Frame) {
		if (dead || f.pic || f.decoding || !f.blob || decodingNow >= 4) return;
		const waiting = untried.indexOf(f);
		if (waiting >= 0) untried.splice(waiting, 1);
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
			decoded++;
			dirty = true;
		} catch {
			// it arrived and is not a picture: the frame is out, and its bytes are let go
			f.state = 'failed';
			f.blob = undefined;
			release(f);
			lose();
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

	const loopGap = (g: number) => {
		const d = Math.abs(g - loopAt) % LOOP;
		return Math.min(d, LOOP - d);
	};

	function trim() {
		const held: [number, Frame][] = [];
		for (const f of table) if (f.pic) held.push([Math.abs(f.g - G) + (heroMix >= 1 ? 4 : 0), f]);
		// the loop on the canvas, by distance from the frame playing; the first frames of the loop about
		// to begin stay in hand (dropped, they would be decoded again every frame); other loops' go first
		for (const [k, loop] of loops.entries())
			for (const f of loop) if (f.pic) held.push([k === cur && heroMix > 0 ? loopGap(f.g) : k === coming ? f.g : 1e6, f]);
		if (held.length <= CAP) return;
		held.sort((a, b) => b[0] - a[0]);
		for (let i = 0; i < held.length - CAP; i++) release(held[i][1]);
	}

	// ── picking frames ──────────────────────────────────────────────────────────────────────────
	/** The frames either side of `g` that pass `ok`; `wrap` ties the sequence's ends together. */
	function around(list: Frame[], g: number, ok: (f: Frame) => boolean, wrap = 0): [Frame | undefined, Frame | undefined] {
		let lo: Frame | undefined;
		let hi: Frame | undefined;
		for (const f of list) {
			if (!ok(f)) continue;
			if (f.g <= g) lo = f;
			else if (!hi) hi = f;
		}
		if (wrap && list.length) {
			// past the last frame the loop runs on into its first
			if (!hi) hi = list.find(ok);
			if (!lo) lo = [...list].reverse().find(ok);
		}
		return [lo, hi];
	}

	const span = (a: Frame, b: Frame, g: number, wrap = 0) => {
		let d = b.g - a.g;
		let t = g - a.g;
		if (wrap) {
			if (d <= 0) d += wrap;
			if (t < 0) t += wrap;
		}
		return d > 0 ? Math.min(1, Math.max(0, t / d)) : 0;
	};

	const ready = (f: Frame) => f.state === 'ready';
	const has = (f: Frame) => !!f.pic;

	function want(list: Frame[], g: number, ahead: number, wrap = 0) {
		const [lo, hi] = around(list, g, ready, wrap);
		if (lo) void decode(lo);
		if (hi) void decode(hi);
		// and the one after, in the direction of travel
		const further = ahead >= 0 ? hi : lo;
		if (further) {
			const [a, b] = around(list, further.g + (ahead >= 0 ? 0.5 : -0.5), ready, wrap);
			const one = ahead >= 0 ? b : a;
			if (one) void decode(one);
		}
	}

	// ── drawing ─────────────────────────────────────────────────────────────────────────────────
	function pair(list: Frame[], g: number, alpha: number, wrap = 0): boolean {
		const [lo, hi] = around(list, g, has, wrap);
		const a = lo ?? hi;
		if (!a?.pic || !ctx) return false;
		const w = canvas.width;
		ctx.globalAlpha = alpha;
		ctx.drawImage(a.pic, 0, 0, w, w);
		if (lo && hi?.pic && hi !== lo) {
			const t = span(lo, hi, g, wrap);
			if (t > 0.004) {
				ctx.globalAlpha = alpha * t;
				ctx.drawImage(hi.pic, 0, 0, w, w);
			}
		}
		ctx.globalAlpha = 1;
		return true;
	}

	function draw() {
		// the loop thins out with the playhead's distance from its form as well as by the clock, so a
		// quick scroll does not carry one form's loop over the change to the next
		const mix = heroMix * Math.max(0, 1 - Math.abs(G - cur * SPAN) / LEAVE);
		let any = false;
		if (mix < 1) any = pair(table, G, 1);
		if (mix > 0) {
			const did = pair(loops[cur], loopAt, any ? mix : 1, LOOP);
			if (!did && !any) any = pair(table, G, 1);
			any ||= did;
		}
		if (any && !drawn) {
			drawn = true;
			untried.length = 0;
			onready();
		}
	}

	function tick(now: number) {
		raf = requestAnimationFrame(tick);
		const real = Math.max(0, (now - last) / 1000);
		const dt = Math.min(0.1, real);
		ran += real;
		// the first frame after a restart may be stamped a little before it: the clock is not wound back
		// over the stop, to be counted a second time
		if (now > last) last = now;

		const target = pos * SPAN;
		// the playhead has left the form: its loop is off the canvas, however quickly that was
		if (heroMix > 0 && Math.abs(G - cur * SPAN) >= LEAVE) {
			heroMix = 0;
			dirty = true;
		}
		// the playhead has arrived on a form: its loop takes over, from the frame the change ended on
		const there = Math.abs(G - target) < 1;
		const rest = Number.isInteger(pos) && there;
		if (heroMix === 0) {
			loopAt = 0;
			if (rest) cur = pos;
		}
		// … once that frame is in hand: a loop that arrives late starts at its start, not part-way in.
		// A first frame that failed, or that is still not here a while after the rest of its loop, is
		// not waited for: the loop starts at its start with the frames there are.
		const first = loops[cur][0];
		const others = !has(first) && loops[cur].some(has);
		waited = others && heroMix === 0 && rest && cur === pos ? waited + dt : 0;
		// (nor is it while the canvas is empty and time is short: there is no picture to cut into)
		const hurry = !drawn && (suspect() || overAt >= 0);
		const begun = heroMix > 0 || has(first) || (others && (first.state === 'failed' || waited > PATIENCE || hurry));
		const hero = rest && cur === pos && begun;
		let mix = Math.min(1, Math.max(0, heroMix + (hero ? dt / 0.35 : -dt / 0.2)));
		// a loop that begins has begun to fade in even on a frame that advanced by nothing (the first after
		// a restart may): while the canvas is empty, that is enough for it to be drawn
		if (hero && !drawn && mix === 0) mix = 0.001;
		if (mix !== heroMix) dirty = true;
		heroMix = mix;
		if (heroMix > 0) {
			loopAt = (loopAt + dt * LOOP_RATE) % LOOP;
			dirty = true;
		}

		const gap = target - G;
		if (Math.abs(gap) > 0.004) {
			G = Math.abs(gap) < 0.02 ? target : G + gap * (1 - Math.exp(-dt / FOLLOW));
			dirty = true;
		}

		// the loop the playhead rests on or is about to arrive on, until it begins: its first frames
		// are decoded ahead and kept
		coming = heroMix === 0 && Number.isInteger(pos) && Math.abs(gap) < SPAN / 2 ? pos : -1;

		pump();
		// the frames wanted where the playhead is take the decoder first
		if (heroMix < 1 || !drawn) want(table, G, gap);
		if (heroMix > 0) want(loops[cur], loopAt, 1, LOOP);
		else if (coming >= 0) want(loops[coming], 0, 1, LOOP);
		// under suspicion whatever else has arrived is tried too, wherever it lies: frames that are not
		// pictures are found out rather than waited on
		if (suspect()) for (const f of [...untried]) void decode(f);
		if (dirty) {
			dirty = false;
			draw();
			trim();
		}
		// a playhead that was still on its way to where the scroll is when this frame began (the loop
		// takes over a frame after it arrives), or a loop about to begin, may yet draw
		if (!drawn) verdict(!there || waited > 0);
	}

	return {
		set(p) {
			pos = p;
		},
		resize() {
			const box = canvas.getBoundingClientRect();
			// the plate may be scaled down on its way into the row: size the canvas for its full box
			const css = canvas.offsetWidth || box.width;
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
				// what it ran since the last frame still counts
				ran = clock();
				cancelAnimationFrame(raf);
				raf = 0;
			}
		},
		destroy: stop
	};
}
