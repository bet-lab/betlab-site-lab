// The pages read E1's content, but for two things. One notice does not hold here: the studios of the department are open day
// and night all year, so what there is to say of them at the end of a term is how to leave them. And where the programme's own
// news is at hand, the news part tells that: what was announced, what was done and by whom, and the photographs of it. The public
// repo does not hold it — the names of the students, the speakers and the places are read at build time from a file kept out of git
// (./private/news.json), as are the pictures it names (media/news/).
import * as E1 from '../e1-drawn/content.js';
import { pictured, type Photo } from './news/pictures.js';

export * from '../e1-drawn/content.js';

/** Those a post is about, by what they are in it: a head, and the names under it. A name may have the year of entry after it. */
export type People = [head: string, names: string[]][];
type Rows = {
	/** what one looks for in a post: when, where, who; more than one of a kind stand under one another */
	facts?: [name: string, said: string | string[]][];
	people?: People;
};
export type Notice = E1.Notice &
	Rows & {
		/** the title broken by hand */
		lines?: string[];
		/** the sheet that was put up for it */
		poster?: Photo;
		/** a call: it leads to the pages that say who may apply, and what is learnt */
		leads?: boolean;
		/** a call that is open now */
		open?: boolean;
	};
export type Story = Pick<E1.Story, 'id' | 'title' | 'lines' | 'date' | 'excerpt' | 'body'> &
	Rows & {
		photo?: Photo;
		/** what else was photographed of it */
		more?: Photo[];
	};
export type Post = Pick<E1.Post, 'id' | 'title' | 'date' | 'text'> & { photo: Photo };

type News = { notices: Notice[]; stories: Story[]; posts: Post[] };
const found = import.meta.glob<News>('./private/news.json', { eager: true, import: 'default' });
const NEWS_KEPT: News | null = Object.values(found)[0] ?? null;

export const NOTICES: Notice[] =
	NEWS_KEPT?.notices ??
	E1.NOTICES.map((n) =>
		n.id === '2026-11-18-studio'
			? { ...n, title: '기말 작업 기간 설계실 이용 안내', body: ['설계실은 기말 작업 기간에도 24시간 엽니다. 마지막으로 나가는 사람이 창과 조명을 확인해 주세요.'] }
			: n
	);
export const STORIES: Story[] =
	NEWS_KEPT?.stories ?? E1.STORIES.map(({ alt, caption, photo: _, ...s }) => ({ ...s, photo: pictured(s.id, { alt, ratio: 3 / 2, caption }) }));
export const POSTS: Post[] = NEWS_KEPT?.posts ?? E1.POSTS.map(({ alt, ratio, photo: _, ...p }) => ({ ...p, photo: pictured(p.id, { alt, ratio }) }));

/** The kinds of notices there are; a kind with none is not offered. */
export const KINDS = E1.KINDS.filter((k) => NOTICES.some((n) => n.kind === k));
/** The call that is open, if one is. */
export const CALL: Notice | undefined = NOTICES.find((n) => (NEWS_KEPT ? n.open : n.kind === '모집'));
