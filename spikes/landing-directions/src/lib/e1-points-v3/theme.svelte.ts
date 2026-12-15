// The site's two grounds: night (dark) and day (light). A reader's choice is kept in the browser; with none
// the system's preference is followed, and followed again when it changes. The ground is settled by a small
// script in the page's head (`BOOT`) before anything is drawn, so the page never shows the other one first:
// it writes it on the document (`data-e1v3-theme`), and this module reads it from there as soon as it is loaded
// in the browser — before the page comes alive, so that the stage loads only the pictures of the ground it shows.
// The markup never depends on it (it is written out ahead of time, at night): what differs by ground is told
// apart by style, from the document's attributes (.at-night, .by-day, data-sky in style.css).
//
// Two ways of carrying the day are kept side by side (the address's `?tm=`): `a` turns the places of the
// stage to day as well, where a day plate of the place exists; `b` turns only the ground of the words, and the
// places stay at night. The way is kept for the tab (a link without the key keeps it).
import type { TopicId } from '#lib/site/topics.js';

export type Mode = 'light' | 'dark';
export type Way = 'a' | 'b';

const MODE_KEY = 'e1v3-theme';
const WAY_KEY = 'e1v3-tm';

/** The event a part of the page sends when the ground under the head line may have changed (the stage, as the
 *  reader moves from a place by day to one at night). */
export const SKY = 'e1v3-sky';

/** The places that have a day plate (the opening resolves into the first). */
export const DAY_PLACES: ReadonlySet<TopicId> = new Set<TopicId>(['probabilistic', 'exergy']);

/**
 * Runs in the page's head before the body is read: the ground, the way, and whether the places are seen by day.
 * Kept as plain ES5 in one string, so that nothing has to load before it.
 */
export const BOOT = `(function(){var d=document.documentElement,m='dark',w='a';try{var q=new URLSearchParams(location.search).get('tm');if(q==='a'||q==='b')sessionStorage.setItem('${WAY_KEY}',q);var s=sessionStorage.getItem('${WAY_KEY}');if(s==='a'||s==='b')w=s;var k=localStorage.getItem('${MODE_KEY}');m=k==='light'||k==='dark'?k:matchMedia('(prefers-color-scheme: light)').matches?'light':'dark'}catch(e){}d.setAttribute('data-e1v3-theme',m);d.setAttribute('data-e1v3-tm',w);d.setAttribute('data-e1v3-scene',m==='light'&&w==='a'?'day':'night')})()`;

/** BOOT as the element the page's head carries (its closing tag escaped, so no reader of a component takes it for one). */
export const BOOT_TAG = `<script>${BOOT}<\/script>`;

/** What BOOT does, for a page whose head has not run it (one reached from a page of another site of the hub). */
const settle = () => {
	const d = document.documentElement;
	let m: Mode = 'dark', w: Way = 'a';
	try {
		const q = new URLSearchParams(location.search).get('tm');
		if (q === 'a' || q === 'b') sessionStorage.setItem(WAY_KEY, q);
		const s = sessionStorage.getItem(WAY_KEY);
		if (s === 'a' || s === 'b') w = s;
		const k = localStorage.getItem(MODE_KEY);
		m = k === 'light' || k === 'dark' ? k : matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
	} catch {
		/* a browser that keeps nothing has the night and the first way */
	}
	d.setAttribute('data-e1v3-theme', m);
	d.setAttribute('data-e1v3-tm', w);
	d.setAttribute('data-e1v3-scene', m === 'light' && w === 'a' ? 'day' : 'night');
};

class Theme {
	/** the ground of the page */
	mode = $state<Mode>('dark');
	/** how far the day goes */
	way = $state<Way>('a');
	/** the reader chose the ground (else it follows the system) */
	chosen = $state(false);
	constructor() {
		if (typeof document !== 'undefined') this.read();
	}

	/** The places are seen by day. */
	get day() {
		return this.mode === 'light' && this.way === 'a';
	}

	/** Whether the place is drawn by day on this page. */
	dayOf(id: TopicId) {
		return this.day && DAY_PLACES.has(id);
	}

	/** What the head's script settled. */
	private read() {
		const d = document.documentElement;
		const m = d.getAttribute('data-e1v3-theme');
		const w = d.getAttribute('data-e1v3-tm');
		if (m === 'light' || m === 'dark') this.mode = m;
		if (w === 'a' || w === 'b') this.way = w;
		try {
			const k = localStorage.getItem(MODE_KEY);
			this.chosen = k === 'light' || k === 'dark';
		} catch {
			this.chosen = false;
		}
	}

	/** Reads what the head's script settled (a page reached from another site's page has had no such script: it is
	 *  settled here then), and follows the system while the reader has not chosen. */
	start() {
		const d = document.documentElement;
		if (!d.hasAttribute('data-e1v3-theme')) settle();
		this.read();
		this.paint();
		const sys = matchMedia('(prefers-color-scheme: light)');
		const follow = () => {
			if (!this.chosen) this.set(sys.matches ? 'light' : 'dark', false);
		};
		sys.addEventListener('change', follow);
		return () => sys.removeEventListener('change', follow);
	}

	/** Sets the ground; `keep`: the reader chose it, and it is kept for the next visit. */
	set(mode: Mode, keep = true) {
		this.mode = mode;
		if (keep) {
			this.chosen = true;
			try {
				localStorage.setItem(MODE_KEY, mode);
			} catch {
				/* a browser that keeps nothing still turns the page */
			}
		}
		this.paint();
	}

	/** The ground on the document, and the colour the browser gives its own frame. */
	private paint() {
		const d = document.documentElement;
		// the turn is at once: fades of different lengths would let words and their ground pass each other
		d.setAttribute('data-e1v3-turning', '');
		requestAnimationFrame(() => requestAnimationFrame(() => d.removeAttribute('data-e1v3-turning')));
		d.setAttribute('data-e1v3-theme', this.mode);
		d.setAttribute('data-e1v3-scene', this.day ? 'day' : 'night');
		document.querySelector('meta[name="theme-color"]')?.setAttribute('content', this.mode === 'light' ? '#ecf0f5' : '#060d16');
	}

	toggle() {
		this.set(this.mode === 'light' ? 'dark' : 'light');
	}
}

export const theme = new Theme();

/** The ground a part of the page stands on (its nearest data-sky, as style.css reads it). */
export const skyOf = (el: Element): 'day' | 'night' => {
	const s = el.closest('[data-sky]')?.getAttribute('data-sky');
	if (s === 'day' || s === 'night') return s;
	const d = document.documentElement;
	if (s === 'scene') return d.getAttribute('data-e1v3-scene') === 'day' ? 'day' : 'night';
	return d.getAttribute('data-e1v3-theme') === 'light' ? 'day' : 'night';
};
