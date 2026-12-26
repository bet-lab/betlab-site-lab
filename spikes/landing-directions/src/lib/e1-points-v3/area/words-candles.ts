// The words of the candles: how many of them warm a room, by how they are used.
import type { Numbers } from './scene.js';
import { same, type SceneWords } from './say.js';

const deg = (t: number) => `${t >= 19.95 ? '20' : t.toFixed(1)} °C`;
const WARM = 19.95;

const boiler = (n: Numbers) =>
	n.v < 2
		? { en: `It is 0 °C outside, and just as cold in the room. One candle’s worth of gas, burnt in a boiler, warms it by ${deg(n.rise)}. How many does it take to reach 20 °C?`, ko: `바깥도_방도 0 °C입니다. 촛불_하나만큼의 가스를 보일러에_태우면 방은 ${deg(n.rise)}_따뜻해집니다. 20 °C까지는 몇_개가_들까요?` }
		: n.now < WARM
			? { en: `${n.v} candles’ worth of gas brings the room to only ${deg(n.now)}. The flame is hotter than 1,000 °C, but all a room can use of it is a little warmth. What else could it have done?`, ko: `촛불_${n.v}개만큼의 가스로는 ${deg(n.now)}입니다. 1,000 °C가_넘는 불꽃을 이_정도_온기로 바꾸느라 그_쓸모를 거의_다_써_버립니다. 같은 ${n.v}개를 다르게_쓰면 어떨까요?` }
			: { en: `A gas boiler takes ${n.boiler} candles to reach 20 °C. What the room really needs is the usefulness of less than one. That of the other ${n.boiler - 1} is simply used up.`, ko: `보일러로 20 °C까지_데우려면 촛불_${n.boiler}개만큼의 가스가_듭니다. 방에_정말_필요한_쓸모는 촛불_한_개도 안_됩니다. 나머지_${n.boiler - 1}개의_쓸모는 그냥_사라집니다.` };
const heater = (n: Numbers) =>
	n.now < WARM
		? { en: `${n.v} candle${n.v > 1 ? 's’' : '’s'} worth of electricity in a heater brings the room to ${deg(n.now)}. All of it turns into heat, but into no more heat than that. It does hardly better than the boiler.`, ko: `촛불_${n.v}개만큼의 전기를 히터에_쓰면 ${deg(n.now)}입니다. 전기는 남김없이_열이_되지만 그만큼의_열일_뿐입니다. 보일러와 거의_다르지_않습니다.` }
		: { en: `An electric heater takes ${n.heater} candles’ worth of electricity. Every bit of it turns into heat. Yet nearly all of its usefulness is used up.`, ko: `전기_히터로는 촛불_${n.heater}개만큼의 전기가_듭니다. 전기는 남김없이_열이_됩니다. 그래도_쓸모는 거의_다_사라집니다.` };
const pump = (n: Numbers) =>
	n.now < WARM
		? { en: `With a heat pump, ${n.v} candle${n.v > 1 ? 's’' : '’s'} worth of electricity brings the room to ${deg(n.now)}. It is not turned into heat alone. It also brings up heat from the cold air outside.`, ko: `촛불_${n.v}개만큼의 전기로 히트펌프를_돌리면 ${deg(n.now)}입니다. 전기가 열로만_바뀌는_것이_아니라 찬_바깥_공기에서 열을_길어_올립니다.` }
		: { en: `With a heat pump, the_same_${n.pump}_candles are enough for 20 °C. It uses them to bring up heat from the cold air outside. In theory, less than one would do.`, ko: `같은 촛불_${n.pump}개만큼의_전기로 히트펌프는 20 °C를_만듭니다. 그_힘으로 찬_바깥_공기에서 열을_길어_올립니다. 이론상으로는 촛불_한_개도 안_되는_쓸모면_충분합니다.` };

export const words: SceneWords = {
	head: { en: ['How many candles', 'to warm a room?'], ko: ['촛불 몇 개면', '방이 따뜻해질까요?'] },
	say: (n) => [boiler, heater, pump][n.way](n),
	set: { en: 'Candles lit', ko: '켠 촛불' },
	picks: { en: 'How the candles are used', ko: '촛불을 쓰는 방법' },
	value: (v) => ({ en: `${v}`, ko: `${v}개` }),
	mark: (v) => same(`${v}`),
	in: {
		boiler: (n) => ({ en: n.small ? 'Boiler' : 'Gas boiler', ko: '가스 보일러' }),
		heater: { en: 'Electric heater', ko: '전기 히터' },
		pump: { en: 'Heat pump', ko: '히트펌프' },
		n0: { en: 'Least possible', ko: '이론상 최소' },
		n1: { en: 'Gas boiler', ko: '가스 보일러' },
		n2: { en: 'Electric heater', ko: '전기 히터' },
		n3: { en: 'Heat pump', ko: '히트펌프' },
		warm: { en: 'A warm room, 20 °C', ko: '따뜻한 방 20 °C' },
		outside: { en: 'Air outside, 0 °C', ko: '바깥 공기 0 °C' },
		inside: { en: 'The room, °C', ko: '방의 온도 °C' },
		lit: { en: 'Candles', ko: '촛불 수' },
		spare: (n) => ({ en: `${n.left} candles left over`, ko: `남은 촛불 ${n.left}개` }),
		oneT: (n) => (n.way ? { en: n.small ? 'One candle warms the_room_by' : 'One candle’s worth of electricity warms the room by', ko: '촛불_하나만큼의_전기가 방을_데우는_온도' } : { en: n.small ? 'One candle warms the_room_by' : 'One candle’s worth of gas warms the room by', ko: '촛불_하나만큼의_가스가 방을_데우는_온도' }),
		one: (n) => same(`+${deg(n.rise)}`),
		own: (n) => ({ en: `its own heat ${n.own.toFixed(1)} °C`, ko: `전기 자신의 열 ${n.own.toFixed(1)} °C` }),
		fetched: (n) => ({ en: `brought up from outside ${(n.rise - n.own).toFixed(1)} °C`, ko: `바깥에서_길어_온_열 ${(n.rise - n.own).toFixed(1)} °C` }),
		roomT: { en: 'The room', ko: '방의 온도' },
		room: (n) => same(deg(n.now)),
		roomW: (n) => (n.now >= WARM ? { en: 'warm enough', ko: '이제 따뜻합니다' } : { en: `${Math.round(20 - n.now)} °C too cold`, ko: `${Math.round(20 - n.now)} °C 모자랍니다` }),
		useT: (n) => ({ en: n.small ? 'Usefulness kept' : 'Usefulness reaching the room', ko: '방에 닿은 쓸모' }),
		use: (n) => same(n.kept < 1 ? '<1 %' : `${Math.round(n.kept)} %`),
		useW: { en: 'the rest is used up on the way', ko: '나머지는 오는 길에 사라집니다' }
	},
	how: {
		en: 'A room that loses 49 W for every degree it is warmer than outside. A candle stands for gas or electricity with 82 W of usefulness, as much as a real one burns. Engineers call it exergy. Both are counted from where they enter the building, without what a power station uses. The least possible is with no usefulness used_up_at_all.',
		ko: '바깥보다_1도_따뜻할_때마다 49 W를_잃는_방입니다. 촛불_하나는 82 W의_쓸모를_지닌 가스나_전기를_뜻하고, 진짜_촛불_하나가 타면서_쓰는_만큼입니다. 이_쓸모를 엑서지라고_합니다. 가스와_전기는 건물에_들어온_데서부터_셈해 발전소에서_쓴_것은_넣지_않았습니다. 이론상_최소는 쓸모가_조금도_사라지지_않을_때의_값입니다.'
	}
};
