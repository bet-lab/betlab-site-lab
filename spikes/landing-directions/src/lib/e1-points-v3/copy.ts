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
			en: 'A low pavilion and a taller building at night. Moving dots draw the wind, their colour and the length of their trails showing its speed: bright and long where it races over the roofs and peels off their edges, dim and short where the air stands still between and behind the buildings and in the lit room. Each gust changes the pattern as it passes.',
			ko: '밤의 낮은 건물과 높은 건물. 움직이는 점이 바람을 그리고, 점의 색과 꼬리 길이가 바람의 빠르기를 보입니다. 지붕 위를 지나 모서리에서 떨어져 나가는 바람은 밝고 길게, 건물 사이와 뒤, 불 켜진 방처럼 공기가 고인 곳은 어둡고 짧게. 돌풍이 지날 때마다 그 모양이 바뀝니다.'
		}
	} satisfies Record<TopicId, Text>,
	opening: {
		en: 'Buildings by a river after sunset, their windows lit.',
		ko: '해 진 뒤 강가의 건물들, 불 켜진 창.'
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
