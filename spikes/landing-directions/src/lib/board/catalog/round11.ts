// Elements of the round-11 studies. Each is a whole site — the landing and every page of the
// menu — and the board shows the landing: its opening, the five research topics, what follows
// the stage and the ending.
// Positions were read from the served build (1440×900 and 390×844) on 2026-12-11. The pinned
// stages scroll the same number of screens on both sizes; below them the phone layout stacks and
// runs at another pace, so those elements carry their own phone range.
import type { BoardElement } from '../types.js';

export const elements: BoardElement[] = [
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
		what: '고정이 풀리면 장면의 하늘에서 가져온 밝은 종이 위에 최근 논문 넷과 소식 다섯이 두 단으로 선다. 줄은 머리줄에 닿기 전에 사라진다. 스크롤.',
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
