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
	{ slug: 'section', round: 1, made: '2026-12-10', label: 'G1', name: 'The building whose walls open', nameKo: '벽 속이 열리는 건물 — 코드로 그린 건물 한 채의 외피가 층층이 벌어지고, 벌어진 층이 과정의 지도가 된다' },
	{ slug: 'overlay', round: 1, made: '2026-12-10', label: 'G2', name: 'Energy drawn on a photograph', nameKo: '사진 위에 그리는 에너지 — 낡은 건물 사진 위에 열이 새는 자리가 붉게 올라오고, 고친 자리부터 그 색이 걷힌다' },
	{ slug: 'magazine', round: 1, made: '2026-12-10', label: 'G3', name: 'A field magazine', nameKo: '현장 매거진 — 활동 사진 조각이 건물의 윤곽을 이루고, 풀리면 소식과 활동의 격자가 된다' },
	{ slug: 'film', round: 1, made: '2026-12-10', label: 'G4', name: 'One film of a building being repaired', nameKo: '고쳐지는 건물, 한 편의 영상 — 해 질 녘의 낡은 건물이 스크롤을 따라 창, 외벽, 옥상 순으로 고쳐지고 불이 켜진다' },
	// Round 2: the landing starts from the problem — five scenes of old buildings and the city, wall to
	// street, then the programme as the one that trains the people to solve them. P for problem.
	{ slug: 'thermal', round: 2, made: '2026-12-11', label: 'P1', name: 'The city seen in heat', nameKo: '열화상으로 본 도시 — 밤 외벽에서 골목까지 다섯 문제를 열화상 렌즈로 열어 보이고, 열 화면이 카메라를 든 손으로 줄어든다' },
	{ slug: 'forms', round: 2, made: '2026-12-11', label: 'P3', name: 'One building, five forms', nameKo: '한 채의 조형 — 석고 모형 한 채가 스크롤을 따라 다섯 문제의 조형으로 바뀌고, 끝에 다섯이 한 줄로 서며 그 위에 사업단의 이름이 선다' },
	// Round 3: the same five problems and closing, each study a device the first seven did not use. N for a
	// new direction.
	{ slug: 'oneday', round: 3, made: '2026-12-11', label: 'N2', name: 'One day of a street', nameKo: '한 동네의 하루 — 멈춘 카메라 한 자리에서 스크롤이 시계가 되어, 겨울 새벽부터 열대야까지 시간마다 낡은 건물의 문제 하나가 드러나고 바탕색이 하늘을 따라간다' },
	{ slug: 'oneshot', round: 3, made: '2026-12-11', label: 'N3', name: 'One walk through the street', nameKo: '한 번에 걷는 동네 — 끊기지 않는 카메라 하나가 겨울 골목에서 벽 · 찬 방 · 보일러 · 빈 옥상 · 식지 않는 골목을 지나 해 질 녘 동네로 걷고, 스크롤이 그 걸음이다' },
	{ slug: 'oneshot-v2', round: 3, made: '2026-12-11', label: 'N3 v2', name: 'N3 revised: the news in one column, notices apart from activity', nameKo: 'N3 수정판 — 해 질 녘 동네가 고쳐지는 장면으로 끝을 바꾸고, 소식은 한 칼럼으로 놓았다(위에 공지 게시판, 아래에 옆으로 넘어가는 활동 사진 띠)' },
	// Round 4: from the programme's motto (the technology and the space of carbon-neutral architecture, joined) —
	// design and engineering answering the same problem in one picture, and an ending in three beats: the
	// problem, the same place changed, the people the programme trains. M for motto. Their v2s keep the
	// films and pictures and only rewrite the words: no design/engineering pair, just the problem and one
	// line on how the place becomes a building that uses less energy and gives off less carbon.
	{ slug: 'drawn', round: 4, made: '2026-12-11', label: 'M1', name: 'Tracing paper on the studio window', nameKo: '창에 붙인 트레이싱지 — 설계실 창의 트레이싱지를 지나 다섯 건물을 걷고, 건물마다 종이 위에 설계의 답과 공학의 답이 그어진 뒤 종이가 걷히면 고친 모습이 서며, 해 질 녘 동네가 고친 동네로 바뀐 뒤 같은 창의 종이 위에 표어가 놓인다' },
	{ slug: 'drawn-v2', round: 4, made: '2026-12-11', label: 'M1 v2', name: 'M1 revised: one line per building, design and engineering not set apart', nameKo: 'M1 수정판 — 설계와 공학으로 나눈 두 답을 걷고, 건물마다 문제 한 줄과 탄소를 덜 내는 건물로 바뀌는 모습 한 줄로' },
	{ slug: 'drawn-v3', round: 4, made: '2026-12-13', label: 'M1 v3', name: 'M1 v2 revised: the words of the whole scroll as one script', nameKo: 'M1 v2 수정판 — 건물 이름표를 걷고, 여는 글부터 소개까지를 한 대본으로 다시 썼다' },
	{ slug: 'seam', round: 4, made: '2026-12-11', label: 'M2', name: 'Two halves, one place', nameKo: '두 장, 한 곳 — 오래된 거리의 사진 두 장이 가로등 기둥에서 맞닿아 열리고, 다섯 분야마다 같은 건물의 설계의 답과 공학의 답이 그 장소의 기둥 · 멀리언 · 전봇대에서 맞닿으며, 끝에서 첫 거리가 같은 구도로 고쳐진 채 돌아온다' },
	{ slug: 'seam-v2', round: 4, made: '2026-12-11', label: 'M2 v2', name: 'M2 revised: one line under each joined place', nameKo: 'M2 수정판 — 두 사진 아래 나뉘어 붙던 설계와 공학의 답을 걷고, 맞닿은 한 장소 아래에 바뀌는 모습 한 줄로' },
	{ slug: 'hands', round: 4, made: '2026-12-11', label: 'M3', name: 'One problem, two answers', nameKo: '한 문제, 두 갈래의 답 — 다섯 자리의 문제를 설계와 공학이 고친 두 컷이 같은 모양에서 끊겨 잇고, 고친 보건소와 처음과 같은 옥상에서 본 고친 동네를 지나 하늘로 오르며 사업단 이름으로 닫는다' },
	{ slug: 'hands-v2', round: 4, made: '2026-12-11', label: 'M3 v2', name: 'M3 revised: the problem, then how the place changes', nameKo: 'M3 수정판 — 문제 · 설계 · 공학 세 줄을 걷고, 자리마다 문제 한 줄과 바뀌는 모습 한 줄로' },
	// Round 5: the whole site, landing to inner pages, as one set (as betlab's round 11). The landing is M1 v3's
	// walk word for word; the pages under it share its dusk header and its tracing paper. E for end to end.
	{ slug: 'e1-drawn', round: 5, made: '2026-12-13', basis: 'drawn-v3', label: 'E1', name: 'The whole site on tracing paper', nameKo: '트레이싱지 위의 사이트 한 벌 — M1 v3의 걸음을 랜딩으로, 그린리모델링 소개 · 교육과정 · 소식 · 활동 · 지원 안내 · 로그인과 과정생 포털까지 같은 해 질 녘 머리와 트레이싱지 바탕으로 잇는다' },
	{ slug: 'e1-drawn-v2', round: 5, made: '2026-12-20', label: 'E1 v2', name: 'E1 revised: the whole site again, page by page', nameKo: 'E1 수정판 — 메뉴를 소개 · 교육과정 · 모집 · 소식 넷으로 묶고, 그 아래 쪽 열셋을 지었다' },
];
