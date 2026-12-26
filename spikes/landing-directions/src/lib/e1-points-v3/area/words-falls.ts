// The words of the three falls: where the usefulness goes on its way to a warm room.
import type { Numbers } from './scene.js';
import { deg, same, type SceneWords } from './say.js';

const used = (key: string, en: string, ko: string) => ({ [`used${key}N`]: (n: Numbers) => same(`${n[`u${key}`]}`), [`used${key}T`]: { en, ko } });

export const words: SceneWords = {
	head: { en: ['The same warmth.', 'Why so much less?'], ko: ['똑같이 따뜻한데', '왜 훨씬 덜 들까요?'] },
	say: (n) =>
		n.v >= 50
			? { en: `The three rooms are equally warm. But ${n.boiler}, ${n.heater} and ${n.pump} parts of usefulness go in, and only 7 reach each room. The rest is used up on the way, at the red dots.`, ko: `세_방은 똑같이_따뜻합니다. 그런데 들어간_쓸모는 ${n.boiler},_${n.heater},_${n.pump}이고 방에_닿는_것은 셋_다 7뿐입니다. 나머지는 가는_길에 붉은_점에서_사라집니다.` }
			: {
					en: `A 1,750 °C flame heating ${n.v} °C water uses up more than half of what the gas could do. The heat pump burns nothing: it lifts heat out of the cold air. ${n.v > 38 ? `The cooler the water, the shorter the lift: at ${n.v} °C it takes ${n.pump}.` : `For a warm floor ${n.v} °C is enough, a short lift that takes only ${n.pump}.`}`,
					ko: `1,750 °C_불꽃으로 ${n.v} °C_물을_데우는_동안 쓸모의_절반이_넘게 사라집니다. 히트펌프는 태우지_않고 바깥의_열을 길어_올립니다. ${n.v > 38 ? `물이_미지근할수록 조금만_길어_올리면_되고, ${n.v} °C면_${n.pump}입니다.` : `바닥을_데우는_물은 ${n.v} °C면_되니, 조금만_길어_올려 ${n.pump}이면_충분합니다.`}`
				},
	set: { en: 'Water temperature', ko: '난방하는 물의 온도' },
	value: (v) => same(deg(v)),
	mark: (v) => same(deg(v)),
	in: {
		gas: { en: 'Gas', ko: '가스' },
		power: { en: 'Electricity', ko: '전기' },
		by0: { en: 'Boiler', ko: '보일러' },
		by1: { en: 'Electric heater', ko: '전기 히터' },
		by2: { en: 'Heat pump', ko: '히트펌프' },
		in0: (n) => same(`${n.boiler}`),
		in1: (n) => same(`${n.heater}`),
		in2: (n) => same(`${n.pump}`),
		goes: { en: 'parts of usefulness go_in', ko: '만큼의_쓸모가 들어갑니다' },
		less: (n) => ({ en: `${n.less} % less than_the_boiler`, ko: `보일러보다 ${n.less}%_적습니다` }),
		seven: same('7'),
		reach: { en: 'reach the room', ko: '방에 닿음' },
		one: { en: 'One thread, one part of usefulness', ko: '한 올이 쓸모 하나' },
		ends: { en: 'Red: used up here', ko: '붉은 점: 여기서 사라짐' },
		lands: { en: 'Amber: reaches the room', ko: '호박색: 방에 닿음' },
		...used('00', 'in burning', '타면서'),
		...used('01', 'from flame to water', '불꽃에서 물로'),
		...used('02', 'from water to room', '물에서 방으로'),
		...used('10', 'in the wire', '전열선에서'),
		...used('11', 'from wire to room', '전열선에서 방으로'),
		...used('20', 'in the pump', '기계 안에서'),
		flame: { en: 'Flame 1,750 °C', ko: '불꽃 1,750 °C' },
		hotF: same('1,750 °C'),
		hotW: same('500 °C'),
		coil: { en: 'Wire 500 °C', ko: '전열선 500 °C' },
		level: (n) => ({ en: `Water ${deg(n.v)}`, ko: `물 ${deg(n.v)}` }),
		room: { en: 'Room 20 °C', ko: '방 20 °C' },
		// (on the narrowest phones)
		warm: { en: '20 °C', ko: '방 20 °C' },
		out: { en: 'Outdoors 0 °C', ko: '바깥 0 °C' },
		fetched: (n) => ({ en: `${n.fetched} % of this heat is lifted from outdoors`, ko: `이 열의 ${n.fetched}%는 바깥에서 길어 올립니다` }),
		takes: { en: 'What the heat pump takes', ko: '히트펌프에 드는 쓸모' },
		...Object.fromEntries([30, 35, 40, 45, 50, 55, 60, 65, 70].map((t) => [`p${t}`, (n: Numbers) => same(`${n[`p${t}`]}`)]))
	},
	how: {
		en: 'It is 0 °C outdoors and 20 °C in each room, and each room gets the same heat: 100 parts. Usefulness, or exergy, is the work an energy could still do, measured from the outdoor air. Gas and electricity are counted from where they enter the building, without what a power plant uses up.',
		ko: '바깥은_0 °C, 방은_셋_다 20 °C이고, 방마다_똑같이 100의_열을_받습니다. 쓸모는 바깥_공기를_바닥으로_잰, 그_에너지로 할_수_있는_일의_크기이고 엑서지라고_합니다. 가스와_전기는 건물에_들어온_뒤부터 셈했고, 발전소에서_쓴_것은 넣지_않았습니다.'
	}
};
