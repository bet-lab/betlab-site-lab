// Where the site's pages stand: the landing at the root, a page for the fields and one for each of
// the five, then About, Works and Contact. The head line, the foot and every link read from here.
import { resolve } from '$app/paths';
import { FIELDS, type Field } from '../content.js';

export type MenuItem = {
	label: string;
	/** The page under the root ('fields/'). */
	path: string;
	/** Opens the panel of the five fields instead of leaving the page at once. */
	panel?: boolean;
};

export type SiteSpec = {
	/** The address of the landing, with the trailing slash. */
	root: string;
	/** The names on the head line, left to right; Contact stands apart on the right. */
	menu: MenuItem[];
	/** The second column of the sitemap in the foot. */
	company: MenuItem[];
};

export const CONTACT: MenuItem = { label: 'Contact', path: 'contact/' };

const SPEC: SiteSpec = {
	root: '/sites/dartwork/object-site/',
	menu: [
		{ label: 'Fields', path: 'fields/', panel: true },
		{ label: 'About', path: 'about/' },
		{ label: 'Works', path: 'works/' }
	],
	company: [
		{ label: 'About', path: 'about/' },
		{ label: 'Works', path: 'works/' },
		CONTACT
	]
};

/** `resolve` is typed by the app's own routes; these addresses are built from data. */
const address = resolve as unknown as (path: string) => string;

export type Site = {
	spec: SiteSpec;
	/** The address of a page under the root ('' is the landing; a '#…' may follow the path). */
	to: (path?: string) => string;
	/** The page of a field. */
	fieldHref: (field: Field) => string;
};

const to = (path = '') => {
	const [page, hash] = path.split('#');
	return address(`${SPEC.root}${page}`) + (hash ? `#${hash}` : '');
};

const SITE: Site = { spec: SPEC, to, fieldHref: (field) => to(`fields/${field.slug}/`) };

export const getSite = () => SITE;

export const fieldBySlug = (slug: string) => FIELDS.find((f) => f.slug === slug);
