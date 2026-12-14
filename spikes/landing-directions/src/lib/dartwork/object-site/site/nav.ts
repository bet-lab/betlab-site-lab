// Where the site's pages stand. The head line carries the company's menu (About, Works, Products,
// Books, Blog, News) with Contact apart on the right; the foot adds Careers. The five fields are
// gathered inside About, as some of the fields the company takes on, and each has a page of its own.
// The head line, the foot and every link read from here.
import { resolve } from '$app/paths';
import { FIELDS, type Field } from '../content.js';
/** What a menu name opens when a mouse rests on it: the five fields beside what that page holds. */
export type Panel = 'about';

export type MenuItem = {
	label: string;
	/** The page under the root ('about/'). */
	path: string;
	panel?: Panel;
};

export type SiteSpec = {
	/** The address of the landing, with the trailing slash. */
	root: string;
	/** The names on the head line, left to right; Contact stands apart on the right. */
	menu: MenuItem[];
	/** Where the five fields are gathered: the page (and place in it) a field page belongs to. */
	fieldsHome: { label: string; path: string };
	/** The columns of the sitemap in the foot, after the fields. */
	company: MenuItem[];
	resources: MenuItem[];
};

export const CONTACT: MenuItem = { label: 'Contact', path: 'contact/' };

const COMPANY: MenuItem[] = [
	{ label: 'About', path: 'about/' },
	{ label: 'Careers', path: 'careers/' },
	CONTACT
];
const PAGES = {
	works: { label: 'Works', path: 'works/' },
	products: { label: 'Products', path: 'products/' },
	books: { label: 'Books', path: 'books/' },
	blog: { label: 'Blog', path: 'blog/' },
	news: { label: 'News', path: 'news/' }
} satisfies Record<string, MenuItem>;
const RESOURCES: MenuItem[] = Object.values(PAGES);

const SPEC: SiteSpec = {
	root: '/sites/dartwork/object-site/',
	menu: [{ label: 'About', path: 'about/', panel: 'about' }, ...RESOURCES],
	fieldsHome: { label: 'About', path: 'about/#fields' },
	company: COMPANY,
	resources: RESOURCES
};

/** `resolve` is typed by the app's own routes; these addresses are built from data. */
const address = resolve as unknown as (path: string) => string;

export type Site = {
	spec: SiteSpec;
	/** The address of a page under the root ('' is the landing; a '#…' may follow the path). */
	to: (path?: string) => string;
	/** The page of a field. */
	fieldHref: (field: Field) => string;
	/** The page that gathers the five fields. */
	fieldsHref: string;
};

const to = (path = '') => {
	const [page, hash] = path.split('#');
	return address(`${SPEC.root}${page}`) + (hash ? `#${hash}` : '');
};

const SITE: Site = {
	spec: SPEC,
	to,
	fieldHref: (field) => to(`fields/${field.slug}/`),
	// Resolved when read, as every other address is: not while the module loads.
	get fieldsHref() {
		return to(SPEC.fieldsHome.path);
	}
};

export const getSite = () => SITE;

export const fieldBySlug = (slug: string) => FIELDS.find((f) => f.slug === slug);
