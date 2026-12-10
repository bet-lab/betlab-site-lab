// Elements of the gr-cnu study `oneshot`: one unbroken camera walk through an old neighbourhood —
// up a winter lane to a wall, through a misted window into a cold room, on to the boiler, up the
// stairs to the roof, over the parapet to the street and up to the whole neighbourhood at dusk.
// Positions were read from the served build (1440×900 and 390×844) on 2026-12-11. The walk is pinned
// for the same 14.55 screens at both sizes, so its scenes share their positions; below it the phone
// stacks the news, and those elements carry their phone positions.
import type { BoardElement } from '../../board/types.js';

export const elements: BoardElement[] = [
	{
		study: 'oneshot',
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
		study: 'oneshot',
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
		study: 'oneshot',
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
		study: 'oneshot',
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
		study: 'oneshot',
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
		study: 'oneshot',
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
		study: 'oneshot',
		n: 7,
		title: '해 질 녘 동네 위의 드러냄',
		what: '카메라가 고개를 들며 해가 기울고, 노을 아래 언덕 동네의 창에 불이 하나둘 켜진다. 남색 하늘에 끝 문장과 사업단 이름, 전남대학교 건축학부가 놓인다.',
		role: 'closing',
		device: ['video', 'type'],
		topic: 'general',
		at: 14.0,
		phoneAt: 14.0,
		span: [12.15, 14.55]
	},
	{
		study: 'oneshot',
		n: 8,
		title: '사업단 소개와 지나온 다섯 자리',
		what: '같은 남색 바탕에 짧은 소개 두 문단과 교육과정으로 가는 문 하나. 그 아래 걸음이 멈췄던 다섯 자리가 작은 세로 사진으로 나란하고, 하나를 누르면 그 장면으로 돌아간다. 휴대폰에서는 사진 띠가 옆으로 넘어간다.',
		role: 'section',
		device: ['photo', 'layout'],
		topic: 'course',
		at: 15.55,
		span: [14.55, 16.55],
		phoneAt: 15.55,
		phoneSpan: [14.55, 16.48]
	},
	{
		study: 'oneshot',
		n: 9,
		title: '밝은 종이의 소식',
		what: '바탕이 밝은 종이로 바뀌고, 왼쪽에 사진 있는 이야기 두 편, 오른쪽에 공지 네 건이 갈래·제목·날짜의 줄로 놓인다.',
		role: 'list',
		device: ['photo', 'layout'],
		topic: 'notice',
		at: 16.55,
		span: [16.55, 16.75],
		phoneAt: 16.48,
		phoneSpan: [16.48, 18.0]
	},
	{
		study: 'oneshot',
		n: 10,
		title: '사이트맵 발치',
		what: '종이 바탕 위 가는 줄 아래에 사업단 이름과 전남대학교 건축학부, 배우는 것·소식·지원·사업단의 네 갈래 사이트맵이 놓인다.',
		role: 'nav',
		device: ['layout'],
		topic: 'general',
		at: 16.75,
		span: [16.7, 16.75],
		phoneAt: 18,
		phoneSpan: [18.0, 18.07]
	}
];
