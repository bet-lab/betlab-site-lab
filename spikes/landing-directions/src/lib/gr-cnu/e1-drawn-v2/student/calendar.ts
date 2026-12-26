// The university's own calendar: the days a student of the course has something to do, or to be somewhere. It is put up in
// public (SOURCE), a year at a time, so the days here are added to when the next year's is. What is still to come and what
// is past is told by the day the page is opened, never by a date written here.
import type { Link } from '../site.js';

export type Span = { from: string; to?: string };
export type Day = Span & {
	title: string;
	/** who it is for on which day: a line each */
	note?: string[];
	/** the page of this site that helps with it */
	lead?: Link;
};

export const SOURCE = { label: '전남대학교 학사일정', href: 'https://www.jnu.ac.kr/WebApp/web/HOM/TOP/Schedule300.aspx' };

const COURSES: Link = { label: '교과목 보기', path: 'curriculum/courses/' };

/** In the order they begin; of two that begin together, the one that ends first. */
export const CALENDAR: Day[] = [
	{ from: '2026.09.01', title: '2학기 개강' },
	{ from: '2026.09.01', to: '2026.09.07', title: '2학기 수강신청 정정' },
	{ from: '2026.10.12', to: '2026.10.23', title: '2학기 중간 수업평가' },
	{ from: '2026.10.19', to: '2026.10.23', title: '2학기 중간고사' },
	{ from: '2026.12.15', to: '2026.12.21', title: '2학기 기말고사' },
	{ from: '2026.12.15', to: '2026.12.31', title: '2학기 최종 수업평가' },
	{ from: '2026.12.28', title: '2학기 성적 공고 마감' },
	{ from: '2026.12.28', to: '2027.01.22', title: '겨울 계절학기' },
	{ from: '2026.12.31', title: '2학기 성적 정정 마감' },
	{ from: '2027.02.03', to: '2027.02.04', title: '수강 희망 과목 예약', lead: COURSES },
	{
		from: '2027.02.12',
		to: '2027.02.19',
		title: '1학기 수강신청',
		note: ['4학년 12일, 3학년 15일, 2학년 16일', '모든 학년 18~19일']
	},
	{ from: '2027.02.16', to: '2027.02.19', title: '1학기 등록' }
];

/** The day it is in Seoul, as dates are written here. */
export const today = (now = new Date()) => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul' }).format(now).replaceAll('-', '.');

export const endOf = (s: Span) => s.to ?? s.from;
/** It has begun and is not over; a single day is never under way, it is that day. */
export const during = (s: Span, day: string) => !!s.to && s.from <= day && day <= s.to;

/** The last day of a span, without what it shares with the first: 2027.02.12 ~ 02.19. */
export const until = ({ from, to = from }: Span) => (to.slice(0, 5) === from.slice(0, 5) ? to.slice(5) : to);
