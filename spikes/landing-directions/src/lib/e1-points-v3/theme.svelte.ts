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

/** the colour the browser gives its own frame, by ground */
const LIGHT = '#ecf0f5', DARK = '#060d16';

/**
 * Runs in the page's head before the body is read: the ground, the way, and whether the places are seen by day.
 * Kept as plain ES5 in one string, so that nothing has to load before it. Each store is asked on its own, so a
 * browser that keeps nothing (or refuses one store) still takes the address's way and the system's ground.
 */
export const BOOT = `(function(){var d=document.documentElement,m,w='a',q=null,s=null,k=null;try{q=new URLSearchParams(location.search).get('tm')}catch(e){}if(q==='a'||q==='b'){w=q;try{sessionStorage.setItem('${WAY_KEY}',q)}catch(e){}}else{try{s=sessionStorage.getItem('${WAY_KEY}')}catch(e){}if(s==='a'||s==='b')w=s}try{k=localStorage.getItem('${MODE_KEY}')}catch(e){}if(k==='light'||k==='dark')m=k;else{try{m=matchMedia('(prefers-color-scheme: light)').matches?'light':'dark'}catch(e){m='dark'}}d.setAttribute('data-e1v3-theme',m);d.setAttribute('data-e1v3-tm',w);d.setAttribute('data-e1v3-scene',m==='light'&&w==='a'?'day':'night');var t=document.querySelector('meta[name="theme-color"]');if(t)t.setAttribute('content',m==='light'?'${LIGHT}':'${DARK}')})()`;

/** BOOT as the element the page's head carries (its closing tag escaped, so no reader of a component takes it for one). */
export const BOOT_TAG = `<script>${BOOT}<\/script>`;

/** The way the address names, if it names one. */
const wayOf = (search: string): Way | null => {
	const q = new URLSearchParams(search).get('tm');
	return q === 'a' || q === 'b' ? q : null;
};

/** What the reader chose for the ground, if anything (a store that refuses is as one that keeps nothing). */
const chosenMode = (): Mode | null => {
	try {
		const k = localStorage.getItem(MODE_KEY);
		return k === 'light' || k === 'dark' ? k : null;
	} catch {
		return null;
	}
};

/** A way the address named that the tab's store refused to keep: it holds while the site's module lives, before
 *  what the store kept earlier (a store that reads but refuses to write would otherwise bring the older way back). */
let unsavedWay: Way | null = null;

/** Keeps the way the address named for the tab. */
const keepWay = (w: Way) => {
	try {
		sessionStorage.setItem(WAY_KEY, w);
		unsavedWay = null;
	} catch {
		unsavedWay = w;
	}
};

/** What BOOT does, settled again each time the site is entered (a page reached by the router has not run the
 *  head's script, and the address may name another way than when the site was last left). `unsaved`: a choice
 *  of the ground the store refused to keep, which holds while the page lives, before anything the store has;
 *  `way`: the way the page was on, for an address that names none where the tab's store keeps nothing. */
const settle = (unsaved: Mode | null, way: Way) => {
	const d = document.documentElement;
	let w: Way = way;
	const q = wayOf(location.search);
	if (q) {
		w = q;
		keepWay(q);
	} else if (unsavedWay) {
		w = unsavedWay;
	} else {
		try {
			const s = sessionStorage.getItem(WAY_KEY);
			if (s === 'a' || s === 'b') w = s;
		} catch {
			/* the way the page was on */
		}
	}
	const m: Mode = unsaved ?? chosenMode() ?? (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');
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
	/** the ground the reader chose that the store refused to keep (it holds while the page lives) */
	private unsaved: Mode | null = null;
	/** the latest turn of the ground: only its own frames end it */
	private turns = 0;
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
		// read anew each time: a choice the store no longer keeps lets the system lead again
		this.chosen = this.unsaved !== null || chosenMode() !== null;
	}

	/** Settles the ground and the way again as the site is entered (the head's script ran only if the page was
	 *  loaded whole), and follows the system while the reader has not chosen. Run once per entering. */
	start() {
		settle(this.unsaved, this.way);
		this.read();
		this.paint();
		const sys = matchMedia('(prefers-color-scheme: light)');
		const follow = () => {
			if (!this.chosen) this.set(sys.matches ? 'light' : 'dark', false);
		};
		sys.addEventListener('change', follow);
		return () => sys.removeEventListener('change', follow);
	}

	/** The way an address within the site names, taken as the site's way from then on (none named: kept). */
	follow(search: string) {
		const q = wayOf(search);
		if (!q || q === this.way) return;
		keepWay(q);
		this.way = q;
		document.documentElement.setAttribute('data-e1v3-tm', q);
		this.paint();
	}

	/** Sets the ground; `keep`: the reader chose it, and it is kept for the next visit. */
	set(mode: Mode, keep = true) {
		this.mode = mode;
		if (keep) {
			this.chosen = true;
			try {
				localStorage.setItem(MODE_KEY, mode);
				this.unsaved = null;
			} catch {
				// a browser that keeps nothing still turns the page, and the choice holds while it lives
				this.unsaved = mode;
			}
		}
		this.paint();
	}

	/** The ground on the document, and the colour the browser gives its own frame. */
	private paint() {
		const d = document.documentElement;
		// the turn is at once: fades of different lengths would let words and their ground pass each other
		// (two frames after the latest turn, however close the turns came)
		const turn = ++this.turns;
		d.setAttribute('data-e1v3-turning', '');
		requestAnimationFrame(() =>
			requestAnimationFrame(() => {
				if (turn === this.turns) d.removeAttribute('data-e1v3-turning');
			})
		);
		d.setAttribute('data-e1v3-theme', this.mode);
		d.setAttribute('data-e1v3-scene', this.day ? 'day' : 'night');
		document.querySelector('meta[name="theme-color"]')?.setAttribute('content', this.mode === 'light' ? LIGHT : DARK);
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
