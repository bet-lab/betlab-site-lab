// Route param matchers (SvelteKit reads this file's `params`).
import { defineParams } from '@sveltejs/kit/params';
// A relative .ts path: SvelteKit loads this file with Node, which does not map #lib/*.js to .ts.
import { moveOf } from './lib/hub/moved.ts';

/** With trailing slashes on, a rest parameter keeps the address's last slash ('k/'). */
export const movedPath = (param: string) => param.replace(/\/+$/, '');

export const params = defineParams({
	// Only an address that moved (src/lib/hub/moved.ts) reaches the forwarding page; anything else is
	// left unmatched, so a missing file (a media path in a checkout without media) is a plain 404 and
	// not a page that adds a slash and fails one step later.
	moved: (param) => (moveOf(movedPath(param)) ? param : undefined),
	// The lab site's skeleton (/sites/betlab/site/): its Korean pages sit under ko/, its English
	// pages have no language in the address.
	sitelang: (param) => (param === 'ko' ? param : undefined)
});
