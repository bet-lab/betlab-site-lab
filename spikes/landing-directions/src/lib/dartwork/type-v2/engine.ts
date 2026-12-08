// The stage. Every letter is an element of its own, laid out by the browser as ordinary text.
// The engine reads where each letter is and moves letters between those places: the letters a
// sentence hides leave it for the large word; the word then does the work of its field (acts.ts);
// and when it goes, the next sentence is written in its place. Nothing is drawn; there is only type.
//
// Markup it expects inside the stage:
//   [data-sheet="hero" | "q" | "w" | "about"]   one scene; q and w carry data-i (the field)
//   .g[data-ch]  a letter;  .g[data-t]  a letter the sentence marks (t: its place in the word)
//   .g > .i      the ink of the letter (in a word: .i > .c the letter; beside it .e, its copies)
//   [data-word]  the line of a large word inside its room ([data-sheet="w"], [data-room="brand"])
//   [data-rule]  a rule the word may draw;  [data-step]  a step of the last scene
//   [data-decor] what fades with its scene and does not travel
//   .cap-origin  a 1em box: where, and how large, the question sits once its word has left
import { ACTS, LEAD, type Act, type ActCtx, type ActId } from './acts.js';
import { score, type Seg } from './score.js';

type Pose = { x: number; y: number; s: number; o: number };
/** A letter that can be put at a pose: its box, the size it is drawn at, and where its ink sits in the box. */
type Ref = {
	el: HTMLElement;
	bx: number;
	by: number;
	bs: number;
	ox: number;
	oy: number;
	ch: string;
	ord: number;
	/** Which word of its sentence it is in. */
	w: number;
	pose: Pose;
};
type Glyph = {
	el: HTMLElement;
	ink: HTMLElement;
	ch: string;
	t: number;
	ord: number;
	w: number;
	x: number;
	y: number;
	s: number;
	m: number;
};
type Sheet = { root: HTMLElement; glyphs: Glyph[]; decor: HTMLElement[]; k: number; ox: number; oy: number };
type WordGlyph = {
	el: HTMLElement;
	ink: HTMLElement;
	c: HTMLElement;
	echoes: HTMLElement[];
	ch: string;
	fv: string;
	efv: string[];
	eon: boolean[];
	tint: string;
};
type Word = {
	root: HTMLElement;
	line: HTMLElement;
	act: Act;
	glyphs: WordGlyph[];
	rules: HTMLElement[];
	ctx: ActCtx;
	/** The letters as the act leaves them at a = 0 and a = 1. */
	at: [Ref[], Ref[]];
};
/** How a sentence is written: in which order its letters come, and where each comes from. */
type Order = 'read' | 'word' | 'wipe';
type Style = {
	order: Order;
	/** When the first letter starts, how long the writing is spread over, and how long one letter takes. */
	in0: number;
	span: number;
	dur: number;
	/** Where a letter comes from, in its own size, and how large it is there. */
	dx: number;
	dy: number;
	sc: number;
};
type Plan = {
	pairs: { s: Ref; d: Ref; del: number }[];
	outs: { s: Ref; del: number }[];
	ins: { d: Ref; del: number }[];
};

export type StageOptions = {
	section: HTMLElement;
	stage: HTMLElement;
	logo: () => HTMLElement | null | undefined;
	brand: string;
	acts: ActId[];
	/** The marked runs of the last sentence, as letters in each: one for each step. */
	runs: number[];
	/** Which field the stage is on: -1 before the first, n after the last. */
	oncurrent: (i: number) => void;
};

const clamp = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (v: number) => {
	const x = clamp(v);
	return x * x * (3 - 2 * x);
};
const ease = (v: number) => {
	const x = clamp(v);
	return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};
/** A long, soft landing: letters arrive rather than stop. */
const land = (v: number) => {
	const x = clamp(v);
	return 1 - Math.pow(1 - x, 3) * (1 + 2.2 * x);
};
const mix = (a: Pose, b: Pose, e: number): Pose => ({
	x: a.x + (b.x - a.x) * e,
	y: a.y + (b.y - a.y) * e,
	s: a.s + (b.s - a.s) * e,
	o: a.o + (b.o - a.o) * e
});

/** How faint the question is once its word has left. */
const FAINT = 0.6;
/** What a letter leaves of itself under its mark when it goes: lighter than its neighbours, still plain to read on the mark. */
const IMPRINT = 0.6;
/** Seconds after the page is ready at which the opening marks land, and its letters leave. */
const MARK_AT = 0.1;
const MARK_STEP = 0.055;
const FLY_AT = 0.32;
const FLY_STEP = 0.055;
const FLY_DUR = 0.78;

/** The opening gives way to the first question once the name has left the room; letters that are near stay letters. */
const FIRST: Style = { order: 'read', in0: 0.26, span: 0.5, dur: 0.16, dx: 0, dy: 0.2, sc: 1 };
/** After each word the next sentence is written a little differently, and always as one sweep. */
const STYLES: Style[] = [
	// every line at once, rising, from the left
	{ order: 'wipe', in0: 0.1, span: 0.52, dur: 0.2, dx: 0, dy: 0.34, sc: 1 },
	// from the first letter to the last, each a little large until it sits
	{ order: 'read', in0: 0.1, span: 0.56, dur: 0.2, dx: 0, dy: 0, sc: 1.22 },
	// it is set word by word
	{ order: 'word', in0: 0.1, span: 0.56, dur: 0.22, dx: -0.3, dy: 0, sc: 1 },
	// it comes down onto its lines
	{ order: 'read', in0: 0.1, span: 0.52, dur: 0.2, dx: 0, dy: -0.3, sc: 1 },
	{ order: 'read', in0: 0.1, span: 0.5, dur: 0.2, dx: 0, dy: 0.22, sc: 1 }
];
/** How far a letter travels for a place in the next sentence, in the size it will have there. */
const NEAR = 2.8;
/** How many letters travel: the rest change where they stand. */
const MOST = 3;

export function createStage(options: StageOptions) {
	const { section, stage } = options;
	const n = options.acts.length;
	const { segs, total } = score(n);

	const one = (sel: string) => stage.querySelector<HTMLElement>(sel)!;
	const collect = (root: HTMLElement): Sheet => {
		const words = [...root.querySelectorAll<HTMLElement>('.w')];
		return {
			root,
			glyphs: [...root.querySelectorAll<HTMLElement>('.g:not([data-word] .g)')].map((el, ord) => ({
				el,
				ink: el.firstElementChild as HTMLElement,
				ch: el.dataset.ch ?? '',
				t: el.dataset.t === undefined ? -1 : Number(el.dataset.t),
				ord,
				w: Math.max(0, words.indexOf(el.parentElement as HTMLElement)),
				x: 0,
				y: 0,
				s: 1,
				m: -1
			})),
			decor: [...root.querySelectorAll<HTMLElement>('[data-decor]')],
			k: 1,
			ox: 0,
			oy: 0
		};
	};
	const letters = (line: HTMLElement): WordGlyph[] =>
		[...line.querySelectorAll<HTMLElement>('.g')].map((el) => {
			const ink = el.firstElementChild as HTMLElement;
			const echoes = [...el.querySelectorAll<HTMLElement>('.e')];
			return {
				el,
				ink,
				c: ink.querySelector<HTMLElement>('.c') ?? ink,
				echoes,
				ch: el.dataset.ch ?? '',
				fv: '',
				efv: echoes.map(() => ''),
				eon: echoes.map(() => false),
				tint: ''
			};
		});

	const hero = collect(one('[data-sheet="hero"]'));
	const about = collect(one('[data-sheet="about"]'));
	const qs = options.acts.map((_, i) => collect(one(`[data-sheet="q"][data-i="${i}"]`)));
	const ws: Word[] = options.acts.map((id, i) => {
		const root = one(`[data-sheet="w"][data-i="${i}"]`);
		const line = root.querySelector<HTMLElement>('[data-word]')!;
		const glyphs = letters(line);
		return {
			root,
			line,
			act: ACTS[id],
			glyphs,
			rules: [...root.querySelectorAll<HTMLElement>('[data-rule]')],
			ctx: {
				n: glyphs.length,
				em: 1,
				nat: glyphs.map(() => ({ x: 0, y: 0 })),
				row: glyphs.map(() => 0),
				rows: [{ base: 0 }],
				area: { l: 0, t: 0, w: 1, h: 1 },
				kick: new Float32Array(glyphs.length),
				tall: false,
				gain: 1
			},
			at: [[], []]
		};
	});
	const sheets = [hero, about, ...qs];
	const capEl = one('.cap-origin');
	// the name, set large under the opening sentence
	const brandRoom = one('[data-room="brand"]');
	const brandLine = brandRoom.querySelector<HTMLElement>('[data-word]')!;
	const brand = letters(brandLine);
	let brandAt: Ref[] = [];
	// the steps of the last scene, and which marked run of its sentence belongs to each
	const steps = [...about.root.querySelectorAll<HTMLElement>('[data-step]')];
	const runOf: number[] = [];
	options.runs.forEach((len, k) => {
		for (let j = 0; j < len; j++) runOf.push(k);
	});
	const runAt = options.runs.map((_, k) => options.runs.slice(0, k).reduce((s, v) => s + v, 0));
	const tallScreen = matchMedia('(max-width: 860px) and (orientation: portrait)');

	let cap = { x: 0, y: 0, s: 16 };
	/** How much taller the last scene is than the room the stage has for it, and how far it sits below the header. */
	let over = 0;
	let headroom = 0;
	let room = 0;
	let slots: Pose[] = [];
	let ready = false;
	const plans = new Map<string, Plan>();
	const started = performance.now();
	let current = -2;
	let seg: Seg = segs[0];
	let prog = 0;
	let raf = 0;
	let loop = 0;
	let last = 0;
	const speed = ws.map((w) => new Float32Array(w.glyphs.length));

	// ---- putting letters in places -------------------------------------------------------

	const put = (r: Ref, p: Pose, o: number) => {
		const k = p.s / r.bs;
		const tx = p.x - (r.bx + r.ox * k);
		const ty = p.y - (r.by + r.oy * k);
		r.el.style.transform = `translate(${tx.toFixed(2)}px,${ty.toFixed(2)}px) scale(${k.toFixed(4)})`;
		r.el.style.opacity = o.toFixed(3);
	};
	const home = (g: Glyph, o = 1) => {
		g.el.style.transform = '';
		g.el.style.opacity = o === 1 ? '' : o.toFixed(3);
	};
	const mark = (g: Glyph, m: number) => {
		const v = Math.round(m * 1000) / 1000;
		if (g.m === v) return;
		g.m = v;
		g.el.style.setProperty('--m', String(v));
	};
	const ink = (g: Glyph, o: number) => {
		g.ink.style.opacity = o === 1 ? '' : o.toFixed(3);
	};
	const refOf = (g: Glyph): Ref => ({
		el: g.el,
		bx: g.x,
		by: g.y,
		bs: g.s,
		ox: 0,
		oy: 0,
		ch: g.ch,
		ord: g.ord,
		w: g.w,
		pose: { x: g.x, y: g.y, s: g.s, o: 1 }
	});
	/** Where a letter of a question sits once the question has shrunk to the top of the stage. */
	const capPose = (q: Sheet, g: Glyph, o: number): Pose => ({
		x: cap.x + (g.x - q.ox) * q.k,
		y: cap.y + (g.y - q.oy) * q.k,
		s: g.s * q.k,
		o
	});

	const axesOf = (v: [number, number]) => `"wght" ${v[0].toFixed(1)}, "wdth" ${v[1].toFixed(1)}`;
	const setAxes = (g: WordGlyph, v: [number, number]) => {
		const fv = axesOf(v);
		if (fv === g.fv) return;
		g.fv = fv;
		g.el.style.fontVariationSettings = fv;
	};
	const turn = (dx: number, dy: number, rot = 0, sc = 1) =>
		`translate(${dx.toFixed(2)}px,${dy.toFixed(2)}px)` +
		(rot ? ` rotate(${rot.toFixed(2)}deg)` : '') +
		(sc === 1 ? '' : ` scale(${sc.toFixed(4)})`);

	const applyAct = (w: Word, a: number, t: number, gain = 1) => {
		const m = w.glyphs.length;
		w.ctx.gain = gain;
		for (let i = 0; i < m; i++) setAxes(w.glyphs[i], w.act.axes(a, t, i, w.ctx));
		for (let i = 0; i < m; i++) {
			const g = w.glyphs[i];
			const p = w.act.pose(a, t, i, w.ctx);
			g.ink.style.transform = turn(p.dx, p.dy, p.rot, p.sc);
			g.c.style.opacity = p.o === 1 ? '' : p.o.toFixed(3);
			if (p.tint) {
				const key = p.tint.join('|');
				if (key !== g.tint) {
					g.tint = key;
					g.el.style.setProperty('--c0', p.tint[0]);
					g.el.style.setProperty('--c1', p.tint[1]);
					g.el.style.setProperty('--c2', p.tint[2]);
				}
			}
			for (let k = 0; k < g.echoes.length; k++) {
				const e = g.echoes[k];
				const at = p.echoes?.[k];
				if (!at || at.o < 0.004) {
					if (g.eon[k]) {
						g.eon[k] = false;
						e.style.opacity = '0';
					}
					continue;
				}
				g.eon[k] = true;
				e.style.transform = turn(at.dx, at.dy, at.rot, at.sc);
				e.style.opacity = at.o.toFixed(3);
				const fv = at.axes ? axesOf(at.axes) : '';
				if (fv !== g.efv[k]) {
					g.efv[k] = fv;
					e.style.fontVariationSettings = fv;
				}
			}
		}
		for (let k = 0; k < w.rules.length; k++) {
			const el = w.rules[k];
			const r = gain > 0.004 ? w.act.rule?.(a, t, k, w.ctx) : null;
			if (!r) {
				el.style.opacity = '0';
				continue;
			}
			el.style.transform = `translate(${(r.x0 - w.ctx.area.l).toFixed(1)}px,${(r.y - w.ctx.area.t).toFixed(1)}px) scaleX(${Math.max(0, r.x1 - r.x0).toFixed(1)})`;
			el.style.opacity = gain.toFixed(3);
		}
	};

	// ---- reading the page ------------------------------------------------------------------

	/** The lines a row of letters is set in: for each, which letters and how wide. */
	const linesOf = (els: HTMLElement[]) => {
		const boxes = els.map((el) => el.getBoundingClientRect());
		const rows: { top: number; l: number; r: number; first: number }[] = [];
		const row: number[] = [];
		boxes.forEach((b, i) => {
			const at = rows.length - 1;
			if (at < 0 || Math.abs(rows[at].top - b.top) > b.height * 0.4) {
				rows.push({ top: b.top, l: b.left, r: b.right, first: i });
			} else {
				rows[at].l = Math.min(rows[at].l, b.left);
				rows[at].r = Math.max(rows[at].r, b.right);
			}
			row.push(rows.length - 1);
		});
		return { boxes, rows, row, width: Math.max(1, ...rows.map((r) => r.r - r.l)) };
	};

	/** Sets a large word as large as its room allows, on one line or broken, whichever is larger. */
	const fit = (
		roomEl: HTMLElement,
		line: HTMLElement,
		glyphs: WordGlyph[],
		wide: [number, number],
		breaks: boolean,
		size: Act['size'],
		sr: DOMRect
	) => {
		const box = roomEl.getBoundingClientRect();
		const area = { l: box.left - sr.left, t: box.top - sr.top, w: box.width, h: box.height };
		const tall = tallScreen.matches;
		for (const g of glyphs) {
			g.el.style.transform = g.el.style.opacity = g.el.style.width = '';
			g.ink.style.transform = '';
			setAxes(g, wide);
		}
		const els = glyphs.map((g) => g.el);
		const tryOn = (flat: boolean) => {
			line.classList.toggle('flat', flat);
			line.style.setProperty('--fs', '100px');
			const l = linesOf(els);
			return size({ w: area.w, h: area.h, per: l.width / 100, lines: l.rows.length, tall });
		};
		let flat = true;
		let fs = tryOn(true);
		if (breaks && tall && line.querySelector('br')) {
			const broken = tryOn(false);
			if (broken > fs) {
				fs = broken;
				flat = false;
			}
		}
		line.classList.toggle('flat', flat);
		fs = Math.max(20, Math.floor(fs * 10) / 10);
		line.style.setProperty('--fs', `${fs}px`);
		return { area, fs, tall };
	};

	const measureWord = (w: Word, sr: DOMRect) => {
		const { area, fs, tall } = fit(w.root, w.line, w.glyphs, w.act.wide, w.act.breaks, w.act.size, sr);
		const els = w.glyphs.map((g) => g.el);
		w.ctx.area = area;
		w.ctx.em = fs;
		w.ctx.tall = tall;
		w.ctx.gain = 1;
		w.ctx.kick.fill(0);
		if (w.act.pitch) {
			// the boxes are those of the finished word: what the axes do inside them moves nothing else
			const widths = els.map((el) => el.getBoundingClientRect().width);
			els.forEach((el, i) => (el.style.width = `${widths[i].toFixed(2)}px`));
		}
		const centres = () =>
			linesOf(els).boxes.map((b) => ({
				x: b.left + b.width / 2 - sr.left,
				y: b.top + b.height / 2 - sr.top
			}));
		// where the lines are: first as the widest state sets them, then as the act begins
		const l = linesOf(els);
		w.ctx.nat = centres();
		w.ctx.row = l.row;
		const probes = l.rows.map((r) => {
			const p = document.createElement('i');
			p.style.cssText = 'display:inline-block;width:0;height:0;vertical-align:baseline';
			els[r.first].before(p);
			return p;
		});
		w.ctx.rows = probes.map((p) => ({ base: p.getBoundingClientRect().top - sr.top }));
		for (const p of probes) p.remove();
		for (let i = 0; i < w.glyphs.length; i++) setAxes(w.glyphs[i], w.act.axes(0, 0, i, w.ctx));
		w.ctx.nat = centres();
		for (const a of [0, 1] as const) {
			// the axes first: they decide how wide each letter is, and so where it sits
			for (let i = 0; i < w.glyphs.length; i++) setAxes(w.glyphs[i], w.act.axes(a, 0, i, w.ctx));
			const at = centres();
			w.at[a] = w.glyphs.map((g, i) => {
				const p = w.act.pose(a, 0, i, w.ctx);
				const s = fs * p.sc;
				return {
					el: g.el,
					bx: at[i].x,
					by: at[i].y,
					bs: s,
					ox: p.dx,
					oy: p.dy,
					ch: g.ch,
					ord: i,
					w: 0,
					pose: { x: at[i].x + p.dx, y: at[i].y + p.dy, s, o: 1 }
				};
			});
		}
		applyAct(w, 0, 0, 0);
	};

	const measure = () => {
		const sr = stage.getBoundingClientRect();
		// the last scene is laid out to fill the room it has. On a short screen it does not fit: it is
		// then set at its own height, and the scroll carries it up through the room (see slide)
		over = 0;
		slide(0);
		about.root.style.bottom = '';
		room = about.root.offsetHeight;
		about.root.style.bottom = 'auto';
		over = Math.max(0, about.root.offsetHeight - room);
		if (over < 1) {
			over = 0;
			about.root.style.bottom = '';
		}
		// the scroll that carries it is added to the length of the stage
		section.style.height = over ? `calc(${total + 1} * 100svh + ${Math.ceil(over)}px)` : '';
		const bar = parseFloat(getComputedStyle(stage).getPropertyValue('--bar')) || 64;
		headroom = about.root.getBoundingClientRect().top - sr.top - bar;
		slide(0);
		// the name first: how large it is decides nothing else, but its room is what the opening leaves
		const b = fit(brandRoom, brandLine, brand, [430, 100], true, (f) =>
			Math.min(f.w / f.per, f.h / ((f.lines - 1) * LEAD + 0.92))
		, sr);
		const bl = linesOf(brand.map((g) => g.el));
		brandAt = brand.map((g, i) => {
			const r = bl.boxes[i];
			const x = r.left + r.width / 2 - sr.left;
			const y = r.top + r.height / 2 - sr.top;
			return { el: g.el, bx: x, by: y, bs: b.fs, ox: 0, oy: 0, ch: g.ch, ord: i, w: 0, pose: { x, y, s: b.fs, o: 1 } };
		});
		for (const s of sheets) {
			for (const g of s.glyphs) g.el.style.transform = '';
			for (const g of s.glyphs) {
				const r = g.el.getBoundingClientRect();
				g.x = r.left + r.width / 2 - sr.left;
				g.y = r.top + r.height / 2 - sr.top;
				g.s = r.height || 1;
			}
		}
		const cr = capEl.getBoundingClientRect();
		cap = { x: cr.left - sr.left, y: cr.top - sr.top, s: cr.height || 16 };
		for (const q of qs) {
			const set = q.root.querySelector<HTMLElement>('.set') ?? q.root;
			const r = set.getBoundingClientRect();
			q.k = cap.s / (q.glyphs[0]?.s || cap.s);
			q.ox = r.left - sr.left;
			q.oy = r.top - sr.top;
		}
		for (const w of ws) measureWord(w, sr);
		slots = logoSlots();
		plans.clear();
		ready = true;
	};

	/** Where each letter of the name sits in the logo, as if the stage were pinned. */
	const logoSlots = (): Pose[] => {
		const logo = options.logo();
		if (!logo) return [];
		const lr = logo.getBoundingClientRect();
		const probe = document.createElement('span');
		probe.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap;font-size:100px;left:0;top:0';
		for (const ch of options.brand) {
			const s = document.createElement('span');
			s.textContent = ch;
			probe.append(s);
		}
		stage.append(probe);
		const pr = probe.getBoundingClientRect();
		const out = [...probe.children].map((c) => {
			const r = c.getBoundingClientRect();
			return {
				x: lr.left + ((r.left + r.width / 2 - pr.left) / (pr.width || 1)) * lr.width,
				y: lr.top + lr.height * 0.56,
				s: lr.height * 1.36,
				o: 1
			};
		});
		probe.remove();
		return out;
	};

	// ---- matching letters ------------------------------------------------------------------

	/** Pairs each letter that leaves with the nearest identical letter of what is written next. */
	const plan = (key: string, order: Order, near: number, most: number, src: () => Ref[], dst: () => Ref[]): Plan => {
		const cached = plans.get(key);
		if (cached) return cached;
		const S = src();
		const D = dst();
		const usedS = new Uint8Array(S.length);
		const usedD = new Uint8Array(D.length);
		const matched: { s: Ref; d: Ref }[] = [];
		const found: { i: number; j: number; d: number }[] = [];
		for (const same of [(a: string, b: string) => a === b, (a: string, b: string) => a.toLowerCase() === b.toLowerCase()]) {
			const cand: { i: number; j: number; d: number }[] = [];
			for (let i = 0; i < S.length; i++) {
				if (usedS[i]) continue;
				for (let j = 0; j < D.length; j++) {
					if (usedD[j] || !same(S[i].ch, D[j].ch)) continue;
					const d = Math.hypot(S[i].pose.x - D[j].pose.x, S[i].pose.y - D[j].pose.y);
					// a letter does not cross the screen for a place: beyond this it changes where it is
					if (d <= near * D[j].pose.s) cand.push({ i, j, d });
				}
			}
			cand.sort((a, b) => a.d - b.d);
			for (const c of cand) {
				if (usedS[c.i] || usedD[c.j]) continue;
				usedS[c.i] = usedD[c.j] = 1;
				found.push(c);
			}
		}
		// only the nearest few travel, and in the order they are read
		found.sort((a, b) => a.d - b.d);
		for (const c of found.splice(most)) usedS[c.i] = usedD[c.j] = 0;
		found.sort((a, b) => D[a.j].ord - D[b.j].ord);
		for (const c of found) matched.push({ s: S[c.i], d: D[c.j] });
		const lastOrd = Math.max(1, ...D.map((d) => d.ord));
		const lastWord = Math.max(1, ...D.map((d) => d.w));
		const left = Math.min(...D.map((d) => d.pose.x));
		const wide = Math.max(1, Math.max(...D.map((d) => d.pose.x)) - left);
		const when = (d: Ref) =>
			order === 'word' ? d.w / lastWord : order === 'wipe' ? (d.pose.x - left) / wide : d.ord / lastOrd;
		const lastS = Math.max(1, ...S.map((s) => s.ord));
		const made: Plan = {
			pairs: matched.map((m) => ({ ...m, del: when(m.d) })),
			outs: S.filter((_, i) => !usedS[i]).map((s) => ({ s, del: s.ord / lastS })),
			ins: D.filter((_, j) => !usedD[j]).map((d) => ({ d, del: when(d) }))
		};
		plans.set(key, made);
		return made;
	};

	/** Writes what comes next. `early`: the letters that travel go first, and the rest is written around them. */
	const play = (pl: Plan, p: number, st: Style, early: boolean) => {
		pl.pairs.forEach(({ s, d, del }, k) => {
			const e = early
				? land((p - 0.03 - 0.02 * k) / 0.4)
				: land((p - Math.max(0.02, st.in0 + del * st.span - 0.16)) / (0.16 + st.dur));
			const at = mix(s.pose, d.pose, e);
			// a shallow arc, so letters that cross do not travel on one line
			const far = Math.hypot(d.pose.x - s.pose.x, d.pose.y - s.pose.y);
			at.x += Math.sin(Math.PI * e) * Math.min(36, far * 0.05);
			put(s, at, s.pose.o * (1 - smooth((e - 0.46) / 0.22)));
			put(d, at, smooth((e - 0.34) / 0.22));
		});
		for (const { s, del } of pl.outs) {
			// what has no place in the next sentence goes out where it stands
			const f = early ? smooth((p - 0.02 - del * 0.04) / 0.12) : smooth((p - 0.01 - del * 0.05) / 0.07);
			put(s, { ...s.pose, y: s.pose.y - s.pose.s * 0.04 * f }, s.pose.o * (1 - f));
		}
		for (const { d, del } of pl.ins) {
			const f = smooth((p - st.in0 - del * st.span) / st.dur);
			const g = 1 - f;
			put(
				d,
				{
					x: d.pose.x + d.pose.s * st.dx * g,
					y: d.pose.y + d.pose.s * st.dy * g,
					s: d.pose.s * (1 + (st.sc - 1) * g),
					o: 1
				},
				f
			);
		}
	};

	// ---- the scenes ------------------------------------------------------------------------

	// before the first scene is drawn the stylesheet shows the opening: a stage that starts further
	// down the page (a reload, a screen that has just become tall enough) has to put it away
	const visible = new Set<HTMLElement>([hero.root]);
	const show = (...roots: HTMLElement[]) => {
		for (const r of visible) if (!roots.includes(r)) r.style.visibility = 'hidden';
		visible.clear();
		for (const r of roots) {
			r.style.visibility = 'visible';
			visible.add(r);
		}
	};
	const fade = (s: Sheet, o: number) => {
		for (const d of s.decor) {
			d.style.opacity = o.toFixed(3);
			d.style.pointerEvents = o < 0.5 ? 'none' : '';
		}
	};
	const plain = (s: Sheet) => {
		for (const g of s.glyphs) {
			ink(g, 1);
			mark(g, 0);
			g.ink.style.transform = '';
		}
	};
	const landed = (t: number, j: number) => smooth((t - MARK_AT - j * MARK_STEP) / 0.2);
	const flown = (t: number, j: number) => land((t - FLY_AT - j * FLY_STEP) / FLY_DUR);
	/** The opening: its marked letters, and the name they make below it, at time t. */
	const opening = (t: number, fadeMarks = 1) => {
		const from: Pose[] = [];
		for (const g of hero.glyphs) {
			if (g.t < 0) {
				ink(g, 1);
				mark(g, 0);
				continue;
			}
			const f = flown(t, g.t);
			mark(g, landed(t, g.t) * fadeMarks);
			ink(g, 1 - (1 - IMPRINT) * smooth(f / 0.3));
			from[g.t] = { x: g.x, y: g.y, s: g.s, o: 1 };
		}
		// each letter of the name leaves its place in the sentence and takes its place in the name
		return brandAt.map((b, j) => {
			const f = flown(t, j);
			const at = mix(from[j] ?? b.pose, b.pose, f);
			at.o = smooth(f / 0.1);
			return at;
		});
	};
	/** Which steps of the last scene have been reached. */
	let stepped = -1;
	const step = (k: number) => {
		if (k === stepped) return;
		stepped = k;
		steps.forEach((el, i) => (el.dataset.on = i <= k ? '1' : '0'));
	};
	/** Carries the last scene up by s px. What rises towards the header is gone before it gets there. */
	let slid = '';
	const slide = (s: number) => {
		const v = over ? Math.round(s * 2) / 2 : 0;
		// what has not come up yet stays out of the row of fields below, in the same way
		const top = v - headroom;
		const end = v + room;
		const mask = over
			? `linear-gradient(to bottom, transparent ${top.toFixed(1)}px, #000 ${(top + Math.min(36, v)).toFixed(1)}px, #000 ${(end - 36 * clamp((over - v) / 36)).toFixed(1)}px, transparent ${end.toFixed(1)}px)`
			: '';
		const key = `${v}|${mask}`;
		if (key === slid) return;
		slid = key;
		about.root.style.transform = v > 0.5 ? `translateY(${-v}px)` : '';
		about.root.style.setProperty('-webkit-mask-image', mask);
		about.root.style.setProperty('mask-image', mask);
	};

	const scenes = {
		open(t: number) {
			show(hero.root);
			fade(hero, 1);
			for (const g of hero.glyphs) home(g);
			opening(t).forEach((at, j) => put(brandAt[j], at, at.o));
		},
		first(p: number, t: number) {
			const q = qs[0] ?? about;
			show(hero.root, q.root);
			fade(hero, 1 - smooth(p / 0.16));
			fade(q, smooth((p - 0.7) / 0.3));
			plain(q);
			if (q === about) step(0);
			// the name leaves for the logo as one word, and is taken in by it
			opening(t, 1 - smooth(p / 0.14)).forEach((start, j) => {
				const e = ease(p / 0.44);
				const slot = slots[j] ?? start;
				const at = mix(start, slot, e);
				put(brandAt[j], at, start.o * (1 - smooth((e - 0.86) / 0.14)));
			});
			play(
				plan(
					'first',
					'read',
					0,
					0,
					() => hero.glyphs.map(refOf),
					() => q.glyphs.map(refOf)
				),
				p,
				FIRST,
				false
			);
		},
		ask(i: number) {
			const q = qs[i];
			show(q.root);
			for (const g of q.glyphs) {
				home(g);
				ink(g, 1);
				mark(g, 0);
			}
		},
		find(i: number, p: number, t: number) {
			const q = qs[i];
			const w = ws[i];
			show(q.root, w.root);
			// what the word gathers around it comes with the letters
			applyAct(w, 0, t, smooth((p - 0.5) / 0.42));
			const m = w.glyphs.length;
			const count = Math.max(1, q.glyphs.length - 1);
			for (const g of q.glyphs) {
				// the question steps back to the top of the stage, and takes its marks with it
				const from: Pose = { x: g.x, y: g.y, s: g.s, o: 1 };
				const at = mix(from, capPose(q, g, 1), ease((p - 0.5 - 0.05 * (g.ord / count)) / 0.44));
				if (g.t < 0) {
					// the rest of it steps out of the way of the letters first, and is read again once it is small
					const ghost = 1 - 0.9 * smooth((p - 0.1) / 0.18);
					put(refOf(g), at, ghost + (FAINT - ghost) * smooth((p - 0.8) / 0.2));
					continue;
				}
				// found: marked, then lifted out one after another, in the order of the word. The mark stays.
				const lift = (p - 0.14 - 0.6 * (g.t / m)) / 0.22;
				put(refOf(g), at, 1);
				mark(g, smooth((p - 0.02 - 0.1 * (g.t / m)) / 0.07) * (0.62 + 0.38 * smooth((p - 0.8) / 0.2)));
				ink(g, 1 - (1 - IMPRINT) * smooth(lift / 0.2));
				const r = w.at[0][g.t];
				if (!r) continue;
				const e = land(lift);
				put(r, mix(at, r.pose, e), smooth(lift / 0.1));
			}
		},
		act(i: number, a: number, t: number) {
			const q = qs[i];
			const w = ws[i];
			show(q.root, w.root);
			for (const g of q.glyphs) {
				put(refOf(g), capPose(q, g, 1), g.t < 0 ? FAINT : 1);
				ink(g, g.t < 0 ? 1 : IMPRINT);
				mark(g, g.t < 0 ? 0 : 1);
			}
			for (const g of w.glyphs) {
				g.el.style.transform = '';
				g.el.style.opacity = '';
			}
			applyAct(w, a, t);
		},
		reform(i: number, p: number, t: number) {
			const q = qs[i];
			const w = ws[i];
			const next = qs[i + 1] ?? about;
			show(q.root, w.root, next.root);
			if (next === about) {
				slide(0);
				step(0);
			}
			// what the word has gathered around it goes first; the letters then leave alone
			applyAct(w, 1, t, 1 - smooth(p / 0.1));
			plain(next);
			fade(next, smooth((p - 0.7) / 0.3));
			// the question it came from goes out where it is
			const gone = 1 - smooth(p / 0.18);
			for (const g of q.glyphs) {
				put(refOf(g), capPose(q, g, 1), (g.t < 0 ? FAINT : 1) * gone);
				ink(g, g.t < 0 ? 1 : IMPRINT);
				mark(g, g.t < 0 ? 0 : gone);
			}
			const st = STYLES[i % STYLES.length];
			play(
				plan(
					`reform${i}`,
					st.order,
					NEAR,
					MOST,
					() => w.at[1],
					() => next.glyphs.map(refOf)
				),
				p,
				st,
				true
			);
		},
		about(p: number, t: number) {
			show(about.root);
			fade(about, 1);
			// the mark goes through the sentence as the steps are taken, one run for each
			const at = Math.min(steps.length - 1, Math.floor(p / 0.3));
			step(at);
			for (const g of about.glyphs) {
				home(g);
				ink(g, 1);
				if (g.t < 0) continue;
				const k = runOf[g.t] ?? 0;
				const j = (g.t - runAt[k]) / Math.max(1, options.runs[k]);
				const on = smooth((p - k * 0.3 - 0.02 - j * 0.06) / 0.07);
				const off = k < options.runs.length - 1 ? smooth((p - (k + 1) * 0.3 + 0.02 - j * 0.06) / 0.07) : 0;
				const m = on * (1 - off);
				mark(g, m);
				// what runs, runs
				const run = k === options.runs.length - 1 ? m : 0;
				g.ink.style.transform = run > 0.01 ? `translateY(${(Math.sin(t * 3.1 - (g.t - runAt[k]) * 0.62) * g.s * 0.022 * run).toFixed(2)}px)` : '';
			}
			if (!over) return;
			// the links of the header land in the first part of the scene: it is still then
			const vh = stage.offsetHeight || 1;
			const rest = (seg.to - seg.from) * vh;
			const hold = rest * 0.46;
			slide(over * smooth((p * (rest + over) - hold) / (rest + over - hold)));
		}
	};

	// ---- running ---------------------------------------------------------------------------

	const locate = () => {
		const vh = stage.offsetHeight || 1;
		// the last scene is as much longer as it is taller than its room
		const extra = over / vh;
		const u = Math.min(total + extra, Math.max(0, -section.getBoundingClientRect().top / vh));
		const end = segs[segs.length - 1];
		seg = segs.find((s) => u < s.to) ?? end;
		prog = clamp((u - seg.from) / (seg.to - seg.from + (seg === end ? extra : 0)));
	};

	const draw = (now: number) => {
		if (!ready) return;
		const t = (now - started) / 1000;
		const { kind, i } = seg;
		let cur = i;
		if (kind === 'open') scenes.open(t);
		else if (kind === 'first') {
			scenes.first(prog, t);
			cur = prog < 0.5 ? -1 : 0;
		} else if (kind === 'ask') scenes.ask(i);
		else if (kind === 'find') scenes.find(i, prog, t);
		else if (kind === 'act') scenes.act(i, prog, t);
		else if (kind === 'hold') scenes.act(i, 1, t);
		else if (kind === 'reform') {
			scenes.reform(i, prog, t);
			cur = prog < 0.5 ? i : i + 1;
		} else scenes.about(prog, t);
		if (cur !== current) {
			current = cur;
			options.oncurrent(cur);
		}
	};

	const moving = (now: number) => {
		if (document.hidden) return false;
		if (seg.kind === 'open' || seg.kind === 'first') {
			return (now - started) / 1000 < FLY_AT + FLY_STEP * options.brand.length + FLY_DUR + 0.2;
		}
		if (seg.kind === 'about') return prog > 0.58;
		return (seg.kind === 'act' || seg.kind === 'hold') && ws[seg.i].act.live;
	};

	const tick = (now: number) => {
		loop = 0;
		const dt = Math.min(0.05, (now - last) / 1000);
		last = now;
		if ((seg.kind === 'act' || seg.kind === 'hold') && ws[seg.i].act.spring) {
			// each letter hangs on a spring: what the pointer gives it, it gives back
			const kick = ws[seg.i].ctx.kick;
			const v = speed[seg.i];
			for (let k = 0; k < kick.length; k++) {
				v[k] += (-90 * kick[k] - 7.5 * v[k]) * dt;
				kick[k] += v[k] * dt;
			}
		}
		draw(now);
		if (moving(now)) loop = requestAnimationFrame(tick);
	};
	const wake = () => {
		if (loop || !moving(performance.now())) return;
		last = performance.now();
		loop = requestAnimationFrame(tick);
	};

	const update = () => {
		raf = 0;
		locate();
		draw(performance.now());
		wake();
	};
	const onScroll = () => {
		if (!raf) raf = requestAnimationFrame(update);
	};
	const remeasure = () => {
		measure();
		update();
	};
	let resizeTimer = 0;
	const onResize = () => {
		clearTimeout(resizeTimer);
		resizeTimer = window.setTimeout(remeasure, 120);
	};
	const onVisible = () => {
		if (!document.hidden) wake();
	};
	const onPointer = (ev: PointerEvent) => {
		if (ev.pointerType !== 'mouse' || (seg.kind !== 'act' && seg.kind !== 'hold')) return;
		const w = ws[seg.i];
		if (!w.act.spring) return;
		const sr = stage.getBoundingClientRect();
		const refs = w.at[1];
		const v = speed[seg.i];
		for (let k = 0; k < refs.length; k++) {
			const dx = (ev.clientX - sr.left - refs[k].bx) / (w.ctx.em * 0.5);
			const dy = (ev.clientY - sr.top - refs[k].by) / w.ctx.em;
			const near = Math.exp(-dx * dx) * Math.exp(-dy * dy * 0.8);
			v[k] += ev.movementY * 14 * near;
		}
		wake();
	};

	const observer = new ResizeObserver(onResize);
	observer.observe(stage);
	window.addEventListener('scroll', onScroll, { passive: true });
	document.addEventListener('visibilitychange', onVisible);
	stage.addEventListener('pointermove', onPointer);
	remeasure();
	// the letters are measured again once the real font has replaced the fallback
	document.fonts?.ready.then(() => !destroyed && remeasure());

	const strip = (line: HTMLElement, glyphs: WordGlyph[]) => {
		line.classList.remove('flat');
		line.style.removeProperty('--fs');
		for (const g of glyphs) {
			g.el.style.transform = g.el.style.opacity = g.el.style.width = g.el.style.fontVariationSettings = '';
			for (const v of ['--c0', '--c1', '--c2']) g.el.style.removeProperty(v);
			g.ink.style.transform = g.c.style.opacity = '';
			for (const e of g.echoes) e.style.transform = e.style.opacity = e.style.fontVariationSettings = '';
		}
	};

	let destroyed = false;
	return {
		/** Reads the layout again: something other than the size of the stage has changed it. */
		remeasure,
		destroy() {
			destroyed = true;
			observer.disconnect();
			clearTimeout(resizeTimer);
			if (raf) cancelAnimationFrame(raf);
			if (loop) cancelAnimationFrame(loop);
			window.removeEventListener('scroll', onScroll);
			document.removeEventListener('visibilitychange', onVisible);
			stage.removeEventListener('pointermove', onPointer);
			// leave the page as the stylesheet has it
			over = 0;
			slide(0);
			about.root.style.bottom = '';
			section.style.height = '';
			for (const el of steps) delete el.dataset.on;
			for (const s of sheets) {
				s.root.style.visibility = '';
				for (const d of s.decor) d.style.opacity = d.style.pointerEvents = '';
				for (const g of s.glyphs) {
					g.el.style.transform = g.el.style.opacity = g.ink.style.opacity = g.ink.style.transform = '';
					g.el.style.removeProperty('--m');
					g.m = -1;
				}
			}
			strip(brandLine, brand);
			for (const w of ws) {
				w.root.style.visibility = '';
				strip(w.line, w.glyphs);
				for (const r of w.rules) r.style.transform = r.style.opacity = '';
			}
		}
	};
}
