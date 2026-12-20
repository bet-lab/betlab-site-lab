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
/** A page under a part of the menu, with the one line the open menu shows beneath its name. */
export type Leaf = Link & { line: string };
export type Part = { label: string; pages: Leaf[] };

/** The four parts of the site in the header, each with the pages under it. The order of the parts and
 * of their pages is the order of the menu panel, the phone sheet and the site map at the foot. */
export const MENU: Part[] = [
	{
		label: '소개',
		pages: [
			{ label: '사업단 소개', line: '모토와 하는 일, 운영 체계', path: 'about/' },
			{ label: '그린리모델링이란?', line: '낡은 건물 한 채가 고쳐지는 차례와, 고치는 일들', path: 'gr/' },
			{ label: '함께하는 기관', line: '답사 · 실습 · 멘토링을 함께하는 지역 기관', path: 'about/partners/' },
			{ label: '찾아오는 길', line: '사업단이 있는 곳', path: 'about/location/' }
		]
	},
	{
		label: '교육과정',
		pages: [
			{ label: '이수 체계', line: '두 전공이 함께 밟는 기초 · 심화 · 종합설계', path: 'curriculum/' },
			{ label: '교과목', line: '단계마다 듣는 과목', path: 'curriculum/courses/' },
			{ label: '비교과 프로그램', line: '특강 · 현장 답사 · 인턴십 · 학회 발표', path: 'curriculum/programs/' }
		]
	},
	{
		label: '모집',
		pages: [
			{ label: '모집 안내', line: '지원 자격과 선발 절차', path: 'apply/' },
			{ label: '장학 제도', line: '이수 단계마다 받는 장학과 성과 장려', path: 'apply/scholarship/' },
			{ label: '자주 묻는 질문', line: '지원 전에 많이 묻는 것들', path: 'faq/' }
		]
	},
	{
		label: '소식',
		pages: [
			{ label: '공지', line: '모집 · 행사 · 학사 일정', path: 'news/notices/' },
			{ label: '뉴스', line: '한 건물을 두고 함께 일한 기록', path: 'news/stories/' },
			{ label: '활동 사진', line: '답사 · 측정 · 모형 · 리뷰', path: 'activity/' }
		]
	}
];
export const LOGIN: Link = { label: '로그인', path: 'login/' };
export const PORTAL: Link = { label: '과정생 포털', path: 'portal/' };

/** The other ways a part is reached: the news page that shows its notices and stories together. */
const ALSO: Record<string, string[]> = { 소식: ['news/'] };

/** The part of the menu the page at `path` is under, or -1 (the landing, the sign-in, the portal). */
export function partOf(path: string) {
	return MENU.findIndex(
		(part) =>
			part.pages.some((p) => within(path, p.path)) || (ALSO[part.label] ?? []).some((p) => trial(path) === p)
	);
}

/** A page with the trial layouts of a page set beside it (news/poc-a/, news/poc-a/<post>/) read as that page. */
const trial = (path: string) => path.replace(/poc-[a-z]\/.*$/, '');

/** The page of the menu the page at `path` is, or is under (a notice under the notices). */
export function leafOf(path: string) {
	return MENU.flatMap((part) => part.pages)
		.filter((p) => within(path, p.path))
		.sort((a, b) => b.path.length - a.path.length)[0];
}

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
