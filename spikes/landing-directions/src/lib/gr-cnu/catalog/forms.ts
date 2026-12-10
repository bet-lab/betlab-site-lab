// Elements of the gr-cnu study `forms`: one plaster model of an ordinary old building on its plinth,
// which becomes, scene by scene, the form of each problem it holds — and the five forms in a row.
// Positions were read from the served build (1440×900 and 390×844) on 2026-12-10. The pinned stage
// runs over the first 6.45 screens at both sizes (the track is 7.45 screens tall); below it the
// phone stacks the news, so the later elements carry their phone position.
import type { BoardElement } from '../../board/types.js';

export const elements: BoardElement[] = [
	{
		study: 'forms',
		n: 1,
		title: '석고 모형 한 채와 여는 문장',
		what: '회청색 바탕 위 받침에 평범한 4층 건물의 석고 모형이 놓이고, 왼쪽 아래에 여는 문장이 선다. 사진의 바탕은 가장자리에서 흐려져 페이지의 바탕이 된다. 가만히 두면 창 몇 곳이 숨 쉬듯 데워졌다 식는다.',
		role: 'hero',
		device: ['photo', 'type'],
		topic: 'general',
		at: 0,
		span: [0, 0.45]
	},
	{
		study: 'forms',
		n: 2,
		title: '문제의 꼴로 바뀌는 같은 모형',
		what: '같은 받침 위의 모형이 스크롤을 따라 다른 조형이 된다 — 틈마다 열이 새어 나오는 건물, 한 방만 잘라 연 단면, 실외기와 배관이 매달린 벽, 빈 옥상과 그 아래 땅의 켜, 골목 사이로 열이 고인 건물 무리. 바뀌는 동안은 영상의 프레임을 스크롤로 넘기고, 멈추면 그 조형이 조금씩 숨을 쉰다.',
		role: 'figure',
		device: ['video', 'photo'],
		topic: 'general',
		at: 2.23,
		span: [0.45, 5.45]
	},
	{
		study: 'forms',
		n: 3,
		title: '장면의 바탕색을 따라가는 페이지',
		what: '모형 뒤의 바탕색을 프레임마다 재서 페이지 전체와 머리줄의 바탕에 입힌다 — 회청에서 짙은 남색, 회갈, 모래색, 분홍빛 베이지로. 글자는 그 바탕에서 더 잘 읽히는 먹색과 흰색 가운데 하나로 바뀐다.',
		role: 'transition',
		device: ['layout'],
		topic: 'general',
		at: 1.23,
		span: [0.45, 5.45]
	},
	{
		study: 'forms',
		n: 4,
		title: '다섯 문제의 목차',
		what: '왼쪽 위에 다섯 문제의 이름이 세로로 서고, 지금 장면의 이름 앞에 짧은 불빛 색 선이 붙는다. 이름을 누르면 그 조형이 머무는 자리로 스크롤된다. 휴대폰에서는 숨긴다.',
		role: 'nav',
		device: ['type'],
		topic: 'general',
		at: 3.23,
		span: [0.45, 5.45]
	},
	{
		study: 'forms',
		n: 5,
		title: '한 줄로 서는 다섯 조형',
		what: '마지막 조형이 작아지며 오른쪽 끝 칸에 내려앉는 동안 앞의 네 조형이 왼쪽부터 차례로 올라와 한 줄이 되고, 그 위에 "이 문제들을 풀어 갈 사람을 기릅니다"와 사업단 이름이 선다. 바탕은 석고색으로 밝아진다. 휴대폰에서는 세 칸과 두 칸의 두 줄이다.',
		role: 'transition',
		device: ['photo', 'layout', 'type'],
		topic: 'general',
		at: 6.2,
		span: [5.45, 6.45]
	},
	{
		study: 'forms',
		n: 6,
		title: '처음의 모형 옆 교육과정',
		what: '석고색 구획에 처음의 건물 모형 사진이 다시 놓이고, 그 옆에 교육과정의 제목과 두 문단, 「교육과정 살펴보기」와 「그린리모델링이란?」 두 문이 선다. 휴대폰에서는 사진 아래에 글이 온다.',
		role: 'section',
		device: ['photo', 'type'],
		topic: 'course',
		at: 7.6,
		span: [7.45, 8.4]
	},
	{
		study: 'forms',
		n: 7,
		title: '공지 목록과 뉴스 두 편',
		what: '왼쪽에 공지 네 줄(종류 · 제목 · 날짜), 오른쪽에 사진이 붙은 뉴스 두 편이 가는 선 아래에 나란히 선다. 휴대폰에서는 공지 아래로 뉴스가 쌓인다.',
		role: 'list',
		device: ['type', 'photo'],
		topic: 'notice',
		at: 8.5,
		span: [8.4, 8.64],
		phoneAt: 9,
		phoneSpan: [8.42, 10.1]
	},
	{
		study: 'forms',
		n: 8,
		title: '짙은 남색의 사이트맵 발치',
		what: '첫 무대의 둘째 장면과 같은 짙은 남색 띠가 전체 폭으로 깔리고, 사업단 이름과 소속, 네 갈래의 사이트맵이 놓인다.',
		role: 'closing',
		device: ['layout', 'type'],
		topic: 'general',
		at: 8.64,
		span: [8.55, 8.64],
		phoneAt: 10.1,
		phoneSpan: [9.8, 10.1]
	}
];
