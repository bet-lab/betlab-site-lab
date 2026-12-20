import { error } from '@sveltejs/kit';
import { NOTICES } from '#lib/gr-cnu/e1-drawn-v2/content.js';
import type { EntryGenerator, PageLoad } from './$types';

export const entries: EntryGenerator = () => NOTICES.map((n) => ({ id: n.id }));

export const load: PageLoad = ({ params }) => {
	const at = NOTICES.findIndex((n) => n.id === params.id);
	if (at < 0) error(404, '없는 공지입니다');
	return { at };
};
