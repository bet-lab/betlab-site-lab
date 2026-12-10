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
	papersByYear: { en: 'Journal papers by year', ko: '연도별 학술지 논문' },
	startFrom: { en: 'Start from a research area', ko: '연구 분야에서 시작하기' },
	seePeople: { en: 'Meet the people', ko: '구성원 보기' },
	panelStudy: { en: 'Studying and working in the lab', ko: '연구실에서 공부하고 일하기' },
	panelWork: { en: 'Research and industry projects', ko: '연구 · 산업 과제' },
	approach: { en: 'How the work goes', ko: '연구의 흐름' },
	otherAreas: { en: 'Other research areas', ko: '다른 연구 분야' },
	backToNews: { en: 'All news and posts', ko: '소식 · 글 전체' }
} as const satisfies Record<string, Text>;

/** What a frame shows, for someone who cannot see it. */
export const pictures: Record<string, Text> = {
	open: {
		en: 'A rooftop of condensing units above a city under an overcast sky; the units are tinted red by the heat they reject.',
		ko: '흐린 하늘 아래 도시 위 옥상의 실외기들. 버리는 열만큼 붉게 물들어 있다.'
	},
	probabilistic: {
		en: 'The front of an apartment building at dusk. Some windows are lit; each dark pane is tinted violet by the chance that it is lit soon.',
		ko: '해 질 녘 아파트 입면. 일부 창에 불이 켜져 있고, 어두운 창은 곧 켜질 확률만큼 보랏빛을 띤다.'
	},
	ai: {
		en: 'A crossroads seen from above. The roofs around it are tinted blue by each building’s forecast load, and signals run along the streets.',
		ko: '위에서 본 교차로. 둘레 건물의 지붕이 예측 부하만큼 푸르게 물들고, 길을 따라 신호가 오간다.'
	},
	exergy: {
		en: 'Steam leaving a rooftop stack. It is deep red at the mouth and fades to its own grey as it mixes with the air.',
		ko: '옥상 굴뚝에서 나오는 김. 입에서는 짙은 붉은색이고 공기와 섞이며 제 회색으로 옅어진다.'
	},
	renewable: {
		en: 'A campus block with solar roofs around a lawn. The panels are tinted amber, warm and cool pipes ring the lawn, and short ground loops show under the grass.',
		ko: '잔디를 둘러싼 태양광 지붕의 캠퍼스 건물들. 패널은 호박빛을 띠고, 잔디 둘레로 따뜻한 관과 찬 관이 돌며, 잔디 아래 짧은 지중 루프가 비친다.'
	},
	environment: {
		en: 'A room with an open window over a street. Wind outside and the cool air spreading over the floor are tinted teal; a person sits at a desk.',
		ko: '거리를 내려다보는 창이 열린 방. 바깥의 바람과 바닥으로 퍼지는 찬 공기가 청록빛을 띠고, 한 사람이 책상에 앉아 있다.'
	}
};
