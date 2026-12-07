// The stage. Every letter is an element of its own, laid out by the browser as ordinary text.
// The engine reads where each letter is, and between two scenes it carries the same letters from
// one place to the next: a letter of the first scene is matched with the nearest identical letter
// of the second, travels there, and hands over to it. Nothing is drawn; there is only type.
//
// Markup it expects inside the stage:
//   [data-sheet="hero" | "q" | "w" | "about"]   one scene; q and w carry data-i (the field)
//   .g[data-ch]  a letter;  .g[data-t]  a letter the sentence hides (t: its place in the word)
//   .g > .i      the ink of the letter (in a word: .i > .c the letter, .i > .e its echoes)
//   [data-decor] what fades with its scene and does not travel
//   .cap-origin  a 1em box: where, and how large, the question sits once its word has left
//   .act-area    the free part of the stage the word may use
import { ACTS, rnd, type Act, type ActCtx, type ActId } from './acts.js';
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
	pose: Pose;
};
type Glyph = {
	el: HTMLElement;
	ink: HTMLElement;
	ch: string;
	t: number;
	ord: number;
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
};
type Word = {
	root: HTMLElement;
	act: Act;
	glyphs: WordGlyph[];
	ctx: ActCtx;
	/** The letters as the act leaves them at a = 0 and a = 1. */
	at: [Ref[], Ref[]];
};
type Plan = {
	pairs: { s: Ref; d: Ref; del: number }[];
	outs: Ref[];
	ins: { d: Ref; del: number }[];
};

export type StageOptions = {
	section: HTMLElement;
	stage: HTMLElement;
	logo: () => HTMLElement | null | undefined;
	brand: string;
	acts: ActId[];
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

/** How much of a change of sentence is spent waiting for the letters before: 0 all at once, 1 one by one. */
const WAVE = 0.5;
/** How faint the question is once its word has left. */
const FAINT = 0.6;
/** Seconds after the page is ready at which the opening marks start, and how far apart they land. */
const INTRO_AT = 0.55;
const INTRO_STEP = 0.085;

export function createStage(options: StageOptions) {
	const { section, stage } = options;
	const n = options.acts.length;
	const { segs, total } = score(n);

	const one = (sel: string) => stage.querySelector<HTMLElement>(sel)!;
	const collect = (root: HTMLElement): Sheet => ({
		root,
		glyphs: [...root.querySelectorAll<HTMLElement>('.g')].map((el, ord) => ({
			el,
			ink: el.firstElementChild as HTMLElement,
			ch: el.dataset.ch ?? '',
			t: el.dataset.t === undefined ? -1 : Number(el.dataset.t),
			ord,
			x: 0,
			y: 0,
			s: 1,
			m: -1
		})),
		decor: [...root.querySelectorAll<HTMLElement>('[data-decor]')],
		k: 1,
		ox: 0,
		oy: 0
	});

	const hero = collect(one('[data-sheet="hero"]'));
	const about = collect(one('[data-sheet="about"]'));
	const qs = options.acts.map((_, i) => collect(one(`[data-sheet="q"][data-i="${i}"]`)));
	const ws: Word[] = options.acts.map((id, i) => {
		const root = one(`[data-sheet="w"][data-i="${i}"]`);
		const glyphs = [...root.querySelectorAll<HTMLElement>('.g')].map((el) => {
			const ink = el.firstElementChild as HTMLElement;
			return {
				el,
				ink,
				c: ink.querySelector<HTMLElement>('.c')!,
				echoes: [...ink.querySelectorAll<HTMLElement>('.e')],
				ch: el.dataset.ch ?? '',
				fv: ''
			};
		});
		return {
			root,
			act: ACTS[id],
			glyphs,
			ctx: {
				n: glyphs.length,
				em: 1,
				nat: glyphs.map(() => ({ x: 0, y: 0 })),
				area: { l: 0, t: 0, w: 1, h: 1 },
				kick: new Float32Array(glyphs.length)
			},
			at: [[], []]
		};
	});
	const sheets = [hero, about, ...qs];
	const capEl = one('.cap-origin');
	const areaEl = one('.act-area');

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
		pose: { x: g.x, y: g.y, s: g.s, o: 1 }
	});
	/** Where a letter of a question sits once the question has shrunk to the top of the stage. */
	const capPose = (q: Sheet, g: Glyph, o: number): Pose => ({
		x: cap.x + (g.x - q.ox) * q.k,
		y: cap.y + (g.y - q.oy) * q.k,
		s: g.s * q.k,
		o
	});

	const applyAct = (w: Word, a: number, t: number, gain = 1) => {
		const m = w.glyphs.length;
		for (let i = 0; i < m; i++) {
			const g = w.glyphs[i];
			const [wght, wdth] = w.act.axes(a, t, i, m);
			const fv = `"wght" ${wght.toFixed(1)}, "wdth" ${wdth.toFixed(1)}`;
			if (fv !== g.fv) {
				g.fv = fv;
				g.el.style.fontVariationSettings = fv;
			}
		}
		for (let i = 0; i < m; i++) {
			const g = w.glyphs[i];
			const p = w.act.pose(a, t, i, w.ctx);
			g.ink.style.transform = `translate(${p.dx.toFixed(2)}px,${p.dy.toFixed(2)}px) scale(${p.sc.toFixed(4)})`;
			g.c.style.opacity = p.o === 1 ? '' : p.o.toFixed(3);
			for (let k = 0; k < g.echoes.length; k++) {
				const e = g.echoes[k];
				if (p.echoes) {
					// echoes with a place of their own: the letter repeated
					const at = p.echoes[k];
					const o = at ? at.o * gain : 0;
					if (o < 0.004) {
						e.style.opacity = '0';
						continue;
					}
					e.style.transform = `translate(${at.dx.toFixed(2)}px,${at.dy.toFixed(2)}px)`;
					e.style.opacity = o.toFixed(3);
					continue;
				}
				if (p.echo < 0.004) {
					e.style.opacity = '0';
					continue;
				}
				const turn = Math.PI * 2 * rnd(i, k + 11) + t * 0.22 * (k % 2 ? 1 : -1);
				const far = p.spread * (0.4 + 0.6 * rnd(i, k + 23));
				e.style.transform = `translate(${(Math.cos(turn) * far).toFixed(2)}px,${(Math.sin(turn) * far * 0.62).toFixed(2)}px)`;
				e.style.opacity = p.echo.toFixed(3);
			}
		}
	};

	// ---- reading the page ------------------------------------------------------------------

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
			const r = q.root.getBoundingClientRect();
			q.k = cap.s / (q.glyphs[0]?.s || cap.s);
			q.ox = r.left - sr.left;
			q.oy = r.top - sr.top;
		}
		const ar = areaEl.getBoundingClientRect();
		for (const w of ws) {
			for (const g of w.glyphs) g.el.style.transform = '';
			w.ctx.area = { l: ar.left - sr.left, t: ar.top - sr.top, w: ar.width, h: ar.height };
			w.ctx.kick.fill(0);
			for (const a of [0, 1] as const) {
				// the axes first: they decide how wide each letter is, and so where it sits
				applyAct(w, a, 0);
				const boxes = w.glyphs.map((g) => g.el.getBoundingClientRect());
				if (a === 0) {
					w.ctx.em = boxes[0]?.height || 1;
					w.ctx.nat = boxes.map((r) => ({
						x: r.left + r.width / 2 - sr.left,
						y: r.top + r.height / 2 - sr.top
					}));
					applyAct(w, 0, 0);
				}
				w.at[a] = w.glyphs.map((g, i) => {
					const b = boxes[i];
					const r = g.ink.getBoundingClientRect();
					const bx = b.left + b.width / 2 - sr.left;
					const by = b.top + b.height / 2 - sr.top;
					const x = r.left + r.width / 2 - sr.left;
					const y = r.top + r.height / 2 - sr.top;
					return {
						el: g.el,
						bx,
						by,
						bs: r.height || 1,
						ox: x - bx,
						oy: y - by,
						ch: g.ch,
						ord: i,
						pose: { x, y, s: r.height || 1, o: 1 }
					};
				});
			}
		}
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

	const plan = (key: string, src: () => Ref[], dst: () => Ref[]): Plan => {
		const cached = plans.get(key);
		if (cached) return cached;
		const S = src();
		const D = dst();
		const usedS = new Uint8Array(S.length);
		const usedD = new Uint8Array(D.length);
		const pairs: Plan['pairs'] = [];
		const last = Math.max(1, D.length - 1);
		for (const same of [(a: string, b: string) => a === b, (a: string, b: string) => a.toLowerCase() === b.toLowerCase()]) {
			const cand: { i: number; j: number; d: number }[] = [];
			for (let i = 0; i < S.length; i++) {
				if (usedS[i]) continue;
				for (let j = 0; j < D.length; j++) {
					if (usedD[j] || !same(S[i].ch, D[j].ch)) continue;
					const dx = S[i].pose.x - D[j].pose.x;
					const dy = S[i].pose.y - D[j].pose.y;
					cand.push({ i, j, d: dx * dx + dy * dy });
				}
			}
			cand.sort((a, b) => a.d - b.d);
			for (const c of cand) {
				if (usedS[c.i] || usedD[c.j]) continue;
				usedS[c.i] = usedD[c.j] = 1;
				pairs.push({ s: S[c.i], d: D[c.j], del: D[c.j].ord / last });
			}
		}
		const made: Plan = {
			pairs,
			outs: S.filter((_, i) => !usedS[i]),
			ins: D.filter((_, j) => !usedD[j]).map((d) => ({ d, del: d.ord / last }))
		};
		plans.set(key, made);
		return made;
	};

	const play = (pl: Plan, p: number) => {
		for (const { s, d, del } of pl.pairs) {
			// the new sentence is written from its first letter to its last: only a narrow band of
			// letters is under way at any moment
			const e = land((p - del * WAVE) / (1 - WAVE));
			const at = mix(s.pose, d.pose, e);
			// a shallow arc, so letters that cross do not travel on one line
			const far = Math.hypot(d.pose.x - s.pose.x, d.pose.y - s.pose.y);
			at.y -= Math.sin(Math.PI * e) * Math.min(48, far * 0.07);
			put(s, at, at.o * (1 - smooth((e - 0.52) / 0.2)));
			put(d, at, smooth((e - 0.34) / 0.2));
		}
		for (const s of pl.outs) {
			const f = smooth((p - 0.04) / 0.36);
			put(s, { ...s.pose, y: s.pose.y - s.pose.s * 0.28 * f }, s.pose.o * (1 - f));
		}
		for (const { d, del } of pl.ins) {
			const f = smooth((p - del * WAVE - (1 - WAVE) * 0.45) / 0.2);
			put(d, { ...d.pose, y: d.pose.y + d.pose.s * 0.22 * (1 - f) }, f);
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
		}
	};
	const intro = (t: number, j: number) => smooth((t - INTRO_AT - j * INTRO_STEP) / 0.28);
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
			for (const g of hero.glyphs) {
				home(g);
				ink(g, 1);
				mark(g, g.t < 0 ? 0 : intro(t, g.t));
			}
		},
		first(p: number, t: number) {
			const q = qs[0] ?? about;
			show(hero.root, q.root);
			fade(hero, 1 - smooth(p / 0.22));
			fade(q, smooth((p - 0.7) / 0.3));
			plain(q);
			// the letters of the name leave for the logo, and are taken in by it
			const taken = hero.glyphs.filter((g) => g.t >= 0);
			for (const g of taken) {
				const e = ease((p - 0.03 * g.t) / 0.66);
				const slot = slots[g.t] ?? { x: g.x, y: g.y, s: g.s, o: 1 };
				const at = mix({ x: g.x, y: g.y, s: g.s, o: 1 }, slot, e);
				put(refOf(g), at, 1 - smooth((e - 0.8) / 0.2));
				mark(g, intro(t, g.t) * (1 - smooth((e - 0.05) / 0.5)));
			}
			play(
				plan(
					'first',
					() => hero.glyphs.filter((g) => g.t < 0).map(refOf),
					() => q.glyphs.map(refOf)
				),
				p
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
		find(i: number, p: number) {
			const q = qs[i];
			const w = ws[i];
			show(q.root, w.root);
			applyAct(w, 0, 0);
			const m = w.glyphs.length;
			const shrink = (g: Glyph) => ease((p - 0.4 - 0.1 * (g.ord / Math.max(1, q.glyphs.length - 1))) / 0.5);
			for (const g of q.glyphs) {
				const from: Pose = { x: g.x, y: g.y, s: g.s, o: 1 };
				const at = mix(from, capPose(q, g, 1), shrink(g));
				if (g.t < 0) {
					// what is not part of the word steps back
					put(refOf(g), at, 1 - (1 - FAINT) * smooth((p - 0.04) / 0.3));
					continue;
				}
				// found: marked, then lifted out. The mark stays where the letter was.
				const lift = (p - 0.3 - 0.24 * (g.t / m)) / 0.46;
				put(refOf(g), at, 1);
				mark(g, smooth((p - 0.02 - 0.2 * (g.t / m)) / 0.1));
				ink(g, 1 - smooth(lift / 0.22));
				const r = w.at[0][g.t];
				if (!r) continue;
				const e = land(lift);
				const fly = mix(from, r.pose, e);
				fly.y -= Math.sin(Math.PI * e) * Math.min(40, Math.abs(r.pose.x - g.x) * 0.06);
				put(r, fly, smooth(lift / 0.22));
			}
		},
		act(i: number, a: number, t: number) {
			const q = qs[i];
			const w = ws[i];
			show(q.root, w.root);
			for (const g of q.glyphs) {
				put(refOf(g), capPose(q, g, 1), g.t < 0 ? FAINT : 1);
				ink(g, g.t < 0 ? 1 : 0);
				mark(g, g.t < 0 ? 0 : 1);
			}
			for (const g of w.glyphs) {
				g.el.style.transform = '';
				g.el.style.opacity = '';
			}
			applyAct(w, a, t);
		},
		reform(i: number, p: number) {
			const q = qs[i];
			const w = ws[i];
			const next = qs[i + 1] ?? about;
			show(q.root, w.root, next.root);
			if (next === about) slide(0);
			// what the word has gathered around it goes first; the letters then leave alone
			applyAct(w, 1, 0, 1 - smooth(p / 0.14));
			plain(next);
			fade(next, smooth((p - 0.72) / 0.28));
			const rest: Ref[] = [];
			for (const g of q.glyphs) {
				if (g.t < 0) {
					ink(g, 1);
					rest.push({ ...refOf(g), pose: capPose(q, g, FAINT) });
					continue;
				}
				// the holes close
				put(refOf(g), capPose(q, g, 1), 1);
				ink(g, 0);
				mark(g, 1 - smooth(p / 0.26));
			}
			play(
				plan(
					`reform${i}`,
					() => [...w.at[1], ...rest],
					() => next.glyphs.map(refOf)
				),
				p
			);
		},
		about(p: number) {
			show(about.root);
			fade(about, 1);
			for (const g of about.glyphs) home(g);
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
		else if (kind === 'find') scenes.find(i, prog);
		else if (kind === 'act') scenes.act(i, prog, t);
		else if (kind === 'hold') scenes.act(i, 1, t);
		else if (kind === 'reform') {
			scenes.reform(i, prog);
			cur = prog < 0.5 ? i : i + 1;
		} else scenes.about(prog);
		if (cur !== current) {
			current = cur;
			options.oncurrent(cur);
		}
	};

	const moving = (now: number) => {
		if (document.hidden) return false;
		if (seg.kind === 'open' || seg.kind === 'first') {
			return (now - started) / 1000 < INTRO_AT + INTRO_STEP * options.brand.length + 0.4;
		}
		return (seg.kind === 'act' || seg.kind === 'hold') && ws[seg.i].act.live;
	};

	const step = (now: number) => {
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
		if (moving(now)) loop = requestAnimationFrame(step);
	};
	const wake = () => {
		if (loop || !moving(performance.now())) return;
		last = performance.now();
		loop = requestAnimationFrame(step);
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

	let destroyed = false;
	return {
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
			for (const s of sheets) {
				s.root.style.visibility = '';
				for (const d of s.decor) d.style.opacity = d.style.pointerEvents = '';
				for (const g of s.glyphs) {
					g.el.style.transform = g.el.style.opacity = g.ink.style.opacity = '';
					g.el.style.removeProperty('--m');
					g.m = -1;
				}
			}
			for (const w of ws) {
				w.root.style.visibility = '';
				for (const g of w.glyphs) {
					g.el.style.transform = g.el.style.opacity = g.el.style.fontVariationSettings = '';
					g.ink.style.transform = g.c.style.opacity = '';
					for (const e of g.echoes) e.style.transform = e.style.opacity = '';
				}
			}
		}
	};
}
