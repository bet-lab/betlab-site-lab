// The words this site adds to the shared ones (src/lib/site/copy.ts): what each scene shows, for
// readers who cannot see it, and the few lines of the landing. Written for this site; the notes
// (notes/e3-strata-v2.md) list them.
import type { Lang, Text } from '#lib/site/topics.js';
import type { By } from './context.js';
import type { SceneId, Trial } from './scenes.js';

const sceneLabel: Record<SceneId, Text> = {
	open: {
		en: 'A row of pale mid-rise buildings on a paved square under an overcast sky, with wind streaming over the roofs.',
		ko: '흐린 하늘 아래 포장된 광장에 선 밝은색 중층 건물들, 그 지붕 위로 바람이 흐릅니다.'
	},
	prob: {
		en: 'Two houses in a field. Above each, samples fall and stack into a distribution: narrow over one house, wide over the other.',
		ko: '들판의 두 집. 각 집 위에서 표본이 떨어져 쌓이며 분포를 이룹니다. 한 집 위의 분포는 좁고, 다른 집 위의 분포는 넓습니다.'
	},
	ai: {
		en: 'A long, low limestone building at the far edge of a still reflecting pool, seen square on from just above the water. The building’s windows are dark, but its reflection, its digital twin, shows how warm the rooms behind them are, in a warm colour that is deepest where people are and gone where a room is cold. It tries out where the same number of people might be, half of the rooms in use each time, and under it stands the heating forecast for that: spread out over the building, 263 kWh, the whole front lukewarm with heat lost to the empty rooms between; on its two lower floors, 205; at one end of it, 188, that end deep and the rest cold. That one takes the least and is kept. Then the real building follows: in the same rooms, floor after floor from the ground up, the lights come on as people move in, and the heating measured counts up to 193 kWh, close to the forecast. Then the lights go out and the warmth fades, and the reflection tries again for a milder day with half as many people: spread out, 186; on one floor, 155; and at the building’s other end, 128, against 125 measured.',
		ko: '잔잔한 연못 끝에 선 길고 낮은 석회석 건물을 물 바로 위에서 정면으로 본 모습. 건물의 창은 어두운데, 물에 비친 건물, 곧 디지털 트윈에서는 창 뒤 방의 온도가 붉은색으로 보입니다. 사람이 있는 방에서 가장 짙고, 찬 방에는 색이 없습니다. 디지털 트윈은 같은 수의 사람이 어디에 있으면 좋을지를 하나씩 시험합니다. 쓰는 방은 매번 절반이고, 그 아래에 난방 예측값이 적힙니다. 건물 곳곳에 흩어지면 263 kWh로, 사이사이 빈방으로 열이 새어 정면 전체가 옅게 물듭니다. 아래 두 층에 모이면 205 kWh, 한쪽 끝에 모이면 188 kWh이고, 그때는 그 끝만 짙고 나머지는 차갑습니다. 난방이 가장 적게 드는 이 배치가 남습니다. 이어서 실제 건물이 그 배치를 따릅니다. 1층부터 층층이 같은 방에 사람이 들어오며 불이 켜지고, 난방 실측값은 193 kWh까지 올라가 예측값에 가깝습니다. 그러고는 불이 꺼지고 온기도 가시고, 물에 비친 건물은 덜 춥고 사람도 절반인 날을 두고 다시 시험합니다. 이번에는 흩어지면 186 kWh, 한 층에 모이면 155 kWh, 반대쪽 끝에 모이면 128 kWh이고, 실측값은 125 kWh입니다.'
	},
	exergy: {
		en: 'A kitchen on an overcast winter day, with everything on: a lamp, a toaster, a gas flame under a kettle and a gas boiler that warms the floor. The room keeps its own colours. Only what carries energy turns red, as deep as that energy is useful. Electricity comes in along its wire at 100%, the deepest, and becomes the light of the lamp, 88%, and the hot wire of the toaster, 72%. Gas comes in along its yellow pipe at 93% and burns; its blue flames have 66%. What they heat is paler again: the steam of the kettle 27% and its boiling water 15%, the heating water that the boiler sends down to the floor 13%, the warm floor 10%. Then all is used. Everything goes off, and the red leaves the wires, the pipes and the lamp. What was in them is spread through the room now, as heat at 20 °C: only 7% of it is useful, too little to be seen as a colour. The air outside, at 0 °C, has 0%. At the end the fan of a heat pump starts to turn outside the window, and the floor warms again. Heated by a boiler, the room keeps 7% of the usefulness of the gas; heated by a heat pump, 24% of the usefulness of the electricity.',
		ko: '흐린 겨울날의 부엌. 전등, 토스터, 주전자 밑의 가스불, 바닥을 데우는 가스보일러가 모두 켜져 있습니다. 부엌은 제 색 그대로이고, 에너지를 지닌 것만 그 쓸모만큼 붉어집니다. 전기는 전선을 따라 100%로 들어와 가장 붉습니다. 그 전기가 전등에서 낸 빛은 88%, 토스터에서 달군 열선은 72%입니다. 가스는 노란 배관을 따라 93%로 들어와 타고, 파란 불꽃은 66%입니다. 불꽃이 데운 것은 더 옅습니다. 주전자의 수증기는 27%, 끓는 물은 15%, 보일러가 바닥으로 보내는 난방수는 13%, 따뜻한 바닥은 10%입니다. 이어서 에너지가 모두 쓰입니다. 모든 것이 꺼지고, 전선과 배관과 전등에서 붉은 기가 빠집니다. 그 에너지는 20 °C의 열이 되어 실내에 퍼졌지만, 쓸모 있는 몫은 7%뿐이어서 색으로는 보이지 않습니다. 0 °C인 바깥 공기는 0%입니다. 끝으로 창밖에서 히트펌프의 팬이 돌고 바닥이 다시 데워집니다. 실내에 남는 쓸모는 보일러로 데우면 가스 쓸모의 7%, 히트펌프로 데우면 전기 쓸모의 24%입니다.'
	},
	renew: {
		en: 'A three-storey concrete office building on a lawn, cut open to show its rooms, a heat pump in the basement and pipes in boreholes 150 metres deep. In winter heat drawn from the ground warms the rooms floor by floor; in summer the rooms’ heat goes back down, and the soil by the pipes goes from 11 degrees at the end of winter to 19 at the end of summer.',
		ko: '잔디밭 위에 선 3층 콘크리트 사무소 건물의 단면. 지하에는 히트펌프가 있고, 땅속으로 150 m 깊이까지 뚫은 구멍을 따라 관이 내려갑니다. 겨울에는 땅에서 가져온 열이 아래층부터 한 층씩 방을 덥히고, 여름에는 방의 열이 다시 땅으로 내려갑니다. 관 옆의 땅은 겨울이 끝날 때 11 °C, 여름이 끝날 때 19 °C가 됩니다.'
	},
	env: {
		en: 'A street between two mid-rise buildings, with the wind drawn as fine threads of smoke across the sky. At first it blows across the street: the threads pass over the roofs side by side, the air between the buildings stays, warm, turning slowly on itself, and the rooms behind the open windows of the top floor are warm too. Then the wind turns to blow along the street. The threads bend one after another, until the whole sky runs to the far end of the street, and the warm air is pushed out. A few threads come down over the roof and go in by the open windows, and room after room the warmth goes. What it feels like in the street goes from 30° to 27°, and in the rooms from 28° to 24°. The wind turns back, and the street and the rooms grow warm again.',
		ko: '중층 건물 사이의 길. 하늘에 바람이 실처럼 가는 연기 줄기로 그려집니다. 처음에는 바람이 길을 가로질러 붑니다. 줄기는 나란히 지붕 위를 지나고, 건물 사이의 더운 공기는 갇힌 채 천천히 맴돌고, 맨 위층의 열린 창 안쪽 방도 덥습니다. 이어서 바람이 방향을 틀어 길을 따라 붑니다. 줄기가 차례로 휘어 하늘 가득 길 끝으로 흐르고, 더운 공기는 길 밖으로 밀려 나갑니다. 몇 줄기는 지붕을 넘어 내려와 열린 창으로 들고, 방마다 차례로 더운 기운이 걷힙니다. 길의 체감 온도는 30 °C에서 27 °C로, 방의 체감 온도는 28 °C에서 24 °C로 내려갑니다. 바람 방향이 처음으로 돌아가면 길과 방은 다시 더워집니다.'
	}
};

const PROB = {
	a: {
		en: 'Two white houses in a field, one view in four weathers at once. Clear sky, cloud, rain and snow stand side by side, each as wide as it is likely, with its name and chance written in its sky; above them stands how many days ahead the forecast looks. As the day comes nearer the widths shift, until one weather has the whole picture. When rain or snow is as likely as not, wooden shutters close over the windows of the houses. From that day the next forecast sets out: the picture divides into upright strips, one for each run of the forecast, every strip turns to the weather its run brings, and the strips slide together by weather.',
		ko: '들판에 선 흰 집 두 채. 한자리에서 본 풍경 하나에 네 가지 날씨가 함께 있습니다. 맑음, 흐림, 비, 눈이 저마다 일어날 확률만큼 폭을 차지하고, 각 날씨의 하늘에 이름과 확률이 적힙니다. 왼쪽 위에는 며칠 뒤의 예보인지 적힙니다. 그날이 가까워질수록 폭이 바뀌다가 한 가지 날씨가 화면을 다 채웁니다. 비나 눈이 올 확률이 절반에 이르면 두 집의 창에 나무 덧문이 닫힙니다. 그날부터 다음 예보가 시작됩니다. 화면이 예보를 계산한 횟수만큼 세로 조각으로 나뉘고, 조각마다 그 계산에서 나온 날씨로 바뀐 뒤, 같은 날씨끼리 모입니다.'
	},
	b: {
		en: 'A small library seen from above on an overcast day, with everything that could be bought for it standing in its yard: ten rows of solar panels, insulation for six layers, five heat pumps. Four futures come one after another, and in each only what would pay for itself is there: more heat pumps in a busy library, fewer with few readers, all ten rows of panels where spare solar sells well, three where power is cheap. Then a hundred futures lie over one another. Each thing stands there as clearly as it is likely to pay for itself, with that chance beside it, and the library would buy 56 to 69% less electricity than a standard one. Checked against three years of an older library’s bills, the chance that the fourth heat pump pays for itself falls from 24% to 8%, and it fades; the library would now buy 61 to 69% less. Five rows of panels, two layers of insulation and three heat pumps are left. The panels fly up onto the roof, the insulation onto the wall and the heat pumps to its foot. The wall gets its finish, the sun comes out over a yard with trees and a bench, and the library buys 66% less electricity; over 30 years it takes 47% less CO₂ and costs 39% less.',
		ko: '흐린 날, 비스듬히 위에서 본 작은 도서관. 앞마당에는 이 건물에 들여놓을 수 있는 것이 모두 펼쳐져 있습니다. 태양광 패널 열 줄, 단열재 여섯 겹, 히트펌프 다섯 대입니다. 앞으로 있을 수 있는 상황 네 가지가 차례로 지나가고, 그때마다 투자비를 회수하는 것만 남습니다. 이용자가 많으면 히트펌프가 늘고 적으면 줄며, 남는 전기를 비싸게 팔 수 있으면 태양광 패널 열 줄이 다 남고 전기요금이 싸면 세 줄만 남습니다. 이어서 상황 100가지가 한자리에 겹칩니다. 투자비를 회수할 확률이 높은 것일수록 또렷하게 보이고, 그 확률이 옆에 적힙니다. 전기 구매량은 표준 도서관보다 56~69% 적습니다. 운영 중인 다른 도서관의 요금 고지서 3년 치를 반영해 다시 계산하면, 네 번째 히트펌프는 투자비를 회수할 확률이 24%에서 8%로 떨어지며 흐려지고, 전기 구매량은 표준 도서관보다 61~69% 적습니다. 태양광 패널 다섯 줄, 단열재 두 겹, 히트펌프 세 대가 남습니다. 패널은 지붕으로, 단열재는 벽으로, 히트펌프는 벽 아래로 날아가 자리를 잡습니다. 벽이 마감되고 나무와 벤치가 있는 앞마당에 해가 듭니다. 전기 구매량은 표준 도서관보다 66% 적고, 30년간 CO₂ 배출량은 47%, 총비용은 39% 적습니다.'
	}
} satisfies Partial<Record<Trial, Text>>;

/** what a trial version of a scene shows (scenes.ts `Trial`; '' is the default) */
const trialLabel: Partial<Record<SceneId, Partial<Record<Trial, Text>>>> = {
	prob: PROB
};
/** The same, where the story goes with the reader's scroll (scenes.ts `tells`): told once, to its end, and not round and round.
 *  (Those that are told alike either way have none.) */
const once: Partial<Record<SceneId, Partial<Record<Trial, Text>>>> = {
	prob: {
		a: {
			en: 'Two white houses in a field on a clear day. As a forecast looks further ahead, day by day up to five, the picture divides into upright strips, one for each run of the forecast, and every strip turns to the weather its run brings: clear, cloudy, rain or snow. The strips slide together by weather, and the four stand side by side, each as wide as it is likely, with its name and chance written in its sky. Then the day comes nearer and the widths shift. Once rain or snow is as likely as not, wooden shutters close over the windows of the houses. On the day before, snow has about six tenths of the picture, and the other three still stand beside it.',
			ko: '맑은 날, 들판에 선 흰 집 두 채. 예보 시점이 하루씩 닷새 뒤까지 멀어지면서 화면이 예보를 계산한 횟수만큼 세로 조각으로 나뉘고, 조각마다 그 계산에서 나온 날씨로 바뀝니다. 맑음, 흐림, 비, 눈입니다. 조각들은 같은 날씨끼리 모여, 네 가지 날씨가 저마다 일어날 확률만큼 폭을 차지하고 나란히 섭니다. 각 날씨의 하늘에 이름과 확률이 적힙니다. 이어서 그날이 가까워지며 폭이 바뀝니다. 비나 눈이 올 확률이 절반에 이르면 두 집의 창에 나무 덧문이 닫힙니다. 하루 전에는 눈이 화면의 10분의 6쯤을 차지하고, 나머지 셋도 아직 옆에 남아 있습니다.'
		}
	},
	ai: {
		'': {
			en: 'A long, low limestone building at the far edge of a still reflecting pool, seen square on from just above the water. The building’s windows are dark, but its reflection, its digital twin, shows how warm the rooms behind them are, in a warm colour that is deepest where people are and gone where a room is cold. It tries out where the same number of people might be, half of the rooms in use each time, and under it stands the heating forecast for that: spread out over the building, 263 kWh, the whole front lukewarm with heat lost to the empty rooms between; on its two lower floors, 205; at one end of it, 188, that end deep and the rest cold. That one takes the least and is kept. Then the real building follows: in the same rooms, floor after floor from the ground up, the lights come on as people move in, and the heating measured counts up to 193 kWh, close to the forecast.',
			ko: '잔잔한 연못 끝에 선 길고 낮은 석회석 건물을 물 바로 위에서 정면으로 본 모습. 건물의 창은 어두운데, 물에 비친 건물, 곧 디지털 트윈에서는 창 뒤 방의 온도가 붉은색으로 보입니다. 사람이 있는 방에서 가장 짙고, 찬 방에는 색이 없습니다. 디지털 트윈은 같은 수의 사람이 어디에 있으면 좋을지를 하나씩 시험합니다. 쓰는 방은 매번 절반이고, 그 아래에 난방 예측값이 적힙니다. 건물 곳곳에 흩어지면 263 kWh로, 사이사이 빈방으로 열이 새어 정면 전체가 옅게 물듭니다. 아래 두 층에 모이면 205 kWh, 한쪽 끝에 모이면 188 kWh이고, 그때는 그 끝만 짙고 나머지는 차갑습니다. 난방이 가장 적게 드는 이 배치가 남습니다. 이어서 실제 건물이 그 배치를 따릅니다. 1층부터 층층이 같은 방에 사람이 들어오며 불이 켜지고, 난방 실측값은 193 kWh까지 올라가 예측값에 가깝습니다.'
		}
	},
	env: {
		'': {
			en: 'A street between two mid-rise buildings, with the wind drawn as fine threads of smoke across the sky. At first it blows across the street: the threads pass over the roofs side by side, the air between the buildings stays, warm, turning slowly on itself, and the rooms behind the open windows of the top floor are warm too. Then the wind turns to blow along the street. The threads bend one after another, until the whole sky runs to the far end of the street, and the warm air is pushed out. A few threads come down over the roof and go in by the open windows, and room after room the warmth goes. What it feels like in the street goes from 30° to 27°, and in the rooms from 28° to 24°.',
			ko: '중층 건물 사이의 길. 하늘에 바람이 실처럼 가는 연기 줄기로 그려집니다. 처음에는 바람이 길을 가로질러 붑니다. 줄기는 나란히 지붕 위를 지나고, 건물 사이의 더운 공기는 갇힌 채 천천히 맴돌고, 맨 위층의 열린 창 안쪽 방도 덥습니다. 이어서 바람이 방향을 틀어 길을 따라 붑니다. 줄기가 차례로 휘어 하늘 가득 길 끝으로 흐르고, 더운 공기는 길 밖으로 밀려 나갑니다. 몇 줄기는 지붕을 넘어 내려와 열린 창으로 들고, 방마다 차례로 더운 기운이 걷힙니다. 길의 체감 온도는 30 °C에서 27 °C로, 방의 체감 온도는 28 °C에서 24 °C로 내려갑니다.'
		}
	}
};

/** what a scene shows as it is drawn, wherever it stands: a trial version its own way */
export const labelOf = (id: SceneId, trial: Trial = '', by: By = ''): Text => (by && once[id]?.[trial]) || (trialLabel[id]?.[trial] ?? sceneLabel[id]);

export const e3 = {
	moreOn: { en: 'More on this area', ko: '이 분야 더 보기' },
	latest: { en: 'Latest from the lab', ko: '연구실 소식' },
	toAreas: { en: 'Research areas', ko: '연구 분야' },
	approach: { en: 'How we work on it', ko: '이렇게 연구합니다' },
	byYear: { en: 'By year', ko: '연도별' },
	/** the heads of the Publications and Software panels of the head line */
	pubsPanel: { en: 'Papers and writing from the lab', ko: '연구실의 논문과 글' },
	newest: { en: 'Latest', ko: '최근' },
	toolsPanel: { en: 'Tools the lab builds and shares as open source', ko: '연구실이 만들어 오픈소스로 공개한 도구' }
} satisfies Record<string, Record<Lang, string>>;
