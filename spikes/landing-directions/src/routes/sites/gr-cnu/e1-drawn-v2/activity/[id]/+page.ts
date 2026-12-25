import { error } from '@sveltejs/kit';
import { itemsOf } from '#lib/gr-cnu/e1-drawn-v2/news/feed.js';
import type { EntryGenerator, PageLoad } from './$types';

export const entries: EntryGenerator = () => itemsOf('activity').map((i) => ({ id: i.id }));

export const load: PageLoad = ({ params }) => {
	if (!itemsOf('activity').some((i) => i.id === params.id)) error(404, '없는 사진입니다');
	return { id: params.id };
};
