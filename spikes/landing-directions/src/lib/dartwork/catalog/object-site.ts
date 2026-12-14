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
		title: '빛이 지나는 유리 분자 모형',
		what: '유리 구슬과 티타늄 막대로 엮은 분자 모형을 빛이 지나며 켜고, 구슬을 지난 빛이 바닥에 작은 스펙트럼을 떨군다. 위에 Molecular chemistry와 한 줄. 스크롤.',
		role: 'figure',
		device: ['photo'],
		topic: 'molecular',
		at: 0.7,
		span: [0.53, 0.71],
		phoneAt: 0.7
	},
	{
		study: 'object-site',
		n: 4,
		title: '푸른빛에서 호박색으로 바뀌는 열교환기',
		what: '유리 셸앤튜브 열교환기를 빛이 지나면 속 관이 왼쪽은 푸르고 오른쪽은 호박색으로 빛난다. 위에 Thermodynamics · Heat transfer와 한 줄. 스크롤.',
		role: 'figure',
		device: ['photo'],
		topic: 'heat',
		at: 1.26,
		span: [0.71, 1.27],
		phoneAt: 1.26
	},
	{
		study: 'object-site',
		n: 5,
		title: '빛이 지나는 유리 풍력 터빈 셋',
		what: '유리 풍력 터빈 셋이 한 줄로 서고, 빛이 세 기둥을 차례로 지나며 켠다. 블레이드가 높이 서서 이름은 다른 장면보다 조금 위에 선다. 위에 Probabilistic forecasting과 한 줄. 스크롤.',
		role: 'figure',
		device: ['photo'],
		topic: 'uncertainty',
		at: 1.82,
		span: [1.27, 1.83],
		phoneAt: 1.82
	},
	{
		study: 'object-site',
		n: 6,
		title: '레일 위 유리판 다섯',
		what: '레일에 선 유리판 다섯을 빛이 지나며 켜고, 판 사이로 광선이 퍼진다. 위에 Machine learning · AI와 한 줄. 스크롤.',
		role: 'figure',
		device: ['photo'],
		topic: 'ml',
		at: 2.38,
		span: [1.83, 2.39],
		phoneAt: 2.38
	},
	{
		study: 'object-site',
		n: 7,
		title: '호박색 열이 고인 축열 탱크',
		what: '유리 받침 둘에 얹힌 가로 축열 탱크를 빛이 지나며 켜고, 탱크 아래쪽에 호박색 열이 고인다. 위에 Model predictive control과 한 줄. 스크롤.',
		role: 'figure',
		device: ['photo'],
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
