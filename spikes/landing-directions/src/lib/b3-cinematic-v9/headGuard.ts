// Direction B3 — keeping scene words from running under the fixed header's own type.
//
// The header is a clear strip over the page. As a scene is pushed up, its words would pass right
// beneath the wordmark and the menu. Two ways to meet that, switched by the page:
//   fade — words thin out over a band just under the header and are gone before they reach it
//   band — a shade in the section's own tone grows behind the header while words pass beneath it
// Both read one model of where each block of words sits on screen. Positions come from scroll
// arithmetic over geometry measured on resize (and, for labels that ride on footage, once as their
// scene starts to leave), so a scroll frame only writes custom properties, never reads layout.
//
// Markup: a host carries `data-hg-host` (`stage` for a pinned scene: the `.stage` child is sticky,
// `lead` for the opening scene, nothing for ordinary flow). Inside it, `data-hg` marks a block of
// words masked as a whole (`data-hg="stage"` spans the pinned stage, its mask drawn in stage space);
// labels drawn on the footage are found by `marks` and fade as a whole.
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
/** Band: it grows while words come up from this far below the header's foot (px)... */
const BAND_REACH = 44;
/** ...and is whole by the time they are this close. */
const BAND_NEAR = 10;

type Item = {
	el: HTMLElement;
	/** Whole-block mask (`true`) or a single alpha for a label on the footage. */
	mask: boolean;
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
	stage?: HTMLElement;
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
};

const docTop = (el: HTMLElement) => el.getBoundingClientRect().top + scrollY;

/** Union of an element's box and its descendants' boxes (labels draw outside their own box). */
function extent(el: HTMLElement): [number, number] {
	let t = Infinity;
	let b = -Infinity;
	for (const n of [el, ...el.querySelectorAll<HTMLElement>('*')]) {
		const r = n.getBoundingClientRect();
		if (r.width === 0 && r.height === 0) continue;
		t = Math.min(t, r.top);
		b = Math.max(b, r.bottom);
	}
	return t === Infinity ? [0, 0] : [t, b];
}

export function headGuard(mode: HeadMode, opts: { marks: string }): Attachment<HTMLElement> {
	return (root) => {
		root.dataset.head = mode;
		const header = document.querySelector<HTMLElement>('header');
		let hosts: Host[] = [];
		/** Light sections, in page space: the band takes their white where they run under it. */
		let lights: [number, number][] = [];
		let span = '';
		let foot = 0;
		/**
		 * Scroll at the page's end. The closing screen is at rest too: there the thinning band closes up
		 * to the header's own rows (and the band answers only to words in those rows), so words that rest
		 * just under the header stay as they are and only words that touch it are hidden.
		 */
		let maxY = 0;
		let e = 0;
		let len = LEN;
		let zone = '';
		let raf = 0;
		let band = -1;

		/** Where the host's top sits on screen now. */
		const hostTop = (h: Host, y: number) => {
			const top = h.S - y;
			if (h.kind !== 'stage' || !h.sticky) return top;
			return Math.min(Math.max(top, 0), h.S + h.H - h.stageH - y);
		};

		const measureMarks = (h: Host) => {
			const ht = hostTop(h, scrollY);
			for (const m of h.marks) {
				const r = m.el.getBoundingClientRect();
				const [t, b] = extent(m.el);
				m.o = r.top - ht;
				m.top = t - ht;
				m.bot = b - ht;
			}
			h.marked = true;
		};

		const measure = () => {
			foot = header ? header.getBoundingClientRect().bottom : 0;
			// The header's own box can reach lower than its items (focus rings); take the items.
			if (header) {
				let b = 0;
				for (const n of header.querySelectorAll<HTMLElement>('a, button')) {
					const r = n.getBoundingClientRect();
					if (r.width && r.height) b = Math.max(b, r.bottom);
				}
				if (b) foot = b;
			}
			zone = '';
			root.style.setProperty('--hg-foot', `${foot}px`);
			maxY = document.documentElement.scrollHeight - innerHeight;
			lights = [...root.querySelectorAll<HTMLElement>('[data-tone="light"]')].map((el) => {
				const t = docTop(el);
				return [t, t + el.offsetHeight];
			});
			root.style.setProperty('--hg-l', `${LEN}px`);
			hosts = [...root.querySelectorAll<HTMLElement>('[data-hg-host]')].map((el) => {
				const kind = (el.dataset.hgHost || 'flow') as Host['kind'];
				const stage = kind === 'stage' ? (el.querySelector<HTMLElement>('.stage') ?? undefined) : undefined;
				const h: Host = {
					el,
					kind,
					stage,
					S: docTop(el),
					H: el.offsetHeight,
					stageH: stage?.offsetHeight ?? 0,
					sticky: !!stage && getComputedStyle(stage).position === 'sticky',
					items: [],
					marks: [],
					marked: false,
					lift: 0,
					ramp: RAMP
				};
				const ht = hostTop(h, scrollY);
				h.items = [...el.querySelectorAll<HTMLElement>('[data-hg]')].map((n) => {
					const whole = n.dataset.hg === 'stage';
					const r = n.getBoundingClientRect();
					// A stage-wide block: its words are its visible children; the mask spans the stage.
					let top = Infinity;
					let bot = -Infinity;
					for (const c of whole ? n.children : [n]) {
						const q = (c as HTMLElement).getBoundingClientRect();
						if (!q.width || !q.height) continue;
						top = Math.min(top, q.top);
						bot = Math.max(bot, q.bottom);
					}
					return {
						el: n,
						mask: true,
						o: whole ? 0 : r.top - ht,
						top: top === Infinity ? 0 : top - ht,
						bot: bot === -Infinity ? 0 : bot - ht,
						on: false
					};
				});
				h.marks = [...el.querySelectorAll<HTMLElement>(opts.marks)].map((n) => ({ el: n, mask: false, o: 0, top: 0, bot: 0, on: false }));
				setRamp(h);
				return h;
			});
			// Stage blocks: their words' offsets are read from the docked layout (the caption rises 16 px
			// as the card docks), so they are taken again as each scene starts to leave, with the labels.
			for (const h of hosts) if (h.kind === 'stage' && hostTop(h, scrollY) < 0) measureStage(h);
			frame();
		};

		/** The gate is open before the host's first words reach the thinning band. */
		const setRamp = (h: Host) => {
			let first = Infinity;
			for (const it of h.items) if (it.bot > it.top) first = Math.min(first, it.top);
			if (h.marked) for (const m of h.marks) if (m.bot > m.top) first = Math.min(first, m.top);
			h.ramp = Math.min(RAMP, Math.max(4, first - (foot + GAP) - 2));
		};

		const measureStage = (h: Host) => {
			const ht = hostTop(h, scrollY);
			for (const it of h.items) {
				let top = Infinity;
				let bot = -Infinity;
				for (const c of it.el.dataset.hg === 'stage' ? it.el.children : [it.el]) {
					const q = (c as HTMLElement).getBoundingClientRect();
					if (!q.width || !q.height) continue;
					top = Math.min(top, q.top);
					bot = Math.max(bot, q.bottom);
				}
				if (top !== Infinity) {
					it.top = top - ht;
					it.bot = bot - ht;
				}
			}
			measureMarks(h);
			setRamp(h);
		};

		/** Alpha of words at screen height `y` with the gate open by `g`. */
		const alphaAt = (y: number, g: number) => 1 - g * (1 - ease(Math.min(1, Math.max(0, (y - e) / len))));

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
			whole = foot - 2 + (BAND_NEAR + 2) * k;
			for (const h of hosts) {
				const ht = hostTop(h, y);
				const lift = Math.max(0, -ht);
				// Measure what rides on the footage once, as the scene starts to leave.
				if (lift > 0 && (h.lift === 0 || !h.marked) && h.kind !== 'flow') measureStage(h);
				h.lift = lift;
				const g = Math.min(1, lift / h.ramp);
				for (const it of h.items) {
					const top = ht + it.top;
					const bot = ht + it.bot;
					if (mode === 'fade') {
						const on = g > 0 && top < e + len && bot > -40;
						if (on) {
							it.el.style.setProperty('--hg-t', `${(ht + it.o).toFixed(1)}px`);
							it.el.style.setProperty('--hg-g', g.toFixed(3));
						}
						if (on !== it.on) {
							it.on = on;
							it.el.toggleAttribute('data-hg-on', on);
						}
					} else if (g > 0 && bot > 0) {
						want = Math.max(want, g * near(top) * Math.min(1, bot / 24));
					}
				}
				for (const m of h.marks) {
					const top = ht + m.top;
					const bot = ht + m.bot;
					if (mode === 'fade') {
						const a = g > 0 && top < e + len ? alphaAt(top, g) : 1;
						const on = a < 1;
						if (on) m.el.style.setProperty('--hg-a', a.toFixed(3));
						if (on !== m.on) {
							m.on = on;
							m.el.toggleAttribute('data-hg-a', on);
						}
					} else if (g > 0 && bot > 0 && m.bot > m.top) {
						want = Math.max(want, g * near(top) * Math.min(1, bot / 24));
					}
				}
			}
			if (mode === 'band') {
				if (Math.abs(want - band) > 0.002) {
					band = want;
					root.style.setProperty('--hg-band', want.toFixed(3));
				}
				// The light span under the band (one edge crosses it at a time).
				const reach = foot + 72;
				let a = 0;
				let b = 0;
				for (const [t, bt] of lights) {
					const lo = Math.max(0, t - y);
					const hi = Math.min(reach, bt - y);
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
		let reach = 0;
		let whole = 0;
		const near = (top: number) => Math.min(1, Math.max(0, (reach - top) / (reach - whole)));

		const onScroll = () => {
			if (!raf) raf = requestAnimationFrame(frame);
		};
		let pend = 0;
		const remeasure = () => {
			cancelAnimationFrame(pend);
			pend = requestAnimationFrame(measure);
		};
		measure();
		addEventListener('scroll', onScroll, { passive: true });
		addEventListener('resize', remeasure);
		// The page's height changes as fonts arrive and pictures size themselves: measure again.
		const ro = new ResizeObserver(remeasure);
		ro.observe(document.body);
		const rq = matchMedia('(prefers-reduced-motion: reduce)');
		rq.addEventListener('change', remeasure);
		return () => {
			cancelAnimationFrame(raf);
			cancelAnimationFrame(pend);
			removeEventListener('scroll', onScroll);
			removeEventListener('resize', remeasure);
			rq.removeEventListener('change', remeasure);
			ro.disconnect();
			delete root.dataset.head;
			root.style.removeProperty('--hg-band');
			for (const h of hosts)
				for (const it of [...h.items, ...h.marks]) {
					it.el.removeAttribute('data-hg-on');
					it.el.removeAttribute('data-hg-a');
				}
		};
	};
}
