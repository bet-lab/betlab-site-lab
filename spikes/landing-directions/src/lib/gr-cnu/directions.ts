// The studies of the GR talent programme's public site, in board order. Each will live in its own
// route (src/routes/sites/gr-cnu/<slug>/) and its own src/lib/gr-cnu/<slug>/ folder, so the studies
// never share styling. A revision never replaces the study it revises: it gets its own `<slug>-v2`
// route and folder and is listed right after the original.
//
// The labels follow the family numbers of the 참고 page's 계열 tab (src/lib/gr-cnu/families.ts): G1 is
// family 1, and so on.
import type { Direction } from '#lib/board/data.js';

export const directions: Direction[] = [
	// Round 1: the four recommended families, each built as one landing page (first scene to the end;
	// course, notices, news and activities as sections of the page).
	{ slug: 'section', round: 1, label: 'G1', name: 'The building whose walls open', nameKo: '벽 속이 열리는 건물 — 코드로 그린 건물 한 채의 외피가 층층이 벌어지고, 벌어진 층이 과정의 지도가 된다' },
	{ slug: 'overlay', round: 1, label: 'G2', name: 'Energy drawn on a photograph', nameKo: '사진 위에 그리는 에너지 — 낡은 건물 사진 위에 열이 새는 자리가 붉게 올라오고, 고친 자리부터 그 색이 걷힌다' },
	{ slug: 'magazine', round: 1, label: 'G3', name: 'A field magazine', nameKo: '현장 매거진 — 활동 사진 조각이 건물의 윤곽을 이루고, 풀리면 소식과 활동의 격자가 된다' },
	{ slug: 'film', round: 1, label: 'G4', name: 'One film of a building being repaired', nameKo: '고쳐지는 건물, 한 편의 영상 — 해 질 녘의 낡은 건물이 스크롤을 따라 창, 외벽, 옥상 순으로 고쳐지고 불이 켜진다' }
];
