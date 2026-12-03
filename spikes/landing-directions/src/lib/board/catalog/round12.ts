// Elements of the round 1 and round 2 first-screen studies (A, B, C, D and A2, B2, C2, D2).
// Positions were read from captures of the served build at 1440×900 and 390×844.
import type { BoardElement } from '../types.js';

export const elements: BoardElement[] = [
	// A — dark instrument: borehole field drawn in glyphs
	{
		study: 'a-instrument',
		n: 1,
		title: '기호로 지은 보어홀 땅',
		what: '가운데 헤드라인 아래, 3×3 보어홀 둘레의 열 기둥을 · ° + × 숫자 기호의 점으로 지은 땅 덩어리가 깊은 곳부터 켜진다. 12초 계절 순환에 따라 기둥이 파랑과 호박색 사이를 오가고, 첫 화면을 스크롤하면 덩어리가 조금 돌아간다.',
		role: 'hero',
		device: ['dots', 'wire3d'],
		topic: 'network',
		at: 0,
		span: [0, 1]
	},
	{
		study: 'a-instrument',
		n: 2,
		title: '조형을 떠도는 레티클',
		what: '점선 원과 네 방향 눈금의 레티클이 보어홀 기둥의 깊이와 반지름을 따라 스스로 천천히 오가고, 꺾인 지시선 끝의 대문자 고정폭 상자가 그 자리의 깊이·온도를 초당 몇 번 다시 읽는다.',
		role: 'figure',
		device: ['type', 'lines'],
		topic: 'network',
		at: 0.3,
		span: [0, 0.8]
	},
	{
		study: 'a-instrument',
		n: 3,
		title: '월 표시줄과 온도 범례',
		what: '첫 화면 바닥 줄에 JAN–DEC 고정폭 월 표시줄, 지금 상태 단어(Heating·Cooling·Shoulder), 파랑→호박→주황 온도 색 막대가 놓이고, 계절 순환을 따라 지금 달과 상태가 바뀐다.',
		role: 'figure',
		device: ['chart', 'type'],
		topic: 'network',
		at: 0
	},
	{
		study: 'a-instrument',
		n: 4,
		title: '번호 붙은 연구 주제 4열',
		what: '어두운 띠 위에 01–04 번호와 1px 세로 선으로 나눈 네 열이 놓이고, 열마다 연구 주제 이름과 그 주제의 최근 논문(제목·학술지·연도)이 고정폭 라벨과 함께 적혀 있다. 움직임은 없다.',
		role: 'list',
		device: ['layout', 'type'],
		topic: 'general',
		at: 1,
		span: [0.5, 1.2]
	},

	// B — cinematic documentary: geothermal drilling footage
	{
		study: 'b-cinematic',
		n: 1,
		title: '시추 현장 다큐 영상',
		what: '보어홀 시추 현장 다큐 영상이 화면 전체에 흐리게 등급을 낮춰 반복되고, 왼쪽 아래에 가는 300 굵기 헤드라인 세 줄과 유리 버튼 하나가 놓인다. 흰 막이 걷히며 열리고 워드마크가 글자 단위로 올라와 조립된다.',
		role: 'hero',
		device: ['video', 'type'],
		topic: 'network',
		at: 0,
		span: [0, 0.6]
	},
	{
		study: 'b-cinematic',
		n: 2,
		title: '영상 사물에 붙는 HUD',
		what: '영상 속 드릴 마스트·지면·드릴 로드에 작은 원형 표지와 꺾인 1px 지시선이 붙고, 대문자 고정폭 라벨(TARGET 150 M, DEPTH 36.0 M 등)이 타이핑되듯 나타난다. 숏이 바뀌면 그 숏의 사물로 옮겨 간다.',
		role: 'figure',
		device: ['lines', 'type'],
		topic: 'network',
		at: 0
	},
	{
		study: 'b-cinematic',
		n: 3,
		title: '연기 유리 내비와 소식 카드',
		what: '오른쪽 위에 연기 유리 내비(16px 모서리), 오른쪽 아래에 같은 유리의 소식 카드(실제 논문 제목과 작은 그래프 썸네일)가 영상 위에 떠 있다. 색은 영상 속 실물에만 두고 조작부에는 밝은 채움이 없다.',
		role: 'nav',
		device: ['layout', 'type'],
		topic: 'general',
		at: 0
	},
	{
		study: 'b-cinematic',
		n: 4,
		title: '영상이 둥근 카드로 줄어듦',
		what: '스크롤하면 전면 영상이 8px 여백과 아래쪽 80px 둥근 모서리의 카드로 줄며 위로 올라가고, 헤드라인이 흐려지는 사이 흰 서술 구역(왼쪽 사각 라벨과 주소, 가운데 축의 32px 문단과 연구 주제 목록)이 올라온다.',
		role: 'transition',
		device: ['video', 'layout'],
		topic: 'general',
		at: 0.5,
		span: [0, 1]
	},

	// C — light editorial: one year of load as a perspective ridge
	{
		study: 'c-editorial',
		n: 1,
		title: '1년 부하 원근 능선',
		what: '하루 부하 곡선 365줄을 아래에서 올려다본 원근으로 쌓아 가까운 줄은 검은 덩어리, 먼 줄은 종이 위 가는 선이 된다. 가까운 줄부터 그려지며 조립되고, 가장 먼 오늘 줄과 미래 이틀에만 구리색 예측 띠가 붙어 몇 초마다 새 예측으로 바뀐다.',
		role: 'hero',
		device: ['lines', 'chart'],
		topic: 'uncertainty',
		at: 0,
		span: [0, 0.6]
	},
	{
		study: 'c-editorial',
		n: 2,
		title: '제도 채널과 범주 한 줄',
		what: '능선 아래 가운데에 52px 레귤러 범주 한 줄이 놓이고, 화면 양쪽의 0.5px 제도 채널 선과 아래 구역의 가운데 솔기가 종이를 나눈다. 스크롤하면 헤더가 위로 숨는다.',
		role: 'section',
		device: ['layout', 'type'],
		topic: 'general',
		at: 0.4
	},
	{
		study: 'c-editorial',
		n: 3,
		title: '고정된 예측 표본과 장 서술',
		what: '왼쪽에 하루 예측 띠를 정면으로 확대한 표본 그림(관측 검은 선 → 13:00 점선 → 구리 띠)이 화면에 고정되어 있고, 오른쪽에서 27px 장 제목과 본문, 연구 주제 4개와 최근 논문이 스크롤로 지나간다.',
		role: 'section',
		device: ['chart', 'layout'],
		topic: 'uncertainty',
		at: 1,
		span: [0.6, 2.1],
		phoneAt: 0.7
	},

	// D — nature photo in dots: winter clearing to the ground below
	{
		study: 'd-nature',
		n: 1,
		title: '점묘로 그린 겨울 숲 건물',
		what: '겨울 아침 숲속 빈터의 건물을 바로 위에서 찍은 사진을 WebGL 점 수만 개로 다시 그린다. 어둠 속 가운데의 유기적 덩어리에서 점묘 경계가 퍼지며 약 3초에 화면 전체로 열리고, 아래 가장자리에 68px 문장 한 줄이 놓인다.',
		role: 'hero',
		device: ['dots', 'photo'],
		topic: 'general',
		at: 0
	},
	{
		study: 'd-nature',
		n: 2,
		title: '캡슐로 줄어드는 유리 내비',
		what: '위쪽에 떠 있는 54px 유리 내비가 스크롤을 조금만 해도 워드마크·Menu·Join만 남은 430px 캡슐로 줄어든다. 유리는 뒤를 흐리고 어둡게 해 밝은 사진 위에서도 글자가 읽힌다.',
		role: 'nav',
		device: ['layout'],
		topic: 'general',
		at: 0.2,
		span: [0, 0.2]
	},
	{
		study: 'd-nature',
		n: 3,
		title: '골 유리 띠를 지나 땅속으로',
		what: '스크롤하면 카메라가 건물 쪽 점 속으로 들어가며 점이 커지고, 아래에서 올라오는 땅 경계 띠에서 세로 골 유리 굴절이 일어난다. 띠를 지난 점들은 흙 지층의 줄로 다시 모이고 문장이 다음 구절로 바뀐다.',
		role: 'transition',
		device: ['dots', 'photo'],
		topic: 'network',
		at: 0.5,
		span: [0.1, 0.9]
	},
	{
		study: 'd-nature',
		n: 4,
		title: '땅속 지층 점과 열 번짐',
		what: '지층 줄로 다시 모인 점들 사이에 보어홀 U관 몇 개가 서고, 그 둘레로 호박색 열이 번지며 천천히 숨 쉰다. 왼쪽에 가는 온도 눈금과 읽음값이 붙는다.',
		role: 'figure',
		device: ['dots', 'chart'],
		topic: 'network',
		at: 1,
		span: [0.8, 1.3]
	},

	// A2 — dark instrument, round 2: glyph city swept by a day dial
	{
		study: 'a2-instrument',
		n: 1,
		title: '빔이 훑는 기호 도시',
		what: '가운데 헤드라인 아래 수백 동의 건물을 창 격자 기호 점으로 지은 도시 지구가 놓이고, 바닥의 24시간 다이얼에서 빔이 12초에 한 바퀴 돈다. 빔이 지난 건물은 그 시각의 부하만큼 호박색으로 밝아졌다가 잔광처럼 식는다.',
		role: 'hero',
		device: ['dots', 'wire3d'],
		topic: 'general',
		at: 0,
		span: [0, 1]
	},
	{
		study: 'a2-instrument',
		n: 2,
		title: '건물에 내려앉는 레티클',
		what: '레티클 하나가 빔이 막 지난 높은 건물에 내려앉아 BLDG 번호·용도·kW를 고정폭 라벨로 읽고, 잔광이 식으면 다음 건물로 미끄러진다.',
		role: 'figure',
		device: ['type', 'lines'],
		topic: 'general',
		at: 0.15
	},
	{
		study: 'a2-instrument',
		n: 3,
		title: '00–24 눈금자 바닥 줄',
		what: '첫 화면 바닥에 00–24시 눈금자가 놓이고, 빔과 같은 호박색 띠가 지금 시각 커서 뒤로 식으며 따라간다. 옆에 시각과 시간대 단어(Night·Morning·Midday·Evening)가 바뀐다.',
		role: 'figure',
		device: ['chart', 'type'],
		topic: 'general',
		at: 0
	},

	// B2 — cinematic, round 2: city lights coming on at dusk
	{
		study: 'b2-cinematic',
		n: 1,
		title: '불이 켜지는 해 질 녘 도시',
		what: '고정 카메라로 찍은 해 질 녘 도시 타임랩스가 화면 전체에 반복되고, 푸른 시간에서 약 10초에 걸쳐 다리와 창에 불이 켜진다. 왼쪽 아래 300 굵기 헤드라인 두 줄과 유리 버튼 하나.',
		role: 'hero',
		device: ['video', 'type'],
		topic: 'general',
		at: 0,
		span: [0, 0.6]
	},
	{
		study: 'b2-cinematic',
		n: 2,
		title: '예측 곡선을 그리는 HUD',
		what: '건물 두 곳에 원형 표지와 꺾인 지시선이 붙고 이름이 타이핑된 뒤, 작은 예측 곡선(관측 실선 → 예측 점선 + 흰 반투명 구간 + 지금 세로선)이 왼쪽부터 그려지고 값(412 ± 38 KW 등)이 찍힌다.',
		role: 'figure',
		device: ['lines', 'chart'],
		topic: 'uncertainty',
		at: 0
	},

	// C2 — light editorial, round 2: district masterplan on paper
	{
		study: 'c2-editorial',
		n: 1,
		title: '원근으로 놓인 지구 배치도',
		what: '은회색 종이 위에 가는 선과 빗금으로 그린 합성 지구 배치도(가로망·강·공원·건물 약 1,900동)가 마름모 원근으로 놓여 있다. 지구 가운데 에너지 센터에서 바깥으로 그려지며 조립되고, 이후 시간과 커서에 따라 시점이 조금 표류한다.',
		role: 'hero',
		device: ['lines', 'layout'],
		topic: 'general',
		at: 0,
		span: [0, 0.6]
	},
	{
		study: 'c2-editorial',
		n: 2,
		title: '대로를 따라 흐르는 점',
		what: '에너지 센터에서 대로를 따라 뻗은 검은 네트워크 선(사각 노드) 위로 작은 점들이 바깥쪽으로 쉬지 않고 흐른다.',
		role: 'figure',
		device: ['lines', 'dots'],
		topic: 'network',
		at: 0.15
	},
	{
		study: 'c2-editorial',
		n: 3,
		title: '건물이 드는 예측 깃발',
		what: '배치도의 건물들이 차례로 작은 깃발을 올린다 — 종이색으로 도면을 도려낸 자리에 그 건물의 하루 부하와 구리색 예측 구간이 0.7초에 그려지고, 몇 초 머물며 한 번 갱신된 뒤 다른 건물로 옮겨 간다. 동시에 다섯 개.',
		role: 'figure',
		device: ['chart'],
		topic: 'uncertainty',
		at: 0
	},

	// D2 — nature photo in dots, round 2: lit windows rising into one stream
	{
		study: 'd2-nature',
		n: 1,
		title: '점묘로 그린 블루 아워 항구',
		what: '블루 아워의 항구 도시 항공 사진을 WebGL 점 수만 개로 다시 그려, 불 켜진 창은 크고 따뜻한 점, 나머지는 작은 푸른 먼지가 된다. 어둠 속 유기적 덩어리에서 약 3초에 화면 전체로 열리고, 아래 가장자리에 68px 문장 한 줄이 놓인다.',
		role: 'hero',
		device: ['dots', 'photo'],
		topic: 'general',
		at: 0
	},
	{
		study: 'd2-nature',
		n: 2,
		title: '골 유리 띠에서 떠오르는 빛',
		what: '스크롤하면 아래에서 경계 띠가 올라오며 그 띠에서 세로 골 유리 굴절이 일어나고, 띠를 지난 도시의 점들이 사진에서 떨어져 나와 어둠 속으로 떠오른다. 문장이 다음 구절로 바뀐다.',
		role: 'transition',
		device: ['dots', 'photo'],
		topic: 'general',
		at: 0.5,
		span: [0.15, 0.8]
	},
	{
		study: 'd2-nature',
		n: 3,
		title: '하나로 모이는 3D 빛의 흐름',
		what: '떠오른 점들이 어둠 속에서 깊이가 있는 하나의 흐름이 된다 — 왼쪽 앞에서 넓게 흩어진 빛이 오른쪽 뒤로 갈수록 다섯 갈래로 땋이며 한 줄기로 모이고(휴대폰은 아래에서 위로 오르는 기둥), 아래쪽 주황과 위쪽 파랑 점이 계속 흐른다.',
		role: 'figure',
		device: ['dots'],
		topic: 'general',
		at: 1,
		span: [0.5, 1.5]
	}
];
