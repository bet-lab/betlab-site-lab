import { error } from '@sveltejs/kit';
import { topicBySlug, topics } from '#lib/site/topics.js';
import type { EntryGenerator, PageLoad } from './$types';

// Every area, in both languages.
export const entries: EntryGenerator = () =>
	topics.flatMap((t) => [{ topic: t.slug }, { lang: 'ko', topic: t.slug }]);

export const load: PageLoad = ({ params }) => {
	if (!topicBySlug(params.topic)) error(404, 'Not found');
	return { slug: params.topic };
};
