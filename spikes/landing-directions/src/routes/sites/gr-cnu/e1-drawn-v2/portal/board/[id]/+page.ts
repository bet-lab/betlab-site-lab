import { error } from '@sveltejs/kit';
import { BOARD } from '#lib/gr-cnu/e1-drawn-v2/content.js';
import type { EntryGenerator, PageLoad } from './$types';

export const entries: EntryGenerator = () => BOARD.map((p) => ({ id: p.id }));

export const load: PageLoad = ({ params }) => {
	const at = BOARD.findIndex((p) => p.id === params.id);
	if (at < 0) error(404, '없는 글입니다');
	return { at };
};
