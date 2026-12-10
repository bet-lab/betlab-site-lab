// The People pages as one place: the names on the page, and the sky above the page where a name's
// dots travel from one page to the next. Pressing a name in the list sends its dots up out of the
// list and down into the head of the person's page; going back sends them home; going from one
// person to another lets one name's dots resettle as the other's. When the pages first open the
// names gather out of loose dots. With reduced motion none of this moves: pages change at once.
//
// The sky is one WebGL canvas fixed over the window. The site's frame cross-fades pages with a view
// transition; between two People pages that transition is skipped (Frame.svelte), because Safari
// shows a frozen picture of the canvas while it runs and the travelling name would vanish for a
// third of a second. The People pages fade their own text in instead.
import type { AfterNavigate, BeforeNavigate, OnNavigate } from '$app/navigation';
import { getContext, setContext } from 'svelte';
import { read } from '../context.js';
import { clock, onTick, random, reducedMotion } from './dots.js';
import { density, type Kind, type NameDots, type Part } from './names.js';

/** the folder of these pages under the site's root */
export const HOME = 'people-a/';

/** Which People page an address is: the list (slug null) or a person's page; undefined: neither. */
export const placeOf = (url: URL | null | undefined): { slug: string | null } | undefined => {
	if (!url) return undefined;
	const m = read(url.pathname).path.match(/^people-a\/(?:([a-z-]+)\/)?$/);
	return m ? { slug: m[1] ?? null } : undefined;
};

type Style = 'fly' | 'morph' | 'gather';
type Arrival = { src: Part | null; lit: number; style: Style };

const KEY = Symbol('e1v2-people-a');
export const setRoster = (r: Roster) => setContext(KEY, r);
export const getRoster = () => getContext<Roster | undefined>(KEY);

export class Roster {
	private names = new Set<NameDots>();
	private sky: Sky | null = null;
	private arriving = new Map<NameDots, Arrival>();
	private pending: { kind: Kind; slug: string; src: Part | null; from: NameDots | null; style: Style } | null = null;
	/** the pages have just opened: the names on screen gather */
	private opening = true;
	/** the navigation has finished (scroll set, focus moved) */
	private settled = false;
	private listScroll: number | null = null;
	/** the site's cross-fade is skipped for the change of page about to start */
	private skip = false;
	/** the reader last used a pointer (not keys): the list's focus ring stays quiet on the way back */
	private byPointer = false;

	/** The sky's canvas, given by the frame. */
	attach(canvas: HTMLCanvasElement) {
		this.sky = Sky.create(canvas);
		const pointer = () => (this.byPointer = true);
		const keys = () => {
			this.byPointer = false;
			for (const el of document.querySelectorAll<HTMLElement>('[data-pa-quiet]')) delete el.dataset.paQuiet;
		};
		addEventListener('pointerdown', pointer, true);
		addEventListener('keydown', keys, true);
		// motion reduced while names are on their way: everything arrives at once
		const motion = matchMedia('(prefers-reduced-motion: reduce)');
		const calm = () => {
			if (!motion.matches) return;
			this.sky?.finish();
			for (const [nd, a] of this.arriving) nd.land(a.lit);
			this.arriving.clear();
		};
		motion.addEventListener('change', calm);
		return () => {
			motion.removeEventListener('change', calm);
			removeEventListener('pointerdown', pointer, true);
			removeEventListener('keydown', keys, true);
			this.sky?.destroy();
			this.sky = null;
		};
	}

	register(nd: NameDots) {
		this.names.add(nd);
		nd.onReady = () => this.ready(nd);
		const p = this.pending;
		if (p && nd.kind === p.kind && nd.slug === p.slug) {
			nd.hold(true);
			this.arriving.set(nd, { src: p.src, lit: 1, style: p.style });
			this.pending = null;
		} else if (this.opening && this.sky && !reducedMotion()) {
			nd.hold(true);
			this.arriving.set(nd, { src: null, lit: nd.restLit, style: 'gather' });
		}
		return () => {
			this.names.delete(nd);
			this.arriving.delete(nd);
			this.sky?.forget(nd);
		};
	}

	private find(kind: Kind, slug?: string | null) {
		for (const nd of this.names) if (nd.kind === kind && (slug == null || nd.slug === slug) && nd.ready) return nd;
		return undefined;
	}

	/** Before a change of page (beforeNavigate): between two People pages the names travel instead of the page fading. */
	plan(nav: BeforeNavigate) {
		const from = placeOf(nav.from?.url);
		const to = placeOf(nav.to?.url);
		this.skip = !!(from && to && from.slug !== to.slug && this.sky && !reducedMotion());
	}
	/** Asked once by the view transition that starts the change of page. */
	takeSkip() {
		const s = this.skip;
		this.skip = false;
		return s;
	}

	/** A People page is being left (onNavigate): the name that travels leaves its place for the sky. */
	navigate(nav: OnNavigate) {
		this.settled = false;
		this.opening = false;
		// what was still on its way arrives at once
		this.sky?.finish();
		for (const [nd, a] of this.arriving) nd.land(a.lit);
		this.arriving.clear();
		this.pending = null;

		const from = placeOf(nav.from?.url);
		const to = placeOf(nav.to?.url);
		if (from && from.slug === null) this.listScroll = scrollY;
		if (!to || !this.sky || reducedMotion()) return;
		// the same page in the other language: nothing travels
		if (from && from.slug === to.slug) return;
		const kind: Kind = to.slug ? 'head' : 'list';
		const slug = to.slug ?? from?.slug;
		if (!slug) return;

		const seen = (nd: NameDots | undefined) => (nd && nd.inView() ? nd : undefined);
		let src: NameDots | undefined;
		let style: Style = 'fly';
		if (to.slug) {
			src = seen(this.find('other', to.slug)) ?? seen(this.find('list', to.slug));
			if (!src) {
				src = seen(this.find('head'));
				style = 'morph';
			}
		} else src = seen(this.find('head', slug));
		const part = src ? src.capture() : null;
		if (src && part) {
			src.hold(true);
			this.sky.still(part);
		} else style = 'gather';
		this.pending = { kind, slug, src: part, from: src ?? null, style };
	}

	/** A People page has opened (afterNavigate): the list is where it was, and the names come in. */
	arrived(nav: AfterNavigate) {
		const from = placeOf(nav.from?.url);
		const to = placeOf(nav.to?.url);
		if (to && to.slug === null && from?.slug) {
			if (nav.type !== 'popstate' && this.listScroll !== null) scrollTo({ top: this.listScroll, behavior: 'instant' });
			const link = document.querySelector<HTMLElement>(`[data-pa-person="${from.slug}"]`);
			if (link) {
				const r = link.getBoundingClientRect();
				const top = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 80;
				if (r.top < top || r.bottom > innerHeight) scrollBy({ top: r.top - top - 24, behavior: 'instant' });
				// the person's link takes the focus, so the keys go on from there; a pointer needs no ring
				if (this.byPointer) {
					link.dataset.paQuiet = '';
					link.addEventListener('blur', () => delete link.dataset.paQuiet, { once: true });
				}
				link.focus({ preventScroll: true });
			}
		}
		// a name that left but has nowhere to go comes back
		const p = this.pending;
		if (p) {
			this.sky?.dropStill();
			if (p.from && this.names.has(p.from)) p.from.hold(false);
			this.pending = null;
		}
		this.settled = true;
		this.opening = false;
		this.skip = false;
		for (const nd of [...this.arriving.keys()]) if (nd.settled) this.launch(nd);
	}

	private ready(nd: NameDots) {
		if (this.settled && this.arriving.has(nd)) this.launch(nd);
	}

	private launch(nd: NameDots) {
		const a = this.arriving.get(nd);
		this.arriving.delete(nd);
		if (!a) return;
		if (!this.sky || reducedMotion() || !nd.ready || !nd.inView()) {
			// nothing travels (or the name stays in its letters): the picture of the name that left goes with it
			if (a.src) this.sky?.dropStill();
			return nd.land(a.lit);
		}
		this.sky.fly(a.src, nd, a.lit, a.style);
	}
}

// ---- the sky ----

const VERT = /* glsl */ `#version 300 es
precision highp float;
layout(location = 0) in vec4 aPos;   // from xy, to xy (window CSS px; "to" as measured when the flight began)
layout(location = 1) in vec4 aCtl;   // the two handles of the path, relative to its ends
layout(location = 2) in vec4 aCol0;  // rgba at the start
layout(location = 3) in vec4 aCol1;  // rgba at the end
layout(location = 4) in vec4 aTim;   // delay, duration (s), radius at the start, at the end
uniform vec2 uRes;
uniform float uDpr;
uniform float uT;
uniform vec2 uShift;                 // how far the name's place has moved since (the page scrolled)
out vec4 vCol;
out float vPx;
// sets off at once (the speed peaks a third of the way) and lands softly: a name answers the press
// without a pause, and settles slowly into its place
float ease(float t) { float u = 1.0 - t; return 1.0 - u * u * u * (1.0 + 3.0 * t); }
void main() {
	float t = clamp((uT - aTim.x) / aTim.y, 0.0, 1.0);
	float e = ease(t);
	vec2 p0 = aPos.xy;
	vec2 p3 = aPos.zw + uShift;
	vec2 p1 = p0 + aCtl.xy;
	vec2 p2 = p3 + aCtl.zw;
	float u = 1.0 - e;
	vec2 p = u * u * u * p0 + 3.0 * u * u * e * p1 + 3.0 * u * e * e * p2 + e * e * e * p3;
	// a dot swells a little on the way and settles at its size
	float r = mix(aTim.z, aTim.w, e) * (1.0 + 0.45 * sin(3.14159265 * e));
	vCol = mix(aCol0, aCol1, smoothstep(0.08, 0.92, t));
	float px = 2.0 * r * uDpr + 1.0;
	vPx = px;
	gl_PointSize = px;
	gl_Position = vec4(p.x / uRes.x * 2.0 - 1.0, 1.0 - p.y / uRes.y * 2.0, 0.0, 1.0);
}`;

const FRAG = /* glsl */ `#version 300 es
precision highp float;
in vec4 vCol;
in float vPx;
out vec4 outColor;
void main() {
	float d = length(gl_PointCoord - 0.5) * vPx;
	float a = vCol.a * clamp((vPx - 1.0) * 0.5 + 0.5 - d, 0.0, 1.0);
	outColor = vec4(vCol.rgb * a, a);
}`;

type Flight = {
	vao: WebGLVertexArrayObject;
	buf: WebGLBuffer;
	n: number;
	/** when it set off (s); a still waits at its start */
	t0: number;
	/** how long until every dot has arrived (s) */
	T: number;
	nd: NameDots | null;
	x0: number;
	y0: number;
	lit: number;
};

const FLOATS = 20;

class Sky {
	private flights: Flight[] = [];
	private stop: (() => void) | null = null;
	private w = 0;
	private h = 0;
	private dpr = 1;
	private uRes: WebGLUniformLocation | null;
	private uDpr: WebGLUniformLocation | null;
	private uT: WebGLUniformLocation | null;
	private uShift: WebGLUniformLocation | null;
	private lost = false;
	private onResize = () => this.resize();
	private onLost = (e: Event) => {
		e.preventDefault();
		this.lost = true;
		for (const f of this.flights) f.nd?.land(f.lit);
		this.flights = [];
	};

	static create(canvas: HTMLCanvasElement) {
		const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false });
		if (!gl) return null;
		try {
			return new Sky(canvas, gl);
		} catch {
			return null;
		}
	}

	private prog: WebGLProgram;

	private constructor(
		private canvas: HTMLCanvasElement,
		private gl: WebGL2RenderingContext
	) {
		const shader = (type: number, src: string) => {
			const s = gl.createShader(type)!;
			gl.shaderSource(s, src);
			gl.compileShader(s);
			if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? 'shader');
			return s;
		};
		const prog = gl.createProgram()!;
		const vs = shader(gl.VERTEX_SHADER, VERT);
		const fs = shader(gl.FRAGMENT_SHADER, FRAG);
		gl.attachShader(prog, vs);
		gl.attachShader(prog, fs);
		gl.linkProgram(prog);
		if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) ?? 'program');
		gl.deleteShader(vs);
		gl.deleteShader(fs);
		this.prog = prog;
		this.uRes = gl.getUniformLocation(prog, 'uRes');
		this.uDpr = gl.getUniformLocation(prog, 'uDpr');
		this.uT = gl.getUniformLocation(prog, 'uT');
		this.uShift = gl.getUniformLocation(prog, 'uShift');
		gl.enable(gl.BLEND);
		gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
		canvas.addEventListener('webglcontextlost', this.onLost);
		addEventListener('resize', this.onResize);
		this.resize();
	}

	private resize() {
		this.dpr = density();
		this.w = innerWidth;
		this.h = innerHeight;
		this.canvas.width = Math.round(this.w * this.dpr);
		this.canvas.height = Math.round(this.h * this.dpr);
		if (this.flights.length) this.render(clock());
	}

	private upload(data: Float32Array, n: number) {
		const gl = this.gl;
		const vao = gl.createVertexArray()!;
		const buf = gl.createBuffer()!;
		gl.bindVertexArray(vao);
		gl.bindBuffer(gl.ARRAY_BUFFER, buf);
		gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
		for (let a = 0; a < 5; a++) {
			gl.enableVertexAttribArray(a);
			gl.vertexAttribPointer(a, 4, gl.FLOAT, false, FLOATS * 4, a * 16);
		}
		gl.bindVertexArray(null);
		return { vao, buf, n };
	}

	/** Holds a name's dots where they are while the next page is made. */
	still(src: Part) {
		if (this.lost) return;
		this.dropStill();
		const d = new Float32Array(src.n * FLOATS);
		for (let i = 0; i < src.n; i++) {
			const o = i * FLOATS;
			d[o] = d[o + 2] = src.x[i];
			d[o + 1] = d[o + 3] = src.y[i];
			for (let c = 0; c < 4; c++) d[o + 8 + c] = d[o + 12 + c] = src.c[i * 4 + c];
			d[o + 16] = 1e6;
			d[o + 17] = 1;
			d[o + 18] = d[o + 19] = src.r[i];
		}
		this.flights.push({ ...this.upload(d, src.n), t0: -1, T: 0, nd: null, x0: 0, y0: 0, lit: 0 });
		this.render(clock());
	}

	dropStill() {
		this.flights = this.flights.filter((f) => {
			if (f.t0 >= 0) return true;
			this.free(f);
			return false;
		});
		if (!this.flights.length) this.render(clock());
	}

	/** Sends dots from `src` (or from loose dots around the name) into the name, which is held meanwhile. */
	fly(src: Part | null, nd: NameDots, lit: number, style: Style) {
		if (this.lost) return nd.land(lit);
		this.dropStill();
		const rand = random((Math.random() * 2 ** 31) | 0);
		const gauss = () => (rand() + rand() + rand() - 1.5) * 1.15;
		const T = style === 'gather' ? 1.0 : style === 'morph' ? 0.95 : 1.15;
		const dst = nd.target(lit, clock() + T);
		const box = nd.rect();
		const s = dst.s;
		let a: Part;
		if (src) a = src;
		else {
			// loose dots a little away from the name, drifting in
			a = { ...dst, x: dst.x.slice(), y: dst.y.slice(), r: dst.r.slice(), c: dst.c.slice() };
			for (let i = 0; i < a.n; i++) {
				a.x[i] += gauss() * 0.2 * s;
				a.y[i] += gauss() * 0.16 * s + 0.1 * s;
				a.r[i] *= 0.7;
				a.c[i * 4 + 3] = 0;
			}
		}
		// pair the dots from left to right, so the name keeps its reading order on the way
		const byX = (p: Part) => Array.from({ length: p.n }, (_, i) => i).sort((i, j) => p.u[i] - p.u[j] || p.v[i] - p.v[j]);
		const si = byX(a);
		const di = byX(dst);
		const K = Math.max(a.n, dst.n);
		const d = new Float32Array(K * FLOATS);
		let end = 0;
		for (let k = 0; k < K; k++) {
			const ks = Math.floor((k * a.n) / K);
			const kd = Math.floor((k * dst.n) / K);
			const firstS = k === 0 || ks !== Math.floor(((k - 1) * a.n) / K);
			const firstD = k === 0 || kd !== Math.floor(((k - 1) * dst.n) / K);
			const i = si[ks];
			const j = di[kd];
			const o = k * FLOATS;
			const x0 = a.x[i];
			const y0 = a.y[i];
			const x1 = dst.x[j];
			const y1 = dst.y[j];
			d[o] = x0;
			d[o + 1] = y0;
			d[o + 2] = x1;
			d[o + 3] = y1;
			const u = a.u[i];
			const v = a.v[i];
			let delay: number;
			let dur: number;
			if (style === 'fly') {
				// up out of the old place in a stream, letter after letter, and down into the new one
				const dx = x1 - x0;
				const dy = y1 - y0;
				const len = Math.hypot(dx, dy) || 1;
				const nx = -dy / len;
				const ny = dx / len;
				const arc = (0.16 + 0.1 * Math.sin(Math.PI * u)) * len + 0.3 * s;
				const wide = (v - 0.5) * 0.5 * s + gauss() * 0.05 * len;
				d[o + 4] = dx * 0.16 + nx * wide;
				d[o + 5] = -arc + ny * wide;
				d[o + 6] = -dx * 0.2 + gauss() * 0.04 * len;
				d[o + 7] = -0.18 * len - 0.25 * s + gauss() * 0.03 * len;
				// going home the name leaves faster: the list is already there to land in
				delay = (nd.kind === 'list' ? 0.18 : 0.3) * u + 0.06 * rand();
				dur = 0.66 + 0.12 * rand();
			} else if (style === 'morph') {
				// the old name's dots lift, loosen and settle as the new name
				d[o + 4] = gauss() * 0.18 * s;
				d[o + 5] = -(0.22 + 0.3 * rand()) * s;
				d[o + 6] = gauss() * 0.14 * s;
				d[o + 7] = -(0.16 + 0.26 * rand()) * s;
				delay = 0.24 * u + 0.08 * rand();
				dur = 0.56 + 0.1 * rand();
			} else {
				d[o + 4] = gauss() * 0.06 * s;
				d[o + 5] = -0.12 * s * rand();
				d[o + 6] = 0;
				d[o + 7] = 0.04 * s;
				delay = 0.3 * dst.u[j] + 0.1 * rand();
				dur = 0.5 + 0.08 * rand();
			}
			for (let c = 0; c < 3; c++) {
				d[o + 8 + c] = a.c[i * 4 + c];
				d[o + 12 + c] = dst.c[j * 4 + c];
			}
			// a dot that splits off a source starts unseen; one that merges into a dot ends unseen
			d[o + 11] = firstS ? a.c[i * 4 + 3] : 0;
			d[o + 15] = firstD ? dst.c[j * 4 + 3] : 0;
			d[o + 16] = delay;
			d[o + 17] = dur;
			d[o + 18] = a.r[i];
			d[o + 19] = dst.r[j];
			end = Math.max(end, delay + dur);
		}
		const f: Flight = { ...this.upload(d, K), t0: clock(), T: end, nd, x0: box.left, y0: box.top, lit };
		this.flights.push(f);
		if (!this.stop) this.stop = onTick(this.tick);
	}

	/** Everything on its way arrives now. */
	finish() {
		for (const f of this.flights) {
			f.nd?.land(f.lit);
			this.free(f);
		}
		this.flights = [];
		this.render(clock());
	}

	/** A name leaves the page: its flight ends with it. */
	forget(nd: NameDots) {
		this.flights = this.flights.filter((f) => {
			if (f.nd !== nd) return true;
			this.free(f);
			return false;
		});
	}

	private tick = (t: number) => {
		// arrivals hand their dots to the name, which draws them from this frame on
		this.flights = this.flights.filter((f) => {
			if (f.t0 < 0 || t - f.t0 < f.T) return true;
			f.nd?.land(f.lit);
			this.free(f);
			return false;
		});
		this.render(t);
		if (!this.flights.some((f) => f.t0 >= 0) && this.stop) {
			this.stop();
			this.stop = null;
		}
	};

	private render(t: number) {
		if (this.lost) return;
		const gl = this.gl;
		gl.viewport(0, 0, this.canvas.width, this.canvas.height);
		gl.clearColor(0, 0, 0, 0);
		gl.clear(gl.COLOR_BUFFER_BIT);
		if (!this.flights.length) return;
		gl.useProgram(this.prog);
		gl.uniform2f(this.uRes, this.w, this.h);
		gl.uniform1f(this.uDpr, this.dpr);
		for (const f of this.flights) {
			let sx = 0;
			let sy = 0;
			if (f.nd) {
				const r = f.nd.rect();
				sx = r.left - f.x0;
				sy = r.top - f.y0;
			}
			gl.uniform1f(this.uT, f.t0 < 0 ? 0 : t - f.t0);
			gl.uniform2f(this.uShift, sx, sy);
			gl.bindVertexArray(f.vao);
			gl.drawArrays(gl.POINTS, 0, f.n);
		}
		gl.bindVertexArray(null);
	}

	private free(f: Flight) {
		this.gl.deleteVertexArray(f.vao);
		this.gl.deleteBuffer(f.buf);
	}

	destroy() {
		this.stop?.();
		this.stop = null;
		for (const f of this.flights) this.free(f);
		this.flights = [];
		removeEventListener('resize', this.onResize);
		this.canvas.removeEventListener('webglcontextlost', this.onLost);
		if (!this.lost) {
			this.gl.deleteProgram(this.prog);
			this.gl.getExtension('WEBGL_lose_context')?.loseContext();
		}
	}
}

