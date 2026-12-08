// The language the written page declares: Korean under the site study's ko/ addresses, English
// everywhere else.
import type { Handle } from '@sveltejs/kit/hooks';

const KOREAN = /\/sites\/betlab\/site\/ko(\/|$)/;

export const handle: Handle = ({ event, resolve }) => {
	const lang = KOREAN.test(event.url.pathname) ? 'ko' : 'en';
	return resolve(event, { transformPageChunk: ({ html }) => html.replace('%lang%', lang) });
};
