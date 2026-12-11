// Elements of the round-11 studies (E1, E2, E3). Each is a whole site — the landing and every page
// of the menu — and the board shows the landing: its opening, the five research topics, what
// follows the stage and the ending.
// Positions were read from the served build (1440×900 and 390×844): E1 and E2 on 2026-12-10, E3 on
// 2026-12-11. The pinned stages scroll the same number of screens on both sizes; below them the
// phone layout stacks and runs at another pace, so those elements carry their own phone range.
import type { BoardElement } from '../types.js';

export const elements: BoardElement[] = [
	// E1 — a night photograph turns into points, and at each place the points do that field's work
	{
		study: 'e1-points',
		n: 1,
		title: '점으로 줄어드는 밤의 입면',
		what: '물에 비친 밤 건물 사진 위, 왼쪽 아래에 여는 문장이 놓인다. 스크롤하면 사진의 칸이 고운 점으로 줄어들고 점은 제자리에 남는다.',
		role: 'hero',
		device: ['photo', 'dots'],
		topic: 'general',
		at: 0,
		span: [0, 0.5],
		phoneAt: 0
	},
	{
		study: 'e1-points',
		n: 2,
		title: '창에서 떨어져 쌓이는 표본',
		what: '켜지고 꺼지는 창에서 점이 떨어져 물가에 쌓이고, 종 모양의 분포가 선다. 주제 이름과 한 줄이 왼쪽에 선다. 스크롤.',
		role: 'figure',
		device: ['dots'],
		topic: 'uncertainty',
		at: 1.2,
		span: [0.5, 1.5],
		phoneAt: 1.2
	},
	{
		study: 'e1-points',
		n: 3,
		title: '창을 잇는 망과 건너는 신호',
		what: '세 건물의 마당에서 가운데 건물의 창이 마디가 되어 망으로 이어지고, 신호가 옆 건물에서 망을 지나 맞은편 건물로 건너간다. 스크롤.',
		role: 'figure',
		device: ['dots', 'lines'],
		topic: 'ml',
		at: 2.6,
		span: [1.82, 2.82],
		phoneAt: 2.3
	},
	{
		study: 'e1-points',
		n: 4,
		title: '붉게 올라 회색으로 식는 점',
		what: '옥상의 연도와 설비에서 점이 오른다. 점의 수는 그대로이고 붉은빛이 퍼지며 회색으로 식는다. 스크롤.',
		role: 'figure',
		device: ['dots'],
		topic: 'exergy',
		at: 3.64,
		span: [3.14, 4.14],
		phoneAt: 3.64
	},
	{
		study: 'e1-points',
		n: 5,
		title: '건물 아래 열린 땅속',
		what: '카메라가 땅 높이로 내려가 건물 아래의 단면이 열린다. 따뜻한 관과 찬 관이 건물을 잇고, 짧은 보어홀 다발로 점이 오르내린다. 스크롤.',
		role: 'figure',
		device: ['dots', 'lines'],
		topic: 'network',
		at: 4.96,
		span: [4.46, 5.46],
		phoneAt: 4.96
	},
	{
		study: 'e1-points',
		n: 6,
		title: '골목의 바람과 방 안의 두 층',
		what: '바람이 점의 줄로 골목을 지나며 가로수를 비켜 흐른다. 불 켜진 방에서는 따뜻한 점이 위에, 찬 점이 아래에 모인다. 스크롤.',
		role: 'figure',
		device: ['dots', 'lines'],
		topic: 'general',
		at: 6.28,
		span: [5.78, 6.9],
		phoneAt: 6.28
	},
	{
		study: 'e1-points',
		n: 7,
		title: '논문 한 편이 점 하나',
		what: '2010년부터의 논문이 해마다의 점 더미로 선다. 분야 단추를 누르면 그 분야의 점만 밝아진다.',
		role: 'section',
		device: ['dots', 'chart'],
		topic: 'general',
		at: 7.75,
		span: [6.9, 8.0],
		phoneAt: 7.85,
		phoneSpan: [7.2, 8.4]
	},
	{
		study: 'e1-points',
		n: 8,
		title: '밤 바탕의 논문과 소식',
		what: '왼쪽에 최근 논문, 오른쪽에 소식이 점선으로 나뉜 줄로 선다. 이 글의 면이 위로 빠지면 무대가 다시 드러난다. 스크롤.',
		role: 'list',
		device: ['type', 'layout'],
		topic: 'general',
		at: 8.55,
		span: [8.0, 8.9],
		phoneAt: 8.55,
		phoneSpan: [8.4, 10.0]
	},
	{
		study: 'e1-points',
		n: 9,
		title: '마지막 자리가 줄어든 다섯 문',
		what: '마지막 장면이 제 문의 칸으로 줄어들고 나머지 네 문이 차례로 선다. 문마다 그 자리의 점이 계속 움직이고, 아래에 이름과 한 줄, 한 줄 푸터. 끝.',
		role: 'closing',
		device: ['dots', 'layout'],
		topic: 'general',
		at: 10.51,
		span: [8.9, 10.51],
		phoneAt: 10.38,
		phoneSpan: [10.0, 10.58]
	},

	// E2 — overcast daylight photographs; each topic's quantity is painted onto the things in them
	{
		study: 'e2-film',
		n: 1,
		title: '붉게 물드는 실외기 줄',
		what: '흐린 하늘 아래 도시의 옥상, 왼쪽 위 하늘에 여는 문장이 놓인다. 들어오고 1초쯤 뒤 실외기가 줄을 따라 한 대씩 붉게 물든다.',
		role: 'hero',
		device: ['photo'],
		topic: 'general',
		at: 0,
		span: [0, 0.55],
		phoneAt: 0
	},
	{
		study: 'e2-film',
		n: 2,
		title: '창마다 켜질 확률',
		what: '아파트 창이 저마다의 박자로 켜지고 꺼지며, 어두운 창에는 곧 켜질 확률이 보라의 짙기로 칠해진다. 곁의 작은 패널에 켜질 창 수의 분포가 선다.',
		role: 'figure',
		device: ['photo', 'chart'],
		topic: 'uncertainty',
		at: 1.4,
		span: [0.55, 1.7],
		phoneAt: 1.4
	},
	{
		study: 'e2-film',
		n: 3,
		title: '지붕의 예측 부하',
		what: '교차로 둘레 지붕에 몇 걸음 앞의 예측 부하가 파랑의 짙기로 칠해지고 젖은 길을 따라 신호가 달린다. 패널에는 장면의 모형이 낸 지구 부하의 지금까지와 그 예측 곡선.',
		role: 'figure',
		device: ['photo', 'chart', 'lines'],
		topic: 'ml',
		at: 2.55,
		span: [1.7, 2.85],
		phoneAt: 2.55
	},
	{
		study: 'e2-film',
		n: 4,
		title: '붉은색이 빠지는 김',
		what: '굴뚝의 김이 오르고, 붉은색이 입에서부터 올라오다가 공기와 섞이는 만큼 김의 회색으로 빠진다. 패널에는 그대로인 에너지와 내려앉는 엑서지.',
		role: 'figure',
		device: ['photo', 'video', 'chart'],
		topic: 'exergy',
		at: 3.7,
		span: [2.85, 4.0],
		phoneAt: 3.7
	},
	{
		study: 'e2-film',
		n: 5,
		title: '태양광 지붕과 땅의 열',
		what: '구름 그늘이 지나며 태양광 지붕의 호박색 짙기가 바뀌고, 잔디 둘레의 따뜻한 관과 찬 관에 흐름이 돈다. 패널에는 지붕의 태양과 건물의 수요.',
		role: 'figure',
		device: ['photo', 'chart', 'lines'],
		topic: 'network',
		at: 4.85,
		span: [4.0, 5.15],
		phoneAt: 4.85
	},
	{
		study: 'e2-film',
		n: 6,
		title: '방 안으로 드는 찬 공기',
		what: '열린 창가에서 커튼이 움직이고, 바람과 바닥으로 퍼지는 찬 공기가 청록으로 보인다. 패널에는 책상 자리의 쾌적 범위.',
		role: 'figure',
		device: ['photo', 'video', 'chart'],
		topic: 'general',
		at: 6.0,
		span: [5.15, 6.3],
		phoneAt: 6.0
	},
	{
		study: 'e2-film',
		n: 7,
		title: '종이 위의 연구실 한 문장',
		what: '고정 무대가 풀려 올라가면 밝은 종이 바탕에 큰 문장 하나와 글 링크 둘이 선다. 스크롤.',
		role: 'section',
		device: ['type'],
		topic: 'general',
		at: 7.3,
		span: [6.9, 7.5],
		phoneAt: 7.3,
		phoneSpan: [7.0, 7.6]
	},
	{
		study: 'e2-film',
		n: 8,
		title: '최근 논문과 연도별 막대',
		what: '왼쪽에 최근 논문 줄, 오른쪽에 해마다의 학술지 논문 수를 작은 막대로 그린다.',
		role: 'list',
		device: ['type', 'chart'],
		topic: 'general',
		at: 7.72,
		span: [7.5, 8.2],
		phoneAt: 7.6,
		phoneSpan: [7.4, 8.8]
	},
	{
		study: 'e2-film',
		n: 9,
		title: '소식과 공개 소프트웨어 두 단',
		what: '왼쪽에 소식, 오른쪽에 공개 소프트웨어가 머리털 선으로 나뉜 줄로 선다. 그 아래에서 바탕이 짙은 색으로 바뀐다.',
		role: 'list',
		device: ['type', 'layout'],
		topic: 'general',
		at: 8.45,
		span: [8.2, 8.7],
		phoneAt: 8.9,
		phoneSpan: [8.8, 9.9]
	},
	{
		study: 'e2-film',
		n: 10,
		title: '읽힌 그림의 다섯 문',
		what: '색이 입혀진 장면 다섯이 문 한 줄로 서고 아래에 발치가 놓인다. 포인터가 올라간 문은 그림이 다가오며 넓어진다. 좁은 화면에서는 문 줄이 옆으로 밀린다. 끝.',
		role: 'closing',
		device: ['photo', 'layout'],
		topic: 'general',
		at: 9.13,
		span: [8.7, 9.13],
		phoneAt: 10.25,
		phoneSpan: [9.9, 10.25]
	},
	// E3 — the photograph in layers: sky and buildings apart, the field's work drawn between them
	{
		study: 'e3-strata',
		n: 1,
		title: '흐린 하늘 아래 공동주택과 지붕 위의 바람',
		what: '밝은 공동주택 사진이 화면을 채우고, 흐린 하늘에 제목과 두 줄이 놓인다. 하늘과 건물 사이에서 바람의 가는 줄이 지붕 모서리에서 갈라지고 뒤에서 말린다. 시간.',
		role: 'hero',
		device: ['photo', 'lines'],
		topic: 'general',
		at: 0,
		span: [0, 0.4],
		phoneAt: 0
	},
	{
		study: 'e3-strata',
		n: 2,
		title: '오른쪽 틀로 물러나는 사진과 다섯 주제의 목차',
		what: '제목이 걷히고 사진이 오른쪽 틀로 물러난다. 하늘이 건물보다 조금 더 움직여 깊이가 생기고, 왼쪽에 연구 분야의 한 줄과 다섯 주제의 목차가 든다. 스크롤.',
		role: 'transition',
		device: ['photo', 'layout'],
		topic: 'general',
		at: 1.25,
		span: [0.4, 1.5],
		phoneAt: 1.25
	},
	{
		study: 'e3-strata',
		n: 3,
		title: '두 집 위에 쌓이는 표본',
		what: '들판의 두 집 장면이 띠 여섯 장으로 땅에서부터 밀려 들어온다. 집마다 하늘에서 표본이 떨어져 분포로 쌓이고, 한 집은 좁고 다른 집은 넓다. 다 차면 같은 한계를 넘는 몫이 칠해진다. 스크롤 · 시간.',
		role: 'figure',
		device: ['photo', 'dots', 'chart'],
		topic: 'uncertainty',
		at: 2.35,
		span: [1.5, 2.6],
		phoneAt: 2.35
	},
	{
		study: 'e3-strata',
		n: 4,
		title: '지붕의 기기와 하늘의 그물, 예측의 띠',
		what: '위에서 본 단지의 지붕 기기들이 하늘의 두 층 그물로 신호를 올리고, 그물이 부하 예측의 한 점에 모인다. 지난 값은 실선, 앞은 넓어지는 띠. 결정이 다시 기기로 내려가 물결로 답한다. 스크롤 · 시간.',
		role: 'figure',
		device: ['photo', 'lines', 'chart'],
		topic: 'ml',
		at: 3.45,
		span: [2.6, 3.7],
		phoneAt: 3.45
	},
	{
		study: 'e3-strata',
		n: 5,
		title: '테라스를 따라 회색으로 바래는 붉은 흐름',
		what: '계단식 건물의 테라스 모서리를 따라 에너지가 같은 양으로 흘러내리고, 붉은색이 단마다 옅어져 땅에서 회색이 된다. 맨 위는 전기, 그 아래 90 · 45 · 22 °C. 작은 판독 패널이 단마다 엑서지의 몫을 적는다. 스크롤 · 시간.',
		role: 'figure',
		device: ['photo', 'lines', 'chart'],
		topic: 'exergy',
		at: 4.55,
		span: [3.7, 4.8],
		phoneAt: 4.55
	},
	{
		study: 'e3-strata',
		n: 6,
		title: '태양광 집 아래 보어홀과 데워지고 식는 땅',
		what: '태양광 지붕을 얹은 집 셋 아래 잘라 보인 땅에 가늘고 짧은 보어홀이 내려가고, 배관 하나가 집들을 잇는다. 어떤 집 아래 땅은 식고 이웃의 집 아래 땅은 데워져, 한 주기 동안 서로 상쇄된다. 스크롤 · 시간.',
		role: 'figure',
		device: ['photo', 'lines'],
		topic: 'network',
		at: 5.65,
		span: [4.8, 5.9],
		phoneAt: 5.65
	},
	{
		study: 'e3-strata',
		n: 7,
		title: '길의 틈을 빠져나가는 바람과 따뜻한 공기',
		what: '마주 선 공동주택 사이의 길에서 데워진 공기가 떠올라 바람에 실려 나간다. 온도가 찬 청록에서 따뜻한 주황의 옅은 면으로 깔리고, 흐름의 줄이 그 온도로 물든다. 스크롤 · 시간.',
		role: 'figure',
		device: ['photo', 'lines'],
		topic: 'general',
		at: 6.75,
		span: [5.9, 7.0],
		phoneAt: 6.75
	},
	{
		study: 'e3-strata',
		n: 8,
		title: '최근 논문과 소식 두 단',
		what: '고정이 풀리면 장면의 하늘에서 가져온 밝은 종이 위에 최근 논문과 소식이 두 단으로 선다. 줄은 머리줄에 닿기 전에 사라진다. 스크롤.',
		role: 'list',
		device: ['type', 'layout'],
		topic: 'general',
		at: 8.0,
		span: [7.0, 8.9],
		phoneAt: 8.1,
		phoneSpan: [7.0, 9.8]
	},
	{
		study: 'e3-strata',
		n: 9,
		title: '오픈소스 한 줄과 전체 폭 사이트맵 발치',
		what: '오픈소스 셋이 한 줄로 서고, 그 아래 전체 폭의 발치에 주소 · 주제 다섯 · 메뉴 · Contact 두 갈래 · 언어가 선다. 스크롤.',
		role: 'closing',
		device: ['type', 'layout'],
		topic: 'general',
		at: 8.94,
		span: [8.9, 8.94],
		phoneAt: 10.46,
		phoneSpan: [9.8, 10.46]
	}
];
