// The news part as one stream: the notices, the stories and the activity posts of E1, each made one
// item with the same fields, newest first. The words and the dates are E1's own (content.ts), and the
// admissions notice says what this study's notices page says (press/notices.ts). Each of the three
// ways of showing the part keeps its pages under its own folder (poc-a, poc-b, poc-c); the addresses
// below are built for one of them.
import { NOTICES, POSTS, STORIES, type Kind } from '../../content.js';
import { admissions, bodyOf } from '../../press/notices.js';
import { own, walk } from '../../site.js';

export type Branch = 'notices' | 'stories' | 'activity';
export type On = 'all' | Branch;
export type Way = 'a' | 'b' | 'c' | 'd';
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

export type Photo = { from: 'walk' | 'own'; name: string; alt: string; ratio: number; caption?: string };

export type Item = {
	id: string;
	branch: Branch;
	/** a notice's kind (모집 · 행사 · 학사 · 일반) */
	kind?: Kind;
	title: string;
	/** the title broken by hand, where the story gives it */
	lines?: string[];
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

export const itemsOf = (on: On) => (on === 'all' ? ITEMS : ITEMS.filter((i) => i.branch === on));
export const byId = (id: string) => ITEMS.find((i) => i.id === id);

/** The picture's address: the walk's two, or this study's own. */
export const srcOf = (p: Photo) => (p.from === 'walk' ? walk(p.name) : own(p.name));

/** A short text cut before its last two words, so the two can be kept together and no word stands alone on the last line. */
export function ends(text: string): [string, string] {
	const words = text.trim().split(/\s+/);
	if (words.length < 3) return ['', words.join(' ')];
	return [words.slice(0, -2).join(' ') + ' ', words.slice(-2).join(' ')];
}

/** The items of the same branch either side of this one, in the order of its list. */
export function near(item: Item) {
	const list = itemsOf(item.branch);
	const at = list.indexOf(item);
	return { newer: list[at - 1], older: list[at + 1] };
}

/** Others of the same branch: those after this one first, then from the top, so the newest is never alone. */
export function others(item: Item, count: number) {
	const list = itemsOf(item.branch);
	const at = list.indexOf(item);
	return [...list.slice(at + 1), ...list.slice(0, at)].slice(0, count);
}

/** The months the items fall in, newest first: '2026.12' with its name. */
export function months(items: Item[]) {
	const keys = [...new Set(items.map((i) => i.date.slice(0, 7)))];
	return keys.map((key) => {
		const [y, m] = key.split('.');
		return { key, id: `m-${y}-${m}`, label: `${y}년 ${Number(m)}월` };
	});
}

/** The addresses of one way of showing the part, under the study's root; an album's lists sit under album/. */
export function routes(way: Way, view: View = 'list') {
	const tail = view === 'album' ? 'album/' : '';
	const at: Record<On, string> = {
		all: `news/poc-${way}/${tail}`,
		notices: `news/notices/poc-${way}/${tail}`,
		stories: `news/stories/poc-${way}/${tail}`,
		activity: `activity/poc-${way}/${tail}`
	};
	return {
		...at,
		item: (id: string) => `news/poc-${way}/${id}/`,
		kind: (k: Kind | null) => (k ? `${at.notices}?kind=${encodeURIComponent(k)}` : at.notices)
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
