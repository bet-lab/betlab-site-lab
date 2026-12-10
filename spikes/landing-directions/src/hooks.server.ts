// The language the written page declares: Korean under the ko/ addresses of the studies that are
// whole sites (the skeleton and the sites built on it), English everywhere else.
import type { Handle } from '@sveltejs/kit/hooks';

const KOREAN = /^\/sites\/betlab\/(site|e1-points|e2-film)\/ko(\/|$)/;

export const handle: Handle = ({ event, resolve }) => {
	const lang = KOREAN.test(event.url.pathname) ? 'ko' : 'en';
	return resolve(event, { transformPageChunk: ({ html }) => html.replace('%lang%', lang) });
};
