// Wording written for this site, in both languages. What the pages say about the lab itself comes
// from the shared record (#lib/site/facts.js) and the shared wording (#lib/site/copy.js).
import type { Text, TopicId } from '#lib/site/topics.js';

export const say = {
	/** the line under a name where its picture stands: what the picture shows, in one sentence. (What an area works on is
	 *  the shared `about`, for the lists that have no picture.) */
	lines: {
		probabilistic: { en: 'Weigh every way tomorrow may\u00a0go, then decide', ko: '내일의 모든 가능성을 따져 보고, 오늘 밤에 정합니다' },
		ai: { en: 'Forecast tomorrow, then change it before it comes', ko: '내일을 예측하고, 오기 전에 바꿉니다' },
		exergy: { en: 'Energy is never lost, but its usefulness is', ko: '에너지는 사라지지 않지만, 쓸모는 사라집니다' },
		renewable: { en: 'Summer heat, kept\u00a0in the ground for winter', ko: '여름의 열을 땅에 묻어 두고, 겨울에 꺼내 씁니다' },
		environment: { en: 'How the air outside becomes the\u00a0air you\u00a0breathe', ko: '바깥의 공기가 방 안의 숨이 되기까지' }
	} satisfies Record<TopicId, Text>,
	/** what each place's dots are doing, for those who cannot see the picture */
	scenes: {
		probabilistic: {
			en: 'A building across the water at night grows until it has a hundred windows. From ten in the evening a hundred threads of light run toward it, each a way the night may go: the room cools, faster if it turns bitter cold, and warms again once the heating is on. At eight every thread lights a window, amber where the room has reached 20 °C, blue where it has not. With the heating on at 6:30 only 25 of the 100 are amber; with an earlier start, at 5:00, 95 are.',
			ko: '물 건너 밤의 건물이 창 백 개를 가질 때까지 자랍니다. 밤 10시에서 빛의 가닥 백 개가 건물 쪽으로 뻗습니다. 가닥 하나가 오늘 밤이 흘러갈 수 있는 한 가지 길입니다. 방은 식다가, 몹시 추운 밤이면 더 빨리 식고, 난방이 켜지면 다시 따뜻해집니다. 아침 8시에 가닥마다 창 하나를 켭니다. 20 °C에 닿은 방은 호박색, 닿지 못한 방은 푸른색입니다. 난방을 6시 30분에 켜면 백 개 가운데 25개만 호박색이고, 5시에 켜면 95개가 호박색입니다.'
		},
		ai: {
			en: 'Buildings on a wet plaza at night. The light of their windows rises into a neural network overhead, and below it tomorrow stands up as a skyline of blue light: a tower for every hour, as tall as the power the buildings will need. The evening towers over the rest, until its top storeys fly off to the night, when cars can charge, and to noon, when hot water is made. Then the sun crosses the city, and behind it the blue towers turn into real buildings with amber windows. The evening peak is 38% lower than it would have been.',
			ko: '비에 젖은 광장에 선 밤의 건물들. 창의 빛이 머리 위 신경망으로 올라가고, 그 아래로 내일이 푸른빛의 스카이라인으로 섭니다. 탑 하나가 한 시간이고, 높이는 그 시간에 건물들이 쓸 전력입니다. 저녁이 유난히 높지만, 맨 위 층들은 전기차를 충전할 수 있는 밤과 온수를 데우는 한낮으로 날아갑니다. 이어 해가 도시를 건너가면 푸른 탑이 호박색 창이 켜진 실제 건물로 바뀝니다. 저녁 피크는 그대로 두었을 때보다 38% 낮습니다.'
		},
		exergy: {
			en: 'Fire pours out of the night sky as a waterfall. From 1,900 °C it drops in one great fall to water at 70 °C, then goes over two low steps, a radiator at 45 °C and a room at 21 °C, and lies at the foot of the buildings as a wide pool that lights their windows. Seen as heat, all of it glows alike: nine tenths have arrived. Then the same water is seen as what it can still do. It goes on falling, but the light drains out of it from the top down: white heat at the gas, scarlet at the flame, a dull brick red below the boiler, where most of it is destroyed, and grey ash in the pool and behind the windows. Of 100 parts of usefulness only 6 are left in the room.',
			ko: '밤하늘에서 불이 폭포로 쏟아집니다. 1,900 °C의 불꽃이 70 °C의 물까지 한 번에 크게 떨어지고, 낮은 단 둘, 45 °C의 방열기와 21 °C의 방을 넘어 건물들 발치에 넓은 못으로 고여 창을 밝힙니다. 열로 보면 어디나 똑같이 타오릅니다. 열에 아홉이 도착했습니다. 이어 같은 물을 아직 할 수 있는 일로 봅니다. 물은 그대로 떨어지는데 빛이 위에서부터 빠집니다. 가스에서는 백열, 불꽃에서는 선홍, 대부분이 파괴되는 보일러 아래에서는 빛을 잃은 벽돌빛, 못과 창에서는 잿빛입니다. 쓸모 100 가운데 방에 남은 것은 6입니다.'
		},
		renewable: {
			en: 'Four houses round a lawn, and the ground under it open to the eye, cold and blue after the winter. All summer the sun rains gold on the roofs, and the heat of the rooms and the roofs runs down the concrete of the houses into a round bundle of deep boreholes. The ground turns from blue to amber: in September it is at 24 °C. In autumn the sun comes down between the houses, touches the lawn and sets into the ground. Then it snows, and the houses stand blue, with frost on their windows. The same way back, the warmth climbs from the ground to the foot of every column, where a heat pump lifts it to 30 °C, and goes on up inside the columns and out along the floors, storey by storey, until every room is warm from its floor up, at 21 °C. The walls and the roofs stay blue and white: outside it is freezing. In January the ground is still at 18 °C.',
			ko: '잔디밭을 둘러싼 집 네 채와, 그 아래로 열어 보인 땅속. 겨울을 난 땅은 차고 푸릅니다. 여름 내내 햇빛이 금빛 비가 되어 지붕에 내리고, 방과 지붕의 열은 집의 콘크리트를 타고 둥글게 모인 깊은 보어홀로 내려갑니다. 땅은 푸른빛에서 호박색으로 바뀌어 9월이면 24 °C가 됩니다. 가을에는 해가 두 집 사이로 내려와 잔디에 닿고 땅속으로 집니다. 이어 눈이 내리고, 집들은 창에 서리를 두른 채 푸르게 식습니다. 땅의 온기는 같은 길로 다시 올라와 기둥마다 발치에 이르고, 히트펌프가 30 °C로 올려 줍니다. 온기가 기둥 속을 올라 바닥으로 한 층씩 번지면 방마다 바닥에서부터 데워져 21 °C가 됩니다. 벽과 지붕은 푸르고 희게 남습니다. 바깥은 영하입니다. 1월의 땅은 아직 18 °C입니다.'
		},
		environment: {
			en: 'Someone sits in a lit room at night, behind its glass. The light on the walls comes loose and turns out to be the air of the room: amber where it is warm under the ceiling, blue where the night comes in low at the window. The view draws back to the low building the room is in and a taller one beside it, and moving dots draw the wind: bright and long where it races over the roofs, dim and short where the air stands still. Warm air leaves by the upper part of the open window and cool air comes in by the lower: a roomful of fresh air every 11 minutes, where a shut window would take five hours.',
			ko: '밤에 불 켜진 방, 유리 너머에 앉은 사람. 벽에 비친 빛이 풀려나 방 안의 공기가 됩니다. 천장 밑의 따뜻한 공기는 호박색, 창 아래로 들어오는 밤공기는 푸른색입니다. 시야가 물러나면 그 방이 있는 낮은 건물과 옆의 높은 건물이 보이고, 움직이는 점이 바람을 그립니다. 지붕 위를 빠르게 지나는 곳은 밝고 길게, 공기가 고인 곳은 어둡고 짧습니다. 열린 창의 위쪽으로 더운 공기가 나가고 아래쪽으로 찬 공기가 들어옵니다. 11분마다 방 하나만큼의 새 공기가 들어오는데, 창을 닫아 두면 다섯 시간이 걸립니다.'
		}
	} satisfies Record<TopicId, Text>,
	/** what is written into the fifth place: what an instrument would read in its air, and how long the open window takes to
	 *  bring in as much of it as the room holds (a shut one lets in a fifth of that in an hour) */
	air: {
		en: {
			wind: 'wind over the roof',
			leaves: 'warm air out',
			comes: 'fresh air in at the open window',
			brief: 'fresh air in',
			speed: (n: number) => `${n.toFixed(1)}\u00a0m/s`,
			warmth: (n: number) => `${n.toFixed(0)}\u00a0°C`,
			count: (n: number) => `${n}\u00a0min`,
			brings: 'to bring in a roomful of fresh air,',
			shut: 'five hours with the window shut'
		},
		ko: {
			wind: '지붕 위의 바람',
			leaves: '나가는 더운 공기',
			comes: '열린 창으로 들어오는 새 공기',
			brief: '들어오는 새 공기',
			speed: (n: number) => `${n.toFixed(1)}\u00a0m/s`,
			warmth: (n: number) => `${n.toFixed(0)}\u00a0°C`,
			count: (n: number) => `${n}분`,
			brings: '방 하나만큼 새 공기가 들어오는 시간',
			shut: '창을 닫아 두면 다섯 시간입니다'
		}
	},
	/** what is written into the third place: what stands at each height of the water, and how much of what the gas gives
	 *  is in the room, as heat and as usefulness */
	falls: {
		en: {
			gas: 'natural gas',
			flame: 'flame, 1,900\u00a0°C',
			water: 'hot water, 70\u00a0°C',
			radiator: 'radiator, 45\u00a0°C',
			room: 'the room, 21\u00a0°C',
			outside: 'outside, 0\u00a0°C',
			/** (over the numbers beside the water: as heat, as usefulness, and what that is; and where they fall the most) */
			head: ['heat left', 'usefulness left'],
			means: 'the work it could still do',
			loss: 'most of it is destroyed\nin the boiler',
			count: ['', '%'],
			/** what the large number counts: as heat, as usefulness; that it is there, or how much there is so far down */
			of: ['of the gas’s heat', 'of the gas’s usefulness'],
			ends: ['reaches the room', 'is left'],
			/** (where the picture stands still, under it) */
			still: ['of the gas’s usefulness', 'reaches the warm room,', 'though 90% of its heat does'],
			/** the two ways to look at it */
			look: 'See the water as',
			ways: ['heat', 'usefulness']
		},
		ko: {
			gas: '도시가스',
			flame: '불꽃 1,900\u00a0°C',
			water: '온수 70\u00a0°C',
			radiator: '방열기 45\u00a0°C',
			room: '방 21\u00a0°C',
			outside: '바깥 0\u00a0°C',
			head: ['남은 열', '남은 쓸모'],
			means: '아직 할 수 있는 일',
			loss: '대부분이 보일러에서\n파괴됩니다',
			count: ['', '%'],
			of: ['가스의 열 가운데', '가스의 쓸모 가운데'],
			ends: ['방에 도착한 몫입니다', '남은 몫입니다'],
			still: ['가스의 쓸모 가운데', '따뜻한 방에 도착한 몫입니다', '열은 90%\u2060가 도착했습니다'],
			look: '물을 보는 눈',
			ways: ['열', '쓸모']
		}
	},
	/** what is written into the first place: tonight, the nights that may come, and the hour the heating comes on */
	mornings: {
		en: {
			now: 'Tonight, 22:00',
			indoors: '21\u00a0°C indoors',
			/** (how warm it still is indoors before the heating comes on) */
			mild: (c: number) => `${c}\u00a0°C if the night stays mild`,
			bitter: (c: number) => `${c}\u00a0°C if it turns bitter cold`,
			heat: (at: string) => `Heating on at ${at}`,
			slider: 'When the heating comes on',
			usual: 'as every other night',
			chosen: (n: number) => `the least energy that keeps ${n} of 100 warm`,
			late: (n: number) => `too late for ${n} of 100`,
			early: (m: number) => `${m} min more heating than it takes`,
			/** (the two words stand in the colours of the windows) */
			each: ['Each window is one possible morning, ', 'warm', ' or ', 'cold', ''],
			/** (the colours only where a phone has room for them) */
			one: ['a window for each', ': ', 'warm', ' or ', 'cold'],
			count: ['', ' of 100'],
			mean: 'possible mornings reach 20\u00a0°C by 8:00,',
			cold: (n: number) => `the other ${n} start out cold`,
			up: (n: number, at: string) => `up from ${n} with the heating on at ${at}`,
			eight: '8:00'
		},
		ko: {
			now: '오늘 밤 22:00',
			indoors: '실내 21\u00a0°C',
			mild: (c: number) => `포근한 밤이면 ${c}\u00a0°C`,
			bitter: (c: number) => `몹시 추운 밤이면 ${c}\u00a0°C`,
			heat: (at: string) => `난방 시작 ${at}`,
			slider: '난방을 켜는 시각',
			usual: '늘 켜던 시각',
			chosen: (n: number) => `100번 중 ${n}번을 따뜻하게 하는 가장 적은 에너지`,
			late: (n: number) => `100번 중 ${n}번은 늦습니다`,
			early: (m: number) => `필요보다 ${m}분 더 난방합니다`,
			each: ['창 하나가 가능한 아침 하나입니다. ', '따뜻한 아침', '과 ', '추운 아침', ''],
			one: ['창 하나가 아침 하나', ', ', '따뜻함', '과 ', '추움'],
			count: ['100번 중 ', '번'],
			mean: '내일 8시에 20\u00a0°C가 됩니다',
			cold: (n: number) => `나머지 ${n}번은 추운 아침입니다`,
			up: (n: number, at: string) => `${at}에 켰다면 ${n}번입니다`,
			eight: '8:00'
		}
	},
	/** what is written into the second place: tomorrow as it is forecast, where the evening's storeys go, and the hour it is */
	skyline: {
		en: {
			fore: ['Tomorrow, hour by hour,', 'as a neural network forecasts it'],
			night: 'Cars charge at night',
			noon: 'Hot water is made at noon',
			peak: 'The evening peak',
			else: (kw: number) => `without the plan: ${kw}\u00a0kW`,
			now: 'Now',
			slider: 'Hour of the day',
			power: (kw: number) => `${kw}\u00a0kW`,
			share: (n: number) => `${n}%`,
			/** (the two words stand in the colours of the towers) */
			each: ['Each tower is one hour,', 'forecast', ' or ', 'real'],
			mean: 'less power at the busiest hour',
			how: 'with a plan made a day ahead'
		},
		ko: {
			fore: ['내일의 전력을 한 시간씩,', '신경망이 예측한 모습'],
			night: '전기차는 밤에 충전',
			noon: '온수는 한낮에 데움',
			peak: '저녁 피크',
			else: (kw: number) => `계획이 없었다면 ${kw}\u00a0kW`,
			now: '지금',
			slider: '하루의 시각',
			power: (kw: number) => `${kw}\u00a0kW`,
			share: (n: number) => `${n}%`,
			each: ['탑 하나가 한 시간입니다.', '예측', '과 ', '실제'],
			mean: '전력이 가장 몰리는 시각에 덜 씁니다',
			how: '하루 전에 세운 계획입니다'
		}
	},
	/** the second place where a new building practises: the line under its name, what its picture shows, and what is written into it. The day of practice, how
	 *  long all of it was (`span`), and how much energy that saves (%) */
	suns: {
		en: {
			line: 'Ten thousand days of practice, before day one',
			scene: 'A new, dark building at the edge of the water, with lit neighbours on either side. The light of their windows runs through a neural network overhead and into the roof of the new one. Then a silver sun rises over it, crosses the sky and leaves its path there. Another follows, on another day of the year, then hundreds at a time, until their paths close into a dome over the building. Each is a simulated day it practises on, and storey by storey its windows light up. After ten thousand of them, 27 years, one golden sun rises: the first real day.',
			fresh: ['A new building', 'with no days of its own yet'],
			old: ['Its neighbours', 'have years of them'],
			arc: ['One ', 'silver', ' arc', 'is one simulated day'],
			gold: ['The ', 'gold', ' one', 'is its first real day'],
			practice: (n: number) => `practice day ${n.toLocaleString('en')}`,
			day: (n: number) => `day ${n.toLocaleString('en')}`,
			slider: 'Days of practice',
			span: (n: number) => (n < 45 ? `${n} ${n === 1 ? 'day' : 'days'}` : n < 548 ? `${Math.round(n / 30.4)} months` : `${Math.round(n / 365.25)} years`),
			mean: 'of practice in its first night,',
			then: (n: number, more = false) => `then comfortable ${n}% of the time from day one${more ? ',' : ''}`,
			without: (n: number) => `against ${n}% without it, in simulation`
		},
		ko: {
			line: '첫날이 오기 전에, 만 번의 하루를 연습합니다',
			scene: '물가에 새로 선 어두운 건물과 양옆의 불 켜진 이웃들. 이웃 창의 빛이 머리 위 신경망을 지나 새 건물의 지붕으로 들어갑니다. 이어 은빛 해가 떠올라 하늘을 건너며 길을 남깁니다. 다른 계절의 하루가 뒤따르고, 곧 수백 개가 함께 흘러 그 길들이 건물 위에 돔을 이룹니다. 하나하나가 이 건물이 모의실험으로 연습한 하루이고, 그때마다 창이 아래층부터 켜집니다. 그렇게 만 날, 27년을 연습한 뒤 금빛 해 하나가 떠오릅니다. 진짜 첫날입니다.',
			fresh: ['새로 문을 연 건물', '아직 겪은 날이 없습니다'],
			old: ['이웃 건물들', '여러 해를 겪었습니다'],
			arc: ['', '은빛', ' 호 하나가', '모의실험 속 하루입니다'],
			gold: ['', '금빛', ' 호가', '진짜 첫날입니다'],
			practice: (n: number) => `연습 ${n.toLocaleString('en')}일째`,
			day: (n: number) => `${n.toLocaleString('en')}일째`,
			slider: '연습한 날 수',
			span: (n: number) => (n < 45 ? `${n}일 치` : n < 548 ? `${Math.round(n / 30.4)}개월 치` : `${Math.round(n / 365.25)}년 치`),
			mean: '연습을 첫날 밤에 마치고,',
			then: (n: number, _more = false) => `첫날부터 머무는 시간의 ${n}%가 쾌적합니다`,
			without: (n: number) => `연습하지 않으면 ${n}%입니다(모의실험)`
		}
	},
	/** the second place when it is the city that teaches itself: the line under its name, what its picture shows, how many days
	 *  each building took to learn, and how few the last one needs */
	city: {
		en: {
			line: 'What one building learns, it teaches the next',
			scene: 'Buildings round a wet plaza at night. The light of all its evenings pours out of the windows on the left, a wide river of amber dots that crosses the plaza before the eye. It runs into a neural network and leaves it as fine, even threads, one for each window of the dark building in the middle, which lights up floor by floor. The first building took 180 days to learn to forecast its own tomorrow, the second 151, the third 109. Then the lesson goes from roof to roof, faster and faster, until a whole city is lit. Taught by all the others, the last building forecasts as well after one day, and what the city has learned flows back over the sky to the first.',
			learned: ['learned alone', 'taught by one', 'taught by two'],
			days: (n: number) => (n === 1 ? '1 day' : `${n} days`),
			river: 'the days it has lived',
			common: 'what all buildings have in common',
			home: ['what the city learns', 'comes back to the first'],
			took: ['to forecast tomorrow as well as', 'the first did after half a year'],
			of: (n: number) => `in a simulated city of ${n} buildings`,
			slider: 'Buildings that teach the next one',
			by: (n: number) => (n === 0 ? 'with no teacher' : n === 1 ? 'taught by one building' : `taught by ${n} buildings`)
		},
		ko: {
			line: '한 건물이 배운 것을 다음 건물에 가르칩니다',
			scene: '비에 젖은 광장에 둘러선 밤의 건물들. 왼쪽 건물의 창에서 그동안 보낸 저녁의 빛이 쏟아져 나와 호박색 점의 넓은 강이 되어 눈앞 광장을 건너갑니다. 강은 신경망으로 들어가, 가운데 어두운 건물의 창마다 하나씩 닿는 고운 가닥으로 나옵니다. 그 건물이 아래층부터 차례로 켜집니다. 첫 건물이 제 내일을 예측할 만큼 배우는 데 180일이 걸렸고, 둘째는 151일, 셋째는 109일입니다. 이어 배움이 지붕에서 지붕으로 점점 빠르게 번져 온 도시가 켜집니다. 온 도시가 가르친 마지막 건물은 하루 만에 그만큼 예측합니다. 도시가 배운 것은 하늘을 건너 첫 건물로 돌아옵니다.',
			learned: ['혼자 배울 때', '건물 한 채가 가르칠 때', '건물 두 채가 가르칠 때'],
			days: (n: number) => (n === 1 ? '하루' : `${n}일`),
			river: '건물이 보낸 나날',
			common: '건물끼리 닮은 점',
			home: ['도시가 배운 것이', '첫 건물로 돌아옵니다'],
			took: ['만에, 첫 건물이 반년 걸려 닿은', '정확도로 내일을 예측합니다'],
			of: (n: number) => `건물 ${n}채를 모의한 결과입니다`,
			slider: '다음 건물을 가르치는 건물 수',
			by: (n: number) => (n === 0 ? '가르치는 건물이 없을 때' : `건물 ${['', '한 ', '두 '][n] ?? n}채가 가르칠 때`)
		}
	},
	/** the second place when a whole city teaches a new building: the line under its name, what its picture shows, and what is
	 *  written into it */
	taught: {
		en: {
			line: 'A new building, taught by a whole city',
			scene: 'Night. A new building stands without a single light: there is no data from it yet. Across from it is one building with a year of data. That year streams out of its windows as thousands of amber and blue dots and runs through a large neural network. What the network has learned streams on into the new building, and its windows draw a forecast: the hours of tomorrow run from left to right, and the more floors are lit, the more power it will need. A line of dots shows what the day then took. At first the two are far apart. Then the city around the first building begins to teach as well, one building after another, and the lit windows settle onto the line. On its own, the new building needs 180 days to learn to forecast tomorrow’s power. Taught by one building it is as accurate after 151 days, by eight after 43, and by all forty-five after a single day. The days come from a simulated city of 46 buildings.',
			those: ['a building with a year of data', 'buildings with a year of data'],
			common: ['what the network has learned', 'what they have in common'],
			fresh: ['a new building, no data yet', 'the power it will need tomorrow'],
			day: ['forecast', 'actual'],
			hours: ['6 am', 'noon', '6 pm'],
			days: (n: number) => (n === 1 ? '1 day' : `${n} days`),
			till: (n: number) => ['to learn to forecast tomorrow’s power', n ? 'as accurately as in 180 days alone' : 'on its own'],
			of: (n: number) => `in a simulated city of ${n} buildings`,
			slider: 'Buildings that teach the new one',
			by: (n: number) => (n === 0 ? 'learning alone' : `taught by ${n} building${n === 1 ? '' : 's'}`)
		},
		ko: {
			line: '도시 전체에게 배우는 새 건물',
			scene: '밤입니다. 새 건물 한 채가 불빛 하나 없이 서 있습니다. 아직 자료가 없는 건물입니다. 맞은편에는 한 해 자료가 있는 건물이 있습니다. 그 한 해가 호박색과 푸른색 점 수천 개로 창에서 쏟아져 나와 커다란 신경망을 지납니다. 신경망이 배운 것은 새 건물로 흘러들고, 새 건물의 창이 내일을 예측해 그립니다. 하루는 왼쪽에서 오른쪽으로 가고, 전력을 많이 쓸 시간일수록 높은 층까지 켜집니다. 그날 실제로 쓴 전력은 점선으로 놓입니다. 처음에는 둘이 많이 어긋납니다. 이어 둘레의 도시도 한 채씩 가르치기 시작하면, 켜진 창이 점선에 맞아 갑니다. 새 건물이 혼자 배우면 내일 쓸 전력을 예측하기까지 180일이 걸립니다. 그만큼 정확해지는 데 한 채가 가르치면 151일, 여덟 채면 43일, 마흔다섯 채가 모두 가르치면 하루가 걸립니다. 건물 46채의 도시를 모의한 결과입니다.',
			those: ['한 해 자료가 있는 건물', '한 해 자료가 있는 건물들'],
			common: ['신경망이 배운 것', '건물끼리 닮은 점'],
			fresh: ['아직 자료가 없는 새 건물', '새 건물이 내일 쓸 전력'],
			day: ['예측', '실제'],
			hours: ['오전 6시', '정오', '오후 6시'],
			days: (n: number) => (n === 1 ? '하루' : `${n}일`),
			till: (n: number) => [n ? '혼자 180일 배운 만큼 정확하게' : '혼자 배워서', '내일 쓸 전력을 예측하기까지'],
			of: (n: number) => `건물 ${n}채의 도시를 모의한 결과`,
			slider: '새 건물을 가르치는 건물 수',
			by: (n: number) => (n === 0 ? '혼자 배울 때' : `건물 ${['', '한 ', '두 '][n] ?? n}채가 가르칠 때`)
		}
	},
	/** what is written into the fourth place: the sun in the sky and the one in the ground, the month, and how much later it warms */
	ground: {
		en: {
			sun: 'summer sun',
			core: 'the ground',
			out: 'outside',
			rooms: 'rooms',
			up: ['heat pump', (t: string) => `to ${t}`] as const,
			slider: 'Month of the year',
			months: ['April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December', 'January', 'February', 'March'],
			count: (n: number) => `${n} months`,
			later: ['later, the heat of summer', 'warms these floors'],
			shared: [(p: number) => `${p} % from the ground,`, (p: number) => `${p} % electricity for the heat pump`] as const
		},
		ko: {
			sun: '여름의 해',
			core: '땅속',
			out: '바깥',
			rooms: '방',
			up: ['히트펌프', (t: string) => `${t}로`] as const,
			slider: '한 해의 달',
			months: ['4월', '5월', '6월', '7월', '8월', '9월', '10월', '11월', '12월', '1월', '2월', '3월'],
			count: (n: number) => `${n}개월`,
			later: ['뒤에, 여름의 열이', '이 바닥을 덥힙니다'],
			shared: [(p: number) => `${p} %는 땅에서,`, (p: number) => `${p} %는 히트펌프의 전기로`] as const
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
