// The news part as one stream: the notices, the stories and the activity posts (content.ts), each made one
// item with the same fields, newest first, their lines ending where the words do (breath.ts). E1's admissions
// notice says what the notices page says (press/notices.ts). The part is read as a blog's list, or seen as
// an album of squares; each list has its address in both.
import { NOTICES, POSTS, STORIES, type Kind, type Notice, type People } from '../content.js';
import { admissions, bodyOf } from '../press/notices.js';
import { kept } from './breath.js';
import type { Photo } from './pictures.js';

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
		lead: '모집과 행사를 알립니다.',
		description: '그린리모델링 인재양성 사업단의 모집과 행사 공지.'
	},
	stories: {
		title: '뉴스',
		lead: '과정생들의 답사와 특강, 학회와 공모전 소식입니다.',
		description: '그린리모델링 인재양성 사업단 과정생들의 답사와 특강, 학회와 공모전 소식.'
	},
	activity: {
		title: '활동 사진',
		lead: '답사와 특강, 학회와 공모전에서 찍은 사진입니다.',
		description: '그린리모델링 인재양성 사업단의 활동 사진.'
	}
};

export type Item = {
	id: string;
	branch: Branch;
	/** a notice's kind (모집 · 행사 · 학사 · 일반) */
	kind?: Kind;
	title: string;
	/** the title broken by hand, where the post gives it */
	lines?: string[];
	/** the title in the parts a narrow column ends its lines between */
	phrases: string[];
	date: string;
	/** the one line a list shows under the title */
	lead: string;
	body: string[];
	photo?: Photo;
	/** what else was photographed of it */
	more?: Photo[];
	/** what one looks for in a post: when, where, who */
	facts?: Notice['facts'];
	/** those it is about, by name */
	people?: People;
	/** the sheet that was put up for it */
	poster?: Photo;
	/** a call for students, which leads to the pages that hold its frame */
	call?: boolean;
};

/** The landing's lines hold their words together with no-break spaces; the lists here are narrower. */
const plain = (s: string) => s.replaceAll(' ', ' ');

/** An item as the content gives it, its lines not yet held together. */
type Given = Omit<Item, 'phrases'>;

const notices: Given[] = NOTICES.map((n) => ({
	id: n.id,
	branch: 'notices',
	kind: n.kind,
	title: n.title,
	lines: n.lines,
	date: n.date,
	lead: bodyOf(n)[0],
	body: bodyOf(n),
	facts: n.facts,
	people: n.people,
	poster: n.poster,
	call: n.leads || n === admissions
}));

const stories: Given[] = STORIES.map((s) => ({
	id: s.id,
	branch: 'stories',
	title: s.title,
	lines: s.lines,
	date: s.date,
	lead: plain(s.excerpt),
	body: s.body,
	photo: s.photo,
	more: s.more,
	facts: s.facts,
	people: s.people
}));

const activity: Given[] = POSTS.map((p) => ({
	id: p.id,
	branch: 'activity',
	title: p.title,
	date: p.date,
	lead: p.text,
	body: [p.text],
	photo: p.photo
}));

/** A picture with the lines of its caption held together. */
const held = (p: Photo): Photo => ({ ...p, caption: p.caption && kept(p.caption) });

const ORDER: Record<Branch, number> = { notices: 0, stories: 1, activity: 2 };

/** A title in its parts: after its comma, or its dash. */
export const partsOf = (title: string) => title.split(/(?<=[,—]) /);

/** Every item, newest first; on the same day a notice, then a story, then a photo. */
const ITEMS: Item[] = [...notices, ...stories, ...activity]
	.sort((a, b) => b.date.localeCompare(a.date) || ORDER[a.branch] - ORDER[b.branch])
	.map((i) => ({
		...i,
		title: kept(i.title),
		phrases: (i.lines ?? partsOf(i.title)).map(kept),
		lead: kept(i.lead),
		body: i.body.map(kept),
		photo: i.photo && held(i.photo),
		more: i.more?.map(held)
	}));

export const itemsOf = (on: On) => ITEMS.filter((i) => on === 'all' || i.branch === on);
export const byId = (id: string) => ITEMS.find((i) => i.id === id);

/** A short text cut before its last two words, so the two can be kept together and no word stands alone on the last line. */
export function ends(text: string): [string, string] {
	const words = text.trim().split(/ +/);
	if (words.length < 3) return ['', words.join(' ')];
	return [words.slice(0, -2).join(' ') + ' ', words.slice(-2).join(' ')];
}

/** The items of the same branch either side of this one, in the order of its list (a notice: of its kind, when read among one kind). */
export function near(item: Item, kind: Kind | null = null) {
	const list = itemsOf(item.branch).filter((i) => !kind || i.kind === kind);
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
export function routes(view: View = 'list') {
	const tail = view === 'album' ? 'album/' : '';
	const home: Record<On, string> = { all: 'news/', notices: 'news/notices/', stories: 'news/stories/', activity: 'activity/' };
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
