import { error } from '@sveltejs/kit';
import { STORIES } from '#lib/gr-cnu/e1-drawn-v2/content.js';
import type { EntryGenerator, PageLoad } from './$types';

export const entries: EntryGenerator = () => STORIES.map((s) => ({ id: s.id }));

export const load: PageLoad = ({ params }) => {
	const at = STORIES.findIndex((s) => s.id === params.id);
	if (at < 0) error(404, '없는 뉴스입니다');
	return { at };
};
