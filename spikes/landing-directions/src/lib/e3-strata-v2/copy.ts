// The words this site adds to the shared ones (src/lib/site/copy.ts): what each scene shows, for
// readers who cannot see it, and the few lines of the landing. Written for this site; the notes
// (notes/e3-strata-v2.md) list them.
import type { Lang, Text } from '#lib/site/topics.js';
import type { By } from './context.js';
import { TRIAL_LETTERS, type SceneId, type Trial } from './scenes.js';

const sceneLabel: Record<SceneId, Text> = {
	open: {
		en: 'A row of pale mid-rise buildings on a paved square under an overcast sky, with wind streaming over the roofs.',
		ko: '흐린 하늘 아래 포장된 광장에 선 밝은 중층 건물들, 그 지붕 위로 바람이 흐릅니다.'
	},
	prob: {
		en: 'Two houses in a field. Above each, samples fall and stack into a distribution: narrow over one house, wide over the other.',
		ko: '들판의 두 집. 집마다 위에서 표본이 떨어져 분포로 쌓입니다. 한 집은 좁고, 다른 집은 넓습니다.'
	},
	ai: {
		en: 'An office complex seen from above. The machines on its roofs send signals up to a network in the sky, which feeds a forecast and sends decisions back.',
		ko: '위에서 본 사무 건물 단지. 지붕의 기기들이 하늘의 네트워크로 신호를 보내고, 네트워크는 예측을 내어 결정을 다시 기기로 보냅니다.'
	},
	exergy: {
		en: 'A kitchen on an overcast winter day, with everything on: a lamp, a toaster, a gas flame under a kettle and a gas boiler that warms the floor. The room keeps its own colours. Only what carries energy turns red, as deep as that energy is useful. Electricity comes in along its wire at 100%, the deepest, and becomes the light of the lamp, 88%, and the hot wire of the toaster, 72%. Gas comes in along its yellow pipe at 93% and burns; its blue flames have 66%. What they heat is paler again: the steam of the kettle 27% and its boiling water 15%, the heating water that the boiler sends down to the floor 13%, the warm floor 10%. Then all is used. Everything goes off, and the red leaves the wires, the pipes and the lamp. What was in them is spread through the room now, as heat at 20 °C: only 7% of it is useful, too little to be seen as a colour. The air outside, at 0 °C, has 0%. At the end the fan of a heat pump starts to turn outside the window, and the floor warms again. Heated by a boiler, the room keeps 7% of the usefulness of the gas; heated by a heat pump, 24% of the usefulness of the electricity.',
		ko: '흐린 겨울날의 부엌. 전등, 토스터, 주전자 밑의 가스불, 바닥을 데우는 가스보일러가 모두 켜져 있습니다. 방은 제 색 그대로이고, 에너지를 나르는 것만 그 쓸모만큼 붉어집니다. 전기는 전선을 따라 100%로 들어와 가장 붉고, 88%인 전등 빛과 72%인 토스터의 달군 열선이 됩니다. 가스는 노란 배관을 따라 93%로 들어와 타고, 파란 불꽃은 66%입니다. 불꽃이 데운 것은 더 옅습니다. 주전자의 수증기는 27%, 끓는 물은 15%, 보일러가 바닥으로 보내는 난방수는 13%, 따뜻한 바닥은 10%입니다. 이어서 모두 쓰입니다. 모든 것이 꺼지고, 전선과 배관과 전등에서 붉은 기가 빠집니다. 그 에너지는 20 °C의 열이 되어 방에 퍼졌지만, 쓸모 있는 몫은 7%뿐이어서 색으로는 보이지 않습니다. 0 °C인 바깥 공기는 0%입니다. 끝으로 창밖에서 히트펌프의 팬이 돌고 바닥이 다시 데워집니다. 방에 남는 쓸모는 보일러로 데우면 가스의 7%, 히트펌프로 데우면 전기의 24%입니다.'
	},
	renew: {
		en: 'A three-storey concrete office building on a lawn, cut open to show its rooms, a heat pump in the basement and pipes in boreholes 150 metres deep. In winter heat drawn from the ground warms the rooms floor by floor; in summer the rooms’ heat goes back down, and the soil by the pipes goes from 11 degrees at the end of winter to 19 at the end of summer.',
		ko: '잔디밭 위에 선 삼 층 콘크리트 사무 건물의 단면. 지하에는 히트펌프가 있고, 땅속으로는 깊이 150미터의 보어홀을 따라 관이 내려갑니다. 겨울에는 땅에서 가져온 열이 아래층부터 방을 덥히고, 여름에는 방의 열이 다시 땅으로 내려가, 관 옆의 땅은 겨울 끝의 11도와 여름 끝의 19도 사이를 오갑니다.'
	},
	env: {
		en: 'A street between two mid-rise buildings, with the wind drawn as fine threads of smoke across the sky. At first it blows across the street: the threads pass over the roofs side by side, the air between the buildings stays, warm, turning slowly on itself, and the rooms behind the open windows of the top floor are warm too. Then the wind turns to blow along the street. The threads bend one after another, until the whole sky runs to the far end of the street, and the warm air is pushed out. A few threads come down over the roof and go in by the open windows, and room after room the warmth goes. What it feels like in the street goes from 30° to 27°, and in the rooms from 28° to 24°. The wind turns back, and the street and the rooms grow warm again.',
		ko: '중층 건물 사이의 길. 하늘에 바람이 가는 연기 실로 그려집니다. 처음에는 바람이 길을 가로질러 붑니다. 실은 나란히 지붕 위를 지나고, 건물 사이의 공기는 따뜻한 채로 남아 천천히 맴돌고, 맨 위층의 열린 창 안쪽 방도 덥습니다. 이어서 바람이 길을 따라 부는 쪽으로 돕니다. 실이 차례로 휘어 온 하늘이 길 끝으로 달리고, 따뜻한 공기는 길 밖으로 밀려 나갑니다. 실 몇 올은 지붕 앞으로 내려와 열린 창으로 들고, 방마다 차례로 더운 기운이 걷힙니다. 길의 체감 온도는 30°에서 27°로, 방은 28°에서 24°로 내려갑니다. 바람이 되돌아가면 길과 방은 다시 더워집니다.'
	}
};

const AI_A = {
	en: 'An office complex seen from above, with a forecast of its load across the sky. In turn, the rooftop machines send their readings up to the present, the model there takes them in, a band of possible loads unfurls ahead, and its decisions come back down to each machine, which glows as it takes them.',
	ko: '위에서 본 사무 건물 단지와 하늘을 가로지르는 부하 예측. 지붕의 기기들이 잰 값을 지금의 점으로 올려 보내면, 그 점의 모델이 받아들이고, 앞으로의 가능한 부하가 띠로 펼쳐집니다. 이어서 결정이 기기마다 내려가고, 결정을 받은 기기가 빛납니다.'
};

/** what each version of the AI scene shows; a letter the scene has not drawn is drawn as `a` (physics/ai.ts), and reads so */
const AI: Partial<Record<Exclude<Trial, ''>, Text>> = {
	s: {
		en: 'Two buildings across an empty paved square on an overcast day: an old limestone building on the left, a new white one on the right. The old building’s windows hold a warm light, its metered rooms, and day after day a brightening crosses them. Each column of windows keeps what its part of the day has been, and so does a field of fine points of light at the building’s foot, reaching toward the viewer as far as that part of the day is full. The points then move slab by slab across the square to the new building, leaving a thinning trail of light behind them. There only a few windows hold the light; they brighten, the points ease to what they show and turn warmer, and the light rises into the new building’s other windows, the ground floor first, in the shape the points brought.',
		ko: '흐린 날, 빈 광장을 사이에 둔 두 건물. 왼쪽은 오래된 석회암 건물, 오른쪽은 새 흰 건물입니다. 오래된 건물은 창마다 잰 방의 따뜻한 빛을 품고 있고, 날마다 그 창들 위로 밝음이 지나갑니다. 창의 세로줄마다 그 시간대가 어땠는지를 간직하고, 건물 발치의 바닥에 깔린 고운 빛 점들도 같은 모양을 잡습니다. 하루 중 붐비는 시간대일수록 점들이 보는 쪽으로 더 길게 뻗습니다. 이어서 빛 점들이 판 하나씩 광장을 건너 새 건물로 가고, 지나온 자리에는 가늘어지는 빛의 자취가 남습니다. 새 건물에는 그 빛을 품은 창이 몇 안 됩니다. 그 창들이 밝아지면 점들이 거기에 맞춰 모양을 고치며 더 따뜻해지고, 그 빛이 점들이 가져온 모양대로 1층부터 새 건물의 나머지 창으로 올라갑니다.'
	},
	s2: {
		en: 'Two buildings across an empty paved square on an overcast day: an old limestone building on the left, a new white one on the right. Over the old one stands that it has been measured for 10 years; over the new one, that after 3 days its energy forecast is off by 15%. In the old building a day passes and another begins: its windows light up from the left, the lower floors first, go out from the top right, and a few rooms stay lit late. With the second morning, slab after slab of the paving at its foot brightens, as if in sunlight. The brightness goes from slab to slab across the square to the new building, whose windows have been dark, and they light up as fully as the old building’s and in the same habit, from the left, the lower floors first. As they do, the new building’s energy forecast comes closer, with what was learnt from the old one: it is off by 9%. Evening and morning then pass in both buildings at once, the same few rooms lit late in each.',
		ko: '흐린 날, 빈 광장을 사이에 둔 두 건물. 왼쪽은 오래된 석회암 건물, 오른쪽은 새 흰 건물입니다. 오래된 건물 위에는 재어 온 지 10년, 사흘 잰 새 건물 위에는 에너지 예측이 빗나가는 폭 15%라고 적혀 있습니다. 오래된 건물에서 하루가 지나고 또 하루가 시작됩니다. 창은 왼쪽 아래층부터 켜지고 오른쪽 위층부터 꺼지며, 방 몇 개는 늦게까지 켜져 있습니다. 둘째 날 아침이 되면 건물 발치의 바닥 판석이 한 장씩 볕이 든 듯 밝아집니다. 그 밝음이 판석에서 판석으로 광장을 건너 새 건물에 닿습니다. 어둡던 새 건물의 창이 오래된 건물만큼 환하게, 같은 버릇대로 왼쪽 아래층부터 켜집니다. 오래된 건물에서 배운 것 덕에 새 건물의 에너지 예측이 빗나가는 폭도 9%로 줄어듭니다. 이어서 두 건물에 저녁과 아침이 함께 지나가고, 두 곳 모두 같은 자리의 방들이 늦게까지 켜져 있습니다.'
	},
	t2: {
		en: 'A long, low limestone building at the far edge of a still reflecting pool, seen square on from just above the water. The building’s windows are dark, but in its reflection, its digital twin, lights come on in half of the rooms, pale, in one arrangement after another, as many windows each time, and under it stand the name of the arrangement and the heat it is forecast to take: rooms scattered over the building, 263 kWh; two floors, its lower ones, 205; one end of it, all its floors, 188. That one takes the least and is kept. Its light turns warm, floor after floor up to the water line, and goes on at the same pace up the real building, in the same rooms, where the heat measured counts up to 193 kWh. Then both go dark, and the reflection tries again for a milder day that needs fewer rooms: scattered, 186; one floor, 155; and the building’s other end, 128, against 125 measured.',
		ko: '잔잔한 반사 연못 끝에 선 길고 낮은 석회석 건물을 물 바로 위에서 정면으로 본 모습. 건물의 창은 어두운데, 물에 비친 건물, 곧 디지털 트윈에 먼저 불이 들어옵니다. 절반의 방에 옅은 빛이 켜지며 배치를 하나씩 시험합니다. 켜지는 창의 수는 배치마다 같고, 그 아래에 배치의 이름과 그 배치로 들 난방열의 예측이 함께 적힙니다. 건물 곳곳에 흩어진 방이면 263kWh, 아래 두 층이면 205kWh, 한쪽 끝의 모든 층이면 188kWh입니다. 가장 적게 드는 이 배치가 남습니다. 그 빛이 층층이 수면까지 따뜻하게 바뀌고, 같은 걸음으로 실제 건물의 같은 방들을 1층부터 밝히며 올라갑니다. 실제로 잰 난방열은 193kWh까지 올라가 예측과 가깝습니다. 그러고는 둘 다 어두워지고, 물에 비친 건물은 덜 춥고 방도 덜 필요한 날을 두고 다시 시험합니다. 이번에는 흩어진 방이 186kWh, 한 층이 155kWh, 반대쪽 끝이 128kWh이고, 잰 값은 125kWh입니다.'
	},
	t3: {
		en: 'A long, low limestone building at the far edge of a still reflecting pool, seen square on from just above the water. The building’s windows are dark, but its reflection, its digital twin, shows how warm the rooms behind them are, in a warm colour that is deepest where people are and gone where a room is cold. It tries out where the same number of people might be, half of the rooms in use each time, and under it stands the heating forecast for that: spread out over the building, 263 kWh, the whole front lukewarm with heat lost to the empty rooms between; on its two lower floors, 205; at one end of it, 188, that end deep and the rest cold. That one takes the least and is kept. Then the real building follows: in the same rooms, floor after floor from the ground up, the lights come on as people move in, and the heating measured counts up to 193 kWh, close to the forecast. Then the lights go out and the warmth fades, and the reflection tries again for a milder day with half as many people: spread out, 186; on one floor, 155; and at the building’s other end, 128, against 125 measured.',
		ko: '잔잔한 반사 연못 끝에 선 길고 낮은 석회석 건물을 물 바로 위에서 정면으로 본 모습. 건물의 창은 어두운데, 물에 비친 건물, 곧 디지털 트윈에는 창 뒤의 방이 얼마나 따뜻한지가 따뜻한 색으로 비칩니다. 사람이 있는 방에서 가장 짙고 찬 방에서는 색이 없습니다. 트윈은 같은 수의 사람이 어디에 있으면 좋을지를 하나씩 시험합니다. 쓰는 방은 매번 절반이고, 그 아래에 난방 예측이 적힙니다. 건물 곳곳에 흩어지면 263kWh로, 사이사이 빈방으로 열이 새어 정면 전체가 미지근합니다. 아래 두 층에 모이면 205kWh, 한쪽 끝에 모이면 188kWh이고, 그때는 그 끝만 짙고 나머지는 차갑습니다. 가장 적게 드는 이 배치가 남습니다. 이어서 실제 건물이 따라갑니다. 사람이 들어온 같은 방들에 1층부터 층층이 불이 켜지고, 실제로 잰 난방열은 193kWh까지 올라가 예측과 가깝습니다. 그러고는 불이 꺼지고 온기도 가시고, 물에 비친 건물은 덜 춥고 사람도 절반인 날을 두고 다시 시험합니다. 이번에는 흩어지면 186kWh, 한 층에 모이면 155kWh, 반대쪽 끝에 모이면 128kWh이고, 잰 값은 125kWh입니다.'
	},
	t: {
		en: 'A long, low limestone building at the far edge of a still reflecting pool, seen square on from just above the water. Its reflection is traced in fine points, its windows and roofline, as the building’s twin. In the twin, blinds come down over a few rooms and go up again, one arrangement after another; the third is kept and turns amber. Then those rooms fold up out of the water, about the water line, onto the same rooms of the real building, which keeps their blinds down a while. The building lets the setting go, and the twin tries again for another part of it.',
		ko: '잔잔한 반사 연못 끝에 선 길고 낮은 석회석 건물을 물 바로 위에서 정면으로 본 모습. 물에 비친 모습을 창과 지붕선을 따라 고운 점으로 그려 건물의 쌍둥이로 삼습니다. 쌍둥이에서는 몇몇 방의 블라인드가 내려왔다 올라가며 배치를 하나씩 시험하고, 셋째 배치가 남아 호박색으로 바뀝니다. 이어서 그 방들이 수면을 축으로 접혀 올라가 실제 건물의 같은 방에 닿고, 건물은 그 블라인드를 한동안 내려 둡니다. 건물이 그 운전을 거두면, 쌍둥이는 건물의 다른 부분을 두고 다시 시험합니다.'
	},
	u: {
		en: 'An office building seen straight on across an empty paved square. No one is shown, only people’s footprints on the paving, fading behind them. A moment after new footprints appear, a line of fine dots runs ahead of them to the door, and well before the footprints reach the door, one room’s window lights up warmly from under its ceiling while the other windows stay dark. Once the footprints have gone in, that light settles lower. When footprints lead out of the door, the window of the room they came from goes back to clear glass.',
		ko: '빈 포장 광장 너머로 정면에서 본 사무 건물. 사람은 보이지 않고, 바닥에 남았다가 뒤로 옅어지는 발자국만 보입니다. 새 발자국이 나타나면 곧 고운 점의 줄이 그 앞으로 문까지 이어지고, 발자국이 문에 닿기 한참 전에 방 하나의 창이 천장부터 따뜻한 빛으로 밝아집니다. 다른 창들은 어둡게 남습니다. 발자국이 안으로 들어가면 그 빛이 낮아집니다. 발자국이 문을 나서면 그 발자국이 나온 방의 창이 다시 맑은 유리로 돌아갑니다.'
	},
	n: {
		en: 'An office campus on a square of ground seen from high above, its edges coming apart into fine grains. Over the street through the campus stands its load against the hours: far down the street, the hours measured, a fine curtain of dark grains under the line of the load; toward the viewer, the hours ahead, a cloud of blue grains, dense where the load is likely and wider the farther ahead. Each hour, grains rise from the rooftop machines and gather at the present, which brightens; the cloud draws in and spreads out again to the new forecast; blue grains fall back to the machines, and each roof takes a soft ring of light. Then the hour passes, everything moves one hour nearer, and the oldest hour comes apart off the far end.',
		ko: '높은 곳에서 내려다본 네모난 땅 위의 사무 건물 단지. 땅의 가장자리는 고운 알갱이로 흩어집니다. 단지를 가로지르는 거리 위에 시간에 따른 단지의 부하가 서 있습니다. 거리 먼 쪽에는 잰 시간들이 부하의 선 아래 짙은 알갱이의 고운 막으로 서 있고, 보는 쪽으로는 앞으로의 시간들이 파란 알갱이의 구름으로 퍼집니다. 구름은 일어날 법한 부하일수록 빽빽하고, 먼 시간일수록 넓습니다. 한 시간마다 지붕의 기기들에서 알갱이가 올라와 지금의 점에 모이고, 그 점이 밝아집니다. 구름은 지금 쪽으로 모였다가 새 예측으로 다시 퍼집니다. 이어서 파란 알갱이가 기기들로 내려가고, 지붕마다 은은한 빛의 고리가 번집니다. 그러고 나면 한 시간이 지나 모두가 한 칸 다가오고, 가장 오래된 시간은 먼 끝에서 흩어집니다.'
	},
	a: AI_A,
	b: {
		en: 'An office complex seen from above, with a forecast of its load across the sky. Time moves on in steps: at each, the strokes from every rooftop machine brighten together as a new reading comes in, the chart slides on, the band of possible loads is redrawn from the new present, and the machines glow in answer.',
		ko: '위에서 본 사무 건물 단지와 하늘을 가로지르는 부하 예측. 시간이 한 칸씩 나아갑니다. 칸마다 새로 잰 값이 들어오며 지붕 기기들의 줄기가 함께 밝아지고, 그래프가 한 칸 밀리고, 새 지금에서 가능한 부하의 띠가 다시 그려지며, 기기들이 빛으로 답합니다.'
	},
	c: {
		en: "An office complex seen from above, with its load across the sky as a stack of layers, one for each rooftop machine. The layers arrive from their roofs one by one, a band of possible loads grows from the top of the stack, and decisions go back down to the machines, which glow as they take them.",
		ko: '위에서 본 사무 건물 단지와 하늘의 부하 그래프. 그래프는 지붕 기기마다 한 겹씩 쌓은 층입니다. 층이 제 지붕에서 하나씩 올라와 쌓이고, 쌓인 꼭대기에서 앞으로의 가능한 부하가 띠로 자라며, 결정이 기기들로 내려가 기기가 빛납니다.'
	},
	d: {
		en: 'An office complex seen from above, with its load across the sky, the past a row of dots. From each rooftop machine a loose cloud of fine dots rises and gathers at the present; the gathered dots spread out ahead into the forecast, dense where the load is likely and thinning as it widens, and blue dots come back down and settle on each machine, which takes a soft light.',
		ko: '위에서 본 사무 건물 단지와 하늘을 가로지르는 부하. 지난 부하는 점의 줄입니다. 지붕의 기기마다 고운 점이 구름처럼 피어올라 지금의 점에 모이고, 모인 점들이 앞으로 퍼져 예측이 됩니다. 일어날 법한 부하일수록 점이 빽빽하고, 멀어질수록 넓고 성기게 퍼집니다. 이어서 파란 점들이 기기마다 내려앉고, 기기가 은은하게 빛납니다.'
	},
	e: {
		en: 'An office complex seen from above, with its load across the sky. Fine threads grow from each rooftop machine and meet at the present; from there a veil of possible futures grows ahead, and the forecast’s middle line is drawn through it. The threads let go of the roofs, and one fine line grows back down to each machine, which takes a soft light.',
		ko: '위에서 본 사무 건물 단지와 하늘을 가로지르는 부하. 지붕의 기기마다 가는 실이 자라 지금의 점에서 만납니다. 거기서 앞으로 있을 수 있는 부하들이 가는 실의 다발로 펼쳐지고, 그 가운데로 예측선이 그어집니다. 실이 지붕을 놓고 거둬지면 가는 선 하나가 기기마다 내려가고, 기기가 은은하게 빛납니다.'
	},
	f: {
		en: 'An office complex seen from above, with its load across the sky moving steadily on: a dot for each past reading, and ahead a soft band of possible loads, deepest near the present and paler as it widens. Before each reading, a few fine dots rise from each rooftop machine to the present; the reading settles as a new dot, and faint blue rings open out from it, lighting each machine as they reach it.',
		ko: '위에서 본 사무 건물 단지와, 하늘을 가로질러 천천히 흘러가는 부하. 지난 값은 잰 때마다 점 하나이고, 앞으로의 가능한 부하는 부드러운 띠입니다. 띠는 지금 가까이에서 짙고 넓어질수록 옅어집니다. 값을 잴 때마다 기기마다 고운 점 몇이 지금의 점으로 올라옵니다. 잰 값이 새 점으로 자리 잡으면 옅은 파란 고리가 퍼져 나가 닿는 기기마다 빛을 켭니다.'
	},
	g: {
		en: 'An office complex seen from above, with its load across the sky. Soft light rises from the rooftop machines and gathers at the present, flows ahead as a glow that widens with the distance from now, then falls back down to the machines as a fine line, and their roofs take the light: one slow breath.',
		ko: '위에서 본 사무 건물 단지와 하늘을 가로지르는 부하. 지붕의 기기들에서 부드러운 빛이 올라와 지금의 점에 모이고, 앞으로 흘러가며 멀어질수록 넓어지는 빛의 띠가 됩니다. 그 빛이 가는 선으로 다시 기기들에 내려앉아 지붕이 밝아집니다. 느린 숨 한 번처럼.'
	},
	i: {
		en: "An office campus seen from above at an angle, with a glass wall standing behind it along its far edge and the campus's load drawn on the wall: the measured past, and ahead a forecast band that widens with time. Fine strokes rise from each rooftop machine and meet at the present on the wall; the band unrolls ahead; strokes come back down to the machines, which take a soft light, and the wall moves on by an hour.",
		ko: '비스듬히 위에서 본 사무 건물 단지와, 단지 뒤쪽 가장자리를 따라 선 유리벽. 벽에는 단지의 부하가 그려집니다. 지난 부하는 잰 값의 선이고, 앞으로의 부하는 멀어질수록 넓어지는 예측의 띠입니다. 지붕의 기기마다 가는 선이 올라와 벽 위의 지금 점에서 만나고, 띠가 앞으로 펼쳐집니다. 이어서 선이 기기들로 다시 내려가 기기가 은은하게 빛나고, 벽이 한 시간만큼 나아갑니다.'
	},
	j: {
		en: "An office campus seen from above at an angle, with a glass column standing on each roof for that building's forecast load and fine rims at its top for the range the load may take. Fine grain rises from the rooftop machines and gathers at one point above the campus; the columns rise or fall to the new forecast; blue grain falls back to the machines, which take a soft light, and the columns settle lower as their peaks are trimmed.",
		ko: '비스듬히 위에서 본 사무 건물 단지. 지붕마다 그 건물의 예측 부하를 뜻하는 유리 기둥이 서 있고, 꼭대기의 가는 테 두 줄은 부하가 오갈 수 있는 범위입니다. 지붕의 기기들에서 고운 알갱이가 올라와 단지 위의 한 점에 모이면 기둥들이 새 예측만큼 오르거나 내려갑니다. 이어서 파란 알갱이가 기기들로 내려가 기기가 은은하게 빛나고, 기둥은 꼭대기를 덜어 내 조금 낮게 자리 잡습니다.'
	},
	k: {
		en: 'An avenue of office blocks seen from high above, with machines on their roofs. Over the middle of the avenue stands the block’s load: near at hand, the hours measured, a pale veil standing in the avenue like glass, its top line marked at each hour; ahead, down the avenue into the haze, a soft band of the loads that may come, wider with the hours. Faint lines join the present to each machine. Fine grains rise from the machines and gather at the present, which brightens; the forecast’s middle line is drawn on down the avenue, the lines down to the machines grow bright, and each roof takes a ring of light. Then an hour passes, and it all moves one hour nearer.',
		ko: '높은 곳에서 내려다본 사무 건물의 거리와 지붕 위 기기들. 거리 한가운데에 단지의 부하가 서 있습니다. 가까이에는 잰 시간들이 거리에 선 유리 같은 옅은 막으로 서 있고, 그 윗선에는 시간마다 점이 찍혀 있습니다. 그 앞으로는 거리를 따라 안개 속까지 앞으로 올 수 있는 부하가 부드러운 띠로 이어집니다. 띠는 먼 시간일수록 넓어집니다. 지금의 점과 기기들은 옅은 선으로 이어져 있습니다. 기기들에서 고운 알갱이가 올라와 지금의 점에 모이면 그 점이 밝아지고, 예측의 가운뎃선이 거리를 따라 그어집니다. 이어서 기기로 내려가는 선이 밝아지고, 지붕마다 빛의 고리가 번집니다. 그러고 나면 한 시간이 지나 모두가 한 칸 다가옵니다.'
	},
	m: {
		en: 'An office campus seen from high above in the low evening sun, its blocks round a long plaza, machines on every roof, and the nearest block cut open along its front, its five floors in view. In the plaza beside the cut block stands the campus’s load: the hours measured as slender stalks rising from the paving, joined at their tops by a fine line, and from the present a soft band of the loads that may come, running on across the plaza and wider with the hours. Fine grains rise from the machines and gather at the present, whose stalk grows to the new reading; the band unrolls ahead; fine lines arc from the present over the roofs to each machine, each roof takes a ring of light and the cut block’s floors cool, floor by floor. Then an hour passes and it all steps one hour nearer.',
		ko: '낮은 저녁 해 아래에서 높이 내려다본 사무 단지. 긴 광장을 둘러싼 건물마다 지붕에 기기가 있고, 가장 가까운 건물은 앞면을 잘라 다섯 층이 보입니다. 잘린 건물 옆 광장에는 단지의 부하가 서 있습니다. 잰 시간들은 바닥에서 올라온 가는 기둥이고 그 끝을 가는 선이 잇습니다. 지금에서부터는 앞으로 올 수 있는 부하가 부드러운 띠로 광장을 가로질러 이어지고, 먼 시간일수록 넓어집니다. 기기들에서 고운 알갱이가 올라와 지금에 모이면 지금의 기둥이 새로 잰 값까지 자랍니다. 이어서 띠가 앞으로 펼쳐집니다. 지금에서 가는 선이 지붕 위로 호를 그리며 기기마다 닿아 지붕마다 빛의 고리가 번지고, 잘린 건물의 층들이 한 층씩 시원해집니다. 그러고 나면 한 시간이 지나 모두가 한 칸 다가옵니다.'
	},
	l: {
		en: 'An avenue of office blocks seen from high above, with machines on their roofs. Over each roof with machines, their readings rise as fine grains and gather at a point on a fine axis of the hours: behind it a fine line of ink, the hours measured; ahead of it, the next hours spread out as a pale cloud of fine blue grains, narrow at the present and wider ahead, with its middle and its edges drawn through. Then blue grains fall back onto the machines, and their roof takes a ring of light. The buildings take their turns, near and far.',
		ko: '높은 곳에서 내려다본 사무 건물의 거리와 지붕 위 기기들. 기기가 있는 지붕마다 잰 값이 고운 알갱이로 올라와 한 점에 모입니다. 그 점은 시간의 가는 축 위에 있습니다. 점 뒤로는 잰 시간들이 가는 먹선으로 이어지고, 앞으로는 다음 시간들이 고운 파란 알갱이의 옅은 구름으로 퍼집니다. 구름은 지금 가까이에서 좁고 먼 시간일수록 넓으며, 그 가운데와 가장자리에 선이 지나갑니다. 이어서 파란 알갱이가 기기들에 내려앉고, 그 지붕에 빛의 고리가 번집니다. 가까운 건물과 먼 건물이 차례로 이어 갑니다.'
	}
};

/** every letter of the address, each the label of the version it draws: a letter the scene has not drawn is drawn as `a` */
const every = (drawn: Partial<Record<Exclude<Trial, ''>, Text>>, a: Text): Record<Trial, Text> =>
	Object.fromEntries([['', a], ...TRIAL_LETTERS.map((l) => [l, drawn[l] ?? a])]) as Record<Trial, Text>;
const PROB = {
	a: {
		en: 'Two white houses in a field, one view in four weathers at once. Clear sky, cloud, rain and snow stand side by side, each as wide as it is likely, with its name and chance written in its sky; above them stands how many days ahead the forecast looks. As the day comes nearer the widths shift, until one weather has the whole picture. When rain or snow is as likely as not, wooden shutters close over the windows of the houses. From that day the next forecast sets out: the picture divides into upright strips, one for each run of the forecast, every strip turns to the weather its run brings, and the strips slide together by weather.',
		ko: '들판에 선 흰 집 두 채. 한자리에서 본 풍경 하나에 네 날씨가 함께 있습니다. 맑은 하늘, 구름, 비, 눈이 저마다 일어날 확률만큼 폭을 차지하고, 그 하늘에 이름과 확률이 적힙니다. 왼쪽 위에는 며칠 뒤의 예보인지 적힙니다. 그날이 가까워질수록 폭이 바뀌다가 한 날씨가 화면을 다 채웁니다. 비나 눈이 올 확률이 절반에 이르면 두 집의 창에 나무 덧문이 닫힙니다. 그날에서 다음 예보가 시작됩니다. 화면이 예보의 계산 수만큼 세로 조각으로 나뉘고, 조각마다 제 계산이 내놓은 날씨로 바뀐 뒤, 같은 날씨끼리 모입니다.'
	},
	b: {
		en: 'A small library seen from above on an overcast day, with everything that could be bought for it standing in its yard: ten rows of solar panels, insulation for six layers, five heat pumps. Four futures come one after another, and in each only what would pay for itself is there: more heat pumps in a busy library, fewer with few readers, all ten rows of panels where spare solar sells well, three where power is cheap. Then a hundred futures lie over one another. Each thing stands there as clearly as it is likely to pay for itself, with that chance beside it, and the library would buy 56 to 69% less electricity than a standard one. Checked against three years of an older library’s bills, the chance that the fourth heat pump pays for itself falls from 24% to 8%, and it fades; the library would now buy 61 to 69% less. Five rows of panels, two layers of insulation and three heat pumps are left. The panels fly up onto the roof, the insulation onto the wall and the heat pumps to its foot. The wall gets its finish, the sun comes out over a yard with trees and a bench, and the library buys 66% less electricity; over 30 years it takes 47% less CO₂ and costs 39% less.',
		ko: '흐린 날, 비스듬히 위에서 본 작은 도서관. 앞마당에는 이 건물에 살 수 있는 것이 모두 펼쳐져 있습니다. 태양광 열 줄, 단열재 여섯 겹, 히트펌프 다섯 대입니다. 앞으로 있을 수 있는 상황 넷이 차례로 지나가고, 그때마다 본전을 뽑는 것만 남습니다. 이용자가 많으면 히트펌프가 늘고 적으면 줄며, 남는 전기가 잘 팔리면 태양광 열 줄이 다 남고 전기가 싸면 세 줄만 남습니다. 이어서 상황 100가지가 한자리에 겹칩니다. 본전을 뽑을 확률이 높은 물건일수록 또렷하게 보이고, 그 확률이 곁에 적힙니다. 전기 구매량은 표준 도서관보다 56–69% 적습니다. 운영 중인 다른 도서관의 요금 고지서 3년 치를 반영해 다시 계산하면, 넷째 히트펌프가 본전을 뽑을 확률이 24%에서 8%로 떨어져 흐려지고, 전기 구매량은 61–69% 적어집니다. 태양광 다섯 줄, 단열재 두 겹, 히트펌프 세 대가 남습니다. 태양광은 지붕으로, 단열재는 벽으로, 히트펌프는 벽 아래로 날아가 자리를 잡습니다. 벽이 마감되고 나무와 벤치가 있는 뜰에 해가 듭니다. 전기 구매량은 표준 도서관보다 66% 적고, 30년간 CO₂ 배출량은 47%, 총비용은 39% 적습니다.'
	}
} satisfies Partial<Record<Trial, Text>>;

/** what a trial version of a scene shows (scenes.ts `Trial`; '' is the default) */
const trialLabel: Partial<Record<SceneId, Partial<Record<Trial, Text>>>> = {
	prob: PROB,
	ai: every(AI, AI_A)
};
/** The same, where the story goes with the reader's scroll (scenes.ts `tells`): told once, to its end, and not round and round.
 *  (Those that are told alike either way have none.) */
const once: Partial<Record<SceneId, Partial<Record<Trial, Text>>>> = {
	prob: {
		a: {
			en: 'Two white houses in a field on a clear day. As a forecast looks further ahead, day by day up to five, the picture divides into upright strips, one for each run of the forecast, and every strip turns to the weather its run brings: clear, cloudy, rain or snow. The strips slide together by weather, and the four stand side by side, each as wide as it is likely, with its name and chance written in its sky. Then the day comes nearer and the widths shift. Once rain or snow is as likely as not, wooden shutters close over the windows of the houses. On the day before, snow has about six tenths of the picture, and the other three still stand beside it.',
			ko: '맑은 날, 들판에 선 흰 집 두 채. 예보가 하루씩 닷새 뒤까지 멀어지면서 화면이 예보의 계산 수만큼 세로 조각으로 나뉘고, 조각마다 제 계산이 내놓은 날씨로 바뀝니다. 맑은 하늘, 구름, 비, 눈입니다. 조각들은 같은 날씨끼리 모여, 네 날씨가 저마다 일어날 확률만큼 폭을 차지하고 나란히 섭니다. 그 하늘에 이름과 확률이 적힙니다. 이어서 그날이 가까워지며 폭이 바뀝니다. 비나 눈이 올 확률이 절반에 이르면 두 집의 창에 나무 덧문이 닫힙니다. 하루 전에는 눈이 화면의 열에 여섯쯤을 차지하고, 나머지 셋도 아직 곁에 남아 있습니다.'
		}
	},
	ai: {
		s2: {
			en: 'Two buildings across an empty paved square on an overcast day: an old limestone building on the left, a new white one on the right. Over the old one stands that it has been measured for 10 years. In it a day passes: its windows light up from the left, the lower floors first. Once they are lit, it stands over the new one that after 3 days its energy forecast is off by 15%. The old one’s windows go out from the top right, and a few rooms stay lit late. Then slab after slab of the paving at its foot brightens, as if in sunlight, and the brightness goes from slab to slab across the square to the new building, whose windows have been dark. A day passes in both at once: the new building’s windows light up as fully as the old one’s and in the same habit, from the left, the lower floors first, and go out from the top right. As they light up, the new building’s energy forecast comes closer, with what was learnt from the old one: it is off by 9%. In the evening the same few rooms are lit in each.',
			ko: '흐린 날, 빈 광장을 사이에 둔 두 건물. 왼쪽은 오래된 석회암 건물, 오른쪽은 새 흰 건물입니다. 오래된 건물 위에는 재어 온 지 10년이라고 적혀 있고, 그 건물에서 하루가 지납니다. 창이 왼쪽 아래층부터 켜지고, 다 켜지면 사흘 잰 새 건물 위에 에너지 예측이 빗나가는 폭 15%라고 적힙니다. 오래된 건물의 창은 오른쪽 위층부터 꺼지고, 방 몇 개는 늦게까지 켜져 있습니다. 이어서 그 발치의 바닥 판석이 한 장씩 볕이 든 듯 밝아지고, 그 밝음이 판석에서 판석으로 광장을 건너 창이 어둡던 새 건물에 닿습니다. 그러면 두 건물에 하루가 함께 지나갑니다. 새 건물의 창이 오래된 건물만큼 환하게, 같은 버릇대로 왼쪽 아래층부터 켜지고 오른쪽 위층부터 꺼집니다. 창이 켜지는 동안, 오래된 건물에서 배운 것 덕에 새 건물의 에너지 예측이 빗나가는 폭이 9%로 줄어듭니다. 저녁에는 두 곳 모두 같은 자리의 방 몇 개가 켜져 있습니다.'
		},
		t2: {
			en: 'A long, low limestone building at the far edge of a still reflecting pool, seen square on from just above the water. The building’s windows are dark, but in its reflection, its digital twin, lights come on in half of the rooms, pale, in one arrangement after another, as many windows each time, and under it stand the name of the arrangement and the heat it is forecast to take: rooms scattered over the building, 263 kWh; two floors, its lower ones, 205; one end of it, all its floors, 188. That one takes the least and is kept. Its light turns warm, floor after floor up to the water line, and goes on at the same pace up the real building, in the same rooms, where the heat measured counts up to 193 kWh, close to the forecast.',
			ko: '잔잔한 반사 연못 끝에 선 길고 낮은 석회석 건물을 물 바로 위에서 정면으로 본 모습. 건물의 창은 어두운데, 물에 비친 건물, 곧 디지털 트윈에 먼저 불이 들어옵니다. 절반의 방에 옅은 빛이 켜지며 배치를 하나씩 시험합니다. 켜지는 창의 수는 배치마다 같고, 그 아래에 배치의 이름과 그 배치로 들 난방열의 예측이 함께 적힙니다. 건물 곳곳에 흩어진 방이면 263kWh, 아래 두 층이면 205kWh, 한쪽 끝의 모든 층이면 188kWh입니다. 가장 적게 드는 이 배치가 남습니다. 그 빛이 층층이 수면까지 따뜻하게 바뀌고, 같은 걸음으로 실제 건물의 같은 방들을 1층부터 밝히며 올라갑니다. 실제로 잰 난방열은 193kWh까지 올라가 예측과 가깝습니다.'
		},
		t3: {
			en: 'A long, low limestone building at the far edge of a still reflecting pool, seen square on from just above the water. The building’s windows are dark, but its reflection, its digital twin, shows how warm the rooms behind them are, in a warm colour that is deepest where people are and gone where a room is cold. It tries out where the same number of people might be, half of the rooms in use each time, and under it stands the heating forecast for that: spread out over the building, 263 kWh, the whole front lukewarm with heat lost to the empty rooms between; on its two lower floors, 205; at one end of it, 188, that end deep and the rest cold. That one takes the least and is kept. Then the real building follows: in the same rooms, floor after floor from the ground up, the lights come on as people move in, and the heating measured counts up to 193 kWh, close to the forecast.',
			ko: '잔잔한 반사 연못 끝에 선 길고 낮은 석회석 건물을 물 바로 위에서 정면으로 본 모습. 건물의 창은 어두운데, 물에 비친 건물, 곧 디지털 트윈에는 창 뒤의 방이 얼마나 따뜻한지가 따뜻한 색으로 비칩니다. 사람이 있는 방에서 가장 짙고 찬 방에서는 색이 없습니다. 트윈은 같은 수의 사람이 어디에 있으면 좋을지를 하나씩 시험합니다. 쓰는 방은 매번 절반이고, 그 아래에 난방 예측이 적힙니다. 건물 곳곳에 흩어지면 263kWh로, 사이사이 빈방으로 열이 새어 정면 전체가 미지근합니다. 아래 두 층에 모이면 205kWh, 한쪽 끝에 모이면 188kWh이고, 그때는 그 끝만 짙고 나머지는 차갑습니다. 가장 적게 드는 이 배치가 남습니다. 이어서 실제 건물이 따라갑니다. 사람이 들어온 같은 방들에 1층부터 층층이 불이 켜지고, 실제로 잰 난방열은 193kWh까지 올라가 예측과 가깝습니다.'
		}
	},
	env: {
		'': {
			en: 'A street between two mid-rise buildings, with the wind drawn as fine threads of smoke across the sky. At first it blows across the street: the threads pass over the roofs side by side, the air between the buildings stays, warm, turning slowly on itself, and the rooms behind the open windows of the top floor are warm too. Then the wind turns to blow along the street. The threads bend one after another, until the whole sky runs to the far end of the street, and the warm air is pushed out. A few threads come down over the roof and go in by the open windows, and room after room the warmth goes. What it feels like in the street goes from 30° to 27°, and in the rooms from 28° to 24°.',
			ko: '중층 건물 사이의 길. 하늘에 바람이 가는 연기 실로 그려집니다. 처음에는 바람이 길을 가로질러 붑니다. 실은 나란히 지붕 위를 지나고, 건물 사이의 공기는 따뜻한 채로 남아 천천히 맴돌고, 맨 위층의 열린 창 안쪽 방도 덥습니다. 이어서 바람이 길을 따라 부는 쪽으로 돕니다. 실이 차례로 휘어 온 하늘이 길 끝으로 달리고, 따뜻한 공기는 길 밖으로 밀려 나갑니다. 실 몇 올은 지붕 앞으로 내려와 열린 창으로 들고, 방마다 차례로 더운 기운이 걷힙니다. 길의 체감 온도는 30°에서 27°로, 방은 28°에서 24°로 내려갑니다.'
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
