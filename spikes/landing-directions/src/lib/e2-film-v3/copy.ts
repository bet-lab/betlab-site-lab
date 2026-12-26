// Wording written for this site, in both languages. None of it is the lab's own text: the lab's
// record is read from src/lib/site/ (facts.ts, topics.ts, copy.ts).
import type { Text } from '#lib/site/topics.js';

export const say = {
	about: {
		en: 'betlab, the Building Energy Technology lab at Chonnam National University, studies energy and the environment in buildings and cities.',
		ko: '전남대학교 건물에너지기술 연구실 betlab은 건물과 도시의 에너지와 환경을 연구합니다.'
	},
	openTitle: { en: 'What buildings do with energy, made visible', ko: '건물이 에너지를 다루는 모습을 눈에 보이게' },
	openArea: { en: 'Open this research area', ko: '이 연구 분야 보기' },
	areasLead: {
		en: 'Each area reads one quantity that a building or a city carries.',
		ko: '분야마다 건물이나 도시에서 값 하나를 읽어 냅니다.'
	},
	/** the page where one of the two ways to write is chosen */
	contactLead: { en: 'What is your message about?', ko: '어떤 일로 연락하시나요?' },
	startFrom: { en: 'Start from a research area', ko: '연구 분야에서 시작하기' },
	seePeople: { en: 'Meet the people', ko: '구성원 보기' },
	panelStudy: { en: 'Studying and working in the lab', ko: '연구실에서 공부하고 일하기' },
	panelWork: { en: 'Research and industry projects', ko: '연구 · 산학 과제' },
	approach: { en: 'How the work goes', ko: '연구의 흐름' },
	otherAreas: { en: 'Other research areas', ko: '다른 연구 분야' },
	backToNews: { en: 'All news and posts', ko: '소식 · 글 전체' },
	pubsPanel: { en: 'Papers and writing from the lab', ko: '연구실의 논문과 글' },
	latest: { en: 'Latest', ko: '최근' },
	onGithub: { en: 'The lab on GitHub', ko: '연구실 GitHub' },
	toolsPanel: { en: 'Tools the lab builds and shares as open source', ko: '연구실이 만들어 오픈소스로 공개한 도구' }
} as const satisfies Record<string, Text>;

/** What a frame shows, for someone who cannot see it (film/alts.ts, where the opening's and the office's own stand by their
 *  scenes). */
export const pictures = {
	probabilistic: {
		en: 'The front of an office building on an overcast day. Some windows are lit; every window is tinted violet by the chance that it is lit in the next interval.',
		ko: '흐린 낮의 사무 건물 입면. 일부 창에 불이 켜져 있고, 창마다 다음 시간대에 불이 켜져 있을 확률만큼 보랏빛을 띤다.'
	},
	ai: {
		en: 'Seven apartment blocks in a city seen from above, joined by thin lines of light into one network. Their facades are tinted blue by each block’s forecast load.',
		ko: '위에서 본 도시의 아파트 일곱 동이 가는 빛의 선으로 이어져 하나의 연결망을 이룬다. 입면은 동마다 예측 부하만큼 푸르게 물든다.'
	},
	exergy: {
		en: 'Steam rolling out of a rooftop stack under an overcast sky. Only the steam near the mouth is red; each billow loses its red quickly as it drifts off and mixes with the air, and goes on in its own grey.',
		ko: '흐린 하늘 아래 옥상 굴뚝에서 뿜어져 나오는 김. 굴뚝 입구 가까운 김만 붉고, 덩어리마다 멀어지며 공기와 섞이면서 붉은 기를 빠르게 잃고 본래의 회색으로 흘러간다.'
	},
	renewable: {
		en: 'A campus building with a solar roof under an overcast sky. The roof is tinted amber by the sun it takes, and under the lawn short boreholes joined into one network glow with the heat the ground keeps.',
		ko: '흐린 하늘 아래, 지붕에 태양광 패널을 얹은 캠퍼스 건물. 지붕은 받는 햇빛만큼 호박빛을 띠고, 잔디 아래에서는 하나의 배관망으로 이어진 짧은 지열공들이 땅에 저장된 열만큼 빛난다.'
	}
} as const satisfies Record<string, Text>;
