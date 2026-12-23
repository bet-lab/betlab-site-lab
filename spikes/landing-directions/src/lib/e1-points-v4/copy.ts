// Wording written for this site, in both languages. What the pages say about the lab itself comes
// from the shared record (#lib/site/facts.js) and the shared wording (#lib/site/copy.js).
import type { Text, TopicId } from '#lib/site/topics.js';

export const say = {
	/** what each place's dots are doing, for those who cannot see the picture */
	scenes: {
		probabilistic: {
			en: 'A building across the water at night grows until it has a hundred windows. From ten in the evening a hundred threads of light run toward it, each a way the night may go: the room cools, faster if it turns bitter cold, and warms again once the heating is on. At eight every thread lights a window, amber where the room has reached 20 °C, blue where it has not. With the heating on at 6:30 only 25 of the 100 are amber; with an earlier start, at 5:00, 95 are.',
			ko: '물 건너 밤의 건물이 창 백 개를 가질 때까지 자랍니다. 밤 10시에서 빛의 가닥 백 개가 건물 쪽으로 뻗습니다. 가닥 하나가 오늘 밤이 흘러갈 수 있는 한 가지 길입니다. 방은 식다가, 몹시 추운 밤이면 더 빨리 식고, 난방이 켜지면 다시 따뜻해집니다. 아침 8시에 가닥마다 창 하나를 켭니다. 20 °C에 닿은 방은 호박색, 닿지 못한 방은 푸른색입니다. 난방을 6시 30분에 켜면 백 개 가운데 25개만 호박색이고, 5시에 켜면 95개가 호박색입니다.'
		},
		ai: {
			en: 'A building at night on a wet plaza. Light leaves its lit windows and runs through a network of smaller panes, layer after layer, to the same building once more, drawn in a cold blue light: there the windows of the coming hours come on. Then the building itself follows, floor by floor.',
			ko: '비에 젖은 광장에 선 밤의 건물. 불 켜진 창에서 나온 빛이 작은 창들로 된 망을 층층이 지나, 차가운 푸른빛으로 그려진 같은 건물에 닿습니다. 그곳에 몇 시간 뒤의 창이 먼저 켜지고, 이어 건물이 한 층씩 그대로 따라 켜집니다.'
		},
		exergy: {
			en: 'A roof at night. Heat leaves its flue as a column of glowing red dots, which the wind bends and the night air thins until the glow has gone and only ash drifts on. As the view draws back, the machines beside it, and then the other roofs of the city, turn out to give off the same glow.',
			ko: '밤의 옥상. 굴뚝에서 나온 열이 붉게 빛나는 점의 기둥으로 솟습니다. 바람에 휘고 밤공기와 섞이면서 빛을 잃고, 끝내 재처럼 바래 흩어집니다. 시야가 물러나면 옆의 설비들과 도시의 다른 지붕들도 같은 빛을 내놓고 있습니다.'
		},
		renewable: {
			en: 'A neighbourhood at night, and the ground under it cut open. From the foot of every house fine pipes run deep into the ground like roots. Cold water goes down them blue and comes back up the colour of embers, and the windows above grow warmer; the houses also pass their heat on to one another just under the ground. Autumn turns to winter, snow settles on the roofs, and the roots still glow.',
			ko: '밤의 동네와, 그 아래로 잘라 보인 땅속. 집마다 발치에서 가는 관이 뿌리처럼 땅속 깊이 뻗습니다. 푸른 찬물이 내려갔다가 잉걸불 빛으로 데워져 올라오면 위의 창이 따뜻해지고, 집들은 땅 바로 밑으로 서로 열을 나눕니다. 가을이 겨울로 바뀌어 지붕에 눈이 쌓여도 뿌리는 계속 빛납니다.'
		},
		environment: {
			en: 'Someone sits in a lit room at night, behind its glass. The light on the walls comes loose and turns out to be the air of the room: amber where it is warm under the ceiling, blue where the night comes in low at the window. The view draws back to the low building the room is in and a taller one beside it, and moving dots draw the wind: bright and long where it races over the roofs, dim and short where the air stands still.',
			ko: '밤에 불 켜진 방, 유리 너머에 앉은 사람. 벽에 비친 빛이 풀려나 방 안의 공기가 됩니다. 천장 밑의 따뜻한 공기는 호박색, 창 아래로 들어오는 밤공기는 푸른색입니다. 시야가 물러나면 그 방이 있는 낮은 건물과 옆의 높은 건물이 보이고, 움직이는 점이 바람을 그립니다. 지붕 위를 빠르게 지나는 곳은 밝고 길게, 공기가 고인 곳은 어둡고 짧습니다.'
		}
	} satisfies Record<TopicId, Text>,
	/** what is written into the first place: tonight, the nights that may come, and the hour the heating comes on */
	mornings: {
		en: {
			now: 'Tonight, 22:00',
			indoors: '21 °C indoors',
			mild: 'if the night stays mild',
			bitter: 'if it turns bitter cold',
			heat: (at: string) => `Heating on at ${at}`,
			slider: 'When the heating comes on',
			usual: 'as every other night',
			chosen: (n: number) => `the latest start that keeps ${n} of 100 warm`,
			late: (n: number) => `too late for ${n} of 100`,
			early: (m: number) => `${m} min more heating than it takes`,
			count: ['', ' of 100'],
			mean: 'possible mornings reach 20 °C by 8:00',
			and: ',',
			spared: (share: number) => `with ${share}% less heat than heating all night`,
			eight: '8:00'
		},
		ko: {
			now: '오늘 밤 22:00',
			indoors: '실내 21 °C',
			mild: '포근한 밤이면',
			bitter: '몹시 추운 밤이면',
			heat: (at: string) => `난방 시작 ${at}`,
			slider: '난방을 켜는 시각',
			usual: '늘 켜던 시각',
			chosen: (n: number) => `100번 중 ${n}번을 따뜻하게 하는 가장 늦은 시각`,
			late: (n: number) => `100번 중 ${n}번은 늦습니다`,
			early: (m: number) => `필요보다 ${m}분 더 난방합니다`,
			count: ['100번 중 ', '번'],
			mean: '내일 8시에 20 °C가 됩니다',
			and: '',
			spared: (share: number) => `밤새 난방할 때보다 열을 ${share}% 덜 씁니다`,
			eight: '8:00'
		}
	},
	opening: {
		en: 'Buildings by a river after sunset, their windows lit.',
		ko: '해 진 뒤 강가의 건물들, 불 켜진 창.'
	},
	opened: {
		en: 'The same building with its front wall taken off: offices, a library, classrooms, a laboratory and a kitchen at night, a shaft of pipes through all its storeys, and the plant under the ground.',
		ko: '같은 건물의 앞벽을 걷어 낸 모습. 밤의 사무실과 서가, 강의실, 실험실, 부엌이 층마다 보이고, 배관이 지나는 샤프트가 모든 층을 꿰며 땅속 설비실로 이어집니다.'
	},
	/** the head line's button that turns the page to the light ground and back */
	light: { en: 'Light theme', ko: '밝은 화면' },

	menuTitle: { en: 'Site menu', ko: '사이트 메뉴' },
	/** the heads of the Publications and Software panels of the head line */
	pubsPanel: { en: 'Papers and writing from the lab', ko: '연구실의 논문과 글' },
	latest: { en: 'Latest', ko: '최근' },
	/** the kinds of publication in one word each, for the row over a long list on a phone */
	kinds: {
		journal: { en: 'Journal', ko: '학술지' },
		conference: { en: 'Conference', ko: '학술대회' },
		other: { en: 'Other', ko: '기타' }
	},
	/** the link at the end of a post: it opens the News list with the posts alone */
	allPosts: { en: 'All posts', ko: '글 전체' },
	/** the page where one of the two ways to write is chosen (it goes with the shared `otherWay`) */
	contactLead: { en: 'What are you writing about?', ko: '어떤 일로 연락하시나요?' },
	toolsPanel: { en: 'Tools the lab builds and shares as open source', ko: '연구실이 만들어 오픈소스로 공개한 도구' }
} as const;
