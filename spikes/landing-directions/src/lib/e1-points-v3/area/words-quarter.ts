// The words of the neighbourhood that shares its heat.
import type { Numbers } from './scene.js';
import { same, won, type SceneWords } from './say.js';

/** what a building throws away, and what it gives once it is joined */
const gives = (id: string) => (n: Numbers) => {
	const all = won(n[id]), g = n[`${id}G`];
	return g < 5 ? { en: `throws away ${all} kW`, ko: `${all} kW를 버림` } : g < n[id] ? { en: `gives ${won(g)} of ${all} kW`, ko: `${all} kW 가운데 ${won(g)} 나눔` } : { en: `gives ${all} kW`, ko: `${all} kW를 나눔` };
};
const needs = (id: string) => (n: Numbers) => ({ en: `needs ${won(n[id])} kW`, ko: `${won(n[id])} kW 필요` });

export const words: SceneWords = {
	head: { en: ['One building’s waste heat', 'warms its neighbours'], ko: ['한 건물이 버리는 열이', '이웃을 데웁니다'] },
	column: { en: ['One building’s', 'waste heat', 'warms its', 'neighbours'], ko: ['한 건물이', '버리는 열이', '이웃을 데웁니다'] },
	say: (n) =>
		n.v < 1
			? { en: 'Like the back of a fridge, machines that cool servers and freeze ice give off heat. This winter morning it is blown outside, while the homes next_door make theirs with electricity.', ko: '겨울_아침입니다. 냉장고_뒤가_뜨겁듯이 서버를_식히고 얼음을_얼리면 열이_나옵니다. 그_열은 밖으로_버려지고, 옆_아파트와_학교는 전기로_열을_만듭니다.' }
			: n.v < n.all - 1
				? { en: `${n.n} buildings are joined by a pipe under the streets. Heat that was thrown away warms a neighbour, and heating takes ${n.less} % less electricity.`, ko: `건물_${n.n}곳이 길_아래의_관으로_이어졌습니다. 버리던_열이 이웃을_데우면서 난방에_쓰는_전기가 ${n.less}%_줄었습니다.` }
				: { en: `With all ${n.n} joined, no heat is thrown away. Everyone is as warm as before, and_heating takes ${n.less} % less electricity.`, ko: `${n.n}곳이_모두 이어지자 버리는_열이 없어졌습니다. 모두_전처럼_따뜻한데 난방에_쓰는_전기는 ${n.less}%_줄었습니다.` },
	set: { en: 'Buildings sharing heat', ko: '열을 나누는 건물' },
	value: (v) => ({ en: v ? `${v + 1}` : 'none', ko: v ? `${v + 1}곳` : '없음' }),
	mark: (v) => same(`${v && v + 1}`),
	in: {
		data: { en: 'Data centre', ko: '데이터센터' },
		homesA: { en: 'Homes', ko: '아파트' },
		homesB: { en: 'Homes', ko: '아파트' },
		homesC: { en: 'Homes', ko: '아파트' },
		pool: { en: 'Pool', ko: '수영장' },
		school: { en: 'School', ko: '학교' },
		rink: { en: 'Ice rink', ko: '스케이트장' },
		hospital: { en: 'Hospital', ko: '병원' },
		metro: { en: 'Metro station', ko: '지하철역' },
		hotel: { en: 'Hotel', ko: '호텔' },
		market: { en: 'Market', ko: '마트' },
		...Object.fromEntries(['data', 'rink', 'metro', 'market'].map((id) => [`${id}Q`, gives(id)])),
		...Object.fromEntries(['homesA', 'homesB', 'homesC', 'pool', 'school', 'hospital', 'hotel'].map((id) => [`${id}Q`, needs(id)])),
		fromT: { en: 'What heats the rooms', ko: '방을 데우는 열' },
		near: { en: 'Neighbours', ko: '이웃' },
		made: { en: 'Electricity', ko: '전기' },
		air: { en: 'Outside air', ko: '바깥 공기' },
		...Object.fromEntries(['near', 'made', 'air'].map((k) => [`${k}P`, (n: Numbers) => ({ en: `${n[k]} %`, ko: `${n[k]}%` })])),
		powerT: { en: 'Electricity for heating', ko: '난방에 쓰는 전기' },
		power: (n) => same(`${n.power} kW`),
		powerW: (n) => (n.v ? { en: `was ${n.was} kW`, ko: `따로일 때 ${n.was} kW` } : { en: 'each on its own', ko: '저마다 따로' }),
		wasteT: { en: 'Heat thrown away', ko: '버리는 열' },
		waste: (n) => same(`${won(n.waste)} kW`),
		wasteW: (n) => (n.shared ? { en: `${won(n.shared)} kW shared`, ko: `${won(n.shared)} kW를 나눔` } : { en: 'none of it shared', ko: '나누는 열이 없음' })
	},
	how: {
		en: 'A morning at −5 °C. Alone, each heat pump draws on the cold air; from the pipe, at 20 °C, it needs less than half the electricity. Pumps and the extra work of the chillers count as heating. Every dot in the columns is the same amount. The buildings were chosen to match on this morning; on milder days some heat is left over.',
		ko: '바깥이 −5 °C인 아침입니다. 따로일_때는 히트펌프가 찬_바깥_공기에서 열을_얻고, 이어지면 20 °C_물이_도는_관에서_얻어 전기를_절반도_쓰지_않습니다. 물을_돌리는_전기와 냉동기가_더_쓰는_전기도 난방에_넣었습니다. 기둥의_점은 모두_같은_양입니다. 이날_버리는_열과 필요한_열이 맞도록 건물을_골랐고, 덜_추운_날에는 열이_남습니다.'
	}
};
