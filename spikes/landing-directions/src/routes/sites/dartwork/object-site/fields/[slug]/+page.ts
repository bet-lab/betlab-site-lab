import { error } from '@sveltejs/kit';
import { FIELDS } from '#lib/dartwork/object-site/content.js';
import { fieldBySlug } from '#lib/dartwork/object-site/site/nav.js';
import type { EntryGenerator, PageLoad } from './$types';

// One page for each of the five fields.
export const entries: EntryGenerator = () => FIELDS.map((f) => ({ slug: f.slug }));

export const load: PageLoad = ({ params }) => {
	const field = fieldBySlug(params.slug);
	if (!field) error(404, 'Not found');
	return { field };
};
