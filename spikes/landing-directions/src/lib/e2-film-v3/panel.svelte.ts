// Where the small panel beside a frame stands, by the window. It has no slate: its words, short throughout
// (film/brief.ts), and its chart are laid on the picture.
//   in the corner   a wide window (1200 px up): beside the frame's words, on a soft shade
//   along the foot  a window that is not (an unfolded phone, a tablet held upright past 900 px, a phone on its
//                   side): one line on the picture's foot
//   under the frame a window held upright that is no wider than 900 px
// An opening that draws its own small panel (keepsOwn) keeps it where it was made to stand.
import { MediaQuery } from 'svelte/reactivity';
import type { Reading } from './film/types.js';

/** The attribute on <html> that says the opening was asked for by name (?open=…), and what is known of its panel
 *  before its scene runs: that it is drawn small in its own way (`own`, keepsOwn below), that it is the tower's, whose
 *  height is known (`tower`), or nothing (`named`). The CSS leaves the picture and the words where they will be until then. */
const OPEN_ATTR = 'data-e2-open';
const OWN_OPEN = /^j[5-9]/;
const TOWER_OPEN = /^g1[01]$/;
const kindOf = (open: string) => (OWN_OPEN.test(open) ? 'own' : TOWER_OPEN.test(open) ? 'tower' : 'named');

export const readOpen = () => {
	const open = new URLSearchParams(location.search).get('open');
	if (open) document.documentElement.setAttribute(OPEN_ATTR, kindOf(open));
	else document.documentElement.removeAttribute(OPEN_ATTR);
};

/** Leaving the site: the document is handed back without it. */
export const dropOpen = () => document.documentElement.removeAttribute(OPEN_ATTR);

/** The head's own lines: the opening's name on the document before anything is drawn. */
export const EARLY_OPEN = `<script>(function(){var o=new URLSearchParams(location.search).get('open');if(o)document.documentElement.setAttribute('${OPEN_ATTR}',${OWN_OPEN}.test(o)?'own':${TOWER_OPEN}.test(o)?'tower':'named')})()</script>`;

/** From this width up the panel has a corner of the picture to itself. */
const wide = new MediaQuery('(min-width: 1200px)', false);

/** An opening whose panel is drawn small in its own way (?open=j5…, j6…: ReadoutJ5 and those after it) and
 *  finds the people it marks by where that panel stands: it is not moved. */
export const keepsOwn = (open: string, reading: Reading | null) => !!reading?.compact || OWN_OPEN.test(open);

/** Whether a frame's panel lies along the picture's foot now. `upright`: the window has it under the picture. */
export const alongFoot = (upright: boolean, own = false) => !own && !upright && !wide.current;

/** The line lies on the picture, so what stands at the frame's foot (a research area's name) rises
 *  above it; the frame reads `--lying` (its height) off it. */
export const lies = (line: HTMLElement) => {
	const host = line.closest<HTMLElement>('.scene, .head');
	if (!host) return;
	let raf = 0;
	const set = () => {
		raf = 0;
		host.style.setProperty('--lying', `${Math.ceil(line.getBoundingClientRect().height)}px`);
	};
	const ro = new ResizeObserver(() => {
		if (!raf) raf = requestAnimationFrame(set);
	});
	// (its padding grows with the window's height: the box with it is the one watched)
	ro.observe(line, { box: 'border-box' });
	return () => {
		ro.disconnect();
		if (raf) cancelAnimationFrame(raf);
		host.style.removeProperty('--lying');
	};
};
