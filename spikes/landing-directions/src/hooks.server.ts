// The language the written page declares: Korean under the ko/ addresses of the betlab studies that
// are whole sites (the skeleton and the sites built on it, with their revisions) and on the gr-cnu
// studies (a Korean site; its board, brand and reference pages are hub pages and stay as they are),
// English everywhere else.
import type { Handle } from '@sveltejs/kit/hooks';

const KOREAN =
	/^\/sites\/betlab\/(site|e1-points|e2-film|e3-strata)(-v\d+)?\/ko(\/|$)|\/sites\/gr-cnu\/(section|overlay|magazine|film|thermal|forms|oneshot|oneday|drawn|seam|hands|e1-drawn)(-v\d+)?(\/|$)/;

// The shell's empty icon (app.html) only keeps a page without an icon from asking for /favicon.ico.
// A page that declares an icon of its own drops it, so no browser settles on the empty one first.
const EMPTY_ICON = /[ \t]*<link rel="icon" href="data:," \/>\n?/g;
const OWN_ICON = /<link rel="icon"(?![^>]*href="data:,")[^>]*>/;

export const handle: Handle = ({ event, resolve }) => {
	const lang = KOREAN.test(event.url.pathname) ? 'ko' : 'en';
	return resolve(event, {
		transformPageChunk: ({ html }) => {
			const page = html.replace('%lang%', lang);
			return OWN_ICON.test(page) ? page.replace(EMPTY_ICON, '') : page;
		}
	});
};
