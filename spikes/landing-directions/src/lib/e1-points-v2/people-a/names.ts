// One name on a page, drawn in its own canvas that sits in the page's flow (so it scrolls with the
// text around it, in every engine, without a frame of lag). The real name stays in the document,
// transparent, for reading aloud, selecting and finding; the canvas only draws it.
//
// A name is lit while it is pointed at or focused (and always at the head of a profile): its dots
// rise a little toward the reader and take the person's lights. Some dots flicker slowly, like
// windows at night. While a name is on its way from one page to the next it is held: its own canvas
// is empty and the dots are in the sky above the page (roster.ts).
import type { Person } from '#lib/site/people.js';
import type { TopicId } from '#lib/site/topics.js';
import { clock, dotAt, FAMILY, hash, lightsOf, onTick, paint, reducedMotion, sample, Scratch, WEIGHT, type Drawn, type Dots, type Look, type RGB } from './dots.js';

export type Kind = 'list' | 'head' | 'other';

/** A name's dots in window coordinates, as they are drawn at one moment. */
export type Part = {
	n: number;
	/** font size of the name */
	s: number;
	x: Float32Array;
	y: Float32Array;
	r: Float32Array;
	/** rgba, 0..1, four per dot */
	c: Float32Array;
	/** place along and across the name (0..1) */
	u: Float32Array;
	v: Float32Array;
};

/** Device pixels per CSS pixel, capped: the dots are soft, three is plenty. */
export const density = () => Math.min(3, Math.max(1, devicePixelRatio || 1));

export class NameDots {
	readonly slug: string;
	readonly palette: RGB[];
	readonly areas: TopicId[];
	dots: Dots | null = null;
	held = false;
	/** the name could not be read into dots and stays in its letters */
	bare = false;
	/** asked for by the roster once the dots exist, or once it is known there will be none */
	onReady: (() => void) | null = null;

	private g: CanvasRenderingContext2D | null;
	private bleed = 0;
	private look: Look;
	private litTo: number;
	private lensTo = 0;
	private emphTo = 0;
	private dimTo = 0;
	private visible = false;
	private stop: (() => void) | null = null;
	private scratch = new Scratch();
	private size = 0;
	private dpr = 1;
	private dead = false;
	/** a read that failed is tried again a few times, further apart each time */
	private retries = 0;
	private retry: ReturnType<typeof setTimeout> | undefined;
	private io: IntersectionObserver;
	private ro: ResizeObserver;
	private surface: HTMLElement;

	constructor(
		readonly person: Person,
		readonly kind: Kind,
		readonly box: HTMLElement,
		private canvas: HTMLCanvasElement
	) {
		this.slug = person.slug;
		const lights = lightsOf(person);
		this.palette = lights.colors;
		this.areas = lights.areas;
		this.litTo = kind === 'head' ? 1 : 0;
		this.look = { lit: this.litTo, rise: this.kind === 'head' ? 0.22 : 1, move: reducedMotion() ? 0 : 1, lensX: 0, lensY: 0, lens: 0, emph: 0, emphA: 0, dim: 0, t: clock(), flicker: 0 };
		this.g = canvas.getContext('2d');
		// no canvas to draw in: the name stays in its letters
		if (!this.g) this.goBare();
		// the pointer counts over the whole link (or the head) the name belongs to
		this.surface = box.closest<HTMLElement>('a, [data-pa-lens]') ?? box;
		this.surface.addEventListener('pointermove', this.onMove);
		this.surface.addEventListener('pointerleave', this.onLeave);
		this.io = new IntersectionObserver(([e]) => {
			this.visible = e.isIntersecting;
			// a name still in its letters tries its dots again as it comes into view
			if (this.visible && this.bare) this.measure();
			this.wake();
		});
		this.io.observe(box);
		this.ro = new ResizeObserver(() => this.measure());
		this.ro.observe(box);
	}

	/** Reads the dots once the type is there. */
	async start() {
		// no canvas: the letters stand as they are, and the name never travels
		if (!this.g) return this.onReady?.();
		const s = parseFloat(getComputedStyle(this.box).fontSize) || 16;
		try {
			await document.fonts.load(`${WEIGHT} ${s}px ${FAMILY}`, this.person.name);
		} catch {
			// the fallback type is read instead
		}
		if (this.dead) return;
		this.measure(true);
	}

	get ready() {
		return !!this.dots;
	}
	/** the dots are read, or it is known there will be none */
	get settled() {
		return !!this.dots || this.bare;
	}

	private goBare() {
		this.bare = true;
		this.box.classList.add('bare');
	}

	/** Reads again a little later (0.5, 1.5, 4.5, 13.5 s after the reads that failed). */
	private later() {
		if (this.dead || this.retry !== undefined || this.retries >= 4) return;
		this.retry = setTimeout(() => {
			this.retry = undefined;
			this.measure();
		}, 500 * 3 ** this.retries++);
	}

	private measure(first = false) {
		// before the first read only start() reads; a name in its letters is read again when asked
		if (this.dead || !this.g || (!first && !this.dots && !this.bare)) return;
		const s = parseFloat(getComputedStyle(this.box).fontSize) || 16;
		const dpr = density();
		if (s === this.size && dpr === this.dpr && this.dots) return;
		const dots = sample(this.person.name, s, this.palette.length, hash(this.slug));
		if (!dots) {
			// the browser gives the type back blank or scrambled: a name already drawn keeps its
			// dots at the old size; a name never drawn stays in its letters. Either is read again later.
			if (!this.dots) {
				this.goBare();
				if (first) this.onReady?.();
			}
			this.later();
			return;
		}
		clearTimeout(this.retry);
		this.retry = undefined;
		this.retries = 0;
		if (this.bare) {
			this.bare = false;
			this.box.classList.remove('bare');
		}
		this.size = s;
		this.dpr = dpr;
		this.dots = dots;
		this.bleed = Math.ceil(0.32 * s);
		const w = this.dots.w + 2 * this.bleed;
		const h = this.dots.h + 2 * this.bleed;
		this.canvas.style.left = this.canvas.style.top = `${-this.bleed}px`;
		this.canvas.style.width = `${w}px`;
		this.canvas.style.height = `${h}px`;
		this.canvas.width = Math.round(w * dpr);
		this.canvas.height = Math.round(h * dpr);
		this.box.classList.add('drawn');
		this.draw();
		this.wake();
		if (first) this.onReady?.();
	}

	// ---- what the page asks for ----
	setLit(on: boolean) {
		if (this.kind === 'head') return;
		this.litTo = on ? 1 : 0;
		this.wake();
	}
	/** steps back while another name is lit */
	setDim(on: boolean) {
		this.dimTo = on ? 1 : 0;
		this.wake();
	}
	/** brings the dots of one of the person's areas forward (null: none) */
	setEmph(id: TopicId | null) {
		const k = id ? this.areas.indexOf(id) + 1 : 0;
		this.emphTo = k;
		if (k) this.look.emph = k;
		this.wake();
	}
	private onMove = (e: PointerEvent) => {
		if (e.pointerType !== 'mouse') return;
		const r = this.box.getBoundingClientRect();
		this.look.lensX = e.clientX - r.left;
		this.look.lensY = e.clientY - r.top;
		this.lensTo = 1;
		this.wake();
	};
	private onLeave = () => {
		this.lensTo = 0;
		this.wake();
	};

	/** Held: the canvas is empty while the name's dots are elsewhere. */
	hold(on: boolean) {
		this.held = on;
		this.canvas.style.visibility = on ? 'hidden' : '';
		if (!on) this.draw();
		this.wake();
	}
	/** The dots have arrived: shown as they were drawn in the sky, then on to the name's own state. */
	land(lit: number) {
		this.look.lit = lit;
		this.look.lens = 0;
		this.look.dim = 0;
		this.hold(false);
	}
	/** whether a part of the name is in the window */
	inView() {
		const r = this.box.getBoundingClientRect();
		return r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth && r.width > 0;
	}
	rect() {
		return this.box.getBoundingClientRect();
	}
	/** what the name rests at, by itself */
	get restLit() {
		return this.litTo;
	}

	/** The dots as they are drawn now, in window coordinates. */
	capture(): Part {
		this.look.t = clock();
		return this.part(this.look);
	}
	/** The dots as they will be drawn at `lit` at time `t` (no pointer), in window coordinates. */
	target(lit: number, t: number): Part {
		return this.part({ lit, rise: this.look.rise, move: reducedMotion() ? 0 : 1, lensX: 0, lensY: 0, lens: 0, emph: 0, emphA: 0, dim: 0, t, flicker: reducedMotion() ? 0 : 1 });
	}
	private part(look: Look): Part {
		const d = this.dots!;
		const r = this.box.getBoundingClientRect();
		const n = d.n;
		const p: Part = {
			n,
			s: d.s,
			x: new Float32Array(n),
			y: new Float32Array(n),
			r: new Float32Array(n),
			c: new Float32Array(n * 4),
			u: new Float32Array(n),
			v: new Float32Array(n)
		};
		const out: Drawn = { x: 0, y: 0, r: 0, c: [0, 0, 0], a: 0 };
		for (let i = 0; i < n; i++) {
			dotAt(d, i, look, this.palette, out);
			p.x[i] = r.left + out.x;
			p.y[i] = r.top + out.y;
			p.r[i] = out.r;
			p.c[i * 4] = out.c[0] / 255;
			p.c[i * 4 + 1] = out.c[1] / 255;
			p.c[i * 4 + 2] = out.c[2] / 255;
			p.c[i * 4 + 3] = out.a;
			p.u[i] = d.x[i] / d.w;
			p.v[i] = d.y[i] / d.h;
		}
		return p;
	}

	// ---- drawing ----
	private draw() {
		const g = this.g;
		const d = this.dots;
		if (!g || !d) return;
		g.setTransform(1, 0, 0, 1, 0, 0);
		g.clearRect(0, 0, this.canvas.width, this.canvas.height);
		if (this.held) return;
		g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
		paint(g, d, this.look, this.palette, -this.bleed, -this.bleed, this.scratch);
	}

	/** Runs the clock while there is something to change on screen. */
	private wake() {
		if (this.dead) return;
		const want = this.visible && !this.held && !!this.dots;
		if (want && !this.stop) this.stop = onTick(this.tick);
		else if (!want && this.stop) {
			this.stop();
			this.stop = null;
		}
	}

	private tick = (t: number, dt: number) => {
		const look = this.look;
		const calm = reducedMotion();
		const k = calm ? 1 : 1 - Math.exp(-dt / 0.15);
		const before = look.lit + look.lens + look.emphA + look.dim;
		look.lit += (this.litTo - look.lit) * k;
		look.lens += (this.lensTo - look.lens) * (calm ? 1 : 1 - Math.exp(-dt / 0.2));
		look.emphA += ((this.emphTo ? 1 : 0) - look.emphA) * k;
		look.dim += (this.dimTo - look.dim) * k;
		if (calm) look.lens = 0;
		const move = calm ? 0 : 1;
		const moved = move !== look.move;
		look.move = move;
		look.t = t;
		look.flicker = calm ? 0 : 1;
		const moving = moved || Math.abs(look.lit + look.lens + look.emphA + look.dim - before) > 1e-4;
		if (moving || look.flicker) this.draw();
		// a still name with nothing changing sleeps until asked again
		if (!moving && !look.flicker && this.stop) {
			this.draw();
			this.stop();
			this.stop = null;
		}
	};

	destroy() {
		this.dead = true;
		clearTimeout(this.retry);
		this.retry = undefined;
		this.stop?.();
		this.stop = null;
		this.io.disconnect();
		this.ro.disconnect();
		this.surface.removeEventListener('pointermove', this.onMove);
		this.surface.removeEventListener('pointerleave', this.onLeave);
		this.canvas.width = this.canvas.height = 0;
		this.onReady = null;
	}
}
