// Elements of the gr-cnu study `seam-v2`, the revision of `seam`: the same film and pictures, its words
// no longer split into design and engineering (each place: the problem, then one line on how it
// changes). The original's note follows.
// The original: The page moves in three beats. First comes the problem: one old
// street, seen from above, cut in two at a lamp pole, in still photographs. Then come five places, each
// cut at one of its real uprights (a downpipe, a column, a mullion, a pole), with the design's answer on
// the left and the engineering's on the right. Then the same street comes back remodelled, now moving.
// The last band carries the closing line, the motto and the name. In each place the scroll slides the
// halves together until they touch, and the joined band grows to the screen's width. Positions were read
// from the served build (1440×900 and 390×844) on 2026-12-11. Each scene is pinned for 1.1–1.2 screens on
// a desktop and 0.5–0.7 on a phone (where the halves only come together), so every element carries its
// phone position.
import type { BoardElement } from '../../board/types.js';

export const elements: BoardElement[] = [
	{
		study: 'seam-v2',
		n: 1,
		title: '문제의 거리가 저절로 맞닿는 여는 화면',
		what: '밝은 종이 위 왼쪽에 여는 문장 두 줄이 놓인다. 그 아래에는 높은 데서 본 오래된 거리의 정지 사진 두 장이 사이를 두고 놓인다. 왼쪽은 창마다 실외기가 달린 도장 콘크리트 공공건물이고, 오른쪽은 금 간 미장 집과 타일 상가가 선, 나무 없는 길이다. 1초쯤 뒤 두 장이 저절로 다가가 가로등 기둥에서 맞닿는다. 휴대폰에서는 두 반이 화면 양 끝에서 들어온다.',
		role: 'hero',
		device: ['photo', 'type', 'layout'],
		topic: 'problem',
		at: 0,
		span: [0, 0.3],
		phoneAt: 0,
		phoneSpan: [0, 0.15]
	},
	{
		study: 'seam-v2',
		n: 2,
		title: '문제의 거리가 화면 폭으로',
		what: '스크롤하면 맞닿은 두 장이 한 띠가 되어 화면 폭까지 넓어진다. 이 거리는 움직이지 않는 사진으로 두어, 끝에서 움직이며 돌아오는 같은 동네의 내일과 견주게 했다.',
		role: 'transition',
		device: ['photo', 'type'],
		topic: 'problem',
		at: 1.08,
		span: [0.17, 1.2],
		phoneAt: 0.45,
		phoneSpan: [0.13, 0.5]
	},
	{
		study: 'seam-v2',
		n: 3,
		title: '빌딩피직스 — 선홈통에서 맞닿는 입면',
		what: '분야 이름과 그 문제가 서고, 사이를 둔 두 장이 스크롤로 다가가 선홈통에서 맞닿는다. 왼쪽은 외단열로 창을 깊게 들이고 차양을 얹은 단층 건물의 새 입면이고, 오른쪽은 같은 건물의 현관 문틀에 끼운 기밀 시험 장치다. 맞닿은 뒤 띠가 화면 폭으로 넓어지고, 그 아래에 바뀌는 모습 한 줄이 선다.',
		role: 'figure',
		device: ['video', 'type'],
		topic: 'problem',
		at: 3.21,
		span: [2.2, 3.3],
		phoneAt: 2.02,
		phoneSpan: [1.5, 2.15]
	},
	{
		study: 'seam-v2',
		n: 4,
		title: '건축 열환경 — 기둥에서 맞닿는 열람실',
		what: '사이를 둔 두 장이 스크롤로 다가가 노출 콘크리트 기둥에서 맞닿는다. 왼쪽은 바깥 세로 날개로 볕을 거른 열람실, 오른쪽은 같은 방 책상 곁의 흑구 온도계 측정대다. 맞닿은 뒤 띠가 화면 폭으로 넓어진다.',
		role: 'figure',
		device: ['video', 'type'],
		topic: 'problem',
		at: 5.31,
		span: [4.3, 5.4],
		phoneAt: 3.67,
		phoneSpan: [3.15, 3.8]
	},
	{
		study: 'seam-v2',
		n: 5,
		title: '건축설비 — 멀리언을 넘는 덕트',
		what: '나무 살 천장에 바람길을 넣은 온돌방과 옆 기계실의 폐열회수 환기장치가 검은 멀리언에서 맞닿고, 은색 덕트가 그 위를 지나 두 쪽을 잇는다.',
		role: 'figure',
		device: ['video', 'type'],
		topic: 'problem',
		at: 7.41,
		span: [6.4, 7.5],
		phoneAt: 5.32,
		phoneSpan: [4.8, 5.45]
	},
	{
		study: 'seam-v2',
		n: 6,
		title: '재생에너지 시스템 — 태양광 그늘 지붕과 히트펌프',
		what: '태양광 판을 얹은 그늘 지붕 아래의 옥상 마루와, 같은 옥상의 히트펌프 실외기 · 태양광 판이 그늘 지붕의 철골 기둥에서 맞닿는다.',
		role: 'figure',
		device: ['video', 'type'],
		topic: 'problem',
		at: 9.51,
		span: [8.5, 9.6],
		phoneAt: 6.97,
		phoneSpan: [6.45, 7.1]
	},
	{
		study: 'seam-v2',
		n: 7,
		title: '도시환경 — 전봇대에서 갈리는 그늘과 볕',
		what: '덩굴 벽 · 가로수 · 화단이 있는 길의 그늘 쪽과, 볕 드는 쪽 보도에 세운 미기후 관측 삼각대가 전봇대에서 맞닿는다.',
		role: 'figure',
		device: ['video', 'type'],
		topic: 'problem',
		at: 11.61,
		span: [10.6, 11.7],
		phoneAt: 8.62,
		phoneSpan: [8.1, 8.75]
	},
	{
		study: 'seam-v2',
		n: 8,
		title: '같은 동네의 내일',
		what: '다섯 분야 뒤에 여는 화면과 같은 높이에서 본 같은 거리가 다시 두 장으로 놓였다가 가로등 기둥에서 맞닿는다. 이번에는 바뀐 모습이고 사진이 움직인다. 공공건물은 외단열과 새 창, 얇은 차양을 둘렀고 지붕에는 태양광 판과 낮은 풀이 섰다. 주차장에는 나무와 빗물 정원이 들었다. 길 쪽 집은 벽을 다시 감싸고 지붕에 태양광을 얹었으며, 덩굴 담장과 가로수가 길에 그늘을 들인다.',
		role: 'figure',
		device: ['video', 'type', 'layout'],
		topic: 'problem',
		at: 13.71,
		span: [12.7, 13.8],
		phoneAt: 10.27,
		phoneSpan: [9.75, 10.4]
	},
	{
		study: 'seam-v2',
		n: 9,
		title: '이런 내일을 만들어 갈 사람',
		what: '위에 맺는 문장이 두 줄로 선다. 그 아래에서 나무 모형과 도면이 놓인 설계실과, 기후 챔버 속 벽체 시편이 선 실험실이 멀리언에서 맞닿는다. 띠가 화면 폭으로 넓어지면 그 아래에 모토 두 줄(휴대폰은 세 줄), 사업단 이름, 전남대학교 건축학부가 차례로 놓인다.',
		role: 'closing',
		device: ['video', 'type'],
		topic: 'general',
		at: 15.94,
		span: [14.8, 16],
		phoneAt: 11.96,
		phoneSpan: [11.4, 12.1]
	},
	{
		study: 'seam-v2',
		n: 10,
		title: '사업단 소개와 교육과정 문',
		what: '같은 종이 위 가는 줄 아래에 두 줄 제목과 짧은 소개 한 문단, 그 아래 교육과정으로 가는 문 하나. 휴대폰에서는 제목 아래로 쌓인다.',
		role: 'section',
		device: ['type', 'layout'],
		topic: 'course',
		at: 16.8,
		span: [16.4, 17.54],
		phoneAt: 13,
		phoneSpan: [12.8, 13.66]
	},
	{
		study: 'seam-v2',
		n: 11,
		title: '한 칼럼의 소식',
		what: '화면 폭의 한 칼럼에 사진 있는 이야기 두 편이 사진 · 제목 · 요약 · 날짜의 줄로 놓이고, 그 아래 공지 세 건이 갈래 · 제목 · 날짜의 줄로 이어진다.',
		role: 'list',
		device: ['photo', 'layout'],
		topic: 'notice',
		at: 17.54,
		span: [17.54, 18.01],
		phoneAt: 13.66,
		phoneSpan: [13.66, 14.98]
	},
	{
		study: 'seam-v2',
		n: 12,
		title: '사이트맵 발치',
		what: '옅은 회색 띠 위에 사업단 이름과 전남대학교 건축학부, 배우는 것 · 소식 · 지원 · 사업단의 네 갈래 사이트맵이 머리줄과 같은 폭으로 놓인다.',
		role: 'nav',
		device: ['layout'],
		topic: 'general',
		at: 18.01,
		span: [17.92, 18.01],
		phoneAt: 14.98,
		phoneSpan: [14.73, 14.98]
	}
];
