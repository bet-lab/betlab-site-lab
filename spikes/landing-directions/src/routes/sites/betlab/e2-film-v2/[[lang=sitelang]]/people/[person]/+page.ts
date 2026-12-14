import { error } from '@sveltejs/kit';
import { people, personBySlug } from '#lib/site/people.js';
import type { EntryGenerator, PageLoad } from './$types';

// Every member, in both languages; a name that is not a member's is not a page.
export const entries: EntryGenerator = () => people.flatMap((p) => [{ person: p.slug }, { lang: 'ko', person: p.slug }]);

export const load: PageLoad = ({ params }) => {
	if (!personBySlug(params.person)) error(404, 'Not found');
	return { slug: params.person };
};
