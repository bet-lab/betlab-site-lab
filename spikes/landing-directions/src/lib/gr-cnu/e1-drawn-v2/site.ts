// The whole site in one frame: its addresses, its menus and where its pictures are. The landing is the
// walk, E1's own copy of drawn-v3's (walk/), read here too so the landing and the pages stay one text;
// every other page is this study's own. Addresses are built from the study's root, so a page can be served under
// any base path.
import { asset, resolve } from '$app/paths';

export { SITE } from './walk/copy.js';
import { OWN } from './walk/media.js';

export const ROOT = '/sites/gr-cnu/e1-drawn-v2/';

/** `resolve` and `asset` are typed by the app's own routes and files; these are built from data. */
const address = resolve as unknown as (path: string) => string;
const file = asset as unknown as (path: string) => string;

/** The address of a page of the site: '' is the landing, 'news/' the news. */
export const to = (path = '') => address(`${ROOT}${path}`);

/** The page under the root that an address is, without the root ('news/notices/', ''). */
export const pathOf = (pathname: string) => {
	const at = pathname.indexOf(ROOT);
	return at < 0 ? '' : decodeURIComponent(pathname.slice(at + ROOT.length));
};

/** The pictures of the walk (the five buildings, the window, the neighbourhood). */
export const walk = (name: string) =>
	file(OWN.test(name) ? `/sites/gr-cnu/e1-drawn/media/walk/${name}` : `/sites/gr-cnu/drawn/media/${name}`);
/** The film of the one building being worked on, frame by frame. */
export const film = (name: string) => file(`/sites/gr-cnu/film/media/${name}`);
/** This study's own pictures: the news, the activity feed. */
export const own = (name: string) => file(`/sites/gr-cnu/e1-drawn/media/${name}`);

export type Link = { label: string; path: string };

/** The four parts of the site in the header, then the two ways in on its right. */
export const NAV: Link[] = [
	{ label: '그린리모델링이란?', path: 'gr/' },
	{ label: '교육과정', path: 'curriculum/' },
	{ label: '소식', path: 'news/' },
	{ label: '활동', path: 'activity/' }
];
export const APPLY: Link = { label: '지원 안내', path: 'apply/' };
export const LOGIN: Link = { label: '로그인', path: 'login/' };
export const PORTAL: Link = { label: '과정생 포털', path: 'portal/' };

/** The site map at the foot of every page. */
export const MAP: { head: string; links: Link[] }[] = [
	{
		head: '알아보기',
		links: [
			{ label: '그린리모델링이란?', path: 'gr/' },
			{ label: '교육과정', path: 'curriculum/' }
		]
	},
	{
		head: '소식',
		links: [
			{ label: '공지', path: 'news/notices/' },
			{ label: '뉴스', path: 'news/stories/' },
			{ label: '활동', path: 'activity/' }
		]
	},
	{
		head: '지원',
		links: [
			{ label: '지원 안내', path: 'apply/' },
			{ label: '자주 묻는 질문', path: 'faq/' },
			{ label: '로그인', path: 'login/' }
		]
	},
	{
		head: '사업단',
		links: [{ label: '사업단 소개', path: 'about/' }]
	}
];

/** Is the page at `path` the part `link` names, or under it? */
export const within = (path: string, link: string) => link !== '' && (path === link || path.startsWith(link));

/** A date written 2026.12.04, as the machine reads it. */
export const iso = (date: string) => date.replaceAll('.', '-');

/** The one flag the sign-in sets, for this tab only: the header then shows the portal instead. */
export const SIGNED = 'gr-cnu-e1-v2-signed';

/** Storage can be disabled. Public pages should still open, including the account help link. */
export function visitingPortal() {
	try {
		return sessionStorage.getItem(SIGNED) === '1';
	} catch {
		return false;
	}
}
