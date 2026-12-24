import { error } from '@sveltejs/kit';
import { TABS, itemsOf, routes, type On, type View } from '#lib/gr-cnu/e1-drawn-v2/news/feed.js';
import type { EntryGenerator, PageLoad } from './$types';

/** Every page of the part under this address: each list in its two layouts, and each post. */
type Seen = { on: On; view: View; id?: string };
const VIEWS: View[] = ['list', 'album'];
const under = (address: string) => address.replace('news/poc-d/', '').replace(/\/$/, '');
const pages = new Map<string, Seen>([
	...TABS.flatMap((on) => VIEWS.map((view): [string, Seen] => [under(routes(view, true)[on]), { on, view }])),
	...itemsOf('all', true).map((i): [string, Seen] => [under(routes('list', true).item(i)), { on: i.branch, view: 'list', id: i.id }])
]);

export const entries: EntryGenerator = () => [...pages.keys()].map((path) => ({ path }));

export const load: PageLoad = ({ params }) => {
	const path = params.path.replace(/\/$/, '');
	const seen = pages.get(path);
	if (!seen) error(404, '없는 글입니다');
	return { path, ...seen };
};
