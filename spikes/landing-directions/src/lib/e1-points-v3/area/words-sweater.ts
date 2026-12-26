// The words of the sweater: what a body makes, what leaves it, and at how many degrees the two are the same.
import type { Numbers } from './scene.js';
import { same, type SceneWords } from './say.js';

const minus = (n: number) => `${n < 0 ? '−' : n > 0 ? '+' : ''}${Math.abs(n)}`;

export const words: SceneWords = {
	head: { en: ['How many degrees', 'is a sweater worth?'], ko: ['스웨터 한 벌은', '몇 도일까요?'] },
	say: (n) =>
		n.pick === 0
			? n.feel < 0
				? { en: `At ${n.v} °C she loses ${n.over}_W more than her body makes. So she is cold. She can heat the room, or put something on.`, ko: `${n.v} °C에서는 몸이_내는_열보다 ${n.over} W가_더_빠져나갑니다. 그래서_춥습니다. 방을_데우거나, 옷을_더_입습니다.` }
				: n.feel > 0
					? { en: `At ${n.v} °C, ${-n.over}_W cannot leave her. Even in a T-shirt she is too warm.`, ko: `${n.v} °C에서는 ${-n.over} W가 나가지_못하고_몸에_남습니다. 반팔을_입어도_덥습니다.` }
					: { en: `Sitting still, a body gives off 100_W of heat. At ${n.v} °C ${n.over ? 'about' : 'just'} as much leaves it. That is what being comfortable is.`, ko: `가만히_앉은_몸은 열을_100_W_냅니다. ${n.v} °C에서는 ${n.over ? '거의' : '꼭'}_그만큼_빠져나갑니다. 그래서_편합니다.` }
			: n.pick === 1
				? n.feel < 0
					? { en: `At ${n.v} °C a sweater is not enough. She still loses ${n.over}_W more than her body makes.`, ko: `${n.v} °C에서는 스웨터로도_모자랍니다. 몸이_내는_열보다 ${n.over} W가_더_빠져나갑니다.` }
					: n.feel > 0
						? { en: `At ${n.v} °C, ${-n.over}_W cannot leave her. In a sweater she is too warm.`, ko: `${n.v} °C에서는 ${-n.over} W가 나가지_못하고_몸에_남습니다. 스웨터를_입으면_덥습니다.` }
						: { en: `In a sweater she is fine at ${n.v} °C. In a T-shirt she would need 26.5 °C. ${26.5 - n.v} °C less all winter saves ${-n.heat} % of the heating.`, ko: `스웨터를_입으면 ${n.v} °C에서_편합니다. 반팔일_때보다 ${26.5 - n.v} °C_낮습니다. 겨우내_그만큼_낮추면 난방이_${-n.heat}%_줄어듭니다.` }
				: n.feel < 0
					? { en: `Cleaning, a body makes twice the heat. At ${n.v} °C that is still ${n.over}_W too little.`, ko: `청소하는_몸은 열을_두_배로_냅니다. ${n.v} °C에서는 그래도_${n.over}_W가_모자랍니다.` }
					: n.feel > 0
						? { en: `Cleaning, a body makes twice the heat. At ${n.v} °C, ${-n.over}_W cannot leave her. She would like it at 19 °C.`, ko: `청소하는_몸은 열을_두_배로_냅니다. ${n.v} °C에서는 ${-n.over}_W가_나가지_못합니다. 19 °C라야_편합니다.` }
						: { en: `Cleaning, a body makes twice the heat. Now ${n.v} °C is ${n.over ? 'fine' : 'just right'}. A thermostat knows neither what she wears nor what she does.`, ko: `청소하는_몸은 열을_두_배로_냅니다. 이제_${n.v} °C가_편합니다. 온도조절기는 옷도,_하는_일도_모릅니다.` },
	set: { en: 'Room', ko: '방 온도' },
	value: (v) => same(`${v} °C`),
	mark: (v) => same(v === 14 || v === 28 ? `${v} °C` : `${v}`),
	picks: { en: 'What she wears and does', ko: '입은 옷과 하는 일' },
	in: {
		tee: { en: 'T-shirt', ko: '반팔' },
		sweater: { en: 'Sweater', ko: '스웨터' },
		clean: (n) => ({ en: n.small ? 'Cleaning in it' : 'Sweater, cleaning', ko: '스웨터 입고 청소' }),
		one: { en: 'One thread, one watt', ko: '실 한 가닥이 1_W' },
		each: { en: 'One thread, 1_W', ko: '실 한 가닥이 1_W' },
		made: (n) => ({ en: `Her body makes ${n.made}_W`, ko: `몸이 내는 열 ${n.made}_W` }),
		makes: (n) => ({ en: `She makes ${n.made}_W`, ko: `몸이 내는 열 ${n.made}_W` }),
		more: (n) => ({ en: `${n.over}_W more leave`, ko: `${n.over} W가 더 나감` }),
		plus: (n) => ({ en: `+${n.over}_W`, ko: `${n.over}_W 더` }),
		less: (n) => ({ en: `${-n.over}_W cannot leave`, ko: `${-n.over} W가 못 나감` }),
		kept: (n) => ({ en: `${n.kept}_W kept in by the sweater`, ko: `스웨터가 막은 ${n.kept}_W` }),
		ways: (n) => ({ en: `${n.out}_W leave her`, ko: `빠져나가는 열 ${n.out}_W` }),
		to0: { en: 'to walls and windows', ko: '벽과 창으로' },
		to1: { en: 'with the air', ko: '스치는 공기로' },
		to2: { en: 'drying off her skin', ko: '마르는 물기로' },
		to3: { en: 'with her breath', ko: '숨으로' },
		way0: (n) => ({ en: `${n.w0}_W to the walls and windows`, ko: `벽과 창으로 ${n.w0}_W` }),
		way1: (n) => ({ en: `${n.w1}_W with the air`, ko: `스치는 공기로 ${n.w1}_W` }),
		way2: (n) => ({ en: `${n.w2}_W drying off her skin`, ko: `살갗에서 마르는 물기로 ${n.w2}_W` }),
		way3: (n) => ({ en: `${n.w3}_W with her breath`, ko: `숨으로 ${n.w3}_W` }),
		step0: same('3 °C'),
		step1: same('4.5 °C'),
		easeT: { en: 'Comfortable at', ko: '편한 온도' },
		ease: (n) => same(`${n.ease} °C`),
		easeW: (n) => (n.pick === 0 ? { en: 'sitting still', ko: '가만히 앉아 있을 때' } : n.pick === 1 ? { en: '3 °C lower than in a T-shirt', ko: '반팔일 때보다 3 °C 낮습니다' } : { en: '4.5 °C lower than when she sits', ko: '앉아 있을 때보다 4.5 °C 낮습니다' }),
		costT: (n: Numbers) => (n.pick === 2 ? { en: 'Back in the chair', ko: '다시 앉으면' } : { en: 'Heating all winter', ko: '겨울 난방' }),
		cost: (n) => (n.pick === 2 ? (n.sits > 0 ? { en: `${n.sits}_W short`, ko: `${n.sits}_W 모자람` } : { en: 'enough heat', ko: '모자라지 않음' }) : same(`${minus(n.heat)} %`)),
		costW: (n) => (n.pick === 2 ? { en: 'her body makes 100_W', ko: '몸은 100_W만 냅니다' } : { en: 'compared with 26.5 °C', ko: '26.5 °C일 때와 견주어' })
	},
	how: {
		en: 'The heat balance of an adult with 1.72 m² of skin, by the international standard ISO_7730; under the sweater are a shirt and the T-shirt. People differ by a few degrees. Heating is for Seoul from November to March, where sun, people and appliances are_worth_5 °C.',
		ko: '겉넓이가 1.72 m²인 어른의 열 균형을 국제_표준 ISO_7730으로 셈했습니다. 스웨터 속에는 셔츠와 반팔을_입었습니다. 편한 온도는 사람마다 몇_도씩 다릅니다. 난방은 서울의 11~3월 평년 기온으로 셈했고, 햇볕과 사람과 기기가 5 °C를 거든다고_보았습니다.'
	}
};
