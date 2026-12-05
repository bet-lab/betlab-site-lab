// Direction B3 — keeping scene words from running under the fixed header's own type.
//
// The header is a clear strip over the page. As a scene is pushed up, its words would pass right
// beneath the wordmark and the menu. Two ways to meet that, switched by the page:
//   fade — words thin out over a band just under the header and are gone before they reach it
//   band — a shade in the section's own tone grows behind the header while words pass beneath it
// Both read one model of where each block of words sits on screen. Positions come from scroll
// arithmetic over geometry measured on resize (and, for a pinned scene, once more as it starts to
// leave), so a scroll frame writes custom properties and does not read layout — but for the frame a
// scene starts to leave on, and while a link in the page holds keyboard focus (its box is read).
//
// Markup: a host carries `data-hg-host` (`stage` for a pinned scene: the `.stage` child is sticky,
// `lead` for the opening scene, nothing for ordinary flow). Inside it, `data-hg` marks a block of
// words masked as a whole (`data-hg="stage"`: a layer spanning the pinned stage, its mask drawn in
// stage space); labels drawn on the footage are found by `marks` and fade as a whole.
//
// Smoked glass (backdrop-filter) loses its blur under an ancestor's mask or filter, so a block that
// holds glass is masked in parts: the glass itself carries the mask, the rest is masked piece by piece.
import type { Attachment } from 'svelte/attachments';

export type HeadMode = 'fade' | 'band';

/** The variant asked for in the address (`?head=fade` / `?head=band`); anything else is the default. */
export function readHeadMode(): HeadMode | null {
	const v = new URLSearchParams(location.search).get('head');
	return v === 'fade' || v === 'band' ? v : null;
}

/** The thinning's profile over its band (0 at the header end, 1 below): the mask's three stops. */
const ease = (s: number) => (s < 0.5 ? 0.76 * s : 0.38 + 1.24 * (s - 0.5));
/** Gap between the header's foot and the line where words are gone (px). */
const GAP = 6;
/** Length of the thinning band (px), and what is left of it at the page's end. */
const LEN = 44;
const END_LEN = 10;
/**
 * Every host's words start to thin (or call the band) only once the host has begun to leave by the top,
 * so a scene at rest — pinned, or a section scrolled to its top — is drawn as it is. Full strength
 * after this lift (px), or sooner when the host's first words sit close under the header.
 */
const RAMP = 24;
/** Band: it grows while words come up from this far below the header's foot... */
const BAND_REACH = 44;
/** ...and is whole by the time they are this close (px). */
const BAND_NEAR = 10;
/** Band: its shade runs out this far below the header's foot (px; Header.svelte draws it). */
const BAND_DEPTH = 72;
/** Band: it lets go over this much as the last words rise past the header's top row (px). */
const BAND_LEAVE = 12;
/**
 * A label rides on the film and drifts after it is measured (up to about 14 clip px over the loop):
 * its box is taken this much larger (px).
 */
const DRIFT = 14;

type Item = {
	el: HTMLElement;
	/** A whole-block mask (`true`), or a single alpha for a label on the footage. */
	mask: boolean;
	/** A stage-wide layer: its words are its children's boxes, its mask spans the stage. */
	whole: boolean;
	/** A label holding glass: its parts fade, not the label (a filter on it would clear the glass). */
	glass: boolean;
	/** Top of the element's own box, from the host's top (px): where its mask is drawn from. */
	o: number;
	/** Extent of the words inside it, from the host's top (px). */
	top: number;
	bot: number;
	on: boolean;
};
type Host = {
	el: HTMLElement;
	kind: 'stage' | 'lead' | 'flow';
	S: number;
	H: number;
	stageH: number;
	sticky: boolean;
	items: Item[];
	marks: Item[];
	/** Labels on the footage are measured as the scene starts to leave (their place follows the film). */
	marked: boolean;
	lift: number;
	/** Lift over which the gate opens (px). */
	ramp: number;
	/** The opening scene's words rise with its first 0.6 screen of scroll: measured again once past it. */
	settled: boolean;
};
/**
 * Scroll (in screens) over which the opening scene's words still move against it (Hero.svelte `p`),
 * and how far they rise meanwhile (px: 16 on wide screens, 14 on phones) — taken as linear until then.
 */
const LEAD_SETTLE = 0.6;
const LEAD_RISE = 16;

const docTop = (el: HTMLElement) => el.getBoundingClientRect().top + scrollY;

/** Union of an element's box and its descendants' boxes (labels draw outside their own box). */
function extent(el: HTMLElement): [number, number] | null {
	let t = Infinity;
	let b = -Infinity;
	for (const n of [el, ...el.querySelectorAll<HTMLElement>('*')]) {
		const r = n.getBoundingClientRect();
		if (r.width === 0 && r.height === 0) continue;
		t = Math.min(t, r.top);
		b = Math.max(b, r.bottom);
	}
	return t === Infinity ? null : [t, b];
}

const glassy = (n: Element) => {
	const c = getComputedStyle(n) as CSSStyleDeclaration & { webkitBackdropFilter?: string };
	const f = c.backdropFilter || c.webkitBackdropFilter;
	return !!f && f !== 'none';
};
const holdsGlass = (n: HTMLElement) => glassy(n) || [...n.querySelectorAll('*')].some(glassy);
/** What carries the mask for a block: the block, unless it holds glass — then its parts, down to the glass. */
const targets = (n: HTMLElement): HTMLElement[] =>
	glassy(n) || !holdsGlass(n) ? [n] : [...n.children].flatMap((c) => targets(c as HTMLElement));

export function headGuard(mode: HeadMode, opts: { marks: string }): Attachment<HTMLElement> {
	return (root) => {
		root.dataset.head = mode;
		const header = document.querySelector<HTMLElement>('header');
		let hosts: Host[] = [];
		/** Light sections, in page space: the band takes their white where they run under it. */
		let lights: [number, number][] = [];
		let span = '';
		let foot = 0;
		/** Top of the header's items: words above it no longer pass beneath them. */
		let crown = 0;
		/**
		 * Scroll at the page's end. The closing screen is at rest too: there the thinning band closes up
		 * to the header's own rows (and the band answers only to words in those rows), so words that rest
		 * just under the header stay as they are and only words that touch it are hidden.
		 */
		let maxY = 0;
		let e = 0;
		let len = LEN;
		let zone = '';
		let reach = 0;
		let full = 0;
		let raf = 0;
		let band = -1;
		/** The block left unthinned for a link that holds keyboard focus inside the thinning band. */
		let kept: HTMLElement | null = null;
		const rq = matchMedia('(prefers-reduced-motion: reduce)');

		/** Where the host's top sits on screen now. */
		const hostTop = (h: Host, y: number) => {
			const top = h.S - y;
			// (A stage taller than its section — a very short window, the stage keeps a minimum height —
			// has no room to stick: it moves with the page.)
			if (h.kind !== 'stage' || !h.sticky || h.stageH >= h.H) return top;
			return Math.min(Math.max(top, 0), h.S + h.H - h.stageH - y);
		};

		/** Place an item against its host's top now: its box (the mask's origin) and its words. */
		const place = (it: Item, ht: number) => {
			const r = it.el.getBoundingClientRect();
			let top = Infinity;
			let bot = -Infinity;
			if (it.whole) {
				for (const c of it.el.children) {
					const q = c.getBoundingClientRect();
					if (!q.width || !q.height) continue;
					top = Math.min(top, q.top);
					bot = Math.max(bot, q.bottom);
				}
			} else if (it.mask) {
				if (r.width || r.height) [top, bot] = [r.top, r.bottom];
			} else [top, bot] = extent(it.el) ?? [top, bot];
			const pad = it.mask ? 0 : DRIFT;
			it.o = r.top - ht;
			// Nothing shown (a label for another screen size): no words, nothing to do.
			if (top === Infinity) it.top = it.bot = 0;
			else {
				it.top = top - ht - pad;
				it.bot = bot - ht + pad;
			}
		};

		/** The gate is open before the host's first words reach the thinning band. */
		const setRamp = (h: Host) => {
			let first = Infinity;
			for (const it of h.items) if (it.bot > it.top) first = Math.min(first, it.top);
			if (h.marked) for (const m of h.marks) if (m.bot > m.top) first = Math.min(first, m.top);
			h.ramp = Math.min(RAMP, Math.max(4, first - (foot + GAP) - 2));
		};

		/**
		 * A pinned scene's blocks are read from the docked layout (the caption rises 16 px as the card
		 * docks) and its labels from the film's place now: both are taken again as the scene starts to leave.
		 */
		const measureStage = (h: Host) => {
			const ht = hostTop(h, scrollY);
			for (const it of h.items) place(it, ht);
			for (const m of h.marks) place(m, ht);
			h.marked = true;
			setRamp(h);
		};

		const measure = () => {
			foot = 0;
			crown = Infinity;
			// The header's items, not its box (which can reach lower).
			if (header)
				for (const n of header.querySelectorAll<HTMLElement>('a, button')) {
					const r = n.getBoundingClientRect();
					if (!r.width || !r.height) continue;
					foot = Math.max(foot, r.bottom);
					crown = Math.min(crown, r.top);
				}
			if (crown === Infinity) crown = 0;
			zone = '';
			root.style.setProperty('--hg-foot', `${foot}px`);
			maxY = document.documentElement.scrollHeight - innerHeight;
			lights = [...root.querySelectorAll<HTMLElement>('[data-tone="light"]')].map((el) => {
				const t = docTop(el);
				return [t, t + el.offsetHeight];
			});
			for (const h of hosts)
				for (const it of [...h.items, ...h.marks]) {
					it.el.removeAttribute('data-hg-on');
					it.el.removeAttribute('data-hg-a');
				}
			kept?.removeAttribute('data-hg-keep');
			kept = null;
			hosts = [...root.querySelectorAll<HTMLElement>('[data-hg-host]')].map((el) => {
				const kind = (el.dataset.hgHost || 'flow') as Host['kind'];
				const stage = kind === 'stage' ? el.querySelector<HTMLElement>('.stage') : null;
				const h: Host = {
					el,
					kind,
					S: docTop(el),
					H: el.offsetHeight,
					stageH: stage?.offsetHeight ?? 0,
					sticky: !!stage && getComputedStyle(stage).position === 'sticky',
					items: [],
					marks: [],
					marked: false,
					lift: 0,
					ramp: RAMP,
					settled: false
				};
				const ht = hostTop(h, scrollY);
				const item = (n: HTMLElement, mask: boolean, whole = false): Item => ({
					el: n,
					mask,
					whole,
					glass: false,
					o: 0,
					top: 0,
					bot: 0,
					on: false
				});
				h.items = [...el.querySelectorAll<HTMLElement>('[data-hg]')].flatMap((n) =>
					targets(n).map((t) => item(t, true, t === n && n.dataset.hg === 'stage'))
				);
				for (const it of h.items) place(it, ht);
				h.marks = [...el.querySelectorAll<HTMLElement>(opts.marks)].map((n) => {
					const m = item(n, false);
					m.glass = holdsGlass(n) && !glassy(n);
					n.toggleAttribute('data-hg-glass', m.glass);
					return m;
				});
				// In ordinary flow the labels hold still against their section: measure them now.
				if (kind === 'flow') {
					for (const m of h.marks) place(m, ht);
					h.marked = true;
				}
				setRamp(h);
				return h;
			});
			for (const h of hosts) if (h.kind !== 'flow' && hostTop(h, scrollY) < 0) measureStage(h);
			cancelAnimationFrame(raf);
			frame();
		};

		/**
		 * A link in the page's body that holds keyboard focus and sits in the zone under the header
		 * (down to `end`): one in a pinned scene cannot be scrolled out of it.
		 */
		const held = (end: number) => {
			const f = document.activeElement;
			if (!(f instanceof HTMLElement) || !f.closest('main') || !f.matches(':focus-visible')) return null;
			const r = f.getBoundingClientRect();
			return r.top < end && r.bottom > 0 ? f : null;
		};

		/** Alpha of words at screen height `y` with the gate open by `g`. */
		const alphaAt = (y: number, g: number) => 1 - g * (1 - ease(Math.min(1, Math.max(0, (y - e) / len))));
		/** How much a block of words calls the band: as it comes up to the header, until it has left it. */
		const call = (top: number, bot: number) =>
			Math.min(1, Math.max(0, (reach - top) / (reach - full))) *
			Math.min(1, Math.max(0, (bot - crown + BAND_LEAVE) / BAND_LEAVE));

		function frame() {
			raf = 0;
			const y = scrollY;
			let want = 0;
			const k = Math.min(1, Math.max(0, (maxY - y) / RAMP));
			e = foot + 1 + (GAP - 1) * k;
			len = END_LEN + (LEN - END_LEN) * k;
			const z = `${e.toFixed(1)} ${len.toFixed(1)}`;
			if (mode === 'fade' && z !== zone) {
				zone = z;
				root.style.setProperty('--hg-e', `${e.toFixed(1)}px`);
				root.style.setProperty('--hg-l', `${len.toFixed(1)}px`);
			}
			reach = foot + 4 + (BAND_REACH - 4) * k;
			full = foot - 2 + (BAND_NEAR + 2) * k;
			for (const h of hosts) {
				const ht = hostTop(h, y);
				// (A pixel of slack: section tops fall between pixels, a section scrolled to its top is at rest.)
				const lift = Math.max(0, -ht - 1);
				if (lift > 0 && (h.lift === 0 || !h.marked) && h.kind !== 'flow') measureStage(h);
				if (h.kind === 'lead') {
					const past = lift >= LEAD_SETTLE * innerHeight;
					if (past && !h.settled) measureStage(h);
					h.settled = past;
				}
				h.lift = lift;
				const g = Math.min(1, lift / h.ramp);
				// Before the opening scene settles, its words have risen with it since they were measured
				// (they hold still under reduced motion).
				const rise =
					h.kind === 'lead' && !h.settled && !rq.matches ? -LEAD_RISE * Math.min(1, lift / (LEAD_SETTLE * innerHeight)) : 0;
				for (const it of h.items) {
					const shown = it.bot > it.top;
					const top = ht + it.top + rise;
					const bot = ht + it.bot + rise;
					if (mode === 'fade') {
						const on = shown && g > 0 && top < e + len && bot > -8;
						if (on) {
							it.el.style.setProperty('--hg-t', `${(ht + it.o + rise).toFixed(1)}px`);
							it.el.style.setProperty('--hg-g', g.toFixed(3));
						}
						if (on !== it.on) {
							it.on = on;
							it.el.toggleAttribute('data-hg-on', on);
						}
					} else if (shown && g > 0) {
						want = Math.max(want, g * call(top, bot));
					}
				}
				for (const m of h.marks) {
					const top = ht + m.top;
					const bot = ht + m.bot;
					if (mode === 'fade') {
						const a = m.bot > m.top && g > 0 && top < e + len ? alphaAt(top, g) : 1;
						const on = a < 1;
						if (on) m.el.style.setProperty('--hg-a', a.toFixed(3));
						if (on !== m.on) {
							m.on = on;
							m.el.toggleAttribute('data-hg-a', on);
						}
					} else if (g > 0 && m.bot > m.top) {
						want = Math.max(want, g * call(top, bot));
					}
				}
			}
			if (mode === 'fade') {
				// A link with keyboard focus still inside the thinning band (taking focus brings it below
				// the band where the page can scroll): the block that holds it is left whole, and only that one.
				const f = held(e + len);
				let keep: HTMLElement | null = null;
				if (f) for (const h of hosts) for (const it of h.items) if (it.on && it.el.contains(f)) keep = it.el;
				if (keep !== kept) {
					kept?.removeAttribute('data-hg-keep');
					keep?.setAttribute('data-hg-keep', '');
					kept = keep;
				}
			}
			if (mode === 'band') {
				// A link with keyboard focus still under the shade: the shade steps back so it and its ring show.
				if (held(foot + BAND_DEPTH)) want = 0;
				if (Math.abs(want - band) > 0.002) {
					band = want;
					root.style.setProperty('--hg-band', want.toFixed(3));
				}
				// The light span under the band (one edge crosses it at a time).
				const depth = foot + BAND_DEPTH;
				let a = 0;
				let b = 0;
				for (const [t, bt] of lights) {
					const lo = Math.max(0, t - y);
					const hi = Math.min(depth, bt - y);
					if (hi > lo) {
						a = lo;
						b = hi;
					}
				}
				const next = `${a.toFixed(1)} ${b.toFixed(1)}`;
				if (next !== span) {
					span = next;
					root.style.setProperty('--hg-la', `${a.toFixed(1)}px`);
					root.style.setProperty('--hg-lb', `${b.toFixed(1)}px`);
				}
			}
		}

		const onScroll = () => {
			if (!raf) raf = requestAnimationFrame(frame);
		};
		/**
		 * A link that takes keyboard focus while it sits beneath the header is in the viewport, so the
		 * browser does not scroll to it — the header would cover it, and under the header the variant
		 * would hide it. Bring it down clear of the whole zone, so nothing else has to be uncovered for it.
		 */
		const onFocus = () => {
			onScroll();
			const f = document.activeElement;
			if (!(f instanceof HTMLElement) || !f.closest('main') || !f.matches(':focus-visible')) return;
			const r = f.getBoundingClientRect();
			const end = mode === 'fade' ? e + len : foot + BAND_DEPTH;
			if (r.top < end && r.bottom > crown) scrollBy({ top: r.top - (end + 8), behavior: 'instant' });
		};
		let pend = 0;
		const remeasure = () => {
			cancelAnimationFrame(pend);
			pend = requestAnimationFrame(measure);
		};
		measure();
		addEventListener('scroll', onScroll, { passive: true });
		addEventListener('focusin', onFocus);
		addEventListener('focusout', onScroll);
		addEventListener('resize', remeasure);
		// The page's height changes as fonts arrive and pictures size themselves: measure again.
		const ro = new ResizeObserver(remeasure);
		ro.observe(document.body);
		rq.addEventListener('change', remeasure);
		return () => {
			cancelAnimationFrame(raf);
			cancelAnimationFrame(pend);
			removeEventListener('scroll', onScroll);
			removeEventListener('focusin', onFocus);
			removeEventListener('focusout', onScroll);
			removeEventListener('resize', remeasure);
			rq.removeEventListener('change', remeasure);
			ro.disconnect();
			delete root.dataset.head;
			for (const v of ['--hg-band', '--hg-e', '--hg-l', '--hg-foot', '--hg-la', '--hg-lb']) root.style.removeProperty(v);
			kept?.removeAttribute('data-hg-keep');
			for (const h of hosts)
				for (const it of [...h.items, ...h.marks]) {
					it.el.removeAttribute('data-hg-on');
					it.el.removeAttribute('data-hg-a');
					it.el.removeAttribute('data-hg-glass');
					for (const v of ['--hg-t', '--hg-g', '--hg-a']) it.el.style.removeProperty(v);
				}
		};
	};
}
