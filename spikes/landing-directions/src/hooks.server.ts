// The language the written page declares: Korean under the ko/ addresses of the betlab studies that
// are whole sites (the skeleton and the sites built on it, with their revisions) and on the gr-cnu
// studies (a Korean site; its board, brand and reference pages are hub pages and stay as they are),
// English everywhere else.
import type { Handle } from '@sveltejs/kit/hooks';

const KOREAN =
	/^\/sites\/betlab\/(site|e1-points|e2-film|e3-strata)(-v\d+)?\/ko(\/|$)|\/sites\/gr-cnu\/(section|overlay|magazine|film|thermal|forms|oneshot|oneday|drawn|seam|hands)(-v\d+)?(\/|$)/;

export const handle: Handle = ({ event, resolve }) => {
	const lang = KOREAN.test(event.url.pathname) ? 'ko' : 'en';
	return resolve(event, { transformPageChunk: ({ html }) => html.replace('%lang%', lang) });
};
