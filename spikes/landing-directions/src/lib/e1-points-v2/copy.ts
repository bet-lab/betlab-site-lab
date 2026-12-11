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
		'probabilistic-a': {
			en: 'A facade at night; samples fall from its windows and pile up on the water below into two distributions, a wide low one and a narrow tall one, and a gold line is drawn under the narrow one.',
			ko: '밤의 입면. 창에서 떨어진 표본이 아래 물가에 넓고 낮은 분포와 좁고 높은 분포, 둘로 쌓이고 좁은 분포 아래에 금빛 선이 그어집니다.'
		},
		'probabilistic-high': {
			en: 'A facade at night whose lit windows switch on and off; samples rise from them and pile up in the dark sky over the roof into a wide distribution that crosses a limit line, then gather into a narrow one on the near side of the line, the wide one left as an outline.',
			ko: '밤의 입면에서 불 켜진 창이 켜지고 꺼지며, 창에서 오른 표본이 지붕 위 밤하늘에 한계선을 넘나드는 넓은 분포로 쌓였다가 선 안쪽의 좁은 분포로 모이고, 넓은 분포는 윤곽만 남습니다.'
		},
		'probabilistic-low': {
			en: 'A facade at night whose lit windows switch on and off; samples fall from them to the water in the foreground and pile up into a wide distribution that crosses a limit line, then gather into a narrow one on the near side of the line, the wide one left as an outline.',
			ko: '밤의 입면에서 불 켜진 창이 켜지고 꺼지며, 창에서 떨어진 표본이 건물 앞 가까운 물가에 한계선을 넘나드는 넓은 분포로 쌓였다가 선 안쪽의 좁은 분포로 모이고, 넓은 분포는 윤곽만 남습니다.'
		},
		'environment-a': {
			en: 'A low pavilion and a taller building at night. Gusts of wind pass over the roofs and curl into eddies behind them and in the gap between; in the lit room cool air spreads along the floor, and warm air rises from a person at a desk.',
			ko: '밤의 낮은 건물과 높은 건물. 돌풍이 지붕 위를 지나 그 뒤와 건물 사이에서 소용돌이치고, 불 켜진 방에서는 찬 공기가 바닥에 깔리며 책상 앞 사람에게서 따뜻한 공기가 오릅니다.'
		},
		'environment-c': {
			en: 'A low pavilion and a taller building at night. Smoke let go at the roof edges and between the buildings shows the wind curling over and between them; in the lit room a plume rises from a person at a desk.',
			ko: '밤의 낮은 건물과 높은 건물. 지붕 끝과 건물 사이에서 피어오른 연기가 바람이 건물 위와 사이에서 휘도는 모양을 보이고, 불 켜진 방에서는 책상 앞 사람에게서 연기 기둥이 오릅니다.'
		},
		'environment-d': {
			en: 'A low pavilion and a taller building at night. Moving dots draw the wind, their colour and the length of their trails showing its speed: bright and long where it races over the roofs and peels off their edges, dim and short where the air stands still between and behind the buildings and in the lit room. Each gust changes the pattern as it passes.',
			ko: '밤의 낮은 건물과 높은 건물. 움직이는 점이 바람을 그리고, 점의 색과 꼬리 길이가 바람의 빠르기를 보입니다. 지붕 위를 지나 모서리에서 떨어져 나가는 바람은 밝고 길게, 건물 사이와 뒤, 불 켜진 방처럼 공기가 고인 곳은 어둡고 짧게. 돌풍이 지날 때마다 그 모양이 바뀝니다.'
		},
		'environment-e': {
			en: 'A low pavilion and a taller building at night, the air around them coloured by its temperature, from cool blue to warm amber, and dots moving with the air in the same colours. With each gust the wind brings warm air from the streets upstream, and it is torn and stirred into the night air as it passes over the roofs. In the lit room a warm layer lies under the ceiling, cool air from the window spreads along the floor, and a plume rises from a person at a desk; outside, warmth rises from the pavement and the walls.',
			ko: '밤의 낮은 건물과 높은 건물. 둘레의 공기가 온도에 따라 찬 파랑에서 따뜻한 호박색으로 물들고, 공기를 따라 움직이는 점도 같은 색을 띱니다. 돌풍마다 바람이 위쪽 거리의 따뜻한 공기를 실어 오고, 그 공기는 지붕 위를 지나며 찢기고 휘저어져 밤공기와 섞입니다. 불 켜진 방에서는 천장 아래에 따뜻한 층이 깔리고, 창으로 들어온 찬 공기가 바닥을 따라 퍼지며, 책상 앞 사람에게서 열기둥이 오릅니다. 바깥에서는 포장면과 벽에서 온기가 오릅니다.'
		},
		'environment-f': {
			en: 'A low pavilion and a taller building at night. Dots leave the warm places, a person at a desk, the pavement, the walls, the exhausts on the roof, and ride in the warm air that the wind brings over the roofs with each gust; the wind carries them off and curls them into eddies, their colour cooling from amber to blue as they mix with the night air. Cool air comes into the room by the window.',
			ko: '밤의 낮은 건물과 높은 건물. 책상 앞 사람과 포장면, 벽, 옥상 배기구처럼 따뜻한 곳에서 나온 점과, 돌풍마다 바람이 지붕 위로 실어 오는 따뜻한 공기 속의 점을 바람이 실어 가 소용돌이로 맙니다. 점은 밤공기와 섞이며 호박색에서 파랑으로 식습니다. 방에는 창으로 찬 공기가 들어옵니다.'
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
