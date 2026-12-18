// The words this site adds to the shared ones (src/lib/site/copy.ts): what each scene shows, for
// readers who cannot see it, and the few lines of the landing. Written for this site; the notes
// (notes/e3-strata-v2.md) list them.
import type { Lang, Text } from '#lib/site/topics.js';
import type { SceneId } from './scenes.js';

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
		en: 'Three houses with solar roofs above a cut-away ground. Short boreholes under each share one pipe; the ground warms under some and cools under others.',
		ko: '태양광 지붕을 얹은 세 집과 그 아래 잘라 보인 땅. 집마다 짧은 보어홀이 하나의 배관을 나눠 쓰고, 땅은 어떤 집 아래에서 따뜻해지고 어떤 집 아래에서 식습니다.'
	},
	env: {
		en: 'A street between apartment buildings. Wind passes over the roofs and warm air rises out of the street, coloured from cool to warm.',
		ko: '공동주택 사이의 길. 바람이 지붕 위를 지나고, 길에서 따뜻한 공기가 올라옵니다. 찬 공기에서 따뜻한 공기까지 색으로 보입니다.'
	}
};

/**
 * What a scene shows when the landing draws its computed layer otherwise (`?layer=`): fields and bands
 * (`field`), or the same as grains (`grain`). A scene not named here reads as in the first version.
 */
export const layerLabel: Partial<Record<SceneId, Record<'field' | 'grain', Text>>> = {
	ai: {
		field: {
			en: 'An apartment block seen from above. Its rooftop machines feed a forecast across the sky: the measured load up to now, then a band of possible loads that widens further ahead. Each machine glows with the load expected for it.',
			ko: '위에서 본 공동주택 단지. 지붕의 기기들이 하늘을 가로지르는 예측으로 이어집니다. 지금까지 잰 부하가 선으로, 그 뒤로는 앞으로 갈수록 넓어지는 띠로 가능한 부하가 그려집니다. 기기마다 제게 예상된 부하만큼 빛납니다.'
		},
		grain: {
			en: 'An apartment block seen from above. Its rooftop machines feed a forecast across the sky: the measured load up to now as a dense line of grains, then a cloud of possible loads that spreads further ahead. Each machine glows with the load expected for it.',
			ko: '위에서 본 공동주택 단지. 지붕의 기기들이 하늘을 가로지르는 예측으로 이어집니다. 지금까지 잰 부하는 촘촘한 낟알의 선으로, 그 뒤의 가능한 부하는 앞으로 갈수록 퍼지는 낟알 구름으로 그려집니다. 기기마다 제게 예상된 부하만큼 빛납니다.'
		}
	},
	exergy: {
		field: {
			en: 'A terraced building. A grey band of one width runs down its terraces, the energy; the red core inside it, the exergy, narrows at every step, from electricity at the top to none at the ground.',
			ko: '계단처럼 물러나는 건물. 같은 폭의 회색 띠(에너지)가 테라스를 따라 내려오고, 그 안의 붉은 심(엑서지)이 단마다 가늘어져 맨 위의 전기에서 땅에 이르면 사라집니다.'
		},
		grain: {
			en: 'A terraced building. A band of grains runs down its terraces, the energy; the red grains at its middle, the exergy, grow fewer at every step, from electricity at the top to none at the ground.',
			ko: '계단처럼 물러나는 건물. 낟알의 띠(에너지)가 테라스를 따라 내려오고, 그 가운데의 붉은 낟알(엑서지)이 단마다 줄어 맨 위의 전기에서 땅에 이르면 사라집니다.'
		}
	}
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
