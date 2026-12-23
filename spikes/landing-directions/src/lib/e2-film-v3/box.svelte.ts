// How the shell round the pages is dressed: as it was made, or without boxes round its controls, chosen
// by the address (?box=b, c, d). Without boxes, Contact and Menu are words like the five names of the head
// line, the menu of a narrow window is six names in one column, the choices over a list are words, and
// Contact has a page of its own. The three ways differ only in how a chosen word is told from the rest:
//   b  the line the head line draws under the page that is open, in the colour the chosen area lays on its frame
//   c  a hairline runs over the words, as along the edge of a film, and is heavy for the length of the chosen one
//   d  no mark: the chosen word is darker and a little heavier than the rest
// As with the looks (tone.svelte.ts), the way stands on the document as an attribute, so the page's CSS
// draws it from the first paint, and the pages read it as state for what only a running page shows. Unlike
// the looks, the site's own links carry it on (Shell).
export const BOXES = ['b', 'c', 'd'] as const;
export type BoxWay = '' | (typeof BOXES)[number];

/** The attribute on <html> that carries the way for the CSS. */
export const BOX_ATTR = 'data-e2-box';

export const shell = $state<{ box: BoxWay }>({ box: '' });

const boxOf = (search: string): BoxWay => {
	const v = new URLSearchParams(search).get('box') ?? '';
	return (BOXES as readonly string[]).includes(v) ? (v as BoxWay) : '';
};

export const readBox = () => {
	shell.box = boxOf(location.search);
	if (shell.box) document.documentElement.setAttribute(BOX_ATTR, shell.box);
	else document.documentElement.removeAttribute(BOX_ATTR);
};

/** Leaving the site: the document is handed back without the way. */
export const dropBox = () => {
	shell.box = '';
	document.documentElement.removeAttribute(BOX_ATTR);
};

/** An address of the site with the way on it, and a query of its own where it has one. */
export const boxed = (address: string, query: Record<string, string> = {}) => {
	const q = new URLSearchParams(shell.box ? { box: shell.box, ...query } : query).toString();
	return q ? `${address}?${q}` : address;
};

/** The head's own lines: the way on the document before anything is drawn. */
export const EARLY_BOX = `<script>(function(){var t=new URLSearchParams(location.search).get('box');if(${JSON.stringify(BOXES)}.indexOf(t)>=0)document.documentElement.setAttribute('${BOX_ATTR}',t)})()</script>`;
