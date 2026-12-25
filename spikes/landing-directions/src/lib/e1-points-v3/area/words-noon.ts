// The words of the winter day: heat made while the sun shines and used at night.
import { clock, deg, oclock, same, type SceneWords } from './say.js';

export const words: SceneWords = {
	head: { en: ['Heat_stored_by_day,', 'used_at_night'], ko: ['해가 날 때 데워 두고,', '밤에 씁니다'] },
	say: (n) =>
		n.v < 1
			? { en: 'With no forecast, nothing is stored for the night. So the house buys electricity until morning, while by_day the roof makes more than it can use.', ko: '예보가_없으면 밤에_쓸_열을 담아_두지_않습니다. 그래서_아침까지_전기를_사서_데우고, 낮에는_지붕에서_만든_전기가 남아돕니다.' }
			: n.v < 7
				? { en: `Reading just ${n.v === 1 ? 'one hour' : `${n.v} hours`} ahead, it stores only enough heat to last until ${oclock(n.reach).en}. The night is much longer than that.`, ko: `예보를_${n.v}시간_앞까지만_읽으면, ${oclock(n.reach).ko}까지_쓸_열만 담아_둘_수_있습니다. 밤은_그보다_훨씬_깁니다.` }
				: n.buy > 0
					? { en: `Reading the forecast ${n.v} hours ahead, it stores enough heat to last until ${oclock(n.reach).en}. Electricity bought falls from ${n.was} to ${n.buy} kWh.`, ko: `예보를_${n.v}시간_앞까지_읽으면, 해가_있을_때 ${oclock(n.reach).ko}까지_쓸_열을_담아_둡니다. 사_온_전기가 ${n.was}에서_${n.buy} kWh로_줄었습니다.` }
					: { en: 'Knowing how cold it will_be until morning, it makes all the night’s heat by_day. The house is just as warm, and_no electricity is bought for heating.', ko: '아침까지_얼마나_추울지_미리_알면, 밤에_쓸_열을_모두_낮에_만듭니다. 집은_똑같이_따뜻한데, 난방에_쓸_전기는_사지_않습니다.' },
	set: { en: 'Forecast read ahead', ko: '미리 읽는 예보' },
	value: (v) => (v ? { en: `${v} h`, ko: `${v}시간` } : { en: 'none', ko: '없음' }),
	mark: (v) => (v ? { en: `${v} h`, ko: `${v}시간` } : { en: 'none', ko: '없음' }),
	in: {
		...Object.fromEntries([8, 12, 16, 18, 20, 24, 28, 30, 32].map((h) => [`c${h}`, same(clock(h))])),
		sun: { en: 'Rooftop solar', ko: '지붕의 태양광' },
		lit: { en: 'bright: used for heating', ko: '밝은 점이 난방에 쓴 전기' },
		kept: { en: 'heat kept for the night', ko: '밤에 쓰려고 담아 둔 열' },
		grid: (n) => (n.reach > 22.5 ? { en: 'Still bought', ko: '아직 사는 전기' } : { en: 'Bought from the grid', ko: '사 온 전기' }),
		none: { en: 'No longer bought', ko: '사지 않아도 되는 전기' },
		tankT: { en: 'Water in the tank', ko: '물탱크의 물' },
		tank: (n) => same(deg(n.warm)),
		tankW: (n) => ({ en: `hottest at ${clock(n.best)}`, ko: `${clock(n.best)}에 가장 뜨겁습니다` }),
		idle: { en: 'no heat stored', ko: '담아 둔 열이 없습니다' },
		room: { en: 'Rooms 21 °C', ko: '실내 21 °C' },
		air: { en: 'Outside −6 °C', ko: '바깥 −6 °C' },
		buyT: { en: 'Bought for heating', ko: '사 온 난방 전기' },
		buy: (n) => same(`${n.buy} kWh`),
		buyW: (n) => ({ en: `${n.was} kWh without a forecast`, ko: `예보 없이 ${n.was} kWh` })
	},
	how: {
		en: 'A clear winter day in a well insulated house with 4 kW of panels and a tank of one cubic metre, whose water can warm the floors down to 30 °C. The heating looks ahead and, while there is sun to spare, stores just the heat the night will need. The same house without a forecast heats only as needed. The forecast is taken to be exact; appliances are not counted.',
		ko: '맑은_겨울날, 단열이_잘된_집입니다. 지붕의_태양광은_4 kW, 물탱크는_1 m³이고, 물이_30 °C보다_따뜻해야 바닥을_데울_수_있습니다. 난방_기계는_앞을_내다보고, 해가_남을_때 밤에_모자랄_만큼만 열을_담아_둡니다. 예보가_없는_집은 그때그때_필요한_만큼만_데웁니다. 예보는_꼭_맞는다고_보았고, 가전이_쓰는_전기는_넣지_않았습니다.'
	}
};
