// How the eye moves between the building and a room. The site's frame (Shell.svelte) wraps every
// change of page in a view transition; these pages only name what travels and choose the move:
//   in    a room that was pressed grows into the head of its person's page while the building around
//         it is passed by, the way one walks up to a lit window and in;
//   out   the reverse: the head shrinks back into its room and the building comes back around it;
//   next  from one person's room to a neighbour's, sideways along the building (prev: the other way).
// Without view transitions, or with reduced motion, the page simply changes (the frame decides that).
import { people } from '#lib/site/people.js';
import { read } from '../context.js';

export const ROOM = 'pc-room';
export const NAME = 'pc-name';

type Here = { kind: 'list' } | { kind: 'person'; slug: string };
/** Which of these pages an address is, if any. */
export const where = (pathname: string | undefined): Here | null => {
	if (!pathname) return null;
	const m = read(pathname).path.match(/^people-c\/(?:([a-z-]+)\/)?$/);
	if (!m) return null;
	return m[1] ? { kind: 'person', slug: m[1] } : { kind: 'list' };
};

const still = () => !document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches;

// The room that was pressed (a plain click), and the room the list gives the names to when the reader
// comes back from that person's page; the list's scroll when it was left for a person (null when the
// reader came to the people's pages straight to a person, or has been elsewhere since).
let pressed: { room: HTMLElement; slug: string } | null = null;
let returning: string | null = null;
let origin: number | null = null;
let named: HTMLElement[] = [];
let timer: ReturnType<typeof setTimeout> | undefined;

// Whether the last thing the reader did was on the keyboard: the room they come back to takes the
// keyboard only then (Safari would otherwise draw the focus ring after a click as well). Watched only
// while one of these pages is open (each page calls `watchInput` in an effect). Leaving these pages
// for another part of the site, the state is dropped once the page that watched is gone: what the
// reader does there goes unwatched, so a later return through the history starts from the pointer.
let keyed = false;
let exiting = false;
const onKey = () => (keyed = true);
const onPointer = () => (keyed = false);
export const watchInput = () => {
	const opts = { capture: true, passive: true } as const;
	window.addEventListener('keydown', onKey, opts);
	window.addEventListener('pointerdown', onPointer, opts);
	// leaving the document (an article's link in the same tab): if the browser keeps the page and brings
	// it back, nothing here unmounted, so the state is dropped as the page is hidden
	window.addEventListener('pagehide', onPointer);
	return () => {
		window.removeEventListener('keydown', onKey, opts);
		window.removeEventListener('pointerdown', onPointer, opts);
		window.removeEventListener('pagehide', onPointer);
		if (exiting) keyed = exiting = false;
	};
};

/** A room's link was clicked: with a plain click, that room is the one that travels. */
export const press = (e: MouseEvent, slug: string) => {
	const plain = !(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0);
	const room = (e.currentTarget as HTMLElement).closest<HTMLElement>('[data-pc-room]');
	pressed = plain && room ? { room, slug } : null;
};

/** The room the list should give the travelling names to as it comes back, once. */
export const takeReturning = () => {
	const s = returning;
	returning = null;
	return s;
};

const html = () => document.documentElement;

const unname = () => {
	for (const el of named) el.style.viewTransitionName = '';
	named = [];
};

/** Forgets the move once it has been made (a later change of page chooses its own). */
const settle = () => {
	clearTimeout(timer);
	timer = setTimeout(() => {
		delete html().dataset.pc;
		unname();
	}, 1400);
};

const headTop = () => {
	const frame = document.querySelector('.e1v2');
	return frame ? parseFloat(getComputedStyle(frame).getPropertyValue('--head')) || 64 : 64;
};

/**
 * Where the camera stands so that a room (in the window) and the head of the person's page (the full
 * width, under the head line) are the same picture at two scales.
 */
const aim = (r: DOMRect) => {
	const w = html().clientWidth;
	const s = Math.max(1.4, w / Math.max(1, r.width));
	const top = headTop();
	const st = html().style;
	st.setProperty('--pc-s', String(s));
	st.setProperty('--pc-ox', `${(s * r.left) / (s - 1)}px`);
	st.setProperty('--pc-oy', `${(s * r.top - top) / (s - 1)}px`);
};

/** what these pages need to know of a change of page (`to.scroll`: the place a move through the history stands at) */
type Change = { from: { url: URL } | null; to: { url: URL; scroll?: { x: number; y: number } | null } | null };

// the person's page that comes takes no part in the move either (its head is set down as it stands)
let bare = false;

/** Called by these pages at the start of every change of page they are left by. */
export const leave = (nav: Change) => {
	bare = false;
	clearTimeout(timer);
	unname();
	delete html().dataset.pc;
	const from = where(nav.from?.url.pathname);
	const to = where(nav.to?.url.pathname);
	const p = pressed;
	pressed = null;
	// where to come back to is kept whether or not the move is shown (reduced motion, no transitions)
	if (from?.kind === 'list') origin = to?.kind === 'person' ? scrollY : null;
	else if (!to) origin = null;
	// leaving these pages: the keyboard state goes with the page that watched it (see `watchInput`)
	exiting = !to;
	if (!to) keyed = false;
	if (from?.kind === 'person' && to?.kind === 'list') returning = from.slug;
	if (!from || !to || still() || nav.to?.url.pathname === nav.from?.url.pathname) return;

	if (to.kind === 'person' && p && p.slug === to.slug && p.room.isConnected) {
		// a room that still carries the names from coming back gives them up: one picture per name
		for (const el of document.querySelectorAll<HTMLElement>('[data-pc-room], [data-pc-room] [data-pc-name]'))
			el.style.viewTransitionName = '';
		// the head of the page that is open (a person's page whose small building was pressed) stands down
		for (const el of document.querySelectorAll<HTMLElement>('[data-pc-head], [data-pc-head] [data-pc-name]')) {
			el.style.viewTransitionName = 'none';
			named.push(el);
		}
		const name = p.room.querySelector<HTMLElement>('[data-pc-name]');
		p.room.style.viewTransitionName = ROOM;
		named.push(p.room);
		if (name) {
			name.style.viewTransitionName = NAME;
			named.push(name);
		}
		aim(p.room.getBoundingClientRect());
		html().dataset.pc = 'in';
	} else if (from.kind === 'person' && (!headShows() || (to.kind === 'person' && !headShowsAt(nav.to?.scroll?.y)))) {
		// one of the two heads is out of sight: the reader has scrolled past this one, or the history's place
		// for the person to come lies below theirs (the pages share one layout, so this head's place in its
		// page says where that one will be). Neither takes part; the page changes the frame's plain way.
		standDown();
		bare = to.kind === 'person';
	} else if (from.kind === 'person' && to.kind === 'list') {
		html().dataset.pc = 'out';
	} else if (from.kind === 'person' && to.kind === 'person' && from.slug !== to.slug) {
		const i = people.findIndex((q) => q.slug === from.slug);
		const j = people.findIndex((q) => q.slug === to.slug);
		html().dataset.pc = j > i ? 'next' : 'prev';
	}
	settle();
};

const headShows = () => {
	const name = document.querySelector<HTMLElement>('[data-pc-head] [data-pc-name]');
	return !!name && shows(name);
};

/** Whether the head's name would be whole below the head line with the page scrolled to `y` (unknown: the top). */
const headShowsAt = (y: number | undefined) => {
	const name = document.querySelector<HTMLElement>('[data-pc-head] [data-pc-name]');
	if (!name || y === undefined) return true;
	const r = name.getBoundingClientRect();
	const d = scrollY - y;
	return r.top + d >= headTop() - 1 && r.bottom + d <= innerHeight + 1;
};

/** The head of the person's page in the window takes no part in the move; the frame's plain change stands. */
const standDown = () => {
	delete html().dataset.pc;
	for (const el of document.querySelectorAll<HTMLElement>('[data-pc-head], [data-pc-head] [data-pc-name]')) {
		el.style.viewTransitionName = 'none';
		named.push(el);
	}
};

/**
 * Called by a person's page as it stands after every change of page: its head takes no part when the
 * page that left said so, or (should the guess have missed) when the place it stands at hides the head.
 */
export const land = () => {
	const pc = html().dataset.pc;
	if (bare || ((pc === 'next' || pc === 'prev') && !headShows())) standDown();
	bare = false;
};

/**
 * Called by the list as it stands again after a person's page: back to where it was, the camera set
 * on the room it comes out of, and (for a reader on the keyboard) the keyboard on that room's link.
 * Going back in the browser's history (`restored`), the browser's own place for that entry stands.
 * When the place does not show the room (the reader came straight to the person, or went on from the
 * first person to another), the room is brought into view; a place from the history is left as it is,
 * and a room whose name is out of sight there neither draws the move nor takes the keyboard.
 */
export const arrive = (room: HTMLElement | null, restored: boolean) => {
	if (!restored && origin !== null) scrollTo({ top: origin, behavior: 'instant' });
	origin = null;
	if (!room) return;
	const link = room.querySelector<HTMLElement>('a');
	if (!restored && !shows(room)) reveal(room);
	if (restored && !(link && shows(link))) {
		delete html().dataset.pc;
		for (const el of [room, room.querySelector<HTMLElement>('[data-pc-name]')]) if (el) el.style.viewTransitionName = 'none';
		return;
	}
	if (html().dataset.pc === 'out') aim(room.getBoundingClientRect());
	// a room taller than the window below the head line may still hide its name: let the focus show it
	if (keyed && link) link.focus({ preventScroll: shows(link) });
};

/** Whether an element is whole in the window below the head line. */
const shows = (el: HTMLElement) => {
	const r = el.getBoundingClientRect();
	return r.top >= headTop() - 1 && r.bottom <= innerHeight + 1;
};

/** Scrolls the least that brings a room whole below the head line, with a little air where there is room. */
const reveal = (el: HTMLElement) => {
	const r = el.getBoundingClientRect();
	const top = headTop();
	const space = innerHeight - top;
	const air = Math.max(0, Math.min(16, (space - r.height) / 2));
	const by = r.top < top || r.height > space ? r.top - top - air : r.bottom - innerHeight + air;
	scrollBy({ top: by, behavior: 'instant' });
};
