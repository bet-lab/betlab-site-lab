// The site's two grounds: night (dark) and day (light). A reader's choice is kept in the browser; with none
// the system's preference is followed, and followed again when it changes. The ground is settled by a small
// script in the page's head (`BOOT`) before anything is drawn, so the page never shows the other one first:
// it writes it on the document (`data-e1v3-theme`), and this module reads it from there as soon as it is loaded
// in the browser. The markup never depends on it (it is written out ahead of time, at night): what differs by
// ground is told apart by style, from the document's attribute (data-sky in style.css).
//
// The ground is the ground of the words only: the head line, the foot, the inner pages and the landing's sheet.
// The places of the stage, the opening picture and the doors stay at night on either ground.

export type Mode = 'light' | 'dark';

const MODE_KEY = 'e1v3-theme';

/** the colour the browser gives its own frame, by ground */
const LIGHT = '#ecf0f5', DARK = '#060d16';

/**
 * Runs in the page's head before the body is read: the ground. Kept as plain ES5 in one string, so that nothing
 * has to load before it. A browser that keeps nothing (or refuses the store) still takes the system's ground.
 */
export const BOOT = `(function(){var d=document.documentElement,m,k=null;try{k=localStorage.getItem('${MODE_KEY}')}catch(e){}if(k==='light'||k==='dark')m=k;else{try{m=matchMedia('(prefers-color-scheme: light)').matches?'light':'dark'}catch(e){m='dark'}}d.setAttribute('data-e1v3-theme',m);var t=document.querySelector('meta[name="theme-color"]');if(t)t.setAttribute('content',m==='light'?'${LIGHT}':'${DARK}')})()`;

/** BOOT as the element the page's head carries (its closing tag escaped, so no reader of a component takes it for one). */
export const BOOT_TAG = `<script>${BOOT}<\/script>`;

/** What the reader chose for the ground, if anything (a store that refuses is as one that keeps nothing). */
const chosenMode = (): Mode | null => {
	try {
		const k = localStorage.getItem(MODE_KEY);
		return k === 'light' || k === 'dark' ? k : null;
	} catch {
		return null;
	}
};

class Theme {
	/** the ground of the page */
	mode = $state<Mode>('dark');
	/** the reader chose the ground (else it follows the system) */
	chosen = $state(false);
	/** the ground the reader chose that the store refused to keep (it holds while the page lives) */
	private unsaved: Mode | null = null;
	/** the latest turn of the ground: only its own frames end it */
	private turns = 0;
	constructor() {
		if (typeof document !== 'undefined') this.read();
	}

	/** What the head's script settled. */
	private read() {
		const m = document.documentElement.getAttribute('data-e1v3-theme');
		if (m === 'light' || m === 'dark') this.mode = m;
		// read anew each time: a choice the store no longer keeps lets the system lead again
		this.chosen = this.unsaved !== null || chosenMode() !== null;
	}

	/** Settles the ground again as the site is entered (the head's script ran only if the page was loaded whole,
	 *  and a choice the store refused holds while the page lives), and follows the system while the reader has
	 *  not chosen. Run once per entering. */
	start() {
		const m: Mode = this.unsaved ?? chosenMode() ?? (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');
		document.documentElement.setAttribute('data-e1v3-theme', m);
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
	return document.documentElement.getAttribute('data-e1v3-theme') === 'light' ? 'day' : 'night';
};
