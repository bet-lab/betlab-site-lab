// What the server answers with where an address of a board is opened without a browser: the study it names, in words.
// The hub copies such addresses with a name before them ("E1v3-5 … — https://…/board/?v=library&sel=e1-points-v3:5"), and
// an agent handed one opens it: of the board's page it would read an empty frame. The build writes each study beside its
// board (…/board/text/<slug>.md, src/lib/board/studyMd.ts).
const BOARD = /^\/[a-z0-9][a-z0-9-]{0,63}\/[a-z0-9][a-z0-9-]{0,63}\/board\/$/;
const SLUG = /^[a-z0-9][a-z0-9-]{0,63}$/;

/** Where the study an address of a board names is written (`s`, or that of the element `sel`, or the first of `of`); '' where it names none. */
export const wordsOf = (pathname, params) => {
	if (!BOARD.test(pathname)) return '';
	const slug = params.get('s') || params.get('sel')?.split(':')[0] || params.get('of')?.split(',')[0] || '';
	return SLUG.test(slug) ? `${pathname}text/${slug}.md` : '';
};

/** Whether whoever asks takes words before a page: it says so (an agent's fetch), or asks for no page at all (curl). A browser asks for a page. */
export const wantsWords = (accept = '*/*') => /\btext\/markdown\b/i.test(accept) || !/\btext\/html\b/i.test(accept);
