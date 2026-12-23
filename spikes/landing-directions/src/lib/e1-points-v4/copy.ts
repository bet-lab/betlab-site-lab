// Wording written for this site, in both languages. What the pages say about the lab itself comes
// from the shared record (#lib/site/facts.js) and the shared wording (#lib/site/copy.js).
import type { Text, TopicId } from '#lib/site/topics.js';

export const say = {
	/** what each place's dots are doing, for those who cannot see the picture */
	scenes: {
		probabilistic: {
			en: 'Over the roof of a building at night, a line drawn from its lit windows runs up to now and at once opens into many possible futures that spread wider with time; the likely ones in the middle glow brightest and closest together, and the unlikely ones further out grow faint.',
			ko: '밤 건물의 지붕 위로, 불 켜진 창에서 이어진 선이 지금까지 오고 곧바로 여러 갈래의 미래로 퍼지며 갈수록 넓어집니다. 가능성이 큰 가운데 갈래는 가장 밝고 촘촘하며, 바깥 갈래일수록 옅어집니다.'
		},
		ai: {
			en: 'A building at night on a wet plaza. Light leaves its lit windows and runs through a network of smaller panes, layer after layer, to the same building once more, drawn in a cold blue light: there the windows of the coming hours come on. Then the building itself follows, floor by floor.',
			ko: '비에 젖은 광장에 선 밤의 건물. 불 켜진 창에서 나온 빛이 작은 창들로 된 망을 층층이 지나, 차가운 푸른빛으로 그려진 같은 건물에 닿습니다. 그곳에 몇 시간 뒤의 창이 먼저 켜지고, 이어 건물이 한 층씩 그대로 따라 켜집니다.'
		},
		exergy: {
			en: 'Rooftop plant at night; heat leaves a flue, heat pumps and an air handler as red dots that keep rising and fade to grey.',
			ko: '밤의 옥상 설비. 굴뚝과 히트펌프, 공조기에서 붉은 점으로 나온 열이 오르며 회색으로 빠집니다.'
		},
		renewable: {
			en: 'A neighbourhood at night, and the ground under it cut open. From the foot of every house fine pipes run deep into the ground like roots. Cold water goes down them blue and comes back up the colour of embers, and the windows above grow warmer; the houses also pass their heat on to one another just under the ground. Autumn turns to winter, snow settles on the roofs, and the roots still glow.',
			ko: '밤의 동네와, 그 아래로 잘라 보인 땅속. 집마다 발치에서 가는 관이 뿌리처럼 땅속 깊이 뻗습니다. 푸른 찬물이 내려갔다가 잉걸불 빛으로 데워져 올라오면 위의 창이 따뜻해지고, 집들은 땅 바로 밑으로 서로 열을 나눕니다. 가을이 겨울로 바뀌어 지붕에 눈이 쌓여도 뿌리는 계속 빛납니다.'
		},
		environment: {
			en: 'A low pavilion and a taller building at night. Moving dots draw the wind, their colour and the length of their trails showing its speed: bright and long where it races over the roofs and peels off their edges, dim and short where the air stands still between and behind the buildings and in the lit room. Each gust changes the pattern as it passes.',
			ko: '밤의 낮은 건물과 높은 건물. 움직이는 점이 바람을 그리고, 점의 색과 꼬리 길이가 바람의 빠르기를 보입니다. 지붕 위를 지나 모서리에서 떨어져 나가는 바람은 밝고 길게, 건물 사이와 뒤, 불 켜진 방처럼 공기가 고인 곳은 어둡고 짧게. 돌풍이 지날 때마다 그 모양이 바뀝니다.'
		}
	} satisfies Record<TopicId, Text>,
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
