// Elements of the round-7 revisions (M1 v2, H1 v2, O1 v2, W1 v2, P1 v2): only what differs from the original
// study — the rest of each page is the original's elements (see round7.ts).
// Positions were read from captures of the served build (1440×900) on 2026-12-04.
import type { BoardElement } from '../types.js';

export const elements: BoardElement[] = [
	// M1 v2 — sharp while it rests, a portrait composition for phones
	{
		study: 'm1-material-v2',
		n: 1,
		title: '멈춰도 선명한 재질의 숨',
		what: '스크롤을 멈춘 동안 유리 속 격자의 빛이 차오르고 잦아드는데, 덩어리의 윤곽과 결은 정지 렌더의 선명도 그대로다. 숨은 무른 영상 프레임 대신 빛의 변화분만 얹는다. 멈춰 있을 때.',
		role: 'figure',
		device: ['photo', 'video'],
		topic: 'general',
		at: 0.9,
		span: [0.7, 1.1]
	},
	{
		study: 'm1-material-v2',
		n: 2,
		title: '세로 화면을 채우는 덩어리',
		what: '휴대폰에서 덩어리가 화면의 절반 가까이를 차지하고 오른쪽으로 조금 넘친다. 바닥의 그림자가 보이고, 글과 재질의 눈금은 그 아래 한 기준선에 놓인다. 로드되면.',
		role: 'hero',
		device: ['photo', 'layout'],
		topic: 'general',
		at: 0,
		span: [0, 0.2]
	},
	// O1 v2 — the wall re-sorts itself, parts slide apart in straight lines
	{
		study: 'o1-objects-v2',
		n: 1,
		title: '분류대로 다시 정렬되는 격자',
		what: '열다섯 표본의 벽이 분류에 따라 자리를 바꾼다. 표본이 살짝 들려 다른 칸으로 미끄러지고 이름표가 따라오며, 조준 사각형이 히트펌프를 옮겨 잡는다. 멈춰 서도 표본이 떠 있다. 스크롤.',
		role: 'section',
		device: ['photo', 'layout'],
		topic: 'general',
		at: 2.62,
		span: [2.1, 2.8]
	},
	{
		study: 'o1-objects-v2',
		n: 2,
		title: '부품이 직선으로 벌어지는 분해',
		what: '히트펌프의 덮개·앞판·팬·코일·바닥판이 오려낸 여섯 장으로 저마다 직선을 따라 벌어지고, 호박색 압축기가 드러난 뒤 이름표가 차례로 붙는다. 영상 프레임이 아니라 어느 순간에 멈춰도 또렷하다. 스크롤.',
		role: 'figure',
		device: ['photo'],
		topic: 'general',
		at: 3.5,
		span: [3.0, 4.0]
	},
	{
		study: 'o1-objects-v2',
		n: 3,
		title: '주인공이 서는 휴대폰 첫 화면',
		what: '휴대폰의 떠 있는 표본을 다시 놓았다: 또렷한 히트펌프 하나와 조연 하나, 나머지는 멀리 흐리거나 가장자리에 걸친다. 여는 문장이 표본에 가리지 않는다. 로드되면.',
		role: 'hero',
		device: ['photo', 'layout'],
		topic: 'general',
		at: 0,
		span: [0, 0.5]
	},
	// H1 v2 — the scenes cross over inside the haze
	{
		study: 'h1-haze-v2',
		n: 1,
		title: '안개 속에서 겹쳐 넘어가는 장면',
		what: '장면이 바뀔 때 옥상이 먼 것·낮은 것부터 안개에 잠기는 동안 입면의 가까운 창이 먼저 떠오른다. 두 장면이 한 안개 속에 함께 보이고, 빛줄은 놓는 대상에서 잡는 대상으로 끊기지 않고 옮겨 간다. 스크롤.',
		role: 'transition',
		device: ['photo', 'lines'],
		topic: 'general',
		at: 0.9,
		span: [0.72, 1.08]
	},
	{
		study: 'h1-haze-v2',
		n: 2,
		title: '안개가 모인 자리에 오르는 문 둘',
		what: '배관이 잠기는 동안 안개가 밝게 걷히기 시작하고, 문 글자가 설 자리에 안개가 먼저 모인 뒤 Research와 Join이 올라온다. 빛줄은 문의 밑줄로 내려앉는다. 스크롤.',
		role: 'closing',
		device: ['photo', 'lines', 'type'],
		topic: 'general',
		at: 3.66,
		span: [3.5, 3.85]
	},
	// W1 v2 — ordered thread lanes on phones, a larger weave
	{
		study: 'w1-weave-v2',
		n: 1,
		title: '가지런한 길로 내려가는 색실',
		what: '휴대폰에서 색실이 사진의 왼쪽 가장자리로 바로 빠져나와 벽의 여백을 따라 같은 간격으로 내려가고, 자기 띠가 짜이는 높이에서 틀로 들어간다. 실끼리 엇갈리지 않는다. 스크롤.',
		role: 'transition',
		device: ['lines', 'photo'],
		topic: 'general',
		at: 1.15,
		span: [0.24, 1.2]
	},
	{
		study: 'w1-weave-v2',
		n: 2,
		title: '능선이 읽히는 큰 칸의 직물',
		what: '직물의 칸을 키워(데스크톱 4.65 → 7.03px) 짜이는 동안에도 실 한 올 한 올의 위·아래 교차와 띠마다 다른 능선이 확대 없이 읽힌다. 흰 북이 머리를 타고 좌우로 오간다. 스크롤.',
		role: 'figure',
		device: ['lines'],
		topic: 'general',
		at: 1.7,
		span: [0.92, 2.05]
	},
	// P1 v2 — a designed overprint colour, calmer inks
	{
		study: 'p1-print-v2',
		n: 1,
		title: '울트라마린·코랄·라일락 인쇄면',
		what: '잉크 세트를 순색 삼원색에서 한 단 가라앉혔다: 울트라마린 도시, 코랄 기계실, 먹 유리, 작은 라일락 면. 망점이 굵어졌다 고와지는 숨과 면이 미끄러져 앉는 움직임은 원본 그대로다. 스크롤.',
		role: 'hero',
		device: ['photo'],
		topic: 'general',
		at: 0,
		span: [0, 0.9]
	},
	{
		study: 'p1-print-v2',
		n: 2,
		title: '맑은 보라로 겹치는 자리',
		what: '파랑과 빨강이 겹친 자리가 탁한 갈색 대신 정해 둔 보라로 찍힌다. 망점이 굵을 때도 고울 때도 같은 색이고, 겹침 속에서 두 사진이 각각 읽힌다. 스크롤.',
		role: 'figure',
		device: ['photo'],
		topic: 'general',
		at: 1.5,
		span: [0.3, 1.62]
	}
];
