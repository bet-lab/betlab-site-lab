// How the shell round the pages is dressed: as it was made, or without boxes round its controls, chosen
// by the address (?box=b). Without boxes the five menus stand in the middle of the head line and Contact
// is a word like them at its right end, the menu of a narrow window is six names in one column, and
// Contact has a page of its own. The way stands on the document as an attribute, set by a line in the head
// before the page is drawn (the pages are written out ahead of time, without the address), so the CSS draws
// it from the first paint; the pages read it as state for what only a running page shows. The site's own
// links carry it on (Shell).
export type BoxWay = '' | 'b';

/** The attribute on <html> that carries the way for the CSS. */
export const BOX_ATTR = 'data-e3-box';

export const shell = $state<{ box: BoxWay }>({ box: '' });

export const readBox = () => {
	shell.box = new URLSearchParams(location.search).get('box') === 'b' ? 'b' : '';
	if (shell.box) document.documentElement.setAttribute(BOX_ATTR, shell.box);
	else document.documentElement.removeAttribute(BOX_ATTR);
};

/** Leaving the site: the document is handed back without the way. */
export const dropBox = () => {
	shell.box = '';
	document.documentElement.removeAttribute(BOX_ATTR);
};

/** An address of the site (its own query, if it has one, included) with the way on it. */
export const boxed = (address: string) =>
	shell.box ? `${address}${address.includes('?') ? '&' : '?'}box=${shell.box}` : address;

/** The head's own line: the way on the document before anything is drawn. */
export const EARLY_BOX = `<script>if(new URLSearchParams(location.search).get('box')==='b')document.documentElement.setAttribute('${BOX_ATTR}','b')</script>`;
