import { error } from '@sveltejs/kit';
import { ITEMS } from '#lib/gr-cnu/e1-drawn-v2/poc/news/feed.js';
import type { EntryGenerator, PageLoad } from './$types';

/** Every notice, story and photo of the part has its page here. */
export const entries: EntryGenerator = () => ITEMS.map((i) => ({ id: i.id }));

export const load: PageLoad = ({ params }) => {
	if (!ITEMS.some((i) => i.id === params.id)) error(404, '없는 게시물입니다');
	return { id: params.id };
};
