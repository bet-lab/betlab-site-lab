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
			en: 'Buildings round a plaza joined as one net: light runs along its lines from building to building and from floor to floor, and the rooms it passes change their state.',
			ko: '광장을 둘러싼 건물들이 하나의 망으로 이어집니다. 빛이 선을 따라 건물에서 건물로, 층에서 층으로 번지고, 지나간 방의 불이 바뀝니다.'
		},
		exergy: {
			en: 'Rooftop plant at night; heat leaves a flue, heat pumps and an air handler as red dots that keep rising and fade to grey.',
			ko: '밤의 옥상 설비. 굴뚝과 히트펌프, 공조기에서 붉은 점으로 나온 열이 오르며 회색으로 빠집니다.'
		},
		renewable: {
			en: 'Buildings and sky above the line of the ground; below it, in section, a warm main and a cold main link the buildings, with many short boreholes and a layered storage tank.',
			ko: '땅의 선 위로는 건물과 하늘, 아래로는 땅의 단면. 따뜻한 관과 찬 관이 건물을 잇고, 짧은 보어홀 여럿과 층을 이룬 저장조가 있습니다.'
		},
		environment: {
			en: 'A low pavilion and a taller building at night. Wind passes over the roofs and rises at the taller building; in the lit room cool air spreads along the floor, and warm air rises from a person at a desk and gathers under the ceiling.',
			ko: '밤의 낮은 건물과 높은 건물. 바람이 지붕 위를 지나 높은 건물 앞에서 솟고, 불 켜진 방에서는 찬 공기가 바닥에 깔리며 책상 앞 사람에게서 오른 따뜻한 공기가 천장 아래에 모입니다.'
		}
	} satisfies Record<string, Text>,
	opening: {
		en: 'Buildings by a river after sunset, their windows lit.',
		ko: '해 진 뒤 강가의 건물들, 불 켜진 창.'
	},

	menuTitle: { en: 'Site menu', ko: '사이트 메뉴' }
} as const;
