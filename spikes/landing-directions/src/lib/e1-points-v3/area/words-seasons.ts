// The words of the year of a neighbourhood that keeps its summer.
import { deg, same, type SceneWords } from './say.js';

const MONTH = {
	en: ['May', 'June', 'July', 'August', 'September', 'October', 'November', 'December', 'January', 'February', 'March', 'April'],
	ko: ['5월', '6월', '7월', '8월', '9월', '10월', '11월', '12월', '1월', '2월', '3월', '4월']
};
const many = (n: number) => n.toLocaleString('en-US');

export const words: SceneWords = {
	head: { en: ['Last summer’s sun', 'heats this winter'], ko: ['지난여름의 햇볕으로', '올겨울을 납니다'] },
	column: { en: ['Last summer’s', 'sun heats', 'this winter'], ko: ['지난여름의', '햇볕으로', '올겨울을 납니다'] },
	say: (n) =>
		n.v < 4.6
			? { en: 'Homes hardly need heating now, but the sun still warms their roofs. Pipes carry that heat down and_store it in the ground under the park.', ko: '난방이_거의_필요_없는_철에도 햇볕은_지붕을_데웁니다. 그_열을_모아 관으로_내려보내 공원_아래_땅에_담아_둡니다.' }
			: n.v < 6
				? { en: `By autumn the ground is as warm as it gets. It holds enough heat for ${n.days} days of the coldest weather.`, ko: `가을이면_땅이 가장_따뜻해집니다. 한겨울_추위로도_${n.days}일을_날_수_있는 열이_담겨_있습니다.` }
				: n.none
					? { en: 'When it turns cold, the same pipes bring the heat back up to the rooms. The roofs still make enough electricity for that each month, so none has been bought yet.', ko: '추워지면 같은_관으로_열을_꺼내 방을_데웁니다. 아직은 그달에_지붕에서_만든_전기로_충분해서 난방에_산_전기가 없습니다.' }
					: n.v < 9.4
						? { en: 'It is the coldest time of the year, and_the rooms are warm with last summer’s heat. Hardly any electricity has to be bought for it.', ko: '한_해에서_가장_추운_때인데 방은_지난여름의_열로_따뜻합니다. 난방에_전기를_거의_사지_않습니다.' }
						: n.v < 11
							? { en: 'Late in winter the ground has cooled, so a_little more electricity is needed to bring its heat up to the warmth of a_room. It is still far less than usual.', ko: '늦겨울에는_땅이_식어서, 그_열로_방을_데우는_데 전기가_조금_더_듭니다. 그래도_보통_집보다_훨씬_적습니다.' }
							: { en: `Spring, and the ground begins to warm again. Over the year each home has bought ${n.year} kWh for heating, ${n.less} % less than usual.`, ko: `봄볕이_들자 땅이_다시_데워지기_시작합니다. 한_해_동안 집마다_난방에_산_전기는 ${n.year} kWh로, 보통_집보다 ${n.less}%_적었습니다.` },
	set: { en: 'Time of year', ko: '시기' },
	value: (v) => ({ en: MONTH.en[Math.min(11, Math.floor(v))], ko: MONTH.ko[Math.min(11, Math.floor(v))] }),
	mark: (v) => ({ en: MONTH.en[Math.floor(v)].slice(0, 3), ko: MONTH.ko[Math.floor(v)] }),
	in: {
		groundT: { en: 'The ground', ko: '땅속 온도' },
		in: { en: 'taking heat in', ko: '열을 담는 중' },
		out: { en: 'giving heat back', ko: '열을 꺼내는 중' },
		ground: (n) => same(deg(n.ground)),
		lasts: (n) => ({ en: `enough for ${n.days} cold ${n.days === 1 ? 'day' : 'days'}`, ko: `한겨울 ${n.days}일치 남음` }),
		// what goes in and what comes out are equal twice a year: at its warmest and at its coldest
		groundW: (n) =>
			n.flow > 0
				? { en: 'taking heat in', ko: '열을 담는 중' }
				: n.flow < 0
					? { en: 'giving heat back', ko: '열을 꺼내는 중' }
					: 2 * n.ground > n.warmest + n.coldest
						? { en: 'full of summer', ko: '여름의 열로 가득' }
						: { en: 'at its coldest', ko: '한 해 중 가장 식은 때' },
		put: { en: 'Heat put into the ground', ko: '땅에 담은 열' },
		took: { en: 'Heat brought back up', ko: '땅에서 꺼낸 열' },
		warmest: (n) => ({ en: `Ground ${n.warmest} °C`, ko: `땅속 온도 ${n.warmest} °C` }),
		coldest: (n) => same(deg(n.coldest)),
		boughtT: { en: 'Bought to heat a home', ko: '한 집이 난방에 산 전기' },
		bought: (n) => same(`${many(n.buys)} kWh`),
		boughtW: (n) => (n.air ? { en: `${many(n.air)} kWh with an ordinary heat pump`, ko: `바깥 공기로 데우면 ${many(n.air)} kWh` } : { en: 'nothing bought yet', ko: '아직 산 전기가 없습니다' }),
		monthly: { en: 'Bought each month', ko: '달마다 산 전기' },
		else: { en: 'grey: ordinary heat pump', ko: '회색은 바깥 공기로 데울 때' },
		...Object.fromEntries([0.5, 3.5, 6.5, 9.5, 11.5].map((m) => [`m${m}`, { en: MONTH.en[Math.floor(m)].slice(0, 3), ko: MONTH.ko[Math.floor(m)] }])),
		heat: { en: 'Panels for heat', ko: '열을 모으는 판' },
		light: { en: 'Panels for electricity', ko: '전기를 만드는 판' },
		both: { en: 'Heat and power', ko: '열과 전기를 얻는 지붕' }
	},
	how: {
		en: 'A hundred homes that need 770 MWh of heat a year, with 1,500 m² of solar collectors, 160 kW of solar panels and heat pumps, worked out day by day once the store has run for years. The panels’ electricity is taken off what the heating uses in the same month, by day or by night, as on a net-metered bill; what the homes use for anything else is not counted. Every thread is the same heat; what never comes up is lost to the ground around it. An ordinary heat pump draws on the outside air, and has the same panels.',
		ko: '한_해에_난방열_770 MWh를_쓰는 백_가구입니다. 태양열_집열기_1,500 m²와 태양광_160 kW, 히트펌프를_두고, 저장소가_여러_해를_지나_자리_잡은_뒤의_한_해를 하루씩_계산했습니다. 태양광_전기는 전기_요금의_상계거래처럼 밤에_쓴_몫까지 같은_달에_난방에_쓴_전기에서_뺐고, 가전이_쓰는_전기는 계산에_넣지_않았습니다. 실_하나하나는_같은_양의_열이고, 다시_올라오지_않은_열은 둘레의_땅으로_빠져나갑니다. 비교한_집은_같은_태양광을_두고 바깥_공기로_도는_냉난방기로_데웁니다.'
	}
};
