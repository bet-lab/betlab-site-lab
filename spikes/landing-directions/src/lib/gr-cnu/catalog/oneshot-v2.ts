// Elements of the gr-cnu study `oneshot-v2`, the revision of `oneshot`: the same unbroken camera walk
// (elements 1–6 as in oneshot.ts), which no longer ends on the problems — at the neighbourhood at
// dusk the five problems are said together, the same neighbourhood is renovated in front of the
// camera, and the last words name who the programme trains for that future (7–9). Below it, the
// introduction, and the news in one column — the notices as a board, then the activity as one band
// of picture posts that the page holds while the scroll carries it sideways. Positions were read
// from the served build (1440×900 and 390×844) on 2026-12-11; elements 1–6 keep oneshot's positions.
import type { BoardElement } from '../../board/types.js';

export const elements: BoardElement[] = [
	{
		study: 'oneshot-v2',
		n: 1,
		title: '겨울 해 질 녘의 골목',
		what: '눈이 남은 언덕 골목과 창마다 불이 켜진 낡은 벽돌 다세대가 화면을 채우고, 왼쪽 하늘에 여는 문장이 두 줄로 선다. 스크롤을 시작하면 카메라가 골목을 걸어 올라간다.',
		role: 'hero',
		device: ['video', 'type'],
		topic: 'general',
		at: 0,
		span: [0, 0.9]
	},
	{
		study: 'oneshot-v2',
		n: 2,
		title: '벽으로 다가가는 걸음',
		what: '카메라가 끊기지 않고 건물의 꼭대기 층 창 앞까지 다가간다. 서리 낀 벽에서 창 둘레만 젖어 짙게 물든 자리와 슬래브 끝의 고드름이 드러나고, 왼쪽 아래에 외피 문장이 선다.',
		role: 'figure',
		device: ['video', 'type'],
		topic: 'problem',
		at: 2.3,
		phoneAt: 2.3,
		span: [0.9, 2.75]
	},
	{
		study: 'oneshot-v2',
		n: 3,
		title: '김 서린 유리를 지나 찬 방으로',
		what: '창으로 더 다가가 김 서린 유리에 닿으면 숨결처럼 뿌옇게 흐려졌다가, 같은 유리를 안에서 본 결로 낀 창이 되고 카메라가 물러나며 방이 드러난다. 창가가 시린 방의 문장이 오른쪽 벽에 선다.',
		role: 'transition',
		device: ['video', 'type'],
		topic: 'problem',
		at: 5.5,
		phoneAt: 5.5,
		span: [2.75, 5.95]
	},
	{
		study: 'oneshot-v2',
		n: 4,
		title: '다용도실의 낡은 보일러',
		what: '방을 나와 다용도실로 돌아서면 누렇게 바랜 보일러와 녹슨 배관, 작은 창으로 빠져나가는 김이 보인다. 설비 문장이 왼쪽 아래에 선다.',
		role: 'figure',
		device: ['video', 'type'],
		topic: 'problem',
		at: 7.45,
		phoneAt: 7.45,
		span: [5.95, 7.9]
	},
	{
		study: 'oneshot-v2',
		n: 5,
		title: '계단을 올라 빈 옥상으로',
		what: '좁은 계단을 올라 문을 열면 볕이 쏟아지는 빈 옥상이 나온다. 파란 물탱크와 빨랫줄뿐인 지붕 위 하늘에, 쓰이지 않는 햇빛과 땅의 문장이 어두운 글자로 선다.',
		role: 'figure',
		device: ['video', 'type'],
		topic: 'problem',
		at: 9.65,
		phoneAt: 9.65,
		span: [7.9, 10.1]
	},
	{
		study: 'oneshot-v2',
		n: 6,
		title: '난간 너머 식지 않는 골목',
		what: '카메라가 난간으로 가 아래를 내려다보면 한여름 한낮의 빈터가 보인다. 그늘 없는 포장면과 벽마다 매단 실외기 위로 거리의 문장이 선다.',
		role: 'figure',
		device: ['video', 'type'],
		topic: 'problem',
		at: 11.7,
		phoneAt: 11.7,
		span: [10.1, 12.15]
	},
	{
		study: 'oneshot-v2',
		n: 7,
		title: '다섯 문제가 겹친 해 질 녘 동네',
		what: '카메라가 고개를 들며 해가 기울고, 노을 아래 언덕 동네의 창에 불이 하나둘 켜진다. 남색 하늘에 다섯 문제가 한 동네 안에 겹쳐 있다는 문장이 선다.',
		role: 'figure',
		device: ['video', 'type'],
		topic: 'problem',
		at: 13.9,
		phoneAt: 13.9,
		span: [12.15, 14.35]
	},
	{
		study: 'oneshot-v2',
		n: 8,
		title: '같은 자리에서 고쳐지는 같은 동네',
		what: '카메라는 그 자리에 선 채, 물탱크가 사라진 평지붕에 태양광 판과 낮은 녹화 지붕이 들어서고, 앞의 세 건물이 밝은 단열 마감과 나무 외장으로 다시 입혀지고, 언덕의 지붕들에도 태양광이 놓이며 창마다 불이 켜진다. 같은 남색 하늘에 바뀐 동네의 문장이 선다.',
		role: 'transition',
		device: ['video', 'type'],
		topic: 'general',
		at: 16.25,
		phoneAt: 16.25,
		span: [14.35, 16.7]
	},
	{
		study: 'oneshot-v2',
		n: 9,
		title: '이 미래를 만들어 갈 사람을 기른다는 끝',
		what: '고쳐진 동네 위에서 앞의 문장이 걷히고, 끝 문장과 사업단 이름, 표어 한 줄, 전남대학교 건축학부가 놓인다.',
		role: 'closing',
		device: ['photo', 'type'],
		topic: 'general',
		at: 17.4,
		phoneAt: 17.4,
		span: [16.7, 17.75]
	},
	{
		study: 'oneshot-v2',
		n: 10,
		title: '사업단 소개와 지나온 다섯 자리',
		what: '같은 남색 바탕에 짧은 소개 두 문단과 교육과정으로 가는 문 하나. 그 아래 걸음이 멈췄던 다섯 자리가 작은 세로 사진으로 나란하고, 하나를 누르면 그 장면으로 돌아간다. 휴대폰에서는 사진 띠가 옆으로 넘어간다.',
		role: 'section',
		device: ['photo', 'layout'],
		topic: 'course',
		at: 18.75,
		span: [17.75, 19.75],
		phoneAt: 18.75,
		phoneSpan: [17.75, 19.68]
	},
	{
		study: 'oneshot-v2',
		n: 11,
		title: '공지 게시판',
		what: '바탕이 밝은 종이로 바뀌고, 왼쪽 좁은 칸의 먹선 위에 제목 「공지」와 전체 보기가 선다. 오른쪽에 모집 · 학사 · 특강 · 행정의 공지가 한 줄씩 갈래 · 제목 · 일정과 장소 · 게시일로 놓인다. 휴대폰에서는 갈래와 일정이 한 줄, 제목이 그 아래.',
		role: 'list',
		device: ['type', 'layout'],
		topic: 'notice',
		at: 19.75,
		span: [19.75, 20.26],
		phoneAt: 19.68,
		phoneSpan: [19.68, 20.35]
	},
	{
		study: 'oneshot-v2',
		n: 12,
		title: '머무는 동안 옆으로 넘어가는 활동 띠',
		what: '화면이 한동안 머물고, 세로 스크롤이 사진 게시물 여덟 편의 띠를 왼쪽으로 민다. 띠는 제목 칸의 오른쪽 가장자리에서 잘려 들어가고, 제목 「활동」 아래 막대가 지나온 만큼 찬다. 게시물은 세로 사진 아래에 활동의 종류와 장소, 날짜, 두 줄 글. 휴대폰에서는 띠가 화면 양 끝까지 나간다.',
		role: 'list',
		device: ['photo', 'layout'],
		topic: 'feed',
		at: 20.6,
		span: [20.26, 22.2],
		phoneAt: 20.6,
		phoneSpan: [20.35, 22.7]
	},
	{
		study: 'oneshot-v2',
		n: 13,
		title: '사이트맵 발치',
		what: '종이 바탕 위 가는 줄 아래에 사업단 이름과 전남대학교 건축학부, 배우는 것 · 소식 · 지원 · 사업단의 네 갈래 사이트맵이 놓인다. 소식 갈래는 공지와 활동 둘.',
		role: 'nav',
		device: ['layout'],
		topic: 'general',
		at: 22.42,
		span: [22.2, 22.42],
		phoneAt: 22.92,
		phoneSpan: [22.7, 22.92]
	}
];
