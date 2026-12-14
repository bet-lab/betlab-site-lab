import { error } from '@sveltejs/kit';
import { WORKS } from '#lib/dartwork/object-site/io.js';
import type { EntryGenerator, PageLoad } from './$types';

export const entries: EntryGenerator = () => WORKS.map((item) => ({ slug: item.slug }));

export const load: PageLoad = ({ params }) => {
	const item = WORKS.find((i) => i.slug === params.slug);
	if (!item) error(404, 'Not found');
	return { item };
};
