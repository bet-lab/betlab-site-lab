// Elements of the dartwork studies L2, S2 and E1 with their revisions: a lens, a zoom and a light carried through five fields.
// Positions were read from the served build (1440×900 and 390×844) on 2026-12-09.
// A transition that repeats at every field boundary carries the span of its first occurrence.
// Revisions list only the elements that differ from the original study.
import type { BoardElement } from '../../board/types.js';

export const elements: BoardElement[] = [
	// L2 — one desk photo, read five ways through a glass lens that wanders over it
	{
		study: 'lens',
		n: 1,
		title: '책상 위를 도는 유리 렌즈',
		what: '위에서 내려다본 어두운 책상 사진이 화면을 채우고, 둥근 유리 렌즈가 물건 위를 천천히 돌며 그 안만 열화상으로 보여 준다. 렌즈 가장자리는 책상을 굴절시키는 두꺼운 유리 테두리이고, 빈 책상 자리에 제목이 선다. 저절로, 포인터를 움직이면 렌즈가 탄성 있게 따라온다.',
		role: 'hero',
		device: ['photo', 'lens'],
		topic: 'general',
		at: 0,
		span: [0, 0.8]
	},
	{
		study: 'lens',
		n: 2,
		title: '지금 읽기를 짚는 머리줄',
		what: '머리줄 가운데에 분야 이름 다섯이 작게 놓이고, 지금 렌즈 안의 읽기에 해당하는 이름에 밑줄이 그어진다. 휴대폰 머리줄에는 분야 이름이 없다. 스크롤.',
		role: 'nav',
		device: ['type'],
		topic: 'general',
		at: 2.6
	},
	{
		study: 'lens',
		n: 3,
		title: '렌즈 안의 열화상',
		what: '렌즈 안에서 방열판과 컵이 남색–자홍–주황–백열의 열화상으로 바뀌고, 컵 위 공기가 일렁인다. 빈 책상 자리에 분야 이름과 두 문장이 서고, 렌즈는 방열판과 컵 사이를 오간다. 스크롤.',
		role: 'figure',
		device: ['photo', 'lens'],
		topic: 'heat',
		at: 1.0,
		span: [0.8, 1.56]
	},
	{
		study: 'lens',
		n: 4,
		title: '가운데서 번지는 다음 읽기',
		what: '분야가 바뀔 때마다 다음 읽기가 렌즈 가운데에서 바깥으로 들쭉날쭉한 선을 따라 번지고, 선이 지나는 자리는 잠깐 밝다. 글은 그사이 옅어졌다가 다음 분야로 바뀐다. 스크롤.',
		role: 'transition',
		device: ['lens'],
		topic: 'general',
		at: 1.76,
		span: [1.56, 2.04]
	},
	{
		study: 'lens',
		n: 5,
		title: '공 격자로 읽는 렌즈',
		what: '렌즈 안의 물건이 육각 격자의 작은 공과 결합선으로 바뀌고, 책상은 고운 가루가 된다. 공은 그 자리 사진의 색을 받아 조금씩 떨고, 렌즈는 건전지와 플라스크 사이를 오간다. 스크롤.',
		role: 'figure',
		device: ['lens', 'dots'],
		topic: 'molecular',
		at: 2.2,
		span: [2.04, 2.9]
	},
	{
		study: 'lens',
		n: 6,
		title: '잡음에서 모이는 상',
		what: '렌즈 안이 흩어진 푸른 잡음이었다가, 렌즈가 멈추면 1.7초에 걸쳐 또렷한 상으로 모이고 밝은 윤곽선이 켜진다. 렌즈는 플라스크와 화분 사이를 오간다. 스크롤, 렌즈가 멈추면.',
		role: 'figure',
		device: ['lens'],
		topic: 'uncertainty',
		at: 3.3,
		span: [2.9, 4.0]
	},
	{
		study: 'lens',
		n: 7,
		title: '색 조각으로 묶는 렌즈',
		what: '1.75배로 커진 렌즈 안이 작은 다각형 조각으로 나뉜다. 움직이는 동안 제각각이던 조각 색이, 렌즈가 멈추면 도자기·기기·유리와 금속·잎 묶음마다 한 색으로 모인다. 스크롤.',
		role: 'figure',
		device: ['lens'],
		topic: 'ml',
		at: 4.5,
		span: [4.0, 5.1]
	},
	{
		study: 'lens',
		n: 8,
		title: '물건을 감도는 흐름선',
		what: '1.4배 렌즈 안에서 물건이 어두운 실루엣이 되고, 그 둘레를 등고선 같은 흐름선이 감돌며 선 위로 밝은 머리가 흐른다. 렌즈는 휴대폰과 방열판 사이를 오간다. 스크롤.',
		role: 'figure',
		device: ['lens', 'lines'],
		topic: 'control',
		at: 5.5,
		span: [5.1, 6.2]
	},
	{
		study: 'lens',
		n: 9,
		title: '화면 전체로 열리는 렌즈',
		what: '렌즈가 화면 전체로 열리며 유리 테두리가 사라지고, 물건마다 제 읽기로 덮인다 — 컵과 방열판은 열화상, 건전지는 공, 플라스크는 윤곽, 화분은 색 조각, 휴대폰은 흐름선. 그 위에 닫는 문장, 메일, 오픈소스 둘. 스크롤.',
		role: 'closing',
		device: ['photo', 'lens'],
		topic: 'general',
		at: 7.0,
		span: [6.2, 7.2]
	},

	// L2 v2 — the same lens, but each field gets its own object on a dark stone floor
	{
		study: 'lens-v2',
		n: 1,
		title: '열교환기 위의 렌즈',
		what: '어두운 돌 바닥에 핀-튜브 열교환기가 오른쪽에 크게 놓이고, 그 위에 켜진 유리 렌즈 안만 열화상이다. 왼쪽 아래에 제목과 회사 한 문장. 원본 L2-1과 달리 책상 사진 대신 분야의 물건 하나가 화면의 주인공이다. 저절로, 포인터를 움직이면 렌즈가 따라온다.',
		role: 'hero',
		device: ['photo', 'lens'],
		topic: 'general',
		at: 0,
		span: [0, 0.8]
	},
	{
		study: 'lens-v2',
		n: 2,
		title: '열교환기의 열화상',
		what: '렌즈 안에서 구리관이 가장 뜨겁고 서리 낀 끝이 가장 차가우며, 핀이 입구에서 서리 쪽으로 식어 간다. 원본 L2-3과 달리 책상의 여러 물건이 아니라 열교환기 하나를 읽는다. 스크롤.',
		role: 'figure',
		device: ['photo', 'lens'],
		topic: 'heat',
		at: 1.5,
		span: [0.8, 1.65]
	},
	{
		study: 'lens-v2',
		n: 3,
		title: '화면을 덮었다 닫히는 렌즈',
		what: '분야 사이마다 렌즈가 화면 가운데로 가며 화면 전체로 열리고, 그 안에 다음 사진이 다음 읽기로 번진다. 렌즈가 다음 물건 위로 닫히면 바깥이 다음 사진이 되어 있다. 원본 L2-4와 달리 읽기만이 아니라 사진이 바뀐다. 스크롤.',
		role: 'transition',
		device: ['lens', 'photo'],
		topic: 'general',
		at: 1.75,
		span: [1.65, 2.05]
	},
	{
		study: 'lens-v2',
		n: 4,
		title: '결정과 가루의 원자 격자',
		what: '쏟아진 결정과 가루 위의 렌즈 안이 두 가지 공이 번갈아 놓인 정사각 격자로 바뀐다. 큰 결정은 한 방향, 가루는 낟알마다 방향이 다르다. 원본 L2-5와 달리 렌즈 밑의 물건이 결정과 가루다. 스크롤.',
		role: 'figure',
		device: ['photo', 'lens'],
		topic: 'molecular',
		at: 2.5,
		span: [2.05, 3.1]
	},
	{
		study: 'lens-v2',
		n: 5,
		title: '계측기 위에 모이는 윤곽',
		what: '프로브·압력계·센서 보드 위의 렌즈 안이 잡음과 물건 둘레의 넓은 띠였다가, 렌즈가 멈추면 또렷한 상과 윤곽으로 모인다. 원본 L2-6과 달리 렌즈 밑의 물건이 계측기다. 스크롤, 렌즈가 멈추면.',
		role: 'figure',
		device: ['photo', 'lens'],
		topic: 'uncertainty',
		at: 3.5,
		span: [3.1, 4.35]
	},
	{
		study: 'lens-v2',
		n: 6,
		title: '부품 더미의 종류별 색',
		what: '뒤섞인 부품 더미 위의 렌즈 안에서 부품이 밝기 결을 지닌 채 한 색이 되고, 렌즈가 멈추면 황동·강철·구리·기판·콘덴서·세라믹 종류마다 같은 색으로 모인다. 원본 L2-7의 다각형 조각과 달리 부품 하나하나가 칠해진다. 스크롤.',
		role: 'figure',
		device: ['photo', 'lens'],
		topic: 'ml',
		at: 5.0,
		span: [4.35, 5.6]
	},
	{
		study: 'lens-v2',
		n: 7,
		title: '밸브 관 속의 흐름',
		what: '밸브 매니폴드 위의 렌즈 안에서 관마다 흐름선 다섯 줄과 밝은 머리가 달린다. 밸브 셋의 열림이 서로 엇갈려 변하고, 열린 가지의 흐름이 빨라지고 밝아진다. 원본 L2-8과 달리 물건 둘레가 아니라 관 속을 흐른다. 스크롤.',
		role: 'figure',
		device: ['photo', 'lens'],
		topic: 'control',
		at: 6.2,
		span: [5.6, 6.85]
	},
	{
		study: 'lens-v2',
		n: 8,
		title: '빈 바닥 위의 빈 렌즈',
		what: '물건이 없는 빈 돌 바닥에 맑은 유리 렌즈만 오른쪽에 놓이고, 왼쪽 아래에 닫는 문장, 메일, 오픈소스 둘. 원본 L2-9와 달리 렌즈가 화면 전체로 열리지 않고 비어 있다. 스크롤.',
		role: 'closing',
		device: ['photo', 'lens'],
		topic: 'general',
		at: 7.75,
		span: [6.85, 7.75]
	},

	// S2 — one long zoom-out from inside a pore to a city at night, with a gauge reading the width of the view
	{
		study: 'scale',
		n: 1,
		title: '기공 속과 1.0 nm',
		what: '화면 가득한 분자 격자 터널과 호박색 분자 알갱이, 왼쪽 아래에 제목, 오른쪽 아래에 큰 고정폭 숫자로 화면 폭 1.0 nm. 분자가 숨 쉬고 터널 끝의 빛이 흔들린다. 저절로, 포인터에 시차.',
		role: 'hero',
		device: ['photo', 'type'],
		topic: 'general',
		at: 0,
		span: [0, 0.4]
	},
	{
		study: 'scale',
		n: 2,
		title: '화면 폭을 읽는 계기',
		what: '화면 아래에 지금 화면 폭의 값(고정폭 숫자, 단위 포함)과 로그 눈금 띠가 있다. 스크롤하는 동안 값이 오르고 눈금 띠가 흘러가며 호박색 바늘이 지금 자리를 가리킨다. 스크롤.',
		role: 'nav',
		device: ['type', 'chart'],
		topic: 'general',
		at: 4.0
	},
	{
		study: 'scale',
		n: 3,
		title: '격자 한 칸이 된 기공',
		what: '기공 사진이 줄어들어 벌집 격자의 한 칸이 되고, 둘레에 같은 칸이 반복되며 호박색 점이 박힌다. 값이 nm 단위로 오른다. 스크롤.',
		role: 'figure',
		device: ['photo', 'lines'],
		topic: 'molecular',
		at: 1.0,
		span: [0.4, 1.4]
	},
	{
		study: 'scale',
		n: 4,
		title: '안개로 풀리는 격자',
		what: '격자가 풀리지 않을 만큼 잘아져 반짝이는 안개가 되고, 가운데가 호박색으로 달아오른다. 어디서 멈춰도 안개가 가운데로 떨어진다. 스크롤.',
		role: 'figure',
		device: ['dots'],
		topic: 'ml',
		at: 1.75,
		span: [1.4, 2.2]
	},
	{
		study: 'scale',
		n: 5,
		title: '흐림에서 서는 결정',
		what: '결정 한 알이 제 빛 속에서 크게 흐려진 채 나와 제 크기로 돌아오고, 격자 속의 호박빛이 또렷해진다. 값이 µm에서 mm로 넘어간다. 스크롤.',
		role: 'figure',
		device: ['photo'],
		topic: 'uncertainty',
		at: 3.1,
		span: [2.2, 3.9]
	},
	{
		study: 'scale',
		n: 6,
		title: '불빛이 창이 되고 건물이 됨',
		what: '결정이 어둠 속 불빛 한 점으로 줄고, 그 둘레가 방의 등불빛으로 밝아지며 창틀이 들어오고, 창이 건물 입면의 한 칸이 된다. 스크롤.',
		role: 'figure',
		device: ['dots', 'layout'],
		topic: 'heat',
		at: 4.5,
		span: [3.9, 5.2]
	},
	{
		study: 'scale',
		n: 7,
		title: '교차로 빛으로 넘어가는 이음매',
		what: '건물의 불빛이 눕고 줄어들며 가장 밝은 교차로의 빛에서 도시 사진이 나온다. 이음매마다 그 빛을 향한 방사형 줄무늬와 흐림이 걸린다 — 기공의 소실점, 결정 속의 빛, 교차로. 스크롤.',
		role: 'transition',
		device: ['photo'],
		topic: 'general',
		at: 5.5,
		span: [5.2, 5.7]
	},
	{
		study: 'scale',
		n: 8,
		title: '길을 흐르는 도시의 빛',
		what: '위에서 본 밤의 도시에서 길의 불빛이 교차로에서 바깥으로 파동처럼 흐른다. 값은 km 단위로 10 km에 닿는다. 스크롤.',
		role: 'figure',
		device: ['photo'],
		topic: 'control',
		at: 6.5,
		span: [5.7, 7.0]
	},
	{
		study: 'scale',
		n: 9,
		title: '어두워진 도시 위의 연락',
		what: '도시가 켜진 채 어두워지고, 그 위 왼쪽에 닫는 문장과 메일과 일하는 법 한 줄, 오른쪽에 오픈소스 둘과 설명이 선다. 스크롤.',
		role: 'closing',
		device: ['photo', 'type'],
		topic: 'general',
		at: 7.78,
		span: [7.0, 7.78]
	},

	// S2 v2 — five photographed scenes at five scales, a smash zoom between each
	{
		study: 'scale-v2',
		n: 1,
		title: '장면의 척도를 읽는 계기',
		what: '화면 아래의 값과 로그 눈금 띠가 지금 장면의 척도(1.0 nm · 1.4 m · 120 m · 400 m · 1.2 km)를 읽고, 전환 동안에는 사이 자릿수를 훑는다. 원본 S2-2와 달리 화면 폭이 아니라 장면마다 정해진 척도를 가리킨다. 스크롤.',
		role: 'nav',
		device: ['type', 'chart'],
		topic: 'general',
		at: 3.0
	},
	{
		study: 'scale-v2',
		n: 2,
		title: '기공 사진에 머무는 분자',
		what: '분자 격자 터널과 호박색 분자의 사진이 그대로 머물며 천천히 물러나고, 왼쪽 아래 글이 제목에서 분야 이름과 두 문장으로 바뀐다. 원본 S2-3과 달리 사진이 격자 한 칸으로 줄어들지 않는다. 스크롤.',
		role: 'figure',
		device: ['photo'],
		topic: 'molecular',
		at: 1.0,
		span: [0.4, 1.45]
	},
	{
		study: 'scale-v2',
		n: 3,
		title: '한 점으로 물러나는 줌',
		what: '떠나는 사진이 제 중심을 향해 한 점으로 줄어들며 옅어지고, 다음 사진이 같은 점 둘레에서 크게 시작해 제 크기로 내려온다. 둘 다 그 점을 향한 방사형 흐림을 받고, 장면 사이마다 되풀이된다. 원본 S2-7과 달리 사진 사이를 그림으로 메우지 않는다. 스크롤.',
		role: 'transition',
		device: ['photo'],
		topic: 'general',
		at: 1.7,
		span: [1.45, 1.95]
	},
	{
		study: 'scale-v2',
		n: 4,
		title: '케이스를 벗긴 히트펌프',
		what: '케이스를 벗긴 히트펌프 사진에서 호박빛 냉매관을 따라 물결이 흐르고, 왼쪽 아래에 분야 이름과 설명, 오른쪽 아래에 1.4 m. 원본 S2-6의 방·창·건물과 달리 기기 한 대의 사진이다. 스크롤.',
		role: 'figure',
		device: ['photo'],
		topic: 'heat',
		at: 2.1,
		span: [1.95, 3.0]
	},
	{
		study: 'scale-v2',
		n: 5,
		title: '위에서 본 밤의 건물',
		what: '위에서 내려다본 밤의 사무용 건물에서 창이 깜박이고, 왼쪽 아래에 분야 이름과 한 줄, 오른쪽 아래에 120 m. 원본 S2-5의 결정과 달리 건물 한 동이 대상이다. 스크롤.',
		role: 'figure',
		device: ['photo'],
		topic: 'uncertainty',
		at: 3.5,
		span: [3.0, 4.25]
	},
	{
		study: 'scale-v2',
		n: 6,
		title: '태양광과 축열조의 단지',
		what: '태양광 패널·저장 탱크 넷·변전소가 있는 에너지 단지를 위에서 본 사진에서 단지의 등이 숨 쉬고, 오른쪽 아래에 400 m. 원본 S2-8의 도시와 달리 단지가 대상이다. 스크롤.',
		role: 'figure',
		device: ['photo'],
		topic: 'control',
		at: 5.0,
		span: [4.25, 5.6]
	},
	{
		study: 'scale-v2',
		n: 7,
		title: '불빛 선의 도시',
		what: '위에서 본 밤의 도시에서 길을 따라 빛의 물결이 번지고, 왼쪽 아래에 분야 이름과 한 줄, 오른쪽 아래에 1.2 km. 원본 S2-4의 안개와 달리 도시 사진이 대상이다. 스크롤.',
		role: 'figure',
		device: ['photo'],
		topic: 'ml',
		at: 6.1,
		span: [5.6, 6.9]
	},

	// E1 — one amber light in a dark studio becomes a different phenomenon for each field
	{
		study: 'ember',
		n: 1,
		title: '결정 속에 숨 쉬는 빛',
		what: '거의 어둠인 화면에 격자가 든 결정 하나가 있고, 유리는 어둡게 눌린 채 그 안의 호박빛만 느리게 밝아졌다 어두워지며 칸 사이를 옮겨 다닌다. 왼쪽에 제목 두 줄. 저절로, 포인터가 지나가면 그 자리의 아지랑이가 밀린다.',
		role: 'hero',
		device: ['photo'],
		topic: 'general',
		at: 0,
		span: [0, 0.7]
	},
	{
		study: 'ember',
		n: 2,
		title: '결정에서 새어 나오는 빛',
		what: '결정이 안에서부터 밝아지고, 따뜻한 부분에서 빛이 가닥으로 위로 새어 나온다. 왼쪽에 분야 이름과 두 줄. 스크롤.',
		role: 'figure',
		device: ['photo'],
		topic: 'molecular',
		at: 1.3,
		span: [0.7, 1.75],
		phoneAt: 1.0
	},
	{
		study: 'ember',
		n: 3,
		title: '작은 열원의 열 기둥',
		what: '바닥의 작은 열원에서 호박빛 열 기둥이 피어올라 위쪽에서 연기처럼 일렁인다. 왼쪽에 분야 이름과 두 줄. 저절로 일렁이고, 스크롤로 들어온다.',
		role: 'figure',
		device: ['photo'],
		topic: 'heat',
		at: 2.0,
		span: [1.75, 2.75]
	},
	{
		study: 'ember',
		n: 4,
		title: '흐름을 타고 옮겨 가는 빛',
		what: '두 사진을 겹쳐 넘기지 않고, 나가는 그림이 위로 솟는 흐름을 따라 가닥으로 늘어지며 밀려나고 다음 그림이 흐름의 반대쪽에서 밀려와 제자리에 앉는다. 장면 사이마다 되풀이된다. 스크롤.',
		role: 'transition',
		device: ['photo', 'lines'],
		topic: 'general',
		at: 2.8,
		span: [2.75, 3.05],
		phoneSpan: [2.75, 2.9]
	},
	{
		study: 'ember',
		n: 5,
		title: '한 줄로 모이는 빛줄 다발',
		what: '아래의 가는 빛줄 다발이 위로 올라가며 한 줄로 모이고, 시선도 다발에서 그 한 줄로 올라간다. 오른쪽 위에 분야 이름과 두 줄. 스크롤.',
		role: 'figure',
		device: ['photo', 'lines'],
		topic: 'uncertainty',
		at: 3.5,
		span: [3.05, 4.0],
		phoneAt: 3.0,
		phoneSpan: [2.9, 3.5]
	},
	{
		study: 'ember',
		n: 6,
		title: '격자로 앉는 불티',
		what: '빛 한 줄 양옆에 흩어진 불티가 줄 곁에서부터 가지런한 점 격자로 앉는다. 포인터가 지나가면 불티가 비켜난다. 스크롤.',
		role: 'figure',
		device: ['dots', 'lines'],
		topic: 'ml',
		at: 4.8,
		span: [4.0, 5.1],
		phoneAt: 4.3
	},
	{
		study: 'ember',
		n: 7,
		title: '흔들리다 곧아지는 한 줄',
		what: '불티가 빛 한 줄로 빨려 들어가 줄이 흔들리고, 곧 붙잡혀 곧고 고요해진다. 왼쪽에 분야 이름과 한 줄. 스크롤.',
		role: 'figure',
		device: ['lines'],
		topic: 'control',
		at: 5.5,
		span: [5.1, 6.3]
	},
	{
		study: 'ember',
		n: 8,
		title: '빛이 채우는 밝은 방',
		what: '곧은 한 줄에서부터 빛이 넓어져 화면이 따뜻한 밝은 바탕이 되고, 글자가 먹색으로 바뀌어 닫는 문장, 일하는 법 한 줄, 메일, 오픈소스 둘이 선다. 스크롤.',
		role: 'closing',
		device: ['type', 'layout'],
		topic: 'general',
		at: 7.5,
		span: [6.3, 7.75]
	},

	// E1 v2 — five scenes in the dark studio, one subject for each field
	{
		study: 'ember-v2',
		n: 1,
		title: '불이 들어오는 결정',
		what: '어두운 결정이 먼저 보이고, 2.5초 동안 심지에서부터 격자 칸으로 호박빛이 번져 켜진 뒤 유리 면 위로 밝은 띠가 느리게 지나간다. 왼쪽의 소개 문장 속 분야 이름 다섯이 각 장면으로 가는 링크다. 원본 E1-1과 달리 빛이 처음부터 켜져 있지 않고 들어온다. 로드되면 저절로.',
		role: 'hero',
		device: ['photo', 'type'],
		topic: 'general',
		at: 0,
		span: [0, 0.6]
	},
	{
		study: 'ember-v2',
		n: 2,
		title: '왼쪽으로 건너가는 결정',
		what: '시선이 결정에 다가가며 결정이 화면 왼쪽으로 건너가고, 오른쪽에 분야 이름과 설명이 선다. 원본 E1-2와 달리 빛이 새어 나오지 않고 결정과 글이 자리를 바꾼다. 스크롤.',
		role: 'figure',
		device: ['photo'],
		topic: 'molecular',
		at: 1.0,
		span: [0.6, 1.55]
	},
	{
		study: 'ember-v2',
		n: 3,
		title: '화면을 쓸고 가는 앞선',
		what: '앞선 하나가 화면을 쓸고 지나가며, 지나간 쪽은 이미 다음 대상이 또렷하고 닿지 않은 쪽은 앞 대상이 그대로다. 앞선 안에서만 그림이 밝은 가닥으로 밀린다. 앞의 둘은 아래에서 위로, 뒤의 둘은 옆으로 쓴다. 원본 E1-4와 달리 화면 전체가 한꺼번에 흐르지 않는다. 스크롤.',
		role: 'transition',
		device: ['photo', 'lines'],
		topic: 'general',
		at: 1.65,
		span: [1.55, 1.8]
	},
	{
		study: 'ember-v2',
		n: 4,
		title: '소용돌이와 격자의 불티 영상',
		what: '화면 전체에서 왼쪽의 불티가 소용돌이치고 오른쪽에서는 가지런한 빛의 격자로 늘어서는 영상이 돈다. 왼쪽에 분야 이름과 설명. 원본 E1-6의 점 격자와 달리 영상 한 편이다. 저절로, 스크롤로 들어온다.',
		role: 'figure',
		device: ['video', 'dots'],
		topic: 'ml',
		at: 4.5,
		span: [3.9, 5.05]
	},
	{
		study: 'ember-v2',
		n: 5,
		title: '곧게 서서 도는 자이로',
		what: '어두운 바닥에 곧게 선 황동 자이로스코프가 도는 영상이 오른쪽에 놓이고, 왼쪽에 분야 이름과 한 줄. 원본 E1-7의 빛 한 줄과 달리 물건 하나가 대상이다. 저절로, 스크롤로 들어온다.',
		role: 'figure',
		device: ['video'],
		topic: 'control',
		at: 5.75,
		span: [5.05, 6.3]
	},
	{
		study: 'ember-v2',
		n: 6,
		title: '무대 위로 오르는 종이',
		what: '따뜻한 밝은 종이 한 장이 어두운 무대 위로 올라와 화면을 덮고, 왼쪽에 닫는 문장·한 줄·메일, 오른쪽에 오픈소스 둘, 아래에 바닥글이 선다. 원본 E1-8과 달리 빛이 넓어지지 않고 종이가 올라온다. 스크롤.',
		role: 'closing',
		device: ['layout', 'type'],
		topic: 'general',
		at: 6.75,
		span: [6.3, 6.75]
	}
];
