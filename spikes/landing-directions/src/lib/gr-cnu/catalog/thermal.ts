// Elements of the gr-cnu study `thermal`: an old neighbourhood looked at through a heat camera,
// from the wall of one building out to the street, and then the hands that hold the camera.
// Positions were read from the served build (1440×900 and 390×844) on 2026-12-10. The stage is
// pinned for the same 9.6 screens at both sizes, so the scenes share their positions; below it the
// phone stacks the strips and the news, and those elements carry their phone positions.
import type { BoardElement } from '../../board/types.js';

export const elements: BoardElement[] = [
	{
		study: 'thermal',
		n: 1,
		title: '밤 골목의 건물과 작은 렌즈',
		what: '겨울밤 골목의 낡은 4층 벽돌 건물이 화면을 채우고, 왼쪽 어두운 골목 위에 여는 문장이 세 줄로 선다. 작은 둥근 렌즈가 외벽 위를 천천히 떠다니며 그 안만 열화상으로 보인다 — 마우스를 올리면 렌즈가 따라온다.',
		role: 'hero',
		device: ['photo', 'lens', 'type'],
		topic: 'general',
		at: 0,
		span: [0, 0.3]
	},
	{
		study: 'thermal',
		n: 2,
		title: '렌즈가 커지며 열리는 열화상',
		what: '스크롤하면 렌즈가 창가로 돌아와 화면 전체로 커지고, 건물이 열화상으로 바뀐다 — 창 둘레와 층마다 드러난 슬래브 끝이 밝게 탄다. 그림이 다 열린 뒤에 장면 문장이 들어오고, 오른쪽에 따뜻함·차가움의 눈금이 선다. 열은 위로 아지랑이처럼 흔들린다.',
		role: 'figure',
		device: ['photo', 'lens', 'type'],
		topic: 'problem',
		at: 0.85,
		span: [0.3, 1.3]
	},
	{
		study: 'thermal',
		n: 3,
		title: '불빛부터 현상되는 다음 장면',
		what: '한 장면이 끝나면 카메라가 물러나듯 그림이 살짝 작아지고, 다음 사진이 밝은 곳부터 느린 구름처럼 번져 나타난다. 다음 장면은 다시 작은 렌즈에서 열화상으로 열린다.',
		role: 'transition',
		device: ['photo'],
		topic: 'general',
		at: 1.51,
		span: [1.3, 1.72]
	},
	{
		study: 'thermal',
		n: 4,
		title: '벽에서 거리까지 네 장면',
		what: '같은 방식으로 네 장면이 이어진다 — 바닥은 덥고 창가는 차가운 방, 실외기와 배관이 골목으로 열을 쏟는 외벽, 해가 드는데 비어 있는 옥상, 해가 져도 식지 않는 포장 골목. 장면마다 렌즈가 그 장면의 문제 자리에서 열린다.',
		role: 'figure',
		device: ['photo', 'lens', 'type'],
		topic: 'problem',
		at: 2.57,
		span: [1.72, 6.98]
	},
	{
		study: 'thermal',
		n: 5,
		title: '열화상이 카메라 화면 속으로',
		what: '마지막 골목의 열화상이 화면 전체에서 줄어들어, 같은 골목에서 누군가 두 손으로 든 열화상 카메라의 화면 속에 들어간다. 주변의 저녁 골목이 어둠에서 밝아진다.',
		role: 'transition',
		device: ['photo'],
		topic: 'general',
		at: 7.4,
		span: [6.98, 7.83]
	},
	{
		study: 'thermal',
		n: 6,
		title: '이 문제를 풀 사람을 기릅니다',
		what: '카메라를 든 손 옆에 끝 문장이 서고, 그 아래에 사업단 이름과 전남대학교 건축학부가 놓인다.',
		role: 'section',
		device: ['photo', 'type'],
		topic: 'general',
		at: 8.3,
		span: [7.83, 9.59]
	},
	{
		study: 'thermal',
		n: 7,
		title: '사업단 소개와 다섯 장면의 띠',
		what: '짧은 소개 두 문단과 교육과정으로 가는 문 하나. 그 아래에 다섯 장면의 사진이 세로 띠로 나란하고, 화면에 들어오면 띠마다 차례로 열화상이 훑고 지나간다. 마우스를 올리면 사진으로 돌아간다. 휴대폰에서는 띠가 다섯 줄로 쌓인다.',
		role: 'section',
		device: ['photo', 'layout'],
		topic: 'course',
		at: 9.62,
		span: [9.59, 10.6],
		phoneAt: 10.2,
		phoneSpan: [9.59, 11.1]
	},
	{
		study: 'thermal',
		n: 8,
		title: '공지 목록과 두 편의 이야기',
		what: '공지 네 건이 갈래·제목·날짜의 줄로 놓이고, 옆에 활동 이야기 두 편이 사진과 함께 선다. 이야기 사진에 마우스를 올리거나 초점을 주면 열화상으로 훑어 바뀐다.',
		role: 'list',
		device: ['photo', 'layout'],
		topic: 'notice',
		at: 10.75,
		span: [10.6, 10.89],
		phoneAt: 11.6,
		phoneSpan: [11.1, 12.6]
	},
	{
		study: 'thermal',
		n: 9,
		title: '사업단 이름과 사이트맵 발치',
		what: '열화상 색의 가는 선 아래에 사업단 이름과 전남대학교 건축학부, 그 옆에 배우는 것·소식·지원·사업단의 네 갈래 사이트맵이 놓인다.',
		role: 'nav',
		device: ['type', 'layout'],
		topic: 'general',
		at: 10.89,
		span: [10.85, 10.89],
		phoneAt: 12.94,
		phoneSpan: [12.6, 12.94]
	}
];
