// The words of the day as a clock: a battery that knows tomorrow's sky.
import type { Numbers } from './scene.js';
import { same, won, type SceneWords } from './say.js';

const sky = (v: number) => (v < 15 ? { en: 'overcast', ko: '흐림' } : v < 50 ? { en: 'cloudy', ko: '구름 많음' } : v < 85 ? { en: 'partly cloudy', ko: '구름 조금' } : { en: 'clear', ko: '맑음' });

export const words: SceneWords = {
	head: { en: ['A battery that knows', 'tomorrow’s sky'], ko: ['내일의_하늘을', '아는_배터리'] },
	column: { en: ['A battery', 'that knows', 'tomorrow’s sky'], ko: ['내일의_하늘을', '아는_배터리'] },
	say: (n) =>
		n.full && n.less < 3
			? { en: 'Tomorrow is overcast, so_filling the battery in the cheap night is right. A battery that is filled every night does the same, and_the bill hardly differs.', ko: '내일은_흐립니다. 값싼_밤에 배터리를_가득_채워_두는_것이_맞습니다. 밤마다_채울_때와 요금이_거의_같습니다.' }
			: n.full
				? { en: `Tomorrow brings hardly any sun. The battery is filled overnight and_used from the morning on, which makes room for what sun there is. The bill falls by_${n.less}%.`, ko: `내일은_해가 아주_조금_납니다. 밤에_가득_채워_아침부터_쓰고, 비는_자리에_낮의_해를_담습니다. 요금이_${n.less}%_줄어듭니다.` }
				: n.v <= 80
					? { en: `Tomorrow is ${sky(n.v).en}. At_night the battery takes only what the day will be short of, and_the rest of it is kept empty for the sun. The bill falls by_${n.less}%.`, ko: `내일은_구름이 ${n.v < 50 ? '많이_낍니다' : '조금_낍니다'}. 낮에_모자랄_만큼만_밤에_채우고, 나머지_자리는 해를_담으려고_비워_둡니다. 요금이_${n.less}%_줄어듭니다.` }
					: { en: `Tomorrow is clear. The night fills only what the morning needs. By_4 pm the sun has filled the battery, enough for the whole costly evening. The bill falls by_${n.less}%.`, ko: `내일은_맑습니다. 밤에는_아침에_쓸_만큼만_채웁니다. 오후_4시면 낮의_해로_가득_차서, 비싼_저녁을_모두 그_전기로_납니다. 요금이_${n.less}%_줄어듭니다.` },
	set: { en: 'Tomorrow’s sky', ko: '내일의 하늘' },
	value: sky,
	mark: sky,
	in: {
		h6: { en: '6 am', ko: '아침 6시' },
		h12: { en: 'noon', ko: '낮 12시' },
		h18: { en: '6 pm', ko: '저녁 6시' },
		h24: { en: 'midnight', ko: '밤 12시' },
		dear: { en: 'Costly evening', ko: '비싼 저녁' },
		cheap: { en: 'Cheap night', ko: '값싼 밤' },
		grid: { en: 'Bought electricity', ko: '사 온 전기' },
		store: { en: 'Battery', ko: '배터리' },
		thread: { en: 'each thread runs from the hour electricity is_stored to_the_hour it_is_used', ko: '실마다 전기를_담는_시각에서 꺼내_쓰는_시각으로_이어집니다' },
		sun: { en: 'Rooftop solar', ko: '지붕의 태양광' },
		eve: (n) => (n.eased > 98 ? { en: 'runs on stored_sun', ko: '담아_둔_해로 씁니다' } : n.eased ? { en: `${n.eased}% from stored_sun`, ko: `담아_둔_해로 ${n.eased}%` } : { en: 'runs on night_power', ko: '밤에_사_둔_전기로 씁니다' }),
		night: (n) => (n.full ? { en: 'battery filled up', ko: '배터리를 가득 채움' } : n.filled > 0.2 ? { en: 'battery partly filled', ko: '배터리를 일부만 채움' } : { en: 'battery barely filled', ko: '배터리를 아주 조금만 채움' }),
		fullT: { en: 'How full the battery is', ko: '배터리에 담긴 전기' },
		nightly: { en: 'filled every night', ko: '밤마다 채울 때' },
		priceT: { en: 'What a kilowatt-hour costs', ko: '전기 1 kWh의 값' },
		buys: { en: 'bright while this home buys', ko: '밝은 칸이 사서 쓰는 시간' },
		p100: { en: '100 won', ko: '100원' },
		p180: { en: '180 won', ko: '180원' },
		p300: { en: '300 won', ko: '300원' },
		saved: { en: 'Saved on the bill', ko: '아끼는 요금' },
		...Object.fromEntries(Array.from({ length: 11 }, (_, i) => [`s${10 * i}`, (n: Numbers) => ({ en: `${n[`s${10 * i}`]}%`, ko: `${n[`s${10 * i}`]}%` })])),
		billT: { en: 'The day’s bill', ko: '하루 전기 요금' },
		bill: (n) => ({ en: `${won(n.bill)} won`, ko: `${won(n.bill)}원` }),
		billW: (n) => ({ en: `${won(n.was)} won if filled every_night`, ko: `밤마다 채우면 ${won(n.was)}원` }),
		lostT: { en: 'Sun it could not store', ko: '담지 못한 햇빛' },
		lost: (n) => same(`${n.lost} kWh`),
		lostW: (n) => ({ en: `${n.lostWas} kWh if filled every_night`, ko: `밤마다 채우면 ${n.lostWas} kWh` })
	},
	how: {
		en: 'A home with 4 kW of panels and a 9 kWh battery. It cannot sell the solar it has left over, and the prices are assumed. Every thread in the clock is the same amount of electricity. Knowing tomorrow’s sun, the battery is filled and used so that the bill is lowest. The other battery is filled every night.',
		ko: '지붕의_태양광_4 kW와 배터리_9 kWh가_있고, 남는_태양광_전기는 팔지_못하는_집입니다. 전기_값은_가정한_것입니다. 시계_안의_실은 저마다_같은_양의_전기입니다. 내일의_해를_미리_알고 요금이_가장_적게_들도록 담고_씁니다. 비교한_배터리는 밤마다_가득_채웁니다.'
	}
};
