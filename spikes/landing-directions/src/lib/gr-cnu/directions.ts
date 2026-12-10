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
	{ slug: 'magazine', round: 1, label: 'G3', name: 'A field magazine', nameKo: '현장 매거진 — 활동 사진 조각이 건물의 윤곽을 이루고, 풀리면 소식과 활동의 격자가 된다' }
];
