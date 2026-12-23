// gr-cnu 「사진 위에 그리는 에너지」(overlay)의 보드 요소.
// 위치는 서빙한 빌드에서 2026-12-10에 잰 값이다(1440×900과 390×844, 화면 높이 단위 — 스크롤 길이는
// 데스크톱 12.25, 휴대폰 13.04). 첫 장면은 두 크기 모두 5.4화면 높이의 고정 무대라 같은 자리에서 같은 박자로
// 가고, 그 아래는 휴대폰에서 사진이 글 사이에 쌓여 길어지므로 요소마다 휴대폰 위치를 따로 적었다.
import type { BoardElement } from '../../board/types.js';

export const elements: BoardElement[] = [
	{
		study: 'overlay',
		n: 1,
		title: '사진 위에 놓인 머리줄',
		what: '첫 장면에서는 띠 없이 사진 위에 놓이고, 첫 장면을 지나면 흰 띠와 아래 선이 생긴다. 왼쪽에 사업단 이름과 소속, 오른쪽에 메뉴 넷과 먹색 「지원 안내」 버튼. 900px 아래에서는 「메뉴」 글자 버튼이 화면 전체 패널을 연다.',
		role: 'nav',
		device: ['type', 'layout'],
		topic: 'general',
		at: 0,
		phoneAt: 0
	},
	{
		study: 'overlay',
		n: 2,
		title: '열이 얹힌 낡은 입면',
		what: '낡은 4층 건물의 정면 사진 위에 열이 새는 자리(창, 층마다 내민 슬래브 끝, 지붕 끝, 출입문)가 붉게 올라오고, 그 자리마다 십자 표식과 바깥 표면 온도 이름표가 차례로 붙는다. 들어오면 저절로 올라오며 붉은색은 위로 아른거린다. 제목은 왼쪽 하늘(휴대폰은 위쪽 하늘)에 선다.',
		role: 'hero',
		device: ['photo', 'chart', 'type'],
		topic: 'general',
		at: 0,
		span: [0, 1.1],
		phoneAt: 0
	},
	{
		study: 'overlay',
		n: 3,
		title: '고친 자리부터 걷히는 붉은색',
		what: '스크롤을 따라 같은 사진이 고친 뒤의 사진으로 바뀐다 — 창이 하나씩, 외단열 판이 아래층부터, 마지막에 지붕과 옥상의 태양광이. 바뀐 자리의 붉은색은 사라지고 이름표의 온도가 낮아지며 흰 바탕으로 바뀐다. 왼쪽 글은 단계마다 한 문단씩 갈린다.',
		role: 'transition',
		device: ['photo', 'chart'],
		topic: 'general',
		at: 2.73,
		span: [1.2, 3.6],
		phoneAt: 2.73
	},
	{
		study: 'overlay',
		n: 4,
		title: '같은 건물, 고친 뒤',
		what: '붉은색이 모두 걷힌 고친 건물이 같은 구도로 남고, 표식 여섯(휴대폰 다섯)은 낮아진 온도를 든다. 글 끝의 밑줄 링크가 과정 소개로 내려보낸다. 위의 단계 줄 다섯 칸은 눌러서 그 단계로 건너뛸 수 있다.',
		role: 'figure',
		device: ['photo', 'chart', 'type'],
		topic: 'general',
		at: 4.09,
		span: [3.7, 4.4],
		phoneAt: 4.09
	},
	{
		study: 'overlay',
		n: 5,
		title: '다섯 단계의 줄',
		what: '진단 · 외피 · 설비 · 재생에너지 · 검증이 십자 눈금이 찍힌 한 줄에 서고, 그 아래 붉은 띠가 단계마다 옅어진다. 화면에 들어오면 띠가 왼쪽부터 차례로 그어진다. 단계 이름을 누르면 그 분야 묶음으로 간다. 휴대폰에서는 세로 줄로 선다.',
		role: 'section',
		device: ['chart', 'type', 'layout'],
		topic: 'course',
		at: 5.5,
		span: [5.4, 6.0],
		phoneAt: 5.5,
		phoneSpan: [5.4, 6.2]
	},
	{
		study: 'overlay',
		n: 6,
		title: '사진이 따라 바뀌는 분야 묶음',
		what: '왼쪽에 고정된 사진이 오른쪽에서 읽고 있는 분야에 맞춰 바뀐다 — 열화상 카메라, 외단열 시공, 천장 속 환기장치, 옥상 태양광, 고친 입면. 사진마다 첫 장면과 같은 표식이 부품 이름을 든다. 읽는 묶음만 짙고 나머지는 옅다. 휴대폰에서는 사진이 글 사이에 차례로 놓인다.',
		role: 'section',
		device: ['photo', 'type', 'layout'],
		topic: 'course',
		at: 6.3,
		span: [6.0, 8.1],
		phoneAt: 6.3,
		phoneSpan: [6.2, 9.7]
	},
	{
		study: 'overlay',
		n: 7,
		title: '줄로 선 공지',
		what: '왼쪽에 구역 이름과 한 줄, 오른쪽에 공지 여섯 줄이 날짜 · 분류 · 제목으로 선다. 맨 위 줄만 크고 굵다. 줄 전체가 눌리고, 올리면 제목에 밑줄이 생긴다. 휴대폰에서는 날짜와 분류가 제목 위로 올라간다.',
		role: 'list',
		device: ['type', 'layout'],
		topic: 'notice',
		at: 8.6,
		span: [8.5, 9.2],
		phoneAt: 9.85,
		phoneSpan: [9.75, 10.6]
	},
	{
		study: 'overlay',
		n: 8,
		title: '사진이 큰 소식 셋',
		what: '큰 사진과 글이 나란한 기사 하나, 그 아래 작은 기사 둘. 사진마다 표식이 무엇을 다루는 장면인지 짚는다(열류 센서, 창호 단면, 모서리 모형). 화면에 들어오면 표식이 차례로 붙는다.',
		role: 'list',
		device: ['photo', 'type'],
		topic: 'feed',
		at: 9.5,
		span: [9.3, 10.9],
		phoneAt: 10.7,
		phoneSpan: [10.6, 12.3]
	},
	{
		study: 'overlay',
		n: 9,
		title: '옆으로 넘기는 활동 사진 띠',
		what: '활동 사진 일곱 장이 옆으로 이어지는 띠. 끌거나 화살표 단추로 한 장씩 넘기면 아래의 가는 줄이 얼마나 넘겼는지 보여 준다. 사진 아래에 날짜 · 분류 · 제목 · 한 줄. 휴대폰에서는 단추 없이 손으로 넘긴다.',
		role: 'list',
		device: ['photo', 'layout'],
		topic: 'feed',
		at: 11.1,
		span: [10.9, 12.1],
		phoneAt: 12.36,
		phoneSpan: [12.3, 12.9]
	},
	{
		study: 'overlay',
		n: 10,
		title: '불 켜진 저녁의 고친 건물',
		what: '첫 장면과 같은 건물 · 같은 구도의 저녁 사진이 화면을 채우고, 붉은색 없이 고친 자리의 이름(태양광 · 히트펌프 · 외부 차양 · 단열 창호 · 외단열)만 표식으로 선다. 왼쪽 하늘에 끝 문장과 먹색 단추, 밑줄 링크. 아래에 먹색 끝 줄. 휴대폰에서는 정사각 사진 아래에 글이 선다.',
		role: 'closing',
		device: ['photo', 'type'],
		topic: 'general',
		at: 12.25,
		span: [12.1, 12.25],
		phoneAt: 13.04,
		phoneSpan: [12.9, 13.05]
	}
];
