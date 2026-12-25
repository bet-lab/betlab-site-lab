// The words this site adds to the shared ones (src/lib/site/copy.ts): what each scene shows, for
// readers who cannot see it, and the few lines of the landing. Written for this site; the notes
// (notes/e3-strata-v2.md) list them.
import type { Lang, Text } from '#lib/site/topics.js';
import type { SceneId, Trial } from './scenes.js';

export const sceneLabel: Record<SceneId, Text> = {
	open: {
		en: 'A row of pale apartment buildings on a paved square under an overcast sky, with wind streaming over the roofs.',
		ko: '흐린 하늘 아래 포장된 광장에 선 밝은 공동주택들, 그 지붕 위로 바람이 흐릅니다.'
	},
	prob: {
		en: 'Two houses in a field. Above each, samples fall and stack into a distribution: narrow over one house, wide over the other.',
		ko: '들판의 두 집. 집마다 위에서 표본이 떨어져 분포로 쌓입니다. 한 집은 좁고, 다른 집은 넓습니다.'
	},
	ai: {
		en: 'An apartment block seen from above. The machines on its roofs send signals up to a network in the sky, which feeds a forecast and sends decisions back.',
		ko: '위에서 본 공동주택 단지. 지붕의 기기들이 하늘의 네트워크로 신호를 보내고, 네트워크는 예측을 내어 결정을 다시 기기로 보냅니다.'
	},
	exergy: {
		en: 'A terraced building. Energy runs down its terraces; its red fades at every step, from electricity at the top to grey at the ground.',
		ko: '계단처럼 물러나는 건물. 에너지가 테라스를 따라 내려오며, 단마다 붉은색이 옅어져 맨 위의 전기에서 땅의 회색이 됩니다.'
	},
	renew: {
		en: 'Houses with solar roofs above a cut-away ground. Short boreholes under each share one pipe; the ground warms under some and cools under others.',
		ko: '태양광 지붕을 얹은 집들과 그 아래 잘라 보인 땅. 집마다 짧은 보어홀이 하나의 배관을 나눠 쓰고, 땅은 어떤 집 아래에서 따뜻해지고 어떤 집 아래에서 식습니다.'
	},
	env: {
		en: 'A street between apartment buildings. Wind passes over the roofs and warm air rises out of the street, coloured from cool to warm.',
		ko: '공동주택 사이의 길. 바람이 지붕 위를 지나고, 길에서 따뜻한 공기가 올라옵니다. 찬 공기에서 따뜻한 공기까지 색으로 보입니다.'
	}
};

/**
 * What a scene shows where the landing draws its computed layer as fields and bands (the landing's
 * areas); a scene not named here reads as everywhere else.
 */
export const fieldLabel: Partial<Record<SceneId, Text>> = {
	exergy: {
		en: 'A terraced building. A grey band of one width runs down its terraces, the energy; the red core inside it, the exergy, narrows at every step, from electricity at the top to none at the ground.',
		ko: '계단처럼 물러나는 건물. 같은 폭의 회색 띠(에너지)가 테라스를 따라 내려오고, 그 안의 붉은 심(엑서지)이 단마다 가늘어져 맨 위의 전기에서 땅에 이르면 사라집니다.'
	}
};

const AI = {
	a: {
		en: 'An apartment block seen from above, with a forecast of its load across the sky. In turn, the rooftop machines send their readings up to the present, the model there takes them in, a band of possible loads unfurls ahead, and its decisions come back down to each machine, which glows as it takes them.',
		ko: '위에서 본 공동주택 단지와 하늘을 가로지르는 부하 예측. 지붕의 기기들이 잰 값을 지금의 점으로 올려 보내면, 그 점의 모델이 받아들이고, 앞으로의 가능한 부하가 띠로 펼쳐집니다. 이어서 결정이 기기마다 내려가고, 결정을 받은 기기가 빛납니다.'
	},
	b: {
		en: 'An apartment block seen from above, with a forecast of its load across the sky. Time moves on in steps: at each, the strokes from every rooftop machine brighten together as a new reading comes in, the chart slides on, the band of possible loads is redrawn from the new present, and the machines glow in answer.',
		ko: '위에서 본 공동주택 단지와 하늘을 가로지르는 부하 예측. 시간이 한 칸씩 나아갑니다. 칸마다 새로 잰 값이 들어오며 지붕 기기들의 줄기가 함께 밝아지고, 그래프가 한 칸 밀리고, 새 지금에서 가능한 부하의 띠가 다시 그려지며, 기기들이 빛으로 답합니다.'
	},
	c: {
		en: "An apartment block seen from above, with its load across the sky as a stack of layers, one for each rooftop machine. The layers arrive from their roofs one by one, a band of possible loads grows from the top of the stack, and decisions go back down to the machines, which glow as they take them.",
		ko: '위에서 본 공동주택 단지와 하늘의 부하 그래프. 그래프는 지붕 기기마다 한 겹씩 쌓은 층입니다. 층이 제 지붕에서 하나씩 올라와 쌓이고, 쌓인 꼭대기에서 앞으로의 가능한 부하가 띠로 자라며, 결정이 기기들로 내려가 기기가 빛납니다.'
	}
};

const GEO = {
	a: {
		en: 'Houses with solar roofs above a cut-away ground, with boreholes under each joined by one pipe. Each season the pipes fill with its colour, orange in summer as the houses put their heat into the ground, blue in winter as they take it back, and the ground round each borehole warms or cools after them.',
		ko: '태양광 지붕을 얹은 집들과 그 아래 잘라 보인 땅. 집마다 보어홀이 있고 하나의 배관으로 이어집니다. 계절이 바뀔 때마다 관이 그 계절의 색으로 차오릅니다. 여름에는 집의 열을 땅에 넣어 주황, 겨울에는 그 열을 꺼내 써 파랑입니다. 보어홀 둘레의 땅이 뒤따라 데워지고 식습니다.'
	},
	b: {
		en: 'Houses with solar roofs above a cut-away ground, with boreholes under each joined by one pipe. Heat spreads out from the boreholes through the ground: the warmth put in over the summer and the cold left by the winter move outwards in turn, so the ground holds rings of the seasons before.',
		ko: '태양광 지붕을 얹은 집들과 그 아래 잘라 보인 땅. 집마다 보어홀이 있고 하나의 배관으로 이어집니다. 열이 보어홀에서 땅으로 번져 나갑니다. 여름에 넣은 열과 겨울에 남긴 냉기가 차례로 바깥으로 퍼져, 땅에 지난 계절들이 고리처럼 남습니다.'
	},
	c: {
		en: 'Houses with solar roofs above a cut-away ground, with boreholes under each joined by one pipe. The ground under the houses turns warm in summer, when they put their heat into it, and cool in winter, when they take it back; the season is named above the cut.',
		ko: '태양광 지붕을 얹은 집들과 그 아래 잘라 보인 땅. 집마다 보어홀이 있고 하나의 배관으로 이어집니다. 여름에는 집의 열을 땅에 넣어 땅이 따뜻해지고, 겨울에는 그 열을 꺼내 써 땅이 식습니다. 지금의 계절이 땅 위에 적혀 있습니다.'
	},
	d: {
		en: 'Houses with solar roofs above a cut-away ground, with boreholes under each joined by one pipe. In summer the soil round each house’s boreholes warms, a little after the season, as the houses put their heat into it; in winter it cools as they take the heat back. The houses and the lawn take the light of each season.',
		ko: '태양광 지붕을 얹은 집들과 그 아래 잘라 보인 땅. 집마다 보어홀이 있고 하나의 배관으로 이어집니다. 여름에는 집의 열을 땅에 넣어 집마다 보어홀 둘레의 흙이 계절보다 조금 늦게 따뜻해지고, 겨울에는 그 열을 꺼내 써 흙이 식습니다. 집과 잔디는 계절의 빛을 받습니다.'
	},
	e: {
		en: 'Houses with solar roofs above a cut-away ground, with boreholes under each joined by one pipe. In summer the soil’s grains round the boreholes turn warm one by one as the houses’ heat spreads into the ground; in winter they turn cool one by one as the heat is taken back, and frost settles on the lawn.',
		ko: '태양광 지붕을 얹은 집들과 그 아래 잘라 보인 땅. 집마다 보어홀이 있고 하나의 배관으로 이어집니다. 여름에는 집의 열이 땅으로 번지며 보어홀 둘레의 흙 알갱이가 하나씩 따뜻한 색으로 바뀌고, 겨울에는 그 열을 꺼내 쓰며 알갱이가 하나씩 찬 색으로 바뀌고 잔디에 서리가 내립니다.'
	},
	f: {
		en: 'Houses with solar roofs above a cut-away ground, with boreholes under each joined by one pipe. Thin lines of equal temperature spread out from the boreholes like slow ripples: warm ones in summer, when the houses put their heat into the ground, cool ones in winter, when they take it back, each season’s moving outwards as the next begins. In winter the lawn frosts.',
		ko: '태양광 지붕을 얹은 집들과 그 아래 잘라 보인 땅. 집마다 보어홀이 있고 하나의 배관으로 이어집니다. 같은 온도를 잇는 가는 선이 보어홀에서 느린 물결처럼 번집니다. 여름에는 집의 열을 땅에 넣어 따뜻한 선이, 겨울에는 그 열을 꺼내 써 찬 선이 생기고, 지난 계절의 선은 다음 계절이 시작되면 바깥으로 밀려납니다. 겨울에는 잔디에 서리가 내립니다.'
	},
	g: {
		en: 'Houses with solar roofs above a cut-away ground, with boreholes under each joined by one pipe. Each house and the ground under it share one slow breath: in summer warm light sinks from the house into the ground, which grows warm; in winter it rises back, the ground turns cool and the house’s windows glow warm in the cold daylight.',
		ko: '태양광 지붕을 얹은 집들과 그 아래 잘라 보인 땅. 집마다 보어홀이 있고 하나의 배관으로 이어집니다. 집과 그 아래 땅이 한 숨으로 이어집니다. 여름에는 따뜻한 빛이 집에서 땅으로 내려가 땅이 따뜻해지고, 겨울에는 그 빛이 집으로 올라가 땅은 식고, 찬 햇빛 속에서 집의 창이 따뜻하게 빛납니다.'
	},
	h: {
		en: 'Houses with solar roofs above a cut-away ground, with boreholes under each joined by one pipe. The heat is a cloud of fine grains of light: in summer they leave the boreholes and wander out into the soil, which warms where they gather, as the houses put their heat into the ground; in winter they are drawn back to the boreholes and taken in, as the houses take the heat back. The houses and the lawn take the light of each season.',
		ko: '태양광 지붕을 얹은 집들과 그 아래 잘라 보인 땅. 집마다 보어홀이 있고 하나의 배관으로 이어집니다. 열은 고운 빛 알갱이의 구름입니다. 여름에는 집의 열을 땅에 넣어 알갱이가 보어홀에서 나와 흙 속으로 흩어지고 알갱이가 모인 흙이 따뜻해지며, 겨울에는 그 열을 꺼내 써 알갱이가 보어홀로 모여들어 사라집니다. 집과 잔디는 계절의 빛을 받습니다.'
	}
};

/** What a trial version of a scene shows on the landing (scenes.ts `Trial`; '' is the default) */
export const trialLabel: Partial<Record<SceneId, Partial<Record<Trial, Text>>>> = {
	ai: { '': AI.a, ...AI },
	renew: { '': GEO.a, ...GEO }
};

export const e3 = {
	moreOn: { en: 'More on this area', ko: '이 분야 더 보기' },
	latest: { en: 'Latest from the lab', ko: '연구실의 최근' },
	toAreas: { en: 'Research areas', ko: '연구 분야' },
	approach: { en: 'How we work on it', ko: '이렇게 연구합니다' },
	byYear: { en: 'By year', ko: '연도별' },
	/** the heads of the Publications and Software panels of the head line */
	pubsPanel: { en: 'Papers and writing from the lab', ko: '연구실의 논문과 글' },
	newest: { en: 'Latest', ko: '최근' },
	toolsPanel: { en: 'Tools the lab builds and shares as open source', ko: '연구실이 만들어 오픈소스로 공개한 도구' }
} satisfies Record<string, Record<Lang, string>>;
