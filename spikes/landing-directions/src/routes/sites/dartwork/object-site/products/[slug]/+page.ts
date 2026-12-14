import { error } from '@sveltejs/kit';
import { PRODUCTS } from '#lib/dartwork/object-site/io.js';
import type { EntryGenerator, PageLoad } from './$types';

export const entries: EntryGenerator = () => PRODUCTS.map((item) => ({ slug: item.slug }));

export const load: PageLoad = ({ params }) => {
	const item = PRODUCTS.find((i) => i.slug === params.slug);
	if (!item) error(404, 'Not found');
	return { item };
};
