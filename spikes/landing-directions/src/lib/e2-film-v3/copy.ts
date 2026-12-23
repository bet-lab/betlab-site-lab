// Wording written for this site, in both languages. None of it is the lab's own text: the lab's
// record is read from src/lib/site/ (facts.ts, topics.ts, copy.ts).
import type { Text } from '#lib/site/topics.js';

export const say = {
	about: {
		en: 'betlab, the Building Energy Technology lab at Chonnam National University, studies energy and the environment in buildings and cities.',
		ko: '전남대학교 건물에너지기술 연구실 betlab은 건물과 도시의 에너지와 환경을 연구합니다.'
	},
	openTitle: { en: 'What buildings do with energy, made visible', ko: '건물이 에너지로 하는 일을 눈에 보이게' },
	openArea: { en: 'Open this research area', ko: '이 연구 분야 열기' },
	areasLead: {
		en: 'Each area reads one quantity that a building or a city carries.',
		ko: '분야마다 건물과 도시가 지닌 양 하나를 읽습니다.'
	},
	/** the page where one of the two ways to write is chosen */
	contactLead: { en: 'What is your message about?', ko: '어떤 일로 연락하시나요?' },
	startFrom: { en: 'Start from a research area', ko: '연구 분야에서 시작하기' },
	seePeople: { en: 'Meet the people', ko: '구성원 보기' },
	panelStudy: { en: 'Studying and working in the lab', ko: '연구실에서 공부하고 일하기' },
	panelWork: { en: 'Research and industry projects', ko: '연구 · 산업 과제' },
	approach: { en: 'How the work goes', ko: '연구의 흐름' },
	otherAreas: { en: 'Other research areas', ko: '다른 연구 분야' },
	backToNews: { en: 'All news and posts', ko: '소식 · 글 전체' },
	pubsPanel: { en: 'Papers and writing from the lab', ko: '연구실의 논문과 글' },
	latest: { en: 'Latest', ko: '최근' },
	onGithub: { en: 'The lab on GitHub', ko: '연구실 GitHub' },
	toolsPanel: { en: 'Tools the lab builds and shares as open source', ko: '연구실이 만들어 오픈소스로 공개한 도구' }
} as const satisfies Record<string, Text>;

/** What a frame shows, for someone who cannot see it. */
export const pictures: Record<string, Text> = {
	open: {
		en: 'A row of condensing units on a rooftop above a city under an overcast sky. Each unit is tinted red by the heat it rejects, some more deeply than others.',
		ko: '흐린 하늘 아래 도시 위 옥상에 늘어선 실외기들. 저마다 버리는 열만큼 붉게 물들고, 어떤 것은 더 짙다.'
	},
	probabilistic: {
		en: 'The front of an office building on an overcast day. Some windows are lit; every window is tinted violet by the chance that it is lit in the next interval.',
		ko: '흐린 낮의 사무 건물 입면. 일부 창에 불이 켜져 있고, 창마다 다음 구간에 켜질 확률만큼 보랏빛을 띤다.'
	},
	ai: {
		en: 'Seven apartment blocks in a city seen from above, joined by thin lines of light into one network. Their facades are tinted blue by each block’s forecast load.',
		ko: '위에서 본 도시의 아파트 일곱 동이 가는 빛의 선으로 이어져 하나의 망을 이룬다. 입면은 동마다 예측 부하만큼 푸르게 물든다.'
	},
	exergy: {
		en: 'Steam rolling out of a rooftop stack under an overcast sky. Only the steam near the mouth is red; each billow loses its red quickly as it drifts off and mixes with the air, and goes on in its own grey.',
		ko: '흐린 하늘 아래 옥상 굴뚝에서 말려 나오는 김. 입 가까운 김만 붉고, 덩어리마다 떠나 공기와 섞이면서 붉은 기를 빠르게 잃고 제 회색으로 흘러간다.'
	},
	renewable: {
		en: 'A campus building with a solar roof under an overcast sky. The roof is tinted amber by the sun it takes, and under the lawn short boreholes joined into one network glow with the heat the ground keeps.',
		ko: '흐린 하늘 아래 태양광 지붕을 인 캠퍼스 건물. 지붕은 받는 햇빛만큼 호박빛을 띠고, 잔디 아래 하나의 망으로 이어진 짧은 보어홀들이 땅에 갈무리된 열만큼 빛난다.'
	},
	environment: {
		en: 'A room with its window open over a street, the curtain lifting in the wind. The cool air that comes in is tinted teal as it falls to the floor and turns through the room; a person sits at a desk.',
		ko: '거리 쪽 창이 열린 방, 바람에 커튼이 들린다. 들어온 찬 공기가 바닥으로 내려앉아 방 안을 도는 대로 청록빛을 띠고, 한 사람이 책상에 앉아 있다.'
	}
};
