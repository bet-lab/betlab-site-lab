import { error } from '@sveltejs/kit';
import { postBySlug, posts } from '#lib/site/copy.js';
import type { EntryGenerator, PageLoad } from './$types';

// Every post, in both languages.
export const entries: EntryGenerator = () => posts.flatMap((p) => [{ post: p.slug }, { lang: 'ko', post: p.slug }]);

export const load: PageLoad = ({ params }) => {
	if (!postBySlug(params.post)) error(404, 'Not found');
	return { slug: params.post };
};
