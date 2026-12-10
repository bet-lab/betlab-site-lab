// How the gr-cnu board sorts elements: style families and themes (BoardProject.sorting). A family is
// one study and its revisions; the themes are the site's own sections, since an element of this site
// belongs to a section rather than to a research field.
import type { StyleFamily, Theme } from '../board/data.js';
import { directions } from './directions.js';

/** In board order (directions.ts); a family is added with its first study. */
export const styleFamilies: StyleFamily[] = [];

/** Each study belongs to the family of its original (a revision "-v2" to the study it revises). */
export const studyStyle: Record<string, string> = Object.fromEntries(directions.map((d) => [d.slug, d.slug.replace(/-v\d+$/, '')]));

/** The site's sections, as its menu names them. */
export const themes: Theme[] = [
	{ id: 'course', title: '과정 소개', what: '특성화 과정 — 교과 구성, 이수 흐름, 지원 안내' },
	{ id: 'notice', title: '공지·뉴스', what: '사업 공지와 사업단 소식' },
	{ id: 'feed', title: '활동', what: '운영자가 올리는 사진 중심의 활동 기록' },
	{ id: 'general', title: '구역과 무관', what: '구역과 무관(첫 장면·전환·마무리, 메뉴 등)' }
];
