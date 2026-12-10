// Wording written for this site, in both languages. What the pages say about the lab itself comes
// from the shared record (#lib/site/facts.js) and the shared wording (#lib/site/copy.js).
import type { Text } from '#lib/site/topics.js';

export const say = {
	/** what each place's dots are doing, for those who cannot see the picture */
	scenes: {
		probabilistic: {
			en: 'A facade at night whose lit windows switch on and off; samples fall from them and pile into a distribution on the water below.',
			ko: '밤의 입면에서 불 켜진 창이 켜지고 꺼지며, 창에서 떨어진 표본이 아래 물가에 분포로 쌓입니다.'
		},
		ai: {
			en: 'A facade across a plaza wired as a network; signals leave one building, run through it, and the next building answers.',
			ko: '광장 건너편 입면이 하나의 망으로 이어지고, 한 건물에서 나온 신호가 망을 지나 옆 건물에 닿습니다.'
		},
		exergy: {
			en: 'Rooftop plant at night; heat leaves a flue, heat pumps and an air handler as red dots that keep rising and fade to grey.',
			ko: '밤의 옥상 설비. 굴뚝과 히트펌프, 공조기에서 붉은 점으로 나온 열이 오르며 회색으로 빠집니다.'
		},
		renewable: {
			en: 'Buildings seen in section: a warm main and a cold main link them under the ground, with short boreholes and a layered storage tank.',
			ko: '단면으로 본 건물 무리. 땅 아래에서 따뜻한 관과 찬 관이 건물을 잇고, 짧은 보어홀과 층을 이룬 저장조가 있습니다.'
		},
		environment: {
			en: 'A street at night; wind parts around the crowns of the trees, and in a lit room warm air gathers above cool air.',
			ko: '밤의 거리. 바람이 나무를 비켜 흐르고, 불 켜진 방 안에서는 따뜻한 공기가 찬 공기 위에 모입니다.'
		}
	} satisfies Record<string, Text>,
	opening: {
		en: 'Buildings by a river after sunset, their windows lit.',
		ko: '해 진 뒤 강가의 건물들, 불 켜진 창.'
	},

	dotsHead: {
		en: (n: number, from: number) => `${n} publications since ${from}, one dot each`,
		ko: (n: number, from: number) => `${from}년부터의 논문 ${n}편, 한 편이 점 하나`
	},
	dotsHint: { en: 'Choose an area to light its publications.', ko: '분야를 고르면 그 분야의 논문만 밝아집니다.' },
	dotsLabel: {
		en: (n: number, from: number, to: number) => `${n} publications by year, ${from} to ${to}`,
		ko: (n: number, from: number, to: number) => `${from}년부터 ${to}년까지 연도별 논문 ${n}편`
	},
	inArea: {
		en: (n: number) => `${n} publication${n === 1 ? '' : 's'}`,
		ko: (n: number) => `논문 ${n}편`
	},
	tools: {
		en: (n: number) => `${n} open-source tool${n === 1 ? '' : 's'}`,
		ko: (n: number) => `오픈소스 도구 ${n}개`
	},
	menuTitle: { en: 'Site menu', ko: '사이트 메뉴' }
} as const;
