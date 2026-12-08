// Where the reader is. The page has two layouts (a pinned stage, and a document that reads from
// top to bottom), and the stage is measured in screens: when the screen changes size, or the page
// goes from one layout to the other, the same scroll offset is a different place. So the place is
// kept in terms of the content (which field, and how far into it) and found again afterwards.
import { SPAN, score } from './score.js';

export type Place =
	| {
			where: 'in';
			/** Read from the pinned stage: then u is exact, in screens. */
			live: boolean;
			u: number;
			/** -1 the opening, 0..n-1 a field, n the way the work goes. */
			part: number;
			/** How far into that part, 0..1. */
			frac: number;
	  }
	| {
			where: 'after';
			/** How far the end of the stage is above the top of the screen: px, or a share of the screen while it is still leaving. */
			past: number;
			share: boolean;
			/** Which of the sections after the stage is at the top of the screen, and how far into it (0..1), once one is. */
			block?: number;
			into?: number;
	  };

const clamp = (v: number, lo = 0, hi = 1) => (v < lo ? lo : v > hi ? hi : v);

// A reload, or a step back, is put where it was by the browser: at the offset it had, in a page
// that is still a document and shorter than the stage. Far down the page that offset does not
// exist yet. So the place is also kept as the page is left, and found again when it comes back.
// It is kept for the entry of the browser's history the page was on, and for no other: the same
// address can be in the history more than once, each time left at a place of its own.
const KEY = 'dartwork:type-v2:place';
const TAG = 'dartwork:type-v2:entry';

/** The name of the entry of the history the page is on, if it has been given one. */
export const entry = (): string | null => {
	const state: unknown = history.state;
	const id = state && typeof state === 'object' ? (state as Record<string, unknown>)[TAG] : null;
	return typeof id === 'string' ? id : null;
};

/** The name of the entry, given now if it had none. An entry with a name has been read before. */
export const named = (): string | null => {
	const had = entry();
	if (had) return had;
	try {
		const state: unknown = history.state;
		const id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
		// no address is given: the entry keeps the one it has, with its hash
		history.replaceState({ ...(state && typeof state === 'object' ? state : {}), [TAG]: id }, '');
		return entry();
	} catch {
		return null;
	}
};

export const keep = (place: Place, id: string | null) => {
	if (!id) return;
	try {
		sessionStorage.setItem(`${KEY}:${id}`, JSON.stringify(place));
	} catch {
		// no storage: the browser's own offset is what there is
	}
};

/** The place this entry was left at, once. */
export const recall = (id: string): Place | null => {
	try {
		const key = `${KEY}:${id}`;
		const raw = sessionStorage.getItem(key);
		sessionStorage.removeItem(key);
		const place = raw ? JSON.parse(raw) : null;
		return place?.where === 'in' || place?.where === 'after' ? place : null;
	} catch {
		return null;
	}
};

export function createPlace(section: HTMLElement, stage: HTMLElement, n: number) {
	const { segs, aboutAt } = score(n);
	const starts = Array.from({ length: n }, (_, i) => segs.find((s) => s.kind === 'ask' && s.i === i)?.from ?? 0);
	/** The part of a field's turn in which its question and its word are on the stage. */
	const RUN = SPAN.ask + SPAN.find + SPAN.act + SPAN.hold;

	// the height of the screen as the stage counts it: not the height that changes when a toolbar slides away
	const probe = document.createElement('i');
	probe.style.cssText =
		'position:fixed;left:0;top:0;width:0;height:100svh;visibility:hidden;pointer-events:none';
	probe.setAttribute('aria-hidden', 'true');
	section.append(probe);

	const live = () => section.classList.contains('live');
	const screen = () => (live() ? stage.offsetHeight : probe.offsetHeight) || innerHeight;
	const line = () => (parseFloat(getComputedStyle(stage).getPropertyValue('--bar')) || 64) + 8;
	const blocks = () =>
		[
			stage.querySelector('[data-sheet="hero"]'),
			...stage.querySelectorAll('.theme'),
			stage.querySelector('[data-sheet="about"]')
		].filter(Boolean) as HTMLElement[];

	// what comes after the stage: sections whose height also answers to the screen
	const after = () => {
		const list: HTMLElement[] = [];
		for (let e = section.nextElementSibling; e; e = e.nextElementSibling) list.push(e as HTMLElement);
		return list;
	};

	return {
		/** The size of the screen, as far as the layout is concerned. */
		shape: () => `${document.documentElement.clientWidth}x${probe.offsetHeight}`,

		read(): Place {
			const box = section.getBoundingClientRect();
			const vh = screen();
			if (live() ? box.bottom < vh * 0.5 : box.bottom <= line()) {
				const past = -box.bottom;
				if (past < 0) return { where: 'after', past: past / vh, share: true };
				const next = after();
				let k = -1;
				for (let i = 0; i < next.length; i++) if (next[i].getBoundingClientRect().top <= 1) k = i;
				if (k < 0) return { where: 'after', past, share: false };
				const r = next[k].getBoundingClientRect();
				return { where: 'after', past, share: false, block: k, into: clamp(-r.top / (r.height || 1)) };
			}
			if (live()) {
				const u = Math.max(0, -box.top / vh);
				const seg = segs.find((s) => u < s.to) ?? segs[segs.length - 1];
				const p = (u - seg.from) / (seg.to - seg.from);
				let part = seg.kind === 'about' ? n : seg.i;
				if (seg.kind === 'first' && p >= 0.5) part = 0;
				if (seg.kind === 'reform' && p >= 0.5) part = seg.i + 1;
				const frac = part >= 0 && part < n ? clamp((u - starts[part]) / RUN) : 0;
				return { where: 'in', live: true, u, part, frac };
			}
			const list = blocks();
			const at = line();
			let k = 0;
			for (let i = 0; i < list.length; i++) if (list[i].getBoundingClientRect().top <= at) k = i;
			const r = list[k].getBoundingClientRect();
			return { where: 'in', live: false, u: 0, part: k - 1, frac: clamp((at - r.top) / (r.height || 1)) };
		},

		/** Scrolls so that the reader is at this place again, in the layout the page has now. */
		restore(place: Place) {
			const box = section.getBoundingClientRect();
			const vh = screen();
			let delta: number;
			if (place.where === 'after') {
				const r = place.block === undefined ? undefined : after()[place.block]?.getBoundingClientRect();
				delta = r
					? r.top + (place.into ?? 0) * r.height
					: box.bottom + (place.share ? place.past * vh : place.past);
			} else if (live()) {
				const u = place.live
					? place.u
					: place.part < 0
						? 0
						: place.part >= n
							? aboutAt
							: starts[place.part] + Math.max(SPAN.ask * 0.5, place.frac * RUN);
				delta = box.top + u * vh;
			} else {
				const list = blocks();
				const r = list[clamp(place.part + 1, 0, list.length - 1)].getBoundingClientRect();
				delta = place.part < 0 && place.frac === 0 ? box.top : r.top + place.frac * r.height - line();
			}
			if (Math.abs(delta) > 1) window.scrollBy({ top: delta, behavior: 'instant' });
		},

		destroy() {
			probe.remove();
		}
	};
}
