import { error } from '@sveltejs/kit';
import { posts } from '#lib/gr-cnu/e1-drawn-v2/student/course.js';
import type { EntryGenerator, PageLoad } from './$types';

export const entries: EntryGenerator = () => posts.map((p) => ({ id: p.id }));

export const load: PageLoad = ({ params }) => {
	const at = posts.findIndex((p) => p.id === params.id);
	if (at < 0) error(404, '없는 글입니다');
	return { at };
};
