// Elements of the round-9 study (K7): one long section model, lit where the camera looks.
// Positions were read from captures of the served build (1440×900) on 2026-12-07.
import type { BoardElement } from '../types.js';

export const elements: BoardElement[] = [
	// K7 — a model cut through the ground; the lights follow the camera
	{
		study: 'k7-miniature',
		n: 1,
		title: '불이 한 번 켜지는 단면 모형',
		what: '옅은 회색 배경지 위에 땅속까지 자른 긴 모형(시험 시추공 → 유리 실험동 → 사무동과 지중 열교환기 밭)이 대각선으로 놓여 있고, 불 꺼진 판에 왼쪽 끝에서 오른쪽 끝으로 불이 한 번 켜진다. 왼쪽 위에 한 줄과 소개. 로드되면.',
		role: 'hero',
		device: ['photo'],
		topic: 'general',
		at: 0,
		span: [0, 0.14]
	},
	{
		study: 'k7-miniature',
		n: 2,
		title: '시험 시추공에만 남는 불',
		what: '카메라가 판의 왼쪽 끝으로 다가가는 동안 불이 오른쪽부터 꺼져 시험 시추공의 U자 관에만 남고, 관을 따라 빛이 흐른다. 글은 왼쪽 위의 빈 배경에서 Measure로 바뀐다. 스크롤.',
		role: 'figure',
		device: ['photo'],
		topic: 'general',
		at: 0.9,
		span: [0.14, 1.18]
	},
	{
		study: 'k7-miniature',
		n: 3,
		title: '실험동을 지나가는 불의 경계',
		what: '카메라가 판을 따라 옆으로 옮겨 가고, 부드러운 불의 경계가 유리 실험동을 지나가며 안의 시험 장치와 계산 랙이 켜진다. 글이 Model로 바뀐다. 스크롤.',
		role: 'figure',
		device: ['photo'],
		topic: 'general',
		at: 1.9,
		span: [1.18, 2.14]
	},
	{
		study: 'k7-miniature',
		n: 4,
		title: '층마다 켜지는 건물과 땅속 관',
		what: '불의 경계가 사무동과 지중 열교환기 밭을 지나가 층마다 창이 켜지고, 기계실에서 땅속 관으로 빛이 흐른다. 글이 Run으로 바뀐다. 스크롤.',
		role: 'figure',
		device: ['photo'],
		topic: 'general',
		at: 2.85,
		span: [2.14, 3.08]
	},
	{
		study: 'k7-miniature',
		n: 5,
		title: '전부 켜진 판으로 돌아가기',
		what: '카메라가 물러나 처음과 같은 자리에서 판 전체를 다시 보인다. 이번에는 시추공에서 옥상까지 모두 켜져 있고, 첫 화면의 글 자리에 One system이 놓인다. 스크롤.',
		role: 'transition',
		device: ['photo'],
		topic: 'general',
		at: 3.75,
		span: [3.08, 3.9]
	},
	{
		study: 'k7-miniature',
		n: 6,
		title: '판의 끝에서 켜지는 불 하나',
		what: '같은 배경지 위에 연구실 이름과 소속, 문 셋(Research · Publications · People)이 놓이고, 오른쪽 아래에 판의 왼쪽 끝(시험 시추공)이 잘려 들어와 화면에 들 때 불이 한 번 켜진다. 푸터와 합쳐 마지막 한 화면. 끝.',
		role: 'closing',
		device: ['photo', 'type'],
		topic: 'general',
		at: 4.9,
		span: [4.3, 4.9]
	}
];
