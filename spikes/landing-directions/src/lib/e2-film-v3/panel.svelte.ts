// How the small panel beside a frame stands: as the film was made, or one of ten ways chosen by the
// address (?panel=a…i, r). As with the looks (tone.svelte.ts), the way stands on the document as an
// attribute, so the page's CSS draws it from the first paint, and the pages read it as state for what
// the CSS cannot do alone (where the panel goes, whether it folds).
//   a  bare: no slate; the words and the chart stand on the picture, a soft shade behind them only
//   b  pointer: the panel moves to the emptiest part of the picture and a hairline goes to what it reads
//   c  strip: the picture gives up a band at its foot, and the panel stands in it, off the picture
//   d  clear glass: the slate is thinner and barely blurred, so the picture shows through
//   e  folded: one line (the title and its first value) that opens when pressed or pointed at
//   f  placed: the panel takes whichever corner of the picture covers least of what the frame shows
//   g  faint and short: no slate, the faintest shade, and the panel's words cut to their short form
//   h  veil and short: a slate so thin the picture reads through it whole, the words in their short form
//   i  one line: the panel laid along the picture's foot in one line, its words short, on a shade that
//      fades up into the picture
//   r  by the window: g where it is wide (1200 px up), i where it is not (an unfolded phone, a tablet held
//      upright past 900 px, a phone on its side), and under the picture on a window held upright that is no
//      wider than 900 px, its words short throughout
import { MediaQuery } from 'svelte/reactivity';
import type { Reading } from './film/types.js';

export const PANELS = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'r'] as const;
export type PanelWay = '' | (typeof PANELS)[number];

/** The attribute on <html> that carries the way for the CSS. */
export const PANEL_ATTR = 'data-e2-panel';

/** The attribute that says the opening was asked for by name (?open=…), and what is known of its panel before its
 *  scene runs: that it is drawn small in its own way (`own`, keepsOwn below), that it is the tower's, whose height
 *  is known (`tower`), or nothing (`named`). The CSS leaves the picture and the words where they will be until then. */
export const OPEN_ATTR = 'data-e2-open';
const OWN_OPEN = /^j[5-9]/;
const TOWER_OPEN = /^g10$/;
const kindOf = (open: string) => (OWN_OPEN.test(open) ? 'own' : TOWER_OPEN.test(open) ? 'tower' : 'named');

export const panelLook = $state<{ way: PanelWay }>({ way: '' });

export const panelOf = (search: string): PanelWay => {
	const v = new URLSearchParams(search).get('panel') ?? '';
	return (PANELS as readonly string[]).includes(v) ? (v as PanelWay) : '';
};

export const readPanel = () => {
	panelLook.way = panelOf(location.search);
	if (panelLook.way) document.documentElement.setAttribute(PANEL_ATTR, panelLook.way);
	else document.documentElement.removeAttribute(PANEL_ATTR);
	const open = new URLSearchParams(location.search).get('open');
	if (open) document.documentElement.setAttribute(OPEN_ATTR, kindOf(open));
	else document.documentElement.removeAttribute(OPEN_ATTR);
};

/** Leaving the site: the document is handed back without the way. */
export const dropPanel = () => {
	document.documentElement.removeAttribute(PANEL_ATTR);
	document.documentElement.removeAttribute(OPEN_ATTR);
};

/** The head's own lines: the way on the document before anything is drawn. */
export const EARLY_PANEL = `<script>(function(){var q=new URLSearchParams(location.search),d=document.documentElement,t=q.get('panel'),o=q.get('open');if(${JSON.stringify(PANELS)}.indexOf(t)>=0)d.setAttribute('${PANEL_ATTR}',t);if(o)d.setAttribute('${OPEN_ATTR}',${OWN_OPEN}.test(o)?'own':${TOWER_OPEN}.test(o)?'tower':'named')})()</script>`;

/** r: from this width up the panel has a corner of the picture to itself. */
const wide = new MediaQuery('(min-width: 1200px)', false);

/** An opening whose panel is drawn small in its own way (?open=j5…, j6…: ReadoutJ5 and those after it) and
 *  finds the people it marks by where that panel stands: no way moves it or changes it. */
export const keepsOwn = (open: string, reading: Reading | null) => !!reading?.compact || OWN_OPEN.test(open);

/** The way one frame's panel stands now: r as the window has it, and as made (`''`) where it keeps its own. */
export const standOf = (way: PanelWay, own = false): Exclude<PanelWay, 'r'> => (own ? '' : way === 'r' ? (wide.current ? 'g' : 'i') : way);

/** Off the words' line: moved over the picture (b, f), onto a band under it (c) or along its foot (i). */
export const isOff = (stand: PanelWay) => stand === 'b' || stand === 'c' || stand === 'f' || stand === 'i';

/** The ways whose panel speaks in its short form (film/brief.ts). */
export const isShort = (stand: PanelWay) => stand === 'g' || stand === 'h' || stand === 'i';

/** i: the line lies on the picture, so what stands at the frame's foot (a research area's name) rises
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

/** c: the band is no lower than what it holds (a title that runs to several lines, or many rows, on a
 *  short window); the frame reads `--need` off its band and gives up that much at least. */
export const holds = (band: HTMLElement) => {
	const host = band.closest<HTMLElement>('.scene, .head');
	if (!host) return;
	const parts = [...band.querySelectorAll<Element>('.strip > *')];
	let raf = 0;
	const set = () => {
		raf = 0;
		const need = Math.max(0, ...parts.map((p) => p.getBoundingClientRect().height));
		host.style.setProperty('--need', `${Math.ceil(need + 16)}px`);
	};
	// (set in the next frame, not inside the observer's own turn: the picture it shrinks is observed too)
	const ro = new ResizeObserver(() => {
		if (!raf) raf = requestAnimationFrame(set);
	});
	for (const p of parts) ro.observe(p);
	return () => {
		ro.disconnect();
		if (raf) cancelAnimationFrame(raf);
		host.style.removeProperty('--need');
	};
};
