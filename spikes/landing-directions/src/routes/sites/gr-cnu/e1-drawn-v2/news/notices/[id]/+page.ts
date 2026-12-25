import { error } from '@sveltejs/kit';
import { itemsOf } from '#lib/gr-cnu/e1-drawn-v2/news/feed.js';
import type { EntryGenerator, PageLoad } from './$types';

export const entries: EntryGenerator = () => itemsOf('notices').map((i) => ({ id: i.id }));

export const load: PageLoad = ({ params }) => {
	if (!itemsOf('notices').some((i) => i.id === params.id)) error(404, '없는 공지입니다');
	return { id: params.id };
};
