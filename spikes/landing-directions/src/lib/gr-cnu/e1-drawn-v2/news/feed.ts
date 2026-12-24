// The news part as one stream: the notices, the stories and the activity posts of E1, each made one
// item with the same fields, newest first. The words and the dates are E1's own (content.ts), and the
// admissions notice says what the notices page says (press/notices.ts). The part is read as a blog's
// list, or seen as an album of squares; each list has its address in both.
import { NOTICES, POSTS, STORIES, type Kind } from '../content.js';
import { admissions, bodyOf } from '../press/notices.js';
import { own, walk } from '../site.js';
import { asset } from '$app/paths';
import { kept } from './breath.js';
import { pictured } from './pictures.js';

export type Branch = 'notices' | 'stories' | 'activity';
export type On = 'all' | Branch;
/** How a list of the part is laid out: as a blog's list, or as an album of squares. */
export type View = 'list' | 'album';
export const VIEW_LABEL: Record<View, string> = { list: '목록형', album: '앨범형' };

export const TABS: On[] = ['all', 'notices', 'stories', 'activity'];
export const LABEL: Record<On, string> = { all: '전체', notices: '공지', stories: '뉴스', activity: '활동 사진' };

/** What the head of each page says: its title and one line (the lines of today's pages). */
export const HEAD: Record<On, { title: string; lead: string; description: string }> = {
	all: {
		title: '소식',
		lead: '사업단의 공지와 뉴스, 활동 사진을 모았습니다.',
		description: '그린리모델링 인재양성 사업단의 공지와 뉴스, 활동 사진.'
	},
	notices: {
		title: '공지',
		lead: '모집과 행사, 학사 일정을 알립니다.',
		description: '그린리모델링 인재양성 사업단의 모집 · 행사 · 학사 공지.'
	},
	stories: {
		title: '뉴스',
		lead: '답사에서 설계까지, 과정생들이 건물을 읽고 고친 이야기입니다.',
		description: '그린리모델링 인재양성 사업단 과정생들이 한 건물을 두고 함께 일한 기록.'
	},
	activity: {
		title: '활동 사진',
		lead: '첫 답사부터 기말 리뷰까지, 한 학기의 사진 기록입니다.',
		description: '그린리모델링 인재양성 사업단의 답사와 측정, 모형 제작과 리뷰 사진.'
	}
};

export type Photo = {
	from: 'walk' | 'own' | 'news';
	name: string;
	alt: string;
	ratio: number;
	caption?: string;
	/** where a crop of it holds, as CSS object-position */
	pos?: string;
	/** how wide its file is: given for the pictures that come in two sizes */
	width?: number;
};

export type Item = {
	id: string;
	branch: Branch;
	/** a notice's kind (모집 · 행사 · 학사 · 일반) */
	kind?: Kind;
	title: string;
	/** the title broken by hand, where the story gives it */
	lines?: string[];
	/** the title in the parts a narrow column ends its lines between */
	phrases?: string[];
	date: string;
	/** the one line a list shows under the title */
	lead: string;
	body: string[];
	photo?: Photo;
	/** the admissions notice, which leads to the pages that hold its frame */
	call?: boolean;
};

/** The landing's lines hold their words together with no-break spaces; the lists here are narrower. */
const plain = (s: string) => s.replaceAll(' ', ' ');

const notices: Item[] = NOTICES.map((n) => ({
	id: n.id,
	branch: 'notices',
	kind: n.kind,
	title: n.title,
	date: n.date,
	lead: bodyOf(n)[0],
	body: bodyOf(n),
	call: n === admissions
}));

const stories: Item[] = STORIES.map((s) => ({
	id: s.id,
	branch: 'stories',
	title: s.title,
	lines: s.lines,
	date: s.date,
	lead: plain(s.excerpt),
	body: s.body,
	photo: { from: s.photo.from, name: s.photo.name, alt: s.alt, ratio: 3 / 2, caption: s.caption }
}));

const activity: Item[] = POSTS.map((p) => ({
	id: p.id,
	branch: 'activity',
	title: p.title,
	date: p.date,
	lead: p.text,
	body: [p.text],
	photo: { from: 'own', name: p.photo, alt: p.alt, ratio: p.ratio }
}));

const ORDER: Record<Branch, number> = { notices: 0, stories: 1, activity: 2 };

/** Every item, newest first; on the same day a notice, then a story, then a photo. */
export const ITEMS: Item[] = [...notices, ...stories, ...activity].sort(
	(a, b) => b.date.localeCompare(a.date) || ORDER[a.branch] - ORDER[b.branch]
);

/** A title in its parts: after its comma, or its dash. */
export const partsOf = (title: string) => title.split(/(?<=[,—]) /);

/** The same posts with the pictures of pictures.ts, their lines ending where the words do. */
const PICTURED: Item[] = ITEMS.map((i) => ({
	...i,
	title: kept(i.title),
	phrases: (i.lines ?? partsOf(i.title)).map(kept),
	lead: kept(i.lead),
	body: i.body.map(kept),
	photo: i.photo && pictured(i.id, i.photo)
}));

export const itemsOf = (on: On, poc = false) => (poc ? PICTURED : ITEMS).filter((i) => on === 'all' || i.branch === on);
export const byId = (id: string, poc = false) => itemsOf('all', poc).find((i) => i.id === id);

/** `asset` is typed by the app's own files; these are built from data. */
const file = asset as unknown as (path: string) => string;
const news = (name: string) => file(`sites/gr-cnu/e1-drawn-v2/media/news/${name}.webp`);

/** The picture's address: the walk's two, E1's own, or the part's own. */
export const srcOf = (p: Photo) => (p.from === 'walk' ? walk(p.name) : p.from === 'own' ? own(p.name) : news(p.name));
/** The small one the lists show, for a picture that has one. */
export const smallOf = (p: Photo) => (p.width ? news(`${p.name}-s`) : undefined);

/** A short text cut before its last two words, so the two can be kept together and no word stands alone on the last line. */
export function ends(text: string): [string, string] {
	const words = text.trim().split(/ +/);
	if (words.length < 3) return ['', words.join(' ')];
	return [words.slice(0, -2).join(' ') + ' ', words.slice(-2).join(' ')];
}

/** The items of the same branch either side of this one, in the order of its list (a notice: of its kind, when read among one kind). */
export function near(item: Item, kind: Kind | null = null, poc = false) {
	const list = itemsOf(item.branch, poc).filter((i) => !kind || i.kind === kind);
	const at = list.findIndex((i) => i.id === item.id);
	return { newer: list[at - 1], older: list[at + 1] };
}

/** The months the items fall in, newest first: '2026.12' with its name. */
export function months(items: Item[]) {
	const keys = [...new Set(items.map((i) => i.date.slice(0, 7)))];
	return keys.map((key) => {
		const [y, m] = key.split('.');
		return { key, id: `m-${y}-${m}`, label: `${y}년 ${Number(m)}월` };
	});
}

/** The addresses of the part's lists in one layout (an album's sit under album/), and of each post: the
 * notices and the stories where they have always been, the activity posts under the activity. */
export function routes(view: View = 'list', poc = false) {
	const tail = view === 'album' ? 'album/' : '';
	const part = poc ? 'news/poc-d/' : 'news/';
	const home: Record<On, string> = {
		all: part,
		notices: `${part}notices/`,
		stories: `${part}stories/`,
		activity: poc ? `${part}activity/` : 'activity/'
	};
	const at = Object.fromEntries(TABS.map((t) => [t, home[t] + tail])) as Record<On, string>;
	const query = (k: Kind | null) => (k ? `?kind=${encodeURIComponent(k)}` : '');
	return {
		...at,
		/** a post; a notice read among the notices of one kind keeps that kind */
		item: (item: Item, k: Kind | null = null) => `${home[item.branch]}${item.id}/${item.branch === 'notices' ? query(k) : ''}`,
		kind: (k: Kind | null) => `${at.notices}${query(k)}`
	};
}

/** The layout the reader last chose for the lists, kept on this browser; the list when none was chosen. */
const VIEW_KEY = 'gr-cnu-e1-v2-news-view';
export function keptView(): View {
	try {
		return localStorage.getItem(VIEW_KEY) === 'album' ? 'album' : 'list';
	} catch {
		return 'list';
	}
}
export function keepView(view: View) {
	try {
		localStorage.setItem(VIEW_KEY, view);
	} catch {
		/* a browser that keeps nothing shows the list */
	}
}
