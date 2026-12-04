// Elements of the round-8 studies (B4, K6, D4, A4): earlier families rebuilt on generated images and video.
// Positions were read from captures of the served build (1440×900) on 2026-12-04.
import type { BoardElement } from '../types.js';

export const elements: BoardElement[] = [
	// B4 — measuring lines that hold on to things in moving footage
	{
		study: 'b4-footage',
		n: 1,
		title: '설비에 붙는 계측선',
		what: '해 질 녘 옥상의 냉각탑 영상 위로 가는 선 셋이 차례로 뻗어 팬 테두리·밸브·배관에 붙고, 왼쪽 여백에 이름이 놓인다. 영상이 움직여도 선 끝은 사물을 따라간다. 로드되면, 이어서 스크롤.',
		role: 'hero',
		device: ['video', 'chart'],
		topic: 'general',
		at: 0.45,
		span: [0, 0.8]
	},
	{
		study: 'b4-footage',
		n: 2,
		title: '컷이 넘어가도 남는 세 줄',
		what: '옥상에서 입면으로 컷이 넘어가는 동안 왼쪽의 세 줄은 제자리에 남고, 이름과 선 끝만 새 장면의 사물(불 켜진 방, 외피, 배기구)로 옮겨 붙는다. 스크롤.',
		role: 'transition',
		device: ['video', 'chart'],
		topic: 'general',
		at: 1,
		span: [0.8, 1.4]
	},
	{
		study: 'b4-footage',
		n: 3,
		title: '기계실의 펌프를 짚는 선',
		what: '김이 오르는 기계실에서 선이 순환 펌프·환수 입상관·공급 헤더를 짚고, 선 하나가 옆 펌프로 건너간다. 스크롤.',
		role: 'figure',
		device: ['video', 'chart'],
		topic: 'general',
		at: 2.25,
		span: [1.6, 2.6]
	},
	{
		study: 'b4-footage',
		n: 4,
		title: '젖은 거리의 문 하나',
		what: '가로등과 지역난방 맨홀을 짚던 선이 걷히고, 젖은 거리 영상 아래쪽에 문 하나(Read the research)와 분야 한 줄, 푸터가 같은 화면에 놓인다. 끝.',
		role: 'closing',
		device: ['video', 'type'],
		topic: 'general',
		at: 3.6,
		span: [3.0, 3.6]
	},
	// K6 — a white model, read through a lens
	{
		study: 'k6-model',
		n: 1,
		title: '흰 모형 위의 열 렌즈',
		what: '옅은 받침 위의 무광 흰 구역 모형에 둥근 렌즈가 내려앉고, 렌즈 안만 짙은 파랑과 호박빛의 열 그림으로 보인다. 렌즈는 포인터를 따라 모형 위를 옮겨 다닌다. 로드되면.',
		role: 'hero',
		device: ['photo', 'lens'],
		topic: 'general',
		at: 0,
		span: [0, 0.8]
	},
	{
		study: 'k6-model',
		n: 2,
		title: '읽기가 바뀌는 렌즈',
		what: '같은 렌즈 안의 그림이 열에서 구역(뼈대만 남은 방들)으로, 다시 신호(창마다 켜진 점)로 가운데에서부터 번지며 바뀐다. 글 아래의 Heat · Zones · Signals로도 바꿀 수 있다. 스크롤.',
		role: 'figure',
		device: ['photo', 'lens'],
		topic: 'general',
		at: 1.25,
		span: [0.9, 2.4]
	},
	{
		study: 'k6-model',
		n: 3,
		title: '화면 전체로 열리는 렌즈',
		what: '렌즈의 테가 화면 밖으로 넓어지며 구역 전체가 열 그림 한 장이 된다. 모형의 자리는 그대로이고 읽기만 화면을 채운다. 스크롤.',
		role: 'transition',
		device: ['photo', 'lens'],
		topic: 'general',
		at: 3.2,
		span: [2.6, 3.6]
	},
	{
		study: 'k6-model',
		n: 4,
		title: '렌즈 옆의 문 하나',
		what: '렌즈가 다시 좁아져 모형 위에 남고, 왼쪽에 두 줄 사이의 문 하나(Read the research)가 선다. 문을 가리키면 렌즈가 조금 부푼다. 끝.',
		role: 'closing',
		device: ['photo', 'lens', 'type'],
		topic: 'general',
		at: 4.2,
		span: [3.7, 4.31]
	},
	// D4 — night photographs open into clouds of points with depth
	{
		study: 'd4-depthdots',
		n: 1,
		title: '사진에서 점으로 풀리는 물가',
		what: '불 켜진 물가 도시의 밤 사진이 먼 곳부터 고운 점으로 풀린다. 가까운 불빛은 흐린 보케로 커지며 지나간다. 스크롤.',
		role: 'hero',
		device: ['photo', 'dots'],
		topic: 'general',
		at: 0.24,
		span: [0, 0.9]
	},
	{
		study: 'd4-depthdots',
		n: 2,
		title: '장면을 잇는 점의 띠',
		what: '점들이 흐름선을 따라 한 줄기 띠로 짜여 화면을 가로지르고, 그 띠가 다음 사진의 자리로 흘러든다. 장면 사이마다.',
		role: 'transition',
		device: ['dots'],
		topic: 'general',
		at: 1.3,
		span: [1.0, 1.6]
	},
	{
		study: 'd4-depthdots',
		n: 3,
		title: '깊이를 지나가는 카메라',
		what: '점의 구름이 사진처럼 맺힌 입면과 옥상 설비 사이를 카메라가 낮게 지나간다. 가까운 점은 크고 흐리게, 먼 점은 작고 또렷하게 보여 깊이가 읽힌다. 스크롤.',
		role: 'figure',
		device: ['photo', 'dots'],
		topic: 'general',
		at: 1.85,
		span: [1.6, 4.2]
	},
	{
		study: 'd4-depthdots',
		n: 4,
		title: '사진으로 닫는 문',
		what: '마지막 구름이 또렷한 밤거리 사진으로 맺히고, 하늘 자리에 맺는 문장과 문 하나(Read the research)가 선다. 끝.',
		role: 'closing',
		device: ['photo', 'type'],
		topic: 'general',
		at: 5.3,
		span: [4.8, 5.52]
	},
	// A4 — a district drawn in light on a dark stage
	{
		study: 'a4-lightlines',
		n: 1,
		title: '저절로 켜지는 빛의 구역',
		what: '어두운 무대의 유리 덩어리들이 모서리를 따라 아래에서 위로 켜진다. 호박빛과 푸른빛의 선이 바닥에 길게 비친다. 로드되면.',
		role: 'hero',
		device: ['photo', 'wire3d'],
		topic: 'general',
		at: 0,
		span: [0, 0.5]
	},
	{
		study: 'a4-lightlines',
		n: 2,
		title: '건물을 잇는 빛의 호',
		what: '건물의 지붕과 지붕 사이에 가는 빛의 호가 걸리고 그 위로 밝은 점이 오간다. 건물이 주고받는 열과 전기를 한 그림으로 보인다. 스크롤.',
		role: 'figure',
		device: ['photo', 'wire3d'],
		topic: 'network',
		at: 1.08,
		span: [0.8, 1.4]
	},
	{
		study: 'a4-lightlines',
		n: 3,
		title: '탑에서 솟는 빛의 부채',
		what: '가운데 탑의 꼭대기에서 수백 가닥의 빛이 솟아 부채처럼 퍼진다. 앞날의 수요와 그것이 벗어날 폭을 한 다발로 그린다. 스크롤.',
		role: 'figure',
		device: ['photo', 'wire3d'],
		topic: 'uncertainty',
		at: 1.9,
		span: [1.4, 2.3]
	},
	{
		study: 'a4-lightlines',
		n: 4,
		title: '빛줄이 밑줄이 되는 문',
		what: '선들이 가라앉고, 구역에서 나온 빛줄 하나가 문(Read the research)의 밑줄이 된다. 푸터는 같은 화면의 어두운 바닥에 놓인다. 끝.',
		role: 'closing',
		device: ['wire3d', 'type'],
		topic: 'general',
		at: 2.84,
		span: [2.5, 2.84]
	}
];
