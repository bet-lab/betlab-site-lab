// The studies of the GR talent programme's public site, in board order. Each will live in its own
// route (src/routes/sites/gr-cnu/<slug>/) and its own src/lib/gr-cnu/<slug>/ folder, so the studies
// never share styling. A revision never replaces the study it revises: it gets its own `<slug>-v2`
// route and folder and is listed right after the original.
//
// The round-1 labels follow the family numbers of the 참고 page's 계열 tab (src/lib/gr-cnu/families.ts): G1 is
// family 1, and so on.
import type { Direction } from '#lib/board/data.js';

export const directions: Direction[] = [
	// Round 1: the four recommended families, each built as one landing page (first scene to the end;
	// course, notices, news and activities as sections of the page).
	{ slug: 'section', round: 1, label: 'G1', name: 'The building whose walls open', nameKo: '벽 속이 열리는 건물 — 코드로 그린 건물 한 채의 외피가 층층이 벌어지고, 벌어진 층이 과정의 지도가 된다' },
	{ slug: 'overlay', round: 1, label: 'G2', name: 'Energy drawn on a photograph', nameKo: '사진 위에 그리는 에너지 — 낡은 건물 사진 위에 열이 새는 자리가 붉게 올라오고, 고친 자리부터 그 색이 걷힌다' },
	{ slug: 'magazine', round: 1, label: 'G3', name: 'A field magazine', nameKo: '현장 매거진 — 활동 사진 조각이 건물의 윤곽을 이루고, 풀리면 소식과 활동의 격자가 된다' },
	{ slug: 'film', round: 1, label: 'G4', name: 'One film of a building being repaired', nameKo: '고쳐지는 건물, 한 편의 영상 — 해 질 녘의 낡은 건물이 스크롤을 따라 창, 외벽, 옥상 순으로 고쳐지고 불이 켜진다' },
	// Round 2: the landing starts from the problem — five scenes of old buildings and the city, wall to
	// street, then the programme as the one that trains the people to solve them. P for problem.
	{ slug: 'thermal', round: 2, label: 'P1', name: 'The city seen in heat', nameKo: '열화상으로 본 도시 — 밤 외벽에서 골목까지 다섯 문제를 열화상 렌즈로 열어 보이고, 열 화면이 카메라를 든 손으로 줄어든다' },
	{ slug: 'forms', round: 2, label: 'P3', name: 'One building, five forms', nameKo: '한 채의 조형 — 석고 모형 한 채가 스크롤을 따라 다섯 문제의 조형으로 바뀌고, 끝에 다섯이 한 줄로 서며 그 위에 사업단의 이름이 선다' },
	// Round 3: the same five problems and closing, each study a device the first seven did not use. N for a
	// new direction.
	{ slug: 'oneday', round: 3, label: 'N2', name: 'One day of a street', nameKo: '한 동네의 하루 — 멈춘 카메라 한 자리에서 스크롤이 시계가 되어, 겨울 새벽부터 열대야까지 시간마다 낡은 건물의 문제 하나가 드러나고 바탕색이 하늘을 따라간다' },
	{ slug: 'oneshot', round: 3, label: 'N3', name: 'One walk through the street', nameKo: '한 번에 걷는 동네 — 끊기지 않는 카메라 하나가 겨울 골목에서 벽 · 찬 방 · 보일러 · 빈 옥상 · 식지 않는 골목을 지나 해 질 녘 동네로 걷고, 스크롤이 그 걸음이다' },
	{ slug: 'oneshot-v2', round: 3, label: 'N3 v2', name: 'N3 revised: the news in one column, notices apart from activity', nameKo: 'N3 수정판 — 소식을 한 칼럼으로, 공지는 게시판으로 활동은 머무는 동안 옆으로 넘어가는 사진 띠로' }
];
