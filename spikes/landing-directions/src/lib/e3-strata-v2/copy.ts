// The words this site adds to the shared ones (src/lib/site/copy.ts): what each scene shows, for
// readers who cannot see it, and the few lines of the landing. Written for this site; the notes
// (notes/e3-strata-v2.md) list them.
import type { Lang, Text } from '#lib/site/topics.js';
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
		en: 'A terraced building. A grey band of one width runs down its terraces, the energy; the red core inside it, the exergy, narrows at every step, from electricity at the top to none at the ground.',
		ko: '계단처럼 물러나는 건물. 같은 폭의 회색 띠(에너지)가 테라스를 따라 내려오고, 그 안의 붉은 심(엑서지)이 단마다 가늘어져 맨 위의 전기에서 땅에 이르면 사라집니다.'
	},
	renew: {
		en: 'Houses with solar roofs above a cut-away ground. Short boreholes under each share one pipe; the ground warms under some and cools under others.',
		ko: '태양광 지붕을 얹은 집들과 그 아래 잘라 보인 땅. 집마다 짧은 보어홀이 하나의 배관을 나눠 쓰고, 땅은 어떤 집 아래에서 따뜻해지고 어떤 집 아래에서 식습니다.'
	},
	env: {
		en: 'A street between mid-rise buildings. Wind passes over the roofs and warm air rises out of the street, coloured from cool to warm.',
		ko: '중층 건물 사이의 길. 바람이 지붕 위를 지나고, 길에서 따뜻한 공기가 올라옵니다. 찬 공기에서 따뜻한 공기까지 색으로 보입니다.'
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
		en: 'Two buildings across an empty paved square on an overcast day: an old limestone building on the left, a new white one on the right. In the old building a day passes and another begins: its windows light up from the left, the lower floors first, go out from the top right, and a few rooms stay lit late. With the second morning, slab after slab of the paving at its foot brightens, as if in sunlight. The brightness goes from slab to slab across the square to the new building, whose windows have been dark, and they light up as fully as the old building’s and in the same habit, from the left, the lower floors first. Evening and morning then pass in both buildings at once, the same few rooms lit late in each.',
		ko: '흐린 날, 빈 광장을 사이에 둔 두 건물. 왼쪽은 오래된 석회암 건물, 오른쪽은 새 흰 건물입니다. 오래된 건물에서 하루가 지나고 또 하루가 시작됩니다. 창은 왼쪽 아래층부터 켜지고 오른쪽 위층부터 꺼지며, 방 몇 개는 늦게까지 켜져 있습니다. 둘째 날 아침이 되면 건물 발치의 바닥 판석이 한 장씩 볕이 든 듯 밝아집니다. 그 밝음이 판석에서 판석으로 광장을 건너 새 건물에 닿습니다. 어둡던 새 건물의 창이 오래된 건물만큼 환하게, 같은 버릇대로 왼쪽 아래층부터 켜집니다. 이어서 두 건물에 저녁과 아침이 함께 지나가고, 두 곳 모두 같은 자리의 방들이 늦게까지 켜져 있습니다.'
	},
	t2: {
		en: 'A long, low limestone building at the far edge of a still reflecting pool, seen square on from just above the water. The building’s windows are dark, but in its reflection, its digital twin, lights come on in half of the rooms, pale, in one arrangement after another, as many windows each time, and under it stands the heat each would take: scattered over the building, 263 kWh; its two lower floors, 205; one end of it, all its floors, 188. That one is kept. Its light turns warm, floor after floor up to the water line, and goes on at the same pace up the real building, in the same rooms, where the heat measured counts up to 193 kWh. Then both go dark, and the reflection tries again for a milder day that needs fewer rooms: 186, 155, and at the building’s other end 128, against 125 measured.',
		ko: '잔잔한 반사 연못 끝에 선 길고 낮은 석회석 건물을 물 바로 위에서 정면으로 본 모습. 건물의 창은 어두운데, 물에 비친 건물, 곧 디지털 트윈에 먼저 불이 들어옵니다. 절반의 방에 옅은 빛이 켜지며 배치를 하나씩 시험합니다. 켜지는 창의 수는 배치마다 같고, 그 아래에 배치마다 들 난방열이 적힙니다. 건물 곳곳에 흩으면 263kWh, 아래 두 층에 모으면 205kWh, 한쪽 끝의 모든 층에 모으면 188kWh입니다. 가장 적게 드는 이 배치가 남습니다. 그 빛이 층층이 수면까지 따뜻하게 바뀌고, 같은 걸음으로 실제 건물의 같은 방들을 1층부터 밝히며 올라갑니다. 실제로 잰 난방열은 193kWh까지 올라가 예측과 가깝습니다. 그러고는 둘 다 어두워지고, 물에 비친 건물은 덜 춥고 방도 덜 필요한 날을 두고 다시 시험합니다. 이번에는 186kWh, 155kWh, 반대쪽 끝에 모으면 128kWh이고, 잰 값은 125kWh입니다.'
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

const GEO = {
	z1: {
		en: 'A plain three-storey concrete office building on a lawn, on an overcast day, with solar panels on its flat roof. A vertical cut passes through it and through the ground, and takes its front away: behind it are rooms with desks on every floor, a stair, and in the basement a plant room with a white heat pump and its tank. In the cut walls the insulation shows as one pale line, from the roof down the walls and on under the basement. Beside the basement, pipes run down into the soil and up again in boreholes 150 metres deep. In winter frost creeps over the lawn and the roof, and the trees lose their leaves. The rooms cool, until barely warm water comes up out of the ground and gives its heat to the heat pump. It goes back down cold, and the soil round the pipes cools. With that heat the heat pump warms the building’s own water, which goes up to the rooms, floor by floor from the lowest, until every one of them is lit warm. In summer the lawn is green again. The rooms grow hot, until the building’s water goes up to them cool, in the same order, and the heat pump hands the heat it brings back to the ground’s water, which carries it down, and the soil slowly warms. While the water runs, a slow gleam moves along the pipes. It is 8 degrees below zero outside in winter and 31 in summer. The rooms slip to 18 before the warm water reaches them and are kept at 22; in summer they climb to 28 and are brought back to 26. The soil by the pipes is at 14 degrees at first, about 11 by the end of a winter and about 19 by the end of a summer.',
		ko: '흐린 날 잔디밭 위에 선 평범한 삼 층 콘크리트 사무 건물. 평평한 지붕에는 태양광판이 놓여 있습니다. 수직 단면이 건물과 땅을 지나가며 앞쪽을 걷어 냅니다. 그 뒤로 층마다 책상이 놓인 방과 계단이 있고, 지하 기계실에는 흰 히트펌프와 탱크가 있습니다. 잘린 벽에는 지붕에서 벽을 타고 지하 바닥 밑까지 단열재가 옅은 한 줄로 이어집니다. 지하실 옆 흙 속으로는 깊이 150미터의 보어홀을 따라 관이 내려갔다가 되돌아 올라옵니다. 겨울에는 잔디와 지붕에 서리가 번지고 나무는 잎을 떨굽니다. 방은 조금씩 식습니다. 그러다 옅은 온기를 띤 물이 땅에서 올라와 히트펌프에 열을 건넵니다. 그 물은 차가워져 다시 땅으로 내려가고, 관 둘레의 흙은 식습니다. 히트펌프는 그 열로 건물 안을 따로 도는 물을 덥히고, 이 따뜻한 물이 맨 아래층부터 한 층씩 올라가 방을 모두 덥힙니다. 여름에는 잔디가 다시 푸르러집니다. 방은 더워지다가, 건물 안을 도는 물이 시원해져 같은 차례로 올라오면 서늘해집니다. 그 물이 방에서 거둔 열은 히트펌프에서 땅을 도는 물로 넘어가 보어홀을 타고 내려가고, 둘레의 흙을 천천히 데웁니다. 물이 도는 동안에는 관을 따라 느린 빛이 흐릅니다. 바깥은 겨울 영하 8도와 여름 31도 사이를 오갑니다. 실내는 따뜻한 물이 닿기 전에 18도까지 내려갔다가 22도로 돌아오고, 여름에는 28도까지 올랐다가 26도로 내려옵니다. 관 옆의 땅은 14도에서 시작해 겨울 끝에는 11도쯤으로 내려가고, 여름 끝에는 19도쯤으로 올라갑니다.'
	},
	z2: {
		en: 'A small office building and the ground under it, both cut straight through and seen face on. The three floors of rooms stand open, solar panels run along the roof, and in the basement two heat pumps and two tanks are joined by pipes to the boreholes that go down into the soil on either side. Winter comes in from the left on a flurry of snow: the sky greys, the trees lose their leaves one after another, snow settles on the lawn and the panels, and within a few seconds the whole picture is in winter, with snow still drifting down outdoors. The ground does not change. From the foot of the boreholes the pipes begin to glow a pale gold; past the heat pumps it is a deep amber, and it climbs the shaft and runs along the pipes under the ceilings, floor by floor, to a small white unit in every room, until the rooms turn warm. Then the pipes go dark, and summer comes back the same way: up the same pipes comes a pale coolness that reaches the rooms in the same order, and the building’s own warmth goes down the pipes beside them into the ground. Three readings stand against the walls: outside, between 31 degrees in summer and 8 below zero in winter; inside, between 26 and 22; and deep in the ground, always 15.',
		ko: '작은 사무 건물과 그 아래 땅을 곧게 잘라 정면에서 본 모습. 세 층의 방이 열려 보이고, 지붕에는 태양광판이 늘어서 있습니다. 지하 기계실에서는 열펌프 두 대와 탱크 두 개가 관으로 이어지고, 그 관은 양옆 흙 속으로 깊이 내려가는 보어홀까지 닿습니다. 겨울이 왼쪽에서 눈보라를 몰고 들어옵니다. 하늘이 흐려지고, 나무가 한 그루씩 잎을 떨구고, 잔디와 태양광판에 눈이 앉아 몇 초 만에 화면 전체가 겨울이 됩니다. 바깥에는 눈이 계속 흩날립니다. 땅은 그대로입니다. 보어홀 아래에서부터 관이 옅은 금빛으로 데워집니다. 열펌프를 지나면 진한 호박색이 되어 샤프트를 타고 올라가고, 층마다 천장 배관으로 퍼져 방마다 달린 작은 흰 기기에 닿으면 방이 따뜻해집니다. 그러다 관의 빛이 꺼지고 여름이 같은 길로 돌아오면, 같은 관을 따라 옅은 서늘함이 올라와 같은 차례로 방에 닿고, 건물의 열은 그 곁의 관을 타고 땅으로 내려갑니다. 벽 곁에는 온도 셋이 있습니다. 바깥은 여름 31도와 겨울 영하 8도 사이를 오가고, 실내는 여름 26도와 겨울 22도이고, 땅속은 늘 15도입니다.'
	},
	x: {
		en: 'Five pale buildings round a broad lawn, seen from a neighbouring roof on an overcast day: an office and a studio block behind, and three housing blocks, two with solar thermal collectors on their roofs and one with solar panels. The ground round them lies a little in shade, and under it the buildings’ shared heat network shows as two fine threads of light, one pale warm and one pale cool, with a faint glow spreading round them on the paving: a ring round the lawn, and a short branch climbing to each building. Heat moves along the warm thread in short dashes that brighten toward the way they go. The office and the studio, which cool all year, send their heat out along their branches, round the ring and into the homes that need it, while the cool thread carries the water back. In summer what is left over, and the collectors’ heat, crosses from the ring into the ground under the lawn; in winter it comes back out of the lawn and goes round to the homes.',
		ko: '흐린 날 이웃 건물 옥상에서 본, 넓은 잔디밭을 둘러선 밝은 건물 다섯 채. 뒤로 사무 건물과 작업동이 있고, 집 세 동 가운데 두 동은 지붕에 태양열 집열기를, 한 동은 태양광판을 얹었습니다. 건물 둘레의 땅은 조금 그늘져 있고, 그 아래로 건물들이 함께 쓰는 열망이 옅게 따뜻한 빛과 옅게 차가운 빛의 가는 실 두 가닥으로 비칩니다. 실 둘레의 바닥에는 빛이 은은히 번집니다. 잔디밭을 두른 고리가 있고, 건물마다 짧은 가지가 벽을 타고 오릅니다. 열은 따뜻한 실을 따라 짧은 토막으로 흐르고, 토막은 가는 쪽 끝이 밝습니다. 한 해 내내 냉방하는 사무 건물과 작업동의 열이 가지를 나와 고리를 돌아 그 열이 필요한 집들로 들어가고, 차가운 실은 물을 되돌려 보냅니다. 여름에는 남는 열과 집열기 열이 고리에서 잔디밭 아래 땅으로 건너가고, 겨울에는 그 열이 잔디밭에서 다시 나와 집들로 돌아갑니다.'
	},
	y: {
		en: 'Five pale buildings round a broad lawn, seen from a neighbouring roof on an overcast day: an office and a studio block behind, and three housing blocks, two with solar thermal collectors on their roofs and one with solar panels. The buildings share one heat network, which shows on the paving as a pair of fine lanes, one warm and one blue-grey: a ring round the lawn, and a short branch to each building. Where the heat is going now, from the buildings that give it to the ones that take it, the warm lane is deeper and wider, and the heat moves along it slowly in long dashes, broad at the head and thin at the tail; the rest of the network is drawn faintly. The office and the studio, which cool all year, send their heat out along their branches, round the ring and into the homes that need it, while the blue-grey lane carries the water back. In summer what is left over, and the collectors’ heat, crosses from the ring into the ground under the lawn; in winter it comes back out of the lawn and goes round to the homes, and the stressed part of the network turns with it.',
		ko: '흐린 날 이웃 건물 옥상에서 본, 넓은 잔디밭을 둘러선 밝은 건물 다섯 채. 뒤로 사무 건물과 작업동이 있고, 집 세 동 가운데 두 동은 지붕에 태양열 집열기를, 한 동은 태양광판을 얹었습니다. 건물들은 열망 하나를 함께 쓰며, 그 열망은 포장된 바닥 위에 따뜻한 빛과 청회색의 고운 줄 한 쌍으로 보입니다. 잔디밭을 두른 고리가 있고, 건물마다 짧은 가지가 이어집니다. 지금 열이 가는 길, 곧 열을 내주는 건물에서 받는 건물로 가는 길은 따뜻한 줄이 더 짙고 넓습니다. 그 길에서 열은 긴 토막으로 천천히 흐르고, 토막은 머리가 넓고 꼬리가 가늡니다. 나머지 망은 옅게 그려집니다. 한 해 내내 냉방하는 사무 건물과 작업동의 열이 가지를 나와 고리를 돌아 그 열이 필요한 집들로 들어가고, 청회색 줄은 물을 되돌려 보냅니다. 여름에는 남는 열과 집열기 열이 고리에서 잔디밭 아래 땅으로 건너가고, 겨울에는 그 열이 잔디밭에서 다시 나와 집들로 돌아가며, 짙게 드러나는 길도 함께 바뀝니다.'
	},
	r: {
		en: 'Five pale buildings round a broad lawn, seen from a neighbouring roof on an overcast day: an office and a studio block behind, and three housing blocks, two with solar thermal collectors on their roofs and one with solar panels. The buildings share one heat network, which shows on the paving as a pair of fine lanes, one warm and one blue-grey: a ring round the lawn, and a short branch to each building. Heat moves along the warm lane in short dashes that brighten toward the way they go. The office and the studio, which cool all year, send their heat out along their branches, round the ring and into the homes that need it, while the blue-grey lane carries the water back. In summer what is left over, and the collectors’ heat, crosses from the ring into the ground under the lawn; in winter it comes back out of the lawn and goes round to the homes.',
		ko: '흐린 날 이웃 건물 옥상에서 본, 넓은 잔디밭을 둘러선 밝은 건물 다섯 채. 뒤로 사무 건물과 작업동이 있고, 집 세 동 가운데 두 동은 지붕에 태양열 집열기를, 한 동은 태양광판을 얹었습니다. 건물들은 열망 하나를 함께 쓰며, 그 열망은 포장된 바닥 위에 따뜻한 빛과 청회색의 고운 줄 한 쌍으로 보입니다. 잔디밭을 두른 고리가 있고, 건물마다 짧은 가지가 이어집니다. 열은 따뜻한 줄을 따라 짧은 토막으로 흐르고, 토막은 가는 쪽 끝이 밝습니다. 한 해 내내 냉방하는 사무 건물과 작업동의 열이 가지를 나와 고리를 돌아 그 열이 필요한 집들로 들어가고, 청회색 줄은 물을 되돌려 보냅니다. 여름에는 남는 열과 집열기 열이 고리에서 잔디밭 아래 땅으로 건너가고, 겨울에는 그 열이 잔디밭에서 다시 나와 집들로 돌아갑니다.'
	},
	p: {
		en: 'A Korean neighbourhood seen from high above: low apartment blocks and a school with solar panels on their roofs, villas with solar thermal collectors, an office and shops, the school’s playing field, and two streets crossing. The buildings share one heat network under the streets. The office and the shops, which cool all year, give off their heat as grains that drift across the street and gather on the homes that need it; what is left over, and the summer heat of the collectors, goes into the ground under the playing field, which warms from its middle. In winter the stored heat rises from the field and gathers on the homes and the school, and the field cools. The streets show faintly warm or cool over the water running beneath them, and the solar panels glint white in the sun, more in summer than in winter.',
		ko: '높은 곳에서 내려다본 한국의 동네. 지붕에 태양광판을 얹은 낮은 아파트와 학교, 태양열 집열기를 얹은 빌라, 사무 건물과 상가, 학교 운동장, 그리고 엇갈리는 두 길이 보입니다. 건물들은 길 아래의 열망 하나를 함께 씁니다. 한 해 내내 냉방하는 사무 건물과 상가의 열이 알갱이가 되어 길을 건너가, 그 열이 필요한 집들에 모입니다. 남는 열과 여름의 집열기 열은 운동장 아래 땅으로 들어가, 운동장이 가운데부터 데워집니다. 겨울에는 저장한 열이 운동장에서 올라와 집과 학교에 모이고, 운동장은 식어 갑니다. 길은 그 아래를 흐르는 물을 따라 은은히 따뜻하거나 차갑게 비치고, 태양광 지붕은 햇빛에 하얗게 반짝입니다. 반짝임은 여름에 많고 겨울에 적습니다.'
	},
	n: {
		en: 'A house on its lawn, on a block of ground seen from above at three quarters; toward their foot and their edges the cut faces come apart into fine grains. Boreholes go down through the ground, two in the front cut and one in the side, each with its pipe loop, and pipes under the lawn join them to the heat pump in the house. In summer the house puts its heat into the ground: the pipes run warm and warm grains gather round each borehole. In winter it takes the heat back: the pipes run cool, cool grains gather, and frost settles on the lawn. The ground answers later than the season, the change spreading outwards from each borehole, and loose grains drift slowly off the faces and fade.',
		ko: '잔디밭 위의 집과 그 아래 땅 덩어리를 위에서 비스듬히 본 모습. 땅의 잘린 면은 아래와 가장자리로 갈수록 고운 알갱이로 흩어집니다. 보어홀이 땅속으로 내려가는데, 둘은 앞 단면에, 하나는 옆 단면에 있고, 저마다 U자 관이 들어 있습니다. 잔디 아래의 관이 이들을 집 안의 히트펌프와 잇습니다. 여름에는 집의 열을 땅에 넣어 관이 따뜻한 색으로 흐르고, 보어홀 둘레에 따뜻한 알갱이가 모입니다. 겨울에는 그 열을 꺼내 써 관이 찬 색으로 흐르고, 찬 알갱이가 모이며 잔디에 서리가 내립니다. 땅은 계절보다 늦게 답하고, 그 변화는 보어홀에서 바깥으로 번져 나갑니다. 흩어진 알갱이는 잘린 면에서 천천히 떨어져 나와 옅어집니다.'
	},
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
	i: {
		en: 'A house cut open beside its lawn, standing on a block of ground drawn in the same view. A pipe runs from the heat pump in the house under the lawn to two deep boreholes. In summer the rooms cool and the ground round each borehole warms; in winter the rooms warm and the ground cools. The ground answers late and spreads the change outwards, and the boreholes go on down out of sight.',
		ko: '잔디밭 옆에 잘라 연 집과, 같은 시점으로 그린 땅 덩어리. 집 안의 히트펌프에서 나온 관이 잔디밭 아래로 이어져 깊은 보어홀 둘로 내려갑니다. 여름에는 방이 시원해지고 보어홀 둘레의 땅이 데워지며, 겨울에는 방이 따뜻해지고 땅이 식습니다. 땅은 늦게 답하며 그 변화를 바깥으로 넓게 퍼뜨리고, 보어홀은 보이지 않는 깊이까지 이어집니다.'
	},
	j: {
		en: 'A house and its lawn on a block of ground drawn in the same view, the lawn opened over a shallow trench with two coiled pipes along its floor. Fine lines of equal temperature ring the coils and run through the cut faces of the ground: warm in summer, when the house puts its heat into the ground, cool in winter, when it takes it back, the outer lines turning later than the inner ones.',
		ko: '같은 시점으로 그린 땅 덩어리 위의 집과 잔디밭. 잔디밭을 얕은 도랑으로 열어, 그 바닥에 둥글게 감은 관 두 줄을 놓았습니다. 같은 온도를 잇는 가는 선들이 관을 둘러싸고 땅의 잘린 면을 지납니다. 집의 열을 땅에 넣는 여름에는 따뜻한 색, 그 열을 꺼내 쓰는 겨울에는 찬 색이고, 바깥 선은 안쪽 선보다 늦게 바뀝니다.'
	},
	k: {
		en: 'A house on a lawn, seen from above at the corner of a block of ground cut away beneath it. Boreholes go down through the ground, two in the front cut and one in the side, each with its pipe loop, and pipes under the lawn join them to the house. In summer the pipes run orange as the house puts its heat into the ground, and the cut faces warm round each borehole; in winter they run blue as it takes the heat back, the ground cools round them, and frost settles on the lawn. Each season’s warmth or cold spreads out slowly from the boreholes, later than the season.',
		ko: '잔디밭 위의 집과, 그 아래 모서리를 잘라 보인 땅 덩어리를 위에서 비스듬히 본 모습. 보어홀이 땅속으로 내려가는데, 둘은 앞 단면에, 하나는 옆 단면에 있고, 저마다 U자 관이 들어 있습니다. 잔디 아래의 관이 이들을 집과 잇습니다. 여름에는 집의 열을 땅에 넣어 관이 주황으로 흐르고, 단면의 땅이 보어홀 둘레부터 데워집니다. 겨울에는 그 열을 꺼내 써 관이 파랗게 흐르고, 둘레의 땅이 식으며 잔디에 서리가 내립니다. 계절의 온기와 냉기는 계절보다 늦게, 보어홀에서 천천히 번져 나갑니다.'
	},
	m: {
		en: 'A house and its plot of ground in the low evening sun, cut by one vertical section like an architectural model: the cut opens its rooms and goes on down through the layers of the ground, and a second cut opens the plot’s corner. From the heat pump in the plant room, pipes go down under the lawn and along the cuts to three boreholes that go on down out of sight, each with its U-tube. In summer the rooms cool, the pipes fill with amber from the house down, and the ground round each borehole warms; in winter the rooms warm, the pipes run blue, the ground cools and frost settles on the lawn. The ground answers later than the season and spreads each change outwards.',
		ko: '낮은 저녁 해 아래의 집과 그 땅을 건축 단면 모형처럼 하나의 수직 단면으로 자른 모습. 단면은 집의 방들을 열고 그대로 땅의 지층까지 내려가며, 또 하나의 단면이 땅의 모서리를 엽니다. 기계실의 히트펌프에서 나온 관이 잔디 아래로 내려가 단면을 따라 보어홀 셋에 닿고, U자 관이 든 보어홀은 보이지 않는 깊이까지 이어집니다. 여름에는 방이 시원해지고 관이 집에서부터 호박색으로 차오르며 보어홀 둘레의 땅이 데워집니다. 겨울에는 방이 따뜻해지고 관이 파랗게 흐르며 땅이 식고 잔디에 서리가 내립니다. 땅은 계절보다 늦게 답하며 그 변화를 바깥으로 퍼뜨립니다.'
	},
	o: {
		en: 'A small block of a city neighbourhood seen from above on an overcast day, its ground cut along the street and round the corner like a section model, the cuts going on down through the layers of the ground. Along the street stand three small houses, behind them a low block of flats, at the corner a park with a playground, and on the corner’s cut an office opened to show its floors and, in its basement, a heat pump. Solar water heaters stand on the houses and on half of the flats; photovoltaic panels on the office and on the other half. A pair of pipes, a warm one over a cool one, runs under the street along the cut and round the corner into the office’s heat pump, with short branches toward the houses and the flats; under the park, boreholes go down from them through the ground. The office cools its floors and gives their heat to the pipes, and a thin white line from its photovoltaic roof down to its heat pump brightens now and then. The houses take heat from the pipes, most in winter, and the foot of each glows warm; in summer the solar water heaters glow and give heat back. The pipes are strongest between the buildings that give heat and those that take it. In summer the heat left over goes down the boreholes and the ground round them warms; in winter it is taken back: the ground cools from the boreholes outwards while the summer’s warmth is still round them, and frost lies on the park.',
		ko: '흐린 날 위에서 내려다본 도시 동네의 작은 블록. 땅을 거리와 모퉁이를 따라 단면 모형처럼 잘라, 잘린 면이 지층을 지나 아래로 이어집니다. 거리를 따라 작은 집 셋이 서 있고, 그 뒤에 낮은 아파트가, 모퉁이에 놀이터가 있는 공원이 있습니다. 모퉁이 단면에 선 사무동은 잘려 열려 층들이 보이고, 지하 기계실에 히트펌프가 있습니다. 집들과 아파트의 절반에는 태양열 집열기가, 사무동과 아파트의 나머지 절반에는 태양광 패널이 있습니다. 따뜻한 관과 그 아래 차가운 관, 한 쌍의 관이 거리 아래 단면을 따라 지나 모퉁이를 돌아 사무동의 히트펌프에 닿고, 집들과 아파트 쪽으로 짧은 가지를 냅니다. 공원 아래에서는 그 관에서 보어홀이 땅속으로 내려갑니다. 사무동은 층들을 식히며 그 열을 관에 내주고, 태양광 지붕에서 히트펌프로 내려오는 가는 흰 선이 이따금 밝아집니다. 집들은 관에서 열을 받아 쓰는데 겨울에 가장 많이 쓰고, 그때 집마다 밑동이 따뜻하게 빛납니다. 여름에는 태양열 집열기가 빛나며 열을 관에 돌려줍니다. 관은 열을 내주는 건물과 받는 건물 사이에서 가장 진합니다. 여름에 남는 열은 보어홀로 내려가 그 둘레의 땅이 데워지고, 겨울에는 그 열을 다시 꺼내 씁니다. 그러면 여름의 온기가 아직 둘레에 남아 있는 동안 땅이 보어홀에서부터 바깥으로 식고, 공원에 서리가 내립니다.'
	},
	q: {
		en: 'A small block of a city neighbourhood seen from above on a pale overcast day, its ground cut along the street and round the corner like a section model, the cuts going on down through the layers of the ground. Along the street stand two small white houses, behind them a low block of flats, at the corner a park with a playground, and on the corner’s cut a concrete office opened to show its floors and, in its basement, a heat pump. Solar collectors stand on the houses and on half of the flats; photovoltaic panels on the office and on the other half. A pair of fine pipes, a warm one over a cool one, runs under the street along the cut and round the corner into the office’s heat pump, with short branches toward the houses and the flats; under the park, boreholes go down from them through the ground. The office cools its floors and gives their heat to the pipes, and a fine dark line runs from its photovoltaic roof down to its heat pump. The houses take heat from the pipes, most in winter, when a pale warm tint gathers at the foot of each; in summer the solar collectors take on that tint and give heat back. The pipes are strongest between the buildings that give heat and those that take it. In summer the heat left over goes down the boreholes and the ground round them warms; in winter it is taken back: the ground cools from the boreholes outwards while the summer’s warmth is still round them, and frost lies on the park.',
		ko: '옅게 흐린 날 위에서 내려다본 도시 동네의 작은 블록. 땅을 거리와 모퉁이를 따라 단면 모형처럼 잘라, 잘린 면이 지층을 지나 아래로 이어집니다. 거리를 따라 흰 작은 집 둘이 서 있고, 그 뒤에 낮은 아파트가, 모퉁이에 놀이터가 있는 공원이 있습니다. 모퉁이 단면에 선 콘크리트 사무동은 잘려 열려 층들이 보이고, 지하 기계실에 히트펌프가 있습니다. 집들과 아파트의 절반에는 태양열 집열판이, 사무동과 아파트의 나머지 절반에는 태양광 패널이 있습니다. 따뜻한 관과 그 아래 차가운 관, 가는 한 쌍의 관이 거리 아래 단면을 따라 지나 모퉁이를 돌아 사무동의 히트펌프에 닿고, 집들과 아파트 쪽으로 짧은 가지를 냅니다. 공원 아래에서는 그 관에서 보어홀이 땅속으로 내려갑니다. 사무동은 층들을 식히며 그 열을 관에 내주고, 태양광 지붕에서 히트펌프로 가는 가늘고 짙은 선이 내려옵니다. 집들은 관에서 열을 받아 쓰는데 겨울에 가장 많이 쓰고, 그때 집마다 밑동에 옅은 따뜻한 빛깔이 고입니다. 여름에는 태양열 집열판이 그 빛깔을 띠며 열을 관에 돌려줍니다. 관은 열을 내주는 건물과 받는 건물 사이에서 가장 진합니다. 여름에 남는 열은 보어홀로 내려가 그 둘레의 땅이 데워지고, 겨울에는 그 열을 다시 꺼내 씁니다. 그러면 여름의 온기가 아직 둘레에 남아 있는 동안 땅이 보어홀에서부터 바깥으로 식고, 공원에 서리가 내립니다.'
	},
	v: {
		en: 'A small block of a city neighbourhood seen from above on a pale overcast day, its ground cut along the street and round the corner like a section model, the cuts going on down through the layers of the ground. Along the street stand two small white houses, behind them a low block of flats, at the corner a park with a playground, and on the corner’s cut a concrete office opened to show its floors and, in its basement, a heat pump. Solar collectors stand on the houses and on half of the flats; photovoltaic panels on the office and on the other half. The soil of the cuts lies a shade darker, and a pair of fine pipes drawn as pale light, a warm one over a cool one, runs under the street along the cut and round the corner into the office’s heat pump, with short branches toward the houses and the flats; under the park, boreholes go down from them through the ground, their pipes faint lines of light. The office cools its floors and gives their heat to the pipes, and a fine dark line runs from its photovoltaic roof down to its heat pump. The houses take heat from the pipes, most in winter, when a pale warm tint gathers at the foot of each; in summer the solar collectors take on that tint and give heat back. The pipes are strongest between the buildings that give heat and those that take it. In summer the heat left over goes down the boreholes and the ground round them warms; in winter it is taken back: the ground cools from the boreholes outwards while the summer’s warmth is still round them, and frost lies on the park.',
		ko: '옅게 흐린 날 위에서 내려다본 도시 동네의 작은 블록. 땅을 거리와 모퉁이를 따라 단면 모형처럼 잘라, 잘린 면이 지층을 지나 아래로 이어집니다. 거리를 따라 흰 작은 집 둘이 서 있고, 그 뒤에 낮은 아파트가, 모퉁이에 놀이터가 있는 공원이 있습니다. 모퉁이 단면에 선 콘크리트 사무동은 잘려 열려 층들이 보이고, 지하 기계실에 히트펌프가 있습니다. 집들과 아파트의 절반에는 태양열 집열판이, 사무동과 아파트의 나머지 절반에는 태양광 패널이 있습니다. 단면의 흙은 한 톤 어둡게 가라앉고, 옅은 빛으로 그린 가는 한 쌍의 관, 따뜻한 관과 그 아래 차가운 관이 거리 아래 단면을 따라 지나 모퉁이를 돌아 사무동의 히트펌프에 닿고, 집들과 아파트 쪽으로 짧은 가지를 냅니다. 공원 아래에서는 그 관에서 보어홀이 땅속으로 내려가고, 그 속의 관도 가는 빛의 선입니다. 사무동은 층들을 식히며 그 열을 관에 내주고, 태양광 지붕에서 히트펌프로 가는 가늘고 짙은 선이 내려옵니다. 집들은 관에서 열을 받아 쓰는데 겨울에 가장 많이 쓰고, 그때 집마다 밑동에 옅은 따뜻한 빛깔이 고입니다. 여름에는 태양열 집열판이 그 빛깔을 띠며 열을 관에 돌려줍니다. 관은 열을 내주는 건물과 받는 건물 사이에서 가장 진합니다. 여름에 남는 열은 보어홀로 내려가 그 둘레의 땅이 데워지고, 겨울에는 그 열을 다시 꺼내 씁니다. 그러면 여름의 온기가 아직 둘레에 남아 있는 동안 땅이 보어홀에서부터 바깥으로 식고, 공원에 서리가 내립니다.'
	},
	w: {
		en: 'A small block of a city neighbourhood seen from above on a pale overcast day, its ground cut along the street and round the corner like a section model, the cuts going on down through the layers of the ground. Along the street stand two small white houses, behind them a low block of flats, at the corner a park with a playground, and on the corner’s cut a concrete office opened to show its floors and, in its basement, a heat pump. Solar collectors stand on the houses and on half of the flats; photovoltaic panels on the office and on the other half. As the scene comes in, the network draws itself: first the boreholes under the park, down from their tops, then a pair of fine pipes edged in pale, a warm one over a cool one, out from them under the street along the cut and round the corner into the office’s heat pump, with short branches toward the houses and the flats; each building lights up as its branch reaches it. In each borehole the pipe’s two legs are a pair, one warm and one cool, the fluid going down and coming back, and long slow pulses run along the warm pipe in the way the heat goes. The office cools its floors and gives their heat to the pipes, and a fine dark line runs from its photovoltaic roof down to its heat pump. The houses take heat from the pipes, most in winter, when a pale warm tint gathers at the foot of each; in summer the solar collectors take on that tint and give heat back. The pipes are strongest between the buildings that give heat and those that take it. In summer the heat left over goes down the boreholes and the ground round them warms; in winter it is taken back: the ground cools from the boreholes outwards while the summer’s warmth is still round them, and frost lies on the park.',
		ko: '옅게 흐린 날 위에서 내려다본 도시 동네의 작은 블록. 땅을 거리와 모퉁이를 따라 단면 모형처럼 잘라, 잘린 면이 지층을 지나 아래로 이어집니다. 거리를 따라 흰 작은 집 둘이 서 있고, 그 뒤에 낮은 아파트가, 모퉁이에 놀이터가 있는 공원이 있습니다. 모퉁이 단면에 선 콘크리트 사무동은 잘려 열려 층들이 보이고, 지하 기계실에 히트펌프가 있습니다. 집들과 아파트의 절반에는 태양열 집열판이, 사무동과 아파트의 나머지 절반에는 태양광 패널이 있습니다. 장면이 들어오면 관망이 스스로 그려집니다. 먼저 공원 아래 보어홀이 위에서부터 내려가고, 이어 옅은 테두리를 두른 가는 한 쌍의 관, 따뜻한 관과 그 아래 차가운 관이 거기서 거리 아래 단면을 따라 뻗어 모퉁이를 돌아 사무동의 히트펌프에 닿고, 집들과 아파트 쪽으로 짧은 가지를 냅니다. 건물마다 가지가 닿으면 불이 들어옵니다. 보어홀마다 U자 관의 두 다리는 내려가는 것과 올라오는 것, 따뜻한 것과 찬 것의 한 쌍이고, 따뜻한 관을 따라 길고 느린 맥이 열이 가는 쪽으로 흐릅니다. 사무동은 층들을 식히며 그 열을 관에 내주고, 태양광 지붕에서 히트펌프로 가는 가늘고 짙은 선이 내려옵니다. 집들은 관에서 열을 받아 쓰는데 겨울에 가장 많이 쓰고, 그때 집마다 밑동에 옅은 따뜻한 빛깔이 고입니다. 여름에는 태양열 집열판이 그 빛깔을 띠며 열을 관에 돌려줍니다. 관은 열을 내주는 건물과 받는 건물 사이에서 가장 진합니다. 여름에 남는 열은 보어홀로 내려가 그 둘레의 땅이 데워지고, 겨울에는 그 열을 다시 꺼내 씁니다. 그러면 여름의 온기가 아직 둘레에 남아 있는 동안 땅이 보어홀에서부터 바깥으로 식고, 공원에 서리가 내립니다.'
	},
	l: {
		en: 'A house on a lawn, seen from above at the corner of a block of ground cut away beneath it. Below the topsoil the cut gives way to a drawing of the same ground: its strata as fine lines along the two faces, four boreholes with their pipe loops going down, one of them inside the block, and round each, on the faces, lines of equal temperature. In summer the pipes run orange and warm lines gather round them; in winter they run blue, cold lines gather instead, frost settles on the lawn, and the last season’s lines move slowly outwards.',
		ko: '잔디밭 위의 집과, 그 아래 모서리를 잘라 보인 땅 덩어리를 위에서 비스듬히 본 모습. 겉흙 아래에서 단면은 같은 땅을 그린 선화로 바뀝니다. 두 단면을 따라 지층이 가는 선으로 이어지고, U자 관이 든 보어홀 넷이 내려가며, 그 가운데 하나는 덩어리 안쪽에 있습니다. 단면 위 보어홀마다 둘레에는 온도가 같은 곳을 잇는 선들이 있습니다. 여름에는 관이 주황으로 흐르고 따뜻한 선들이 관 둘레에 모입니다. 겨울에는 관이 파랗게 흐르고 차가운 선들이 대신 모이며 잔디에 서리가 내립니다. 지난 계절의 선들은 천천히 바깥으로 물러납니다.'
	}
};

/** every letter of the address, each the label of the version it draws: a letter the scene has not drawn is drawn as `a` */
const every = (drawn: Partial<Record<Exclude<Trial, ''>, Text>>, a: Text): Record<Trial, Text> =>
	Object.fromEntries([['', a], ...TRIAL_LETTERS.map((l) => [l, drawn[l] ?? a])]) as Record<Trial, Text>;
const PROB = {
	a: {
		en: 'Two white houses in a field, one view in four weathers at once. Clear sky, cloud, rain and snow stand side by side, each as wide as it is likely, with its name and chance written in its sky; above them stands how many days ahead the forecast looks. As the day comes nearer the widths shift, until one weather has the whole picture. When rain or snow is as likely as not, wooden shutters close over the windows of the houses. From that day the next forecast sets out: the picture divides into upright strips, one for each run of the forecast, every strip turns to the weather its run brings, and the strips slide together by weather.',
		ko: '들판에 선 흰 집 두 채. 한자리에서 본 풍경 하나에 네 날씨가 함께 있습니다. 맑은 하늘, 구름, 비, 눈이 저마다 일어날 확률만큼 폭을 차지하고, 그 하늘에 이름과 확률이 적힙니다. 왼쪽 위에는 며칠 뒤의 예보인지 적힙니다. 그날이 가까워질수록 폭이 바뀌다가 한 날씨가 화면을 다 채웁니다. 비나 눈이 올 확률이 절반에 이르면 두 집의 창에 나무 덧문이 닫힙니다. 그날에서 다음 예보가 시작됩니다. 화면이 예보의 계산 수만큼 세로 조각으로 나뉘고, 조각마다 제 계산이 내놓은 날씨로 바뀐 뒤, 같은 날씨끼리 모입니다.'
	}
} satisfies Partial<Record<Trial, Text>>;

const EXERGY = {
	a: {
		en: 'A terraced concrete building as night falls. Same energy, less exergy: one after another, from the top down, the four concrete bands along its terraces begin to glow red, as if heated through. The top one, electricity, comes on all at once, then heat at 90, 45 and 22 °C, spreading slowly along each band. Each glows as strongly as the share of its energy that is exergy: 100, 22, 11 and 4%, the last like a dying ember. The base the building stands on, at 10 °C like the air outside, has 0% and stays dark.',
		ko: '저녁이 내리는 계단꼴 콘크리트 건물. 같은 에너지라도 남은 엑서지는 다릅니다. 테라스를 따라 두른 콘크리트 띠 넷이 속까지 달궈진 듯 위에서부터 하나씩 붉게 빛납니다. 맨 위의 전기는 한 번에 켜지고, 그 아래 90 °C, 45 °C, 22 °C의 열은 띠를 따라 천천히 번집니다. 띠의 빛은 그 에너지 가운데 엑서지가 차지하는 몫만큼 셉니다. 위에서부터 100 · 22 · 11 · 4%이고, 마지막 띠는 꺼져 가는 숯처럼 붉은 기만 남습니다. 건물을 받친 기단은 바깥과 같은 10 °C이고, 0%라 어둡습니다.'
	}
} satisfies Partial<Record<Trial, Text>>;

const ENV = {
	a: {
		en: 'A street between two mid-rise buildings, with the wind drawn as fine threads of smoke across the sky. At first it blows across the street: the threads pass over the roofs side by side, and the air between the buildings stays, warm, turning slowly on itself. Then the wind turns to blow along the street. The threads bend one after another, until the whole sky runs to the far end of the street, and the warm air is pushed out. What it feels like in the street goes from 30° to 27°. The wind turns back, and the street grows warm again.',
		ko: '중층 건물 사이의 길. 하늘에 바람이 가는 연기 실로 그려집니다. 처음에는 바람이 길을 가로질러 붑니다. 실은 나란히 지붕 위를 지나고, 건물 사이의 공기는 따뜻한 채로 남아 천천히 맴돕니다. 이어서 바람이 길을 따라 부는 쪽으로 돕니다. 실이 차례로 휘어 온 하늘이 길 끝으로 달리고, 따뜻한 공기는 길 밖으로 밀려 나갑니다. 길의 체감 온도가 30°에서 27°로 내려갑니다. 바람이 되돌아가면 길은 다시 더워집니다.'
	}
} satisfies Partial<Record<Trial, Text>>;

/** what a trial version of a scene shows (scenes.ts `Trial`; '' is the default) */
const trialLabel: Partial<Record<SceneId, Partial<Record<Trial, Text>>>> = {
	prob: PROB,
	ai: every(AI, AI_A),
	exergy: EXERGY,
	renew: every(GEO, GEO.a),
	env: ENV
};
/** what a scene shows as it is drawn, wherever it stands: a trial version its own way */
export const labelOf = (id: SceneId, trial: Trial = ''): Text => trialLabel[id]?.[trial] ?? sceneLabel[id];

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
