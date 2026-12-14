// The members' pictures: how a site's People pages give them. Each site keeps its own table (which members have a
// picture, and the folder of its files: its people/photos.ts), so that the site's shared list of members
// (site/people.ts) names no picture and one site's pictures never reach another's pages.
//
// The files are not in the repository: static/**/media/ is ignored, and media-manifest.json lists them
// so that a build without them still passes. Each member has one picture, head and shoulders on a
// plain backdrop, 4:5, in three widths (`<slug>-<width>.webp`); a member without one shows the frame's
// fill. Each site records its files in its own MEDIA.md.
import { onNavigate } from '$app/navigation';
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
 * ones and is left as it is. A member's picture carries this step with it (spread on its <img>).
 */
const pin = (img: HTMLImageElement, base: string) => {
	const whole = (u: string) => new URL(u, base).pathname;
	const src = img.getAttribute('src');
	if (src && fromHere(src)) img.setAttribute('src', whole(src));
	const set = img.getAttribute('srcset');
	if (set && set.split(',').some((c) => fromHere(c.trim())))
		img.setAttribute(
			'srcset',
			set
				.split(',')
				.map((c) => {
					const [u, w] = c.trim().split(/\s+/);
					return fromHere(u) ? `${whole(u)} ${w}` : c.trim();
				})
				.join(', ')
		);
};
export const pinned = (img: HTMLImageElement) => pin(img, document.baseURI);
const PIN = createAttachmentKey();

/** How many folders deep an address is (`…/people/` and `…/ko/people/` differ by one). */
const depth = (url: URL) => url.pathname.split('/').length;

/**
 * The same, for a picture with one file (a research area's sign), called as its component is set up. Such a picture is
 * never chosen again, so only one that has not come in yet (waiting to come near) can go wrong, and only when the page
 * stays while its address moves to another depth (the other language). It is made whole just then, read from the
 * address being left (the window's own address may already be the new one): making it whole while it loads would have
 * WebKit ask for the file again. The step runs for the move that takes place, also when it overtook another one.
 */
export const pinOnMove = (img: () => HTMLImageElement | undefined) =>
	onNavigate(({ from, to }) => {
		const el = img();
		if (!el || el.complete || !from || !to || from.route.id !== to.route.id || depth(from.url) === depth(to.url)) return;
		pin(el, from.url.href);
	});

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
