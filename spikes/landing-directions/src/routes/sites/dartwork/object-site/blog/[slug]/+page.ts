import { error } from '@sveltejs/kit';
import { POSTS } from '#lib/dartwork/object-site/io.js';
import type { EntryGenerator, PageLoad } from './$types';

export const entries: EntryGenerator = () => POSTS.map((item) => ({ slug: item.slug }));

export const load: PageLoad = ({ params }) => {
	const item = POSTS.find((i) => i.slug === params.slug);
	if (!item) error(404, 'Not found');
	return { item };
};
