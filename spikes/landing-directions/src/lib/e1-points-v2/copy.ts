// Wording written for this site, in both languages. What the pages say about the lab itself comes
// from the shared record (#lib/site/facts.js) and the shared wording (#lib/site/copy.js).
import type { Lang, Text, TopicId } from '#lib/site/topics.js';
import { readingOf } from './readings.svelte.js';

export const say = {
	/** what each place's dots are doing, for those who cannot see the picture */
	scenes: {
		probabilistic: {
			en: 'A facade at night whose lit windows switch on and off; samples fall from them and pile up on the water below into a wide distribution that crosses a limit line, then gather into a narrow one on the near side of the line, the wide one left as an outline.',
			ko: '밤의 입면에서 불 켜진 창이 켜지고 꺼지며, 창에서 떨어진 표본이 아래 물가에 한계선을 넘나드는 넓은 분포로 쌓였다가 선 안쪽의 좁은 분포로 모이고, 넓은 분포는 윤곽만 남습니다.'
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
			en: 'Buildings and sky above the line of the ground; below it, in section, a warm main and a cold main link the buildings, with many short boreholes and a layered storage tank.',
			ko: '땅의 선 위로는 건물과 하늘, 아래로는 땅의 단면. 따뜻한 관과 찬 관이 건물을 잇고, 짧은 보어홀 여럿과 층을 이룬 저장조가 있습니다.'
		},
		environment: {
			en: 'A low pavilion and a taller building on a stormy night: gusts drive the rain across in sheets, steam from the pavilion roof is blown across the front of the taller building, and a person works at a desk in the lit room.',
			ko: '폭풍이 부는 밤의 낮은 건물과 높은 건물. 돌풍에 비가 몰려 지나가고, 낮은 건물 지붕의 김이 높은 건물 앞으로 날려 가며, 불 켜진 방에서는 사람이 책상에서 일합니다.'
		}
	} satisfies Record<TopicId, Text>,
	/** the same, for a place shown another way than its first (readings.svelte.ts) */
	ways: {
		'probabilistic-forecast': {
			en: 'Over the roof of a building at night, a line drawn from its lit windows runs up to now; from now on it opens into many possible futures that spread wider with time, and those that rise over a limit line glow red.',
			ko: '밤 건물의 지붕 위로, 불 켜진 창에서 이어진 선이 지금까지 옵니다. 지금부터는 여러 갈래의 미래로 퍼지며 갈수록 넓어지고, 한계선을 넘는 갈래는 붉게 빛납니다.'
		},
		'probabilistic-act': {
			en: 'Over the roof of a building at night, a line drawn from its lit windows runs up to now and opens into many possible futures, some of them over a limit line. A decision taken now goes down into the building, and every future moves under the limit and closer together; the earlier spread is left as a faint outline.',
			ko: '밤 건물의 지붕 위로, 불 켜진 창에서 이어진 선이 지금까지 오고 여러 갈래의 미래로 퍼지며, 몇 갈래는 한계선을 넘습니다. 지금 내린 결정이 건물로 내려가자 모든 갈래가 한계선 아래로 내려와 좁게 모이고, 앞서 퍼졌던 모양은 옅은 윤곽으로 남습니다.'
		},
		'probabilistic-branch': {
			en: 'Over the roof of a building at night, a line drawn from its lit windows runs up to now and branches there: two choices, each splitting twice by chance, and one choice leads over a limit line. The other choice is taken; its branches warm, and the risky ones fade.',
			ko: '밤 건물의 지붕 위로, 불 켜진 창에서 이어진 선이 지금에 이르러 갈라집니다. 두 선택이 저마다 두 번씩 우연으로 갈리고, 한 선택은 한계선을 넘는 데로 이어집니다. 다른 선택을 고르자 그 가지는 따뜻하게 빛나고 위험한 가지는 옅어집니다.'
		}
	} satisfies Record<string, Text> as Record<string, Text>,
	opening: {
		en: 'Buildings by a river after sunset, their windows lit.',
		ko: '해 진 뒤 강가의 건물들, 불 켜진 창.'
	},

	menuTitle: { en: 'Site menu', ko: '사이트 메뉴' },
	/** the heads of the Publications and Software panels of the head line */
	pubsPanel: { en: 'Papers and writing from the lab', ko: '연구실의 논문과 글' },
	latest: { en: 'Latest', ko: '최근' },
	toolsPanel: { en: 'Tools the lab builds and shares as open source', ko: '연구실이 만들어 오픈소스로 공개한 도구' }
} as const;

/** What an area's place shows, in the way the address asks for it. */
export const sceneOf = (id: TopicId, lang: Lang): string => {
	const v = readingOf(id);
	return (v && say.ways[`${id}-${v}`]?.[lang]) || say.scenes[id][lang];
};
