// Elements of the gr-cnu study `symptoms`: the symptoms of old buildings that anyone can see — frost
// melting where the heat leaks, dew on a cold window, steam from the boiler flues, sun passing over
// empty roofs, an alley that trembles into the night — drawn on the photographs themselves, each
// carried into the next by its own medium. Positions were read from the served build (1440×900 and
// 390×844) on 2026-12-11. The stage is pinned for the same 10.44 screens at both sizes, so the scenes
// share their positions; below it the phone stacks the news, and those elements carry their phone
// positions. Furthest scroll: 12.23 screens (desk), 13.42 (phone).
import type { BoardElement } from '../../board/types.js';

export const elements: BoardElement[] = [
	{
		study: 'symptoms',
		n: 1,
		title: '종이 위의 문장과 서리 앉은 건물',
		what: '따뜻한 회백색 종이 왼쪽에 여는 문장이 가볍게 서고, 오른쪽 판에 눈 내린 겨울 저녁의 벽돌 다세대가 서리를 덮은 채 놓인다. 판은 테두리 없이 종이 여백 안에 앉고, 첫 화면에서 이미 서리가 조금씩 녹기 시작한다.',
		role: 'hero',
		device: ['photo', 'type', 'layout'],
		topic: 'general',
		at: 0,
		span: [0, 0.36]
	},
	{
		study: 'symptoms',
		n: 2,
		title: '열이 새는 자리부터 녹는 서리',
		what: '스크롤을 따라 서리가 층마다 드러난 슬래브 끝과 창 둘레, 지붕 가장자리부터 녹아 붉은 벽돌이 젖은 줄무늬로 드러난다. 녹는 앞머리에는 얇은 물기가 비치고, 가는 물줄기가 서리 위로 흘러내린다. 왼쪽 위에는 다섯 증상의 이름이 작게 서고 지금 장면이 강조색으로 바뀐다.',
		role: 'figure',
		device: ['photo', 'type'],
		topic: 'problem',
		at: 0.95,
		span: [0.36, 1.38]
	},
	{
		study: 'symptoms',
		n: 3,
		title: '녹은 물이 유리를 타고 방 안으로',
		what: '녹은 물이 눈앞의 유리 위로 방울져 흘러내리고, 방울 너머로 겨울 아침의 방이 떠오른다. 다음 장면들도 앞 장면의 매질로 넘어간다 — 창의 이슬은 안개로 번졌다 걷히며 김이 피는 벽이 되고, 김은 밝아져 옥상의 볕이 되고, 볕은 일렁여 골목의 아지랑이가 된다.',
		role: 'transition',
		device: ['photo'],
		topic: 'general',
		at: 1.7,
		span: [1.38, 2.0]
	},
	{
		study: 'symptoms',
		n: 4,
		title: '찬 창가에 맺혀 흐르는 이슬',
		what: '단창의 유리가 아래쪽과 틀 가장자리부터 뿌옇게 흐려지고, 물방울이 맺혀 작은 렌즈처럼 바깥 거리를 비추다 흘러내리며 지나간 자리를 닦아 낸다. 천장과 바깥벽이 만나는 찬 모서리에는 곰팡이 얼룩이 번진다.',
		role: 'figure',
		device: ['photo', 'type'],
		topic: 'problem',
		at: 2.6,
		span: [2.0, 3.02]
	},
	{
		study: 'symptoms',
		n: 5,
		title: '연도에서 피는 김, 실외기 앞의 일렁임',
		what: '실외기와 보일러 연도가 매달린 낡은 옆벽. 연도 끝에서 나온 김이 식으며 하얗게 피어 벽을 타고 오르다 찢겨 흩어지고, 실외기 앞의 공기는 열로 일렁인다.',
		role: 'figure',
		device: ['photo', 'type'],
		topic: 'problem',
		at: 4.25,
		span: [3.64, 4.66]
	},
	{
		study: 'symptoms',
		n: 6,
		title: '빈 옥상 위를 지나가는 하루의 볕',
		what: '언덕 동네의 초록 방수 칠 평지붕들 위로 해가 옮겨 가며 아침·한낮·늦은 오후의 빛이 화면을 가로질러 바뀐다. 한낮에는 빈 지붕마다 볕이 가득 내리고 지붕 위 공기가 조금 흔들린다.',
		role: 'figure',
		device: ['photo', 'type'],
		topic: 'problem',
		at: 5.85,
		span: [5.28, 6.3]
	},
	{
		study: 'symptoms',
		n: 7,
		title: '해가 진 뒤에도 일렁이는 골목',
		what: '나무 한 그루 없는 벽돌 골목. 먼 포장면 위의 공기가 아지랑이로 떨리고 실외기 앞도 일렁인다. 스크롤을 더 내리면 해가 져 골목이 푸르게 어두워지지만 일렁임은 남는다.',
		role: 'figure',
		device: ['photo', 'type'],
		topic: 'problem',
		at: 7.5,
		span: [6.92, 7.94]
	},
	{
		study: 'symptoms',
		n: 8,
		title: '걷힌 공기 너머의 맑은 동네',
		what: '골목이 옅은 공기 속으로 흐려지고 그 사이로 맑게 갠 언덕 동네가 떠올라 또렷해지며, 판이 머리줄 아래 화면 전체로 열린다. 오른쪽 위 하늘에 닫는 문장과 사업단 이름, 전남대학교 건축학부가 먹색으로 선다(휴대폰은 왼쪽 위).',
		role: 'closing',
		device: ['photo', 'type'],
		topic: 'general',
		at: 8.9,
		span: [7.94, 9.44]
	},
	{
		study: 'symptoms',
		n: 9,
		title: '사업단이 하는 일과 다섯 증상의 목록',
		what: '두 단락의 짧은 소개와 교육과정으로 가는 문 하나, 그 아래 다섯 증상을 작은 사진 · 이름 · 나타나는 자리로 한 줄씩 적은 목록.',
		role: 'section',
		device: ['photo', 'type', 'layout'],
		topic: 'course',
		at: 10.49,
		span: [10.44, 11.8],
		phoneAt: 10.44,
		phoneSpan: [10.44, 11.74]
	},
	{
		study: 'symptoms',
		n: 10,
		title: '공지 목록과 폭이 다른 뉴스 두 편',
		what: '분류 · 제목 · 날짜로 훑는 공지 네 줄과, 넓은 가로 사진과 좁은 세로 사진의 뉴스 두 편. 그 아래 머리줄과 같은 폭의 발치에 사이트 지도.',
		role: 'list',
		device: ['photo', 'type', 'layout'],
		topic: 'notice',
		at: 11.9,
		span: [11.8, 12.23],
		phoneAt: 11.9,
		phoneSpan: [11.74, 13.42]
	}
];
