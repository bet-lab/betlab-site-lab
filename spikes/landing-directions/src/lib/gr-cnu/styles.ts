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
	{ id: 'film', title: '스크롤로 도는 영상', what: '해 질 녘의 건물 영상이 스크롤을 따라 흐르고, 그 장면과 불빛 색이 분야 카드와 활동의 시간선까지 내려온다.', cover: 'film:1' },
	{ id: 'thermal', title: '열화상 렌즈', what: '겨울밤 골목의 실사 사진 위로 둥근 렌즈가 지나가며 그 안만 열화상으로 보이고, 강조는 열의 주황 한 색뿐이다.', cover: 'thermal:1' },
	{ id: 'forms', title: '석고 모형', what: '회청에서 석고색으로 바뀌는 바탕 위에 석고 모형 한 채가 조형을 바꾸고, 열은 모형 속의 주황 빛으로만.', cover: 'forms:1' },
	{ id: 'symptoms', title: '맨눈의 증상', what: '따뜻한 회백 종이 위 다큐 사진 판에서 서리가 녹고 이슬이 흐르고 김과 아지랑이가 선다. 가짜 색 없이 사진 속 현상만으로.', cover: 'symptoms:1' },
	{ id: 'oneday', title: '멈춘 카메라의 하루', what: '한 자리에 세운 세로 액자 사진 둘레의 바탕이 새벽 청회에서 한낮 흰빛, 해 질 녘 호박, 자정 먹빛으로 바뀐다. 장식 없이 시각 한 줄과 제목 두 줄로.', cover: 'oneday:1' },
	{ id: 'oneshot', title: '끊기지 않는 걸음', what: '화면을 채운 실사 영상 속을 카메라가 한 번도 끊기지 않고 걸어가고, 글은 걸음이 멈춘 자리의 빈 하늘과 벽에만 선다. 끝은 짙은 남색 하늘과 모래빛 주황 하나.', cover: 'oneshot:1' }
];

/** Each study belongs to the family of its original (a revision "-v2" to the study it revises). */
export const studyStyle: Record<string, string> = Object.fromEntries(directions.map((d) => [d.slug, d.slug.replace(/-v\d+$/, '')]));

/** The site's sections, as its menu names them. */
export const themes: Theme[] = [
	{ id: 'course', title: '과정 소개', what: '특성화 과정 — 교과 구성, 이수 흐름, 지원 안내' },
	{ id: 'notice', title: '공지·뉴스', what: '사업 공지와 사업단 소식' },
	{ id: 'feed', title: '활동', what: '운영자가 올리는 사진 중심의 활동 기록' },
	{ id: 'problem', title: '도시 건물의 문제', what: '랜딩이 여는 낡은 건물과 도시의 에너지·환경 문제 — 외피, 실내 열환경, 설비, 재생에너지, 거리' },
	{ id: 'general', title: '구역과 무관', what: '구역과 무관(첫 장면·전환·마무리, 메뉴 등)' }
];
