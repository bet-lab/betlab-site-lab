// How the gr-cnu board sorts elements: style families and themes (BoardProject.sorting). A family is
// one study and its revisions; the themes are the site's own sections, since an element of this site
// belongs to a section rather than to a research field.
import type { StyleFamily, Theme } from '../board/data.js';
import { directions } from './directions.js';

/** In board order (directions.ts); a family is added with its first study. */
export const styleFamilies: StyleFamily[] = [
	{ id: 'section', title: '제도 종이 위의 분해도', what: '차가운 종이 위에 먹선으로 그린 건물이 층층이 벌어지고, 표와 밀착 인화지가 같은 선으로 선다.', cover: 'section:1' },
	{ id: 'overlay', title: '사진 위의 표식', what: '건물 사진 위에 열이 새는 자리의 붉은색과 십자 표식을 얹고, 같은 표식이 과정과 소식, 활동의 사진까지 이어진다.', cover: 'overlay:1' },
	{ id: 'magazine', title: '잡지의 박자', what: '흰 종이와 먹, 명조 제목. 사진 조각이 모였다 풀리고 기사와 격자가 번갈아 내려간다.', cover: 'magazine:1' },
	{ id: 'film', title: '스크롤로 도는 영상', what: '해 질 녘의 건물 영상이 스크롤을 따라 흐르고, 그 장면과 불빛 색이 분야 카드와 활동의 시간선까지 내려온다.', cover: 'film:1' }
];

/** Each study belongs to the family of its original (a revision "-v2" to the study it revises). */
export const studyStyle: Record<string, string> = Object.fromEntries(directions.map((d) => [d.slug, d.slug.replace(/-v\d+$/, '')]));

/** The site's sections, as its menu names them. */
export const themes: Theme[] = [
	{ id: 'course', title: '과정 소개', what: '특성화 과정 — 교과 구성, 이수 흐름, 지원 안내' },
	{ id: 'notice', title: '공지·뉴스', what: '사업 공지와 사업단 소식' },
	{ id: 'feed', title: '활동', what: '운영자가 올리는 사진 중심의 활동 기록' },
	{ id: 'general', title: '구역과 무관', what: '구역과 무관(첫 장면·전환·마무리, 메뉴 등)' }
];
