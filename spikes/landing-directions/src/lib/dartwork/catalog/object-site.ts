// Round 7: the landing of O1 E2E (object-site), the site carried from O1 v2. Positions are in
// screens of scroll at 1440×900; the pinned stage runs the same script on every screen size, so the
// phone layout stands at the same places.
import type { BoardElement } from '../../board/types.js';

export const elements: BoardElement[] = [
	{
		study: 'object-site',
		n: 1,
		title: '막대를 나와 계속 가는 빛',
		what: '따뜻한 흑연색 무대에 거친 유리 막대가 놓이고, 왼쪽에서 들어온 빛이 막대를 훑어 칼라를 지나 흰 줄기로 오른쪽 밖까지 나간다. 왼쪽 위에 제목과 한 줄, 문의 단추와 분야로 가는 단추가 선다. 저절로.',
		role: 'hero',
		device: ['photo'],
		topic: 'general',
		at: 0,
		span: [0, 0.1],
		phoneAt: 0
	},
	{
		study: 'object-site',
		n: 2,
		title: '빛이 닿으면 켜지는 장비',
		what: '카메라가 빛줄기를 따라 오른쪽으로 옮겨 가며 다음 유리 장비가 꺼진 채 들어온다. 빛의 머리가 장비 앞에 멈췄다가 장비를 훑어 켜고 그다음으로 달려간다. 분야마다 되풀이된다. 스크롤.',
		role: 'transition',
		device: ['photo'],
		topic: 'general',
		at: 0.3,
		span: [0.08, 0.53],
		phoneAt: 0.3
	},
	{
		study: 'object-site',
		n: 3,
		title: '분자 모형 앞의 흡착 곡선',
		what: '유리 구슬 분자 모형을 빛이 지나면 바닥에 후보 구조 셋의 흡착 곡선이 주황으로 그려지고, 가장 많이 담는 하나만 남아 흰 측정점이 그 위에 내려앉는다. 위에 Molecular chemistry와 한 줄. 스크롤 · 시간.',
		role: 'figure',
		device: ['photo', 'chart'],
		topic: 'molecular',
		at: 0.7,
		span: [0.53, 0.71],
		phoneAt: 0.7
	},
	{
		study: 'object-site',
		n: 4,
		title: '열교환기 아래 엇갈려 흐르는 두 온도',
		what: '유리 셸앤튜브 열교환기 속 관이 왼쪽은 푸르고 오른쪽은 호박색으로 빛나고, 바닥에 뜨거운 흐름은 내려가고 찬 흐름은 올라가는 대향류의 온도 선 둘이 그려진다. 위에 Thermodynamics · Heat transfer와 한 줄. 스크롤 · 시간.',
		role: 'figure',
		device: ['photo', 'chart'],
		topic: 'heat',
		at: 1.26,
		span: [0.71, 1.27],
		phoneAt: 1.26
	},
	{
		study: 'object-site',
		n: 5,
		title: '풍력 터빈 셋 앞의 좁아지는 예측 띠',
		what: '유리 풍력 터빈 셋을 빛이 지나면 바닥에 지난 측정이 흰 점으로 놓이고, 지금 선 뒤로 주황 예측 띠가 펼쳐진다. 새 측정이 들어올 때마다 띠가 좁아진다. 위에 Probabilistic forecasting과 한 줄. 스크롤 · 시간.',
		role: 'figure',
		device: ['photo', 'chart'],
		topic: 'uncertainty',
		at: 1.82,
		span: [1.27, 1.83],
		phoneAt: 1.82
	},
	{
		study: 'object-site',
		n: 6,
		title: '유리판 다섯 아래 배운 경계',
		what: '레일에 선 유리판 다섯 사이로 광선이 퍼지고, 바닥에 표본이 속 빈 점과 채운 점으로 놓인 뒤 그 사이로 주황 경계가 그어진다. 데이터가 없던 자리에 새 표본이 들어와 경계의 제 편에 선다. 위에 Machine learning · AI와 한 줄. 스크롤 · 시간.',
		role: 'figure',
		device: ['photo', 'chart'],
		topic: 'ml',
		at: 2.38,
		span: [1.83, 2.39],
		phoneAt: 2.38
	},
	{
		study: 'object-site',
		n: 7,
		title: '축열 탱크 아래 다시 세우는 계획',
		what: '유리 가로 탱크 속이 호박색 열로 차고, 바닥에 지금까지 담긴 열이 흰 선으로, 앞으로의 계획이 한계 사이의 주황 선으로 그려진다. 새 측정이 계획보다 낮게 들어오면 그 자리에서 계획을 다시 그린다. 위에 Model predictive control과 한 줄. 스크롤 · 시간.',
		role: 'figure',
		device: ['photo', 'chart'],
		topic: 'control',
		at: 2.94,
		span: [2.39, 2.95],
		phoneAt: 2.94
	},
	{
		study: 'object-site',
		n: 8,
		title: '깎여 가는 세 덩이',
		what: '거친 덩이, 반쯤 깎인 덩이, 티타늄에 물린 프리즘이 한 줄로 놓이고, 빛이 지나며 하나씩 켜져 프리즘에서 스펙트럼이 나온다. 조각마다 단계 이름과 한 줄이, 왼쪽 위에 회사의 문장과 오픈소스 둘이 선다. 스크롤.',
		role: 'section',
		device: ['photo', 'layout'],
		topic: 'general',
		at: 3.7,
		span: [2.95, 3.75],
		phoneAt: 3.7
	},
	{
		study: 'object-site',
		n: 9,
		title: '빛이 끝나는 거친 덩이',
		what: '흰 빛줄기가 아직 깎이지 않은 유리 덩이 하나에 닿아 끝나고 그 오른쪽은 어둡다. 덩이 옆에 닫는 말과 메일 주소가 서고, 무대가 풀리면 전체 폭의 사이트맵 발치가 올라온다. 스크롤.',
		role: 'closing',
		device: ['photo', 'layout'],
		topic: 'general',
		at: 4.43,
		span: [3.75, 4.83],
		phoneAt: 4.43
	}
];
