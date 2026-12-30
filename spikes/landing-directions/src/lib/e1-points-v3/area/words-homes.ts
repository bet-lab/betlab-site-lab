// The words of the 120 homes and the wind.
import { WAYS } from './homes-air.js';
import type { WayId } from './homes-ways.js';
import { same, type SceneWords } from './say.js';

/** one of the seven ways: its name, the place where a gust is likeliest, and what the wind does there. In the sentence the
 *  chance stands where the ◦ is */
type Told = { en: string; ko: string; atEn: string; atKo: string; sayEn: string; sayKo: string };
const TOLD: Record<WayId, Told> = {
	tower: { en: 'One tower', ko: '높은 한 동', atEn: 'beside the tower', atKo: '건물 바로 옆', sayEn: 'Wind that strikes a tall tower pours down to the street and speeds up round its corners. Beside it, the chance of a gust on a windy day is ◦.', sayKo: '높은_건물에 부딪힌_바람은 아래로 쏟아지고, 모퉁이를_돌며 빨라집니다. 바람이_센_날 건물_바로_옆에 돌풍이_불_확률은_◦입니다.' },
	twin: { en: 'Two towers', ko: '높은 두 동', atEn: 'between the towers', atKo: '두 동 사이', sayEn: 'The wind is squeezed between two towers and speeds up. There, the chance of a gust on a windy day is ◦.', sayKo: '높은_건물 두_동_사이로 바람이_몰려 빨라집니다. 바람이_센_날 그_사이에 돌풍이_불_확률은_◦입니다.' },
	slabs: { en: 'Two long buildings', ko: '긴 두 동', atEn: 'between the buildings', atKo: '두 동 사이', sayEn: 'Two long buildings catch the wind and lead it along between them. There, the chance of a gust on a windy day is ◦.', sayKo: '긴_건물 두_동_사이로 바람이_모여 빠르고_길게 흐릅니다. 바람이_센_날 그_사이에 돌풍이_불_확률은_◦입니다.' },
	blocks: { en: 'Three low blocks', ko: '낮은 세 동', atEn: 'in the lane', atKo: '건물 사이 길', sayEn: 'Low buildings catch less of the strong wind above the roofs. In the lane between them, the chance of a gust on a windy day is ◦.', sayKo: '건물이_낮으면 높은_곳의 센_바람을 덜_받습니다. 바람이_센_날 건물_사이_길에 돌풍이_불_확률은_◦입니다.' },
	podium: { en: 'A tower on a base', ko: '받침 위 한 동', atEn: 'in the street behind', atKo: '뒤쪽 거리', sayEn: 'Wind that pours down the tower lands on its wide base, above the street. In the street behind, the chance of a gust on a windy day is ◦.', sayKo: '건물을_타고 내려오는_바람이 거리_대신 넓은_받침_위로 떨어집니다. 바람이_센_날 뒤쪽_거리에 돌풍이_불_확률은_◦입니다.' },
	courts: { en: 'Courtyards', ko: '안마당', atEn: 'at the outer corner', atKo: '바깥 모퉁이', sayEn: 'Most of the wind passes over low homes that stand round two yards. On a windy day the chance of a gust is ◦ at the outer corner, and 3% in the yards.', sayKo: '낮은_건물이 마당_둘을_둘러싸면 바람은 대부분 지붕_위로 지나갑니다. 바람이_센_날 돌풍이_불_확률은 바깥_모퉁이에서 ◦, 마당_안에서 3%입니다.' },
	hill: { en: 'Terraces', ko: '계단식', atEn: 'in the street behind', atKo: '뒤쪽 거리', sayEn: 'Stepped like a hill, the homes let the wind glide over their roofs. In the street behind, the chance of a gust on a windy day is ◦, a third of that beside the one tower.', sayKo: '계단처럼_쌓으면 바람이 지붕을_타고 넘어갑니다. 바람이_센_날 뒤쪽_거리에 돌풍이_불_확률은_◦로, 높은_한_동_옆의_3분의_1입니다.' }
};
const of = (v: number) => TOLD[WAYS[Math.round(v)]];

export const words: SceneWords = {
	head: { en: ['Stack 120 homes.', 'Where will it gust?'], ko: ['집 120채를 쌓아 보세요.', '돌풍 부는 곳이 달라집니다.'] },
	column: { en: ['Stack 120 homes.', 'Where will', 'it gust?'], ko: ['집 120채를', '쌓아 보세요.', '돌풍 부는 곳이', '달라집니다.'] },
	say: (n) => ({ en: of(n.v).sayEn.replace('◦', `${n.chance}%`), ko: of(n.v).sayKo.replace('◦', `${n.chance}%`) }),
	set: { en: 'Stacked as', ko: '쌓는 방법' },
	value: (v) => ({ en: of(v).en, ko: of(v).ko }),
	mark: (v) => same(`${v + 1}`),
	in: {
		...Object.fromEntries(WAYS.flatMap((id) => [[`${id}N`, { en: TOLD[id].en, ko: TOLD[id].ko }], [`${id}W`, { en: TOLD[id].atEn, ko: TOLD[id].atKo }]])),
		dot: { en: 'one dot: a 1% chance of a gust on a windy day', ko: '점 하나: 바람이_센_날 돌풍이_불_확률 1%' },
		wind: { en: 'wind', ko: '바람' },
		strong: { en: 'strong wind', ko: '센 바람' },
		gust: { en: 'gust', ko: '돌풍' },
		from: { en: 'strong south wind', ko: '강한 남풍' }
	},
	how: {
		en: 'A windy day is one of the windiest third of all days. The dots show the chance that, at least once on such a day, a gust of 10 m/s or more blows there, strong enough to blow washing off the line; the large number is the highest of them on the plot or within 20 m of it. Point at another column, or tap it, to read its chance. Winds from many directions were simulated in a real neighbourhood in Japan, matched to a wind-tunnel test on a model of it, and weighed by Tokyo’s wind record. The lines that move are one of those winds, a south wind as strong as on the two windiest days of a year.',
		ko: '‘바람이_센_날’은 모든_날_가운데 바람이_가장_센 3분의_1을 뜻합니다. 점_기둥은 그런_날 빨래가 날아갈_만큼 센_돌풍(초속_10 m 이상)이 한_번이라도_불_확률을 보여_주고, 큰_숫자는 집터와 그_둘레_20 m_안에서 가장_높은_값입니다. 다른_점_기둥에 마우스를_올리거나 누르면 그곳의_확률이 나옵니다. 일본에_실제로_있는 동네의_모형에 바람을_불어_본_실험_결과에_맞춰 여러_방향의_바람을 시뮬레이션하고, 도쿄의_바람_기록으로 확률을_계산했습니다. 흐르는_선은 그중_한_방향의_바람으로, 한_해_가운데 바람이_가장_센_이틀에만_불_만큼 강한_남풍입니다.'
	}
};
