// Elements of the gr-cnu study `oneday`: one old street seen from one fixed place for a whole day,
// from a winter dawn to a summer night, each hour showing one problem of old buildings; then the
// lights go out and the people who will solve them are named.
// Positions were read from the served build (1440×900 and 390×844) on 2026-12-11. The stage is
// pinned for the same 9.57 screens at both sizes, so the hours share their positions; below it the
// phone stacks the about, the news and the foot, and those elements carry their phone positions.
import type { BoardElement } from '../../board/types.js';

export const elements: BoardElement[] = [
	{
		study: 'oneday',
		n: 1,
		title: '겨울 새벽의 골목과 여는 문장',
		what: '오른쪽에 4:5로 세운 사진 한 장 — 눈 덮인 언덕 골목과 창 몇 개에 불이 켜진 낡은 벽돌 다세대 — 왼쪽 새벽빛 바탕 위에 여는 문장과 작은 시계(1월 06:10)가 선다. 페이지 바탕색은 사진의 하늘에서 왔다.',
		role: 'hero',
		device: ['photo', 'type'],
		topic: 'general',
		at: 0,
		span: [0, 0.42]
	},
	{
		study: 'oneday',
		n: 2,
		title: '문제의 자리로 다가가는 시선',
		what: '카메라는 움직이지 않고, 스크롤하면 사진이 그 시간의 문제 자리 — 눈이 없는 평지붕 — 로 살며시 확대되며 나머지가 조금 어두워진다. 여는 문장이 물러나고 장면 이름과 문장이 들어온다.',
		role: 'figure',
		device: ['photo', 'type'],
		topic: 'problem',
		at: 0.75,
		phoneAt: 0.75,
		span: [0.32, 1]
	},
	{
		study: 'oneday',
		n: 3,
		title: '스크롤로 흐르는 타임랩스',
		what: '스크롤이 시계가 되어 같은 자리에서 찍은 타임랩스가 흐른다 — 그사이 사진은 전체로 물러났다가 다음 문제 자리로 다시 다가가고, 시계 글자가 분 단위로 넘어간다. 거꾸로 스크롤하면 시간도 거꾸로 간다.',
		role: 'transition',
		device: ['video', 'photo'],
		topic: 'general',
		at: 1.36,
		phoneAt: 1.36,
		span: [1, 1.72]
	},
	{
		study: 'oneday',
		n: 4,
		title: '시간마다 드러나는 다섯 문제',
		what: '김 서린 아침 창가, 벽으로 김을 뿜는 오전의 보일러 연도, 볕만 쏟아지는 한낮의 빈 옥상, 해 질 녘 층마다 돌아가는 실외기, 자정에도 가로등 아래 나와 앉은 이웃 — 한 하루 안에서 문제가 차례로 드러난다.',
		role: 'figure',
		device: ['photo', 'video', 'type'],
		topic: 'problem',
		at: 2.9,
		phoneAt: 2.9,
		span: [1.72, 7.4]
	},
	{
		study: 'oneday',
		n: 5,
		title: '시간을 따라 물드는 페이지',
		what: '바탕·글자·머리줄의 색이 사진의 시간을 따라간다 — 새벽의 푸른 회색에서 한낮의 흰빛, 해 질 녘 호박빛, 자정의 먹색까지. 밝고 어두움이 바뀌는 자리에서 글자색은 한 번에 뒤집힌다.',
		role: 'transition',
		device: ['layout'],
		topic: 'general',
		at: 5.26,
		phoneAt: 5.26,
		span: [0, 9.57]
	},
	{
		study: 'oneday',
		n: 6,
		title: '불이 꺼진 골목과 사업단 이름',
		what: '창의 불이 하나씩 꺼지고 가로등 하나만 빈 골목을 비추면, 「이 하루의 문제를 풀 사람을 기릅니다」와 사업단 이름, 전남대학교 건축학부가 선다.',
		role: 'closing',
		device: ['photo', 'video', 'type'],
		topic: 'general',
		at: 8,
		phoneAt: 8,
		span: [7.4, 8.8]
	},
	{
		study: 'oneday',
		n: 7,
		title: '다음 날 아침의 소개와 하루의 띠',
		what: '화면이 다음 날 아침빛으로 밝아지며 사업단 소개 두 문단과 교육과정 문이 놓이고, 그 아래 여섯 시간의 색을 이은 띠에 시각과 문제 이름이 붙는다. 띠의 한 칸을 누르면 그 시간으로 돌아간다.',
		role: 'section',
		device: ['layout', 'type'],
		topic: 'course',
		at: 9.62,
		span: [9.2, 10.42],
		phoneAt: 9.58,
		phoneSpan: [9.2, 10.58]
	},
	{
		study: 'oneday',
		n: 8,
		title: '공지 목록과 두 편의 현장 이야기',
		what: '공지 네 건이 갈래·제목·날짜의 줄로 놓이고, 옆에 창가 온도와 옥상 볕을 잰 이야기 두 편이 사진과 함께 선다.',
		role: 'list',
		device: ['photo', 'layout'],
		topic: 'notice',
		at: 10.5,
		span: [10.42, 10.62],
		phoneAt: 11.3,
		phoneSpan: [10.58, 12]
	},
	{
		study: 'oneday',
		n: 9,
		title: '하루의 색 띠 아래 사이트맵 발치',
		what: '하루의 색을 이은 가는 띠 아래에 사업단 이름과 전남대학교 건축학부, 배우는 것·소식·지원·사업단의 네 갈래 사이트맵이 놓인다.',
		role: 'nav',
		device: ['type', 'layout'],
		topic: 'general',
		at: 10.62,
		span: [10.55, 10.62],
		phoneAt: 12.16,
		phoneSpan: [12, 12.16]
	}
];
