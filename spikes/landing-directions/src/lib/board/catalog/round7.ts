// Elements of the round-7 landings (M1, H1, O1, W1, P1): concepts that do not continue the earlier
// families, built around generated images and video or stock under a coded treatment.
// Positions were read from captures of the served build (1440×900) on 2026-12-04.
import type { BoardElement } from '../types.js';

export const elements: BoardElement[] = [
	// M1 — one form, many materials
	{
		study: 'm1-material',
		n: 1,
		title: '떠 있는 콘크리트 덩어리',
		what: '상아색에서 옅은 하늘색으로 번지는 스튜디오 공간에 어긋나게 쌓인 세 단의 콘크리트 덩어리가 떠 있다. 로드되면 살짝 가라앉으며 자리 잡고, 가만히 두면 모서리에 빛의 틈이 열렸다 닫힌다.',
		role: 'hero',
		device: ['photo'],
		topic: 'general',
		at: 0,
		span: [0, 0.2]
	},
	{
		study: 'm1-material',
		n: 2,
		title: '재질이 지나가는 전환',
		what: '스크롤하면 재질의 물결이 왼쪽에서 오른쪽으로 덩어리를 지나가며 콘크리트가 유리로 바뀐다. 생성 영상을 프레임 그림 열로 풀어 스크롤 위치에 묶은 것이고, 재질마다 같은 방식으로 이어진다.',
		role: 'transition',
		device: ['video'],
		topic: 'general',
		at: 0.45,
		span: [0.2, 0.7]
	},
	{
		study: 'm1-material',
		n: 3,
		title: '격자가 빛나는 유리',
		what: '같은 덩어리가 속이 비치는 유리가 되어 안의 격자가 호박빛으로 빛난다. 스크롤을 멈추면 빛이 차올랐다 잦아든다. 왼쪽 좁은 단에 작은 라벨과 한 문장.',
		role: 'figure',
		device: ['photo', 'video'],
		topic: 'general',
		at: 0.9,
		span: [0.7, 1.1]
	},
	{
		study: 'm1-material',
		n: 4,
		title: '선의 그물만 남은 덩어리',
		what: '유리가 걷히고 가는 막대의 그물만 남는다. 바닥에 그물의 그림자가 지고, 막대에 빛점이 맺혔다 사라진다.',
		role: 'figure',
		device: ['photo', 'video'],
		topic: 'general',
		at: 1.72,
		span: [1.52, 1.92]
	},
	{
		study: 'm1-material',
		n: 5,
		title: '빛의 가닥으로 풀린 덩어리',
		what: '막대가 빛나며 가는 빛의 가닥으로 풀려 형태의 윤곽을 따라 흐른다. 스크롤을 멈춰도 가닥이 계속 흐른다.',
		role: 'figure',
		device: ['photo', 'video'],
		topic: 'general',
		at: 2.54,
		span: [2.34, 2.74]
	},
	{
		study: 'm1-material',
		n: 6,
		title: '빛을 품은 덩어리와 문 둘',
		what: '가닥이 모여 미색의 단단한 면으로 굳고 단 사이의 틈에만 빛이 남는다. 문장 아래 Research, Join 두 행이 올라오고 행 사이의 선이 스크롤에 맞춰 그어진다.',
		role: 'closing',
		device: ['photo', 'layout'],
		topic: 'general',
		at: 3.36,
		span: [3.16, 3.81]
	},

	// H1 — one world in the haze
	{
		study: 'h1-haze',
		n: 1,
		title: '안개 위의 옥상 설비',
		what: '옅은 안개 위로 옥상의 냉각탑과 배관, 불 켜진 창이 솟아 있다. 호박빛 선 하나가 왼쪽에서 그어져 난간과 냉각탑에 걸리고, 스크롤하면 카메라가 오른쪽으로 흐르며 설비가 다가온다.',
		role: 'hero',
		device: ['photo', 'lines'],
		topic: 'general',
		at: 0.45,
		span: [0, 0.76]
	},
	{
		study: 'h1-haze',
		n: 2,
		title: '안개가 덮었다 걷히는 전환',
		what: '빛줄이 수평으로 풀리고 안개가 화면을 덮는 사이에 장면이 바뀐다. 다음 장면이 안개 속에서 떠오르며 빛줄이 다시 걸린다. 장면마다 같은 방식.',
		role: 'transition',
		device: ['photo', 'lines'],
		topic: 'general',
		at: 1.05,
		span: [0.76, 1.1]
	},
	{
		study: 'h1-haze',
		n: 3,
		title: '불 켜진 입면을 타는 빛줄',
		what: '안개 속 유리 입면을 비스듬히 스쳐 지나가고, 빛줄이 창에서 창으로 오르내리며 걸린다. 가까운 창에서는 굵고 먼 창으로 갈수록 가늘다.',
		role: 'figure',
		device: ['photo', 'lines'],
		topic: 'general',
		at: 1.3,
		span: [1.1, 1.66]
	},
	{
		study: 'h1-haze',
		n: 4,
		title: '가로등을 잇는 빛줄',
		what: '안개 낀 거리 안쪽으로 나아가고, 빛줄이 먼 가로등에서 가까운 가로등까지 등에서 등으로 올라온다.',
		role: 'figure',
		device: ['photo', 'lines'],
		topic: 'general',
		at: 2.2,
		span: [2.0, 2.56]
	},
	{
		study: 'h1-haze',
		n: 5,
		title: '배관과 밸브를 따라가는 빛줄',
		what: '배관을 따라 옆으로 지나가고, 빛줄이 등에서 밸브 손잡이를 거쳐 큰 배관의 윗선을 따라 달린다.',
		role: 'figure',
		device: ['photo', 'lines'],
		topic: 'general',
		at: 3.1,
		span: [2.9, 3.46]
	},
	{
		study: 'h1-haze',
		n: 6,
		title: '빛줄이 밑줄이 되는 문 둘',
		what: '안개가 밝게 걷히고 빛줄이 수평 한 줄로 남아 Research, Join 두 문의 밑줄이 된다. 빛점 둘이 선 위를 계속 달린다.',
		role: 'closing',
		device: ['lines', 'layout'],
		topic: 'general',
		at: 3.9,
		span: [3.6, 4.82]
	},

	// O1 — the specimen room
	{
		study: 'o1-objects',
		n: 1,
		title: '떠 있는 흰 표본들',
		what: '회색 스튜디오 공간에 히트펌프·커튼월·밸브·센서·도시 블록 같은 흰 모형 열다섯 개가 깊이를 두고 떠 있다. 가까운 것만 또렷하고, 스크롤하면 카메라가 그 사이로 나아가 가까운 것들이 흐려지며 지나간다.',
		role: 'hero',
		device: ['photo'],
		topic: 'general',
		at: 0,
		span: [0, 0.5]
	},
	{
		study: 'o1-objects',
		n: 2,
		title: '조준 사각형이 붙는 표본',
		what: '표본 하나가 오른쪽 초점 자리에 서고 모서리 넷의 조준 사각형, 가는 지시선, 작은 이름표가 붙는다. 호박색 주사선이 지나가고, 스크롤하면 센서 → 지중 열교환기 → 커튼월 → 도시 블록으로 바뀐다.',
		role: 'figure',
		device: ['photo', 'lines'],
		topic: 'general',
		at: 0.7,
		span: [0.5, 2.1]
	},
	{
		study: 'o1-objects',
		n: 3,
		title: '격자로 서는 열다섯 표본',
		what: '카메라가 물러나며 표본 열다섯이 5×3 격자로 정렬된다(휴대폰은 3×5). 칸마다 번호와 이름이 붙고, 조준 사각형이 칸에서 칸으로 건너뛴다.',
		role: 'section',
		device: ['photo', 'layout'],
		topic: 'general',
		at: 2.4,
		span: [2.1, 2.74]
	},
	{
		study: 'o1-objects',
		n: 4,
		title: '분해되는 히트펌프',
		what: '격자에서 히트펌프 하나로 들어가고, 스크롤에 맞춰 덮개·앞판·팬·코일·바닥판이 벌어지며 호박색 압축기가 드러난다. 끝에 부품 이름표 넷의 지시선이 그려진다. 생성 영상을 프레임 열로 풀어 스크롤에 묶었다.',
		role: 'figure',
		device: ['video', 'lines'],
		topic: 'general',
		at: 3.7,
		span: [2.74, 4.05]
	},
	{
		study: 'o1-objects',
		n: 5,
		title: '어두운 문 둘과 빈 칸',
		what: '고정 무대가 풀리고 어두운 바탕의 두 칸이 올라온다. Research 칸에는 도시 블록 표본이 떠 있고, Join 칸에는 비어 있는 조준 사각형과 깜빡이는 호박색 점이 있다.',
		role: 'closing',
		device: ['photo', 'layout'],
		topic: 'general',
		at: 5.2,
		span: [4.05, 5.27]
	},

	// W1 — from facade to fabric
	{
		study: 'w1-weave',
		n: 1,
		title: '창 표지가 켜지는 입면',
		what: '따뜻한 빛을 받은 건물 입면 사진이 화면을 채우고, 창마다 작은 흰 사각 표지가 하나씩 켜진다. 스크롤하면 사진이 액자로 줄어 왼쪽 벽에 걸린다.',
		role: 'hero',
		device: ['photo'],
		topic: 'general',
		at: 0,
		span: [0, 0.46]
	},
	{
		study: 'w1-weave',
		n: 2,
		title: '틀로 건너가는 색실',
		what: '표지마다 붉은 갈색·남색·황토색 실이 한 올씩 풀려 나와 벽을 건너 오른쪽의 빈 틀로 들어간다. 실은 코드로 그린 선이고 그림자가 벽과 사진 위에 진다.',
		role: 'transition',
		device: ['lines', 'photo'],
		topic: 'general',
		at: 0.6,
		span: [0.24, 1.04]
	},
	{
		study: 'w1-weave',
		n: 3,
		title: '한 올씩 짜이는 직물',
		what: '틀의 날실 사이로 씨실이 한 올씩 위아래로 엇갈리며 지나가 색 띠와 능선 무늬가 쌓인다. 흰 북이 씨실의 머리를 타고 좌우로 오간다.',
		role: 'figure',
		device: ['lines'],
		topic: 'general',
		at: 1.8,
		span: [0.92, 2.05]
	},
	{
		study: 'w1-weave',
		n: 4,
		title: '사진 넷이 실을 보태는 벽',
		what: '입면 액자가 줄어들고 실내·설비·거리 사진이 같은 벽에 걸린다. 새 사진의 표지에서도 실이 나와 같은 직물에 합류하고 아래 띠가 마저 짜인다.',
		role: 'section',
		device: ['photo', 'lines', 'layout'],
		topic: 'general',
		at: 2.8,
		span: [2.05, 3.24]
	},
	{
		study: 'w1-weave',
		n: 5,
		title: '화면을 채우는 직물과 문 둘',
		what: '직물로 다가가 실 한 올 한 올이 보일 만큼 커지고 화면을 채운다. 그 위에 Research, Join 두 판이 차례로 올라온다.',
		role: 'closing',
		device: ['lines', 'layout'],
		topic: 'general',
		at: 4.1,
		span: [3.24, 4.53]
	},

	// P1 — overprint
	{
		study: 'p1-print',
		n: 1,
		title: '한 잉크로 찍힌 도시',
		what: '미색 종이 위에 코발트색 망점으로 찍힌 도시 항공사진 한 장이 놓여 있다. 재단 표시와 잉크 이름 라벨이 붙고, 왼쪽에 여는 문장. 로드되면 굵은 망점이 고와지며 그림이 드러난다.',
		role: 'hero',
		device: ['photo'],
		topic: 'general',
		at: 0,
		span: [0, 0.3]
	},
	{
		study: 'p1-print',
		n: 2,
		title: '밀려 들어와 겹치는 인쇄면',
		what: '주홍색 기계실, 먹색 유리 입면, 노란 색면이 한 장씩 오른쪽에서 밀려 들어와 겹친다. 겹친 자리는 잉크가 곱해져 섞인다.',
		role: 'transition',
		device: ['photo', 'layout'],
		topic: 'general',
		at: 0.9,
		span: [0.3, 1.1]
	},
	{
		study: 'p1-print',
		n: 3,
		title: '굵어졌다 고와지는 망점',
		what: '세 인쇄면이 맞춤선에 맞춰 자리 잡고, 스크롤에 따라 망점이 굵은 점에서 고운 점으로 바뀌며 사진의 세부가 드러난다. 망점은 셰이더가 실시간으로 그린다.',
		role: 'figure',
		device: ['photo'],
		topic: 'general',
		at: 1.5,
		span: [1.1, 1.7]
	},
	{
		study: 'p1-print',
		n: 4,
		title: '원형 창이 전면 영상으로',
		what: '주홍 인쇄면 위에 열린 원형 창이 커져 화면을 채우고, 단색 망점이 풀리며 옥상 설비의 원래 영상이 드러난다.',
		role: 'transition',
		device: ['video'],
		topic: 'general',
		at: 2.1,
		span: [1.5, 2.5]
	},
	{
		study: 'p1-print',
		n: 5,
		title: '인쇄면이 문이 되는 마무리',
		what: '종이가 올라와 영상을 덮고, 코발트와 주홍 인쇄면 둘이 Research, Join 문의 견본이 된다. 올라오는 동안 망점이 굵은 점에서 고운 점으로 바뀐다.',
		role: 'closing',
		device: ['photo', 'layout'],
		topic: 'general',
		at: 3.69,
		span: [2.5, 3.69]
	}
];
