// The members' pictures: how a site's People pages give them. Each site keeps its own table (which members have a
// picture, and the folder of its files: its people/photos.ts), so that the site's shared list of members
// (site/people.ts) names no picture and one site's pictures never reach another's pages.
//
// The files are not in the repository: static/**/media/ is ignored, and media-manifest.json lists them
// so that a build without them still passes. Each member has one picture, head and shoulders on a
// plain backdrop, 4:5, in three widths (`<slug>-<width>.webp`); a member without one shows the frame's
// fill. Each site records its files in its own MEDIA.md.
import { asset } from '$app/paths';
import { createAttachmentKey } from 'svelte/attachments';
import type { Person } from '#lib/site/people.js';

/** `asset` is typed by the files of the checkout; the pictures are not in it. */
const file = asset as unknown as (path: string) => string;

const WIDTHS = [240, 600, 1200] as const;

/** An address the page reads from where it stands (`../../…`), as the server writes them. */
const fromHere = (u: string) => !/^([a-z][a-z0-9+.-]*:|\/)/i.test(u);

/**
 * A picture drawn by the server keeps the addresses the server wrote, which are read from the page it was drawn for
 * (`../../…`): the scripts take the picture over as it is. When only the language changes, the router keeps the same
 * page and the same picture while the page's address gains or loses `ko/`, and the browser, choosing another width
 * later (a wider window, a sharper screen) or loading a picture that was waiting to come near, would read those
 * addresses from the new place and find nothing. So the picture's addresses are made whole once, when the scripts
 * first hold it and the page is still the one they were written for; a picture drawn by the scripts already has whole
 * ones and is left as it is. The address written back is the whole one, with its host (so a path that would read as
 * another host cannot). A member's picture carries this step with it (spread on its <img>).
 */
const pin = (img: HTMLImageElement | HTMLSourceElement, base: string) => {
	const whole = (u: string) => new URL(u, base).href;
	const src = img.getAttribute('src');
	if (src && fromHere(src)) img.setAttribute('src', whole(src));
	const set = img.getAttribute('srcset');
	if (!set) return;
	const found = candidates(set);
	if (found.some(([u]) => fromHere(u)))
		img.setAttribute('srcset', found.map(([u, d]) => [fromHere(u) ? whole(u) : u, d].filter(Boolean).join(' ')).join(', '));
};

/** HTML's whitespace in a srcset (ASCII only: a no-break space is part of an address). */
const SPACE = /[\t\n\f\r ]/;

/** A srcset's candidates as the browser reads them (descriptors as this site writes them, without parentheses): an
 *  address runs to the first space (a comma inside it is part of it; commas at its end close the candidate), then a
 *  width or density, or (a lone file) nothing, up to the next comma. */
const candidates = (set: string) => {
	const found: [string, string][] = [];
	let i = 0;
	while (i < set.length) {
		while (i < set.length && /[\t\n\f\r ,]/.test(set[i])) i++;
		if (i >= set.length) break;
		let j = i;
		while (j < set.length && !SPACE.test(set[j])) j++;
		let u = set.slice(i, j);
		let d = '';
		if (/,$/.test(u)) u = u.replace(/,+$/, '');
		else {
			const k = set.indexOf(',', j);
			d = set.slice(j, k < 0 ? set.length : k).replace(/^[\t\n\f\r ]+|[\t\n\f\r ]+$/g, '');
			j = k < 0 ? set.length : k + 1;
		}
		found.push([u, d]);
		i = j;
	}
	return found;
};
/** The step above, for an <img> or a <picture>'s <source> (a source has only its srcset). WebKit reads a picture's
 *  addresses again when the page's address changes, so a picture the router keeps across a language change is pinned too. */
export const pinned = (img: HTMLImageElement | HTMLSourceElement) => pin(img, document.baseURI);
const PIN = createAttachmentKey();

// A research area's sign (each site's people/AreaSign.svelte) is not taken through this: it loads with the page, not
// when it comes near. Its file is one of five that many signs share, and the server writes its address read from the
// page it drew (`../../…`). A sign still waiting to come near when only the language changes would be read from the new
// place and find nothing; made whole at that move instead, it would have WebKit ask again, as it comes near, for the
// file the signs above it had already brought in. Loaded with the page, a sign has asked for its file before any move.

/** What an <img> needs of a picture: the file of the middle width, all widths to choose from, and the
 * picture's own size, so the frame keeps its place before the file arrives (and, spread with it, the step above). */
export type Photo = { src: string; srcset: string; width: number; height: number; [PIN]: typeof pinned };

/** The first `n` members in a list's order, whatever the window: their pictures load at once, the
 *  rest when they come near. */
export const firstOf = (order: readonly Person[], n: number) => new Set(order.slice(0, n).map((p) => p.slug));

/**
 * A site's pictures of its members: the files under `dir` (a path under static/), for the members whose slugs are in
 * `have`. The call returns a member's picture, or none; each <img> adds its own `sizes` (how wide it is drawn) and `alt`.
 */
export const photosIn = (dir: string, have: readonly string[]) => {
	const members = new Set(have);
	return (p: Person): Photo | undefined => {
		if (!members.has(p.slug)) return undefined;
		const at = (w: number) => file(`${dir}/${p.slug}-${w}.webp`);
		return { src: at(600), srcset: WIDTHS.map((w) => `${at(w)} ${w}w`).join(', '), width: 1200, height: 1500, [PIN]: pinned };
	};
};
