// The words of the forty people: what temperature suits the most of them.
import type { Text } from '#lib/site/topics.js';
import type { Numbers } from './scene.js';
import { deg, same, type SceneWords } from './say.js';

const AIRS = Array.from({ length: 10 }, (_, i) => 20 + i), LIKES = Array.from({ length: 12 }, (_, i) => 19 + i);
const span = (lo: number, hi: number, by = '–') => (lo === hi ? `${lo}` : `${lo}${by}${hi}`);
const share = (n: number) => Math.round((100 * n) / 40);
const before = (n: Numbers): Text =>
	n.v === n.now
		? { en: `The room is at ${n.v} °C because two people said it was too warm. How the other 38 feel, nobody knows.`, ko: `지금은 ${n.v} °C입니다. 덥다고_말한_사람이 둘_있어서입니다. 나머지_38명이 어떤지는 아무도_모릅니다.` }
		: { en: `Would ${n.v} °C be better? Of the 40, anywhere from ${n.fineLo} to ${n.fineHi} would be comfortable. Nobody knows until they are asked.`, ko: `${n.v} °C면 나을까요? 편한_사람은 40명_가운데 ${n.fineLo}명일_수도, ${n.fineHi}명일_수도_있습니다. 물어보기_전에는 알_수_없습니다.` };
const once = (n: Numbers): Text =>
	n.v === n.now
		? { en: `Asked one by one, ${n.coldLo} say they are too cold. They had never said so. What would suit each of them is not clear yet.`, ko: `한_사람씩_물으니 ${n.coldLo}명이 춥다고_답합니다. 그동안 말하지_않았을_뿐입니다. 저마다 몇_도가_맞는지는 아직_모릅니다.` }
		: { en: `They have only told us about ${n.now} °C. At ${n.v} °C, ${span(n.fineLo, n.fineHi, ' to ')} would be comfortable. To know better, ask on warmer and cooler days.`, ko: `아직 ${n.now} °C가_어떤지만_물었습니다. ${n.v} °C에서는 ${span(n.fineLo, n.fineHi, '~')}명이 편할_것으로_보입니다. 더_덥고_더_서늘한_날에도 물어야_알_수_있습니다.` };
const days = (n: Numbers): Text =>
	n.v === n.now
		? { en: `After ten days of asking, everyone has found their place. At ${n.v} °C, ${n.coldLo} are too cold and only ${n.warmLo} too warm. Count the people, not the complaints.`, ko: `열흘을_물으니 저마다_맞는_자리가 드러났습니다. ${n.v} °C에서는 ${n.coldLo}명이_춥고 ${n.warmLo}명만_덥습니다. 불평이_아니라 사람을_세어_정합니다.` }
		: n.v === n.best
			? { en: `${n.v} °C suits the most people, ${n.fineLo} of the 40. For anyone new, that is a three in four chance. And cooling takes ${-n.power} %_less electricity.`, ko: `${n.v} °C가 가장_낫습니다. 40명_중_${n.fineLo}명이_편하고, 새로_올_사람도 넷_중_셋은_편합니다. 냉방_전기도 ${-n.power}%_덜_듭니다.` }
			: n.v > n.best
				? { en: `At ${n.v} °C, ${n.warmLo} of the 40 are too warm. ${n.fineLo} are comfortable, ${n.most - n.fineLo} fewer than at ${n.best} °C. Cooling takes ${-n.power} %_less electricity.`, ko: `${n.v} °C에서는 40명_중_${n.warmLo}명이 덥습니다. 편한_사람은 ${n.fineLo}명으로 ${n.best} °C일_때보다 ${n.most - n.fineLo}명_적습니다. 냉방_전기는 ${-n.power}%_덜_듭니다.` }
				: n.v > n.now
					? { en: `${n.v} °C does nearly as well as ${n.best} °C. ${n.fineLo} of the 40 are comfortable. At ${n.best} °C one more is, with less electricity for cooling.`, ko: `${n.v} °C도 ${n.best} °C와 거의_같습니다. 40명_중_${n.fineLo}명이_편합니다. 1 °C_더_높이면 한_명이_더_편하고 전기도_덜_듭니다.` }
					: { en: `At ${n.v} °C, ${n.coldLo} of the 40 are too cold. ${n.fineLo} are comfortable, ${n.most - n.fineLo} fewer than at ${n.best} °C. Cooling takes ${n.power} %_more electricity.`, ko: `${n.v} °C에서는 40명_중_${n.coldLo}명이 춥습니다. 편한_사람은 ${n.fineLo}명으로 ${n.best} °C일_때보다 ${n.most - n.fineLo}명_적습니다. 냉방_전기는 ${n.power}%_더_듭니다.` };

export const words: SceneWords = {
	head: { en: ['What temperature suits', 'the most people?'], ko: ['몇 도로 맞춰야', '가장 많은 사람이 편할까요?'] },
	say: (n) => [before, once, days][n.pick](n),
	set: { en: 'Room temperature', ko: '실내 온도' },
	picks: { en: 'How often everybody has been asked', ko: '얼마나 물었는지' },
	value: (v) => same(deg(v)),
	mark: (v) => same(`${v}`),
	in: {
		before: { en: 'Not asked', ko: '묻기 전' },
		once: { en: 'Asked once', ko: '한 번 물은 뒤' },
		days: { en: 'Ten days on', ko: '열흘 물은 뒤' },
		// what the places on the floor are
		where: { en: 'Everyone stands at_the temperature_that_suits_them', ko: '저마다 자기에게 맞는_온도에 서_있습니다' },
		guess0: { en: 'The grey ones stand where_we would_guess', ko: '회색은_아직 짐작으로_세운_자리입니다' },
		guess1: { en: 'One answer does not_settle where they_belong', ko: '한_번의_답으로는 자리가_확실하지_않습니다' },
		bright: { en: 'What the bright one said', ko: '밝은 한 사람이 한 답' },
		...Object.fromEntries(LIKES.map((t) => [`like${t}`, { en: `fine around ${t} °C`, ko: `${t} °C 안팎이면 편합니다` }])),
		...Object.fromEntries(LIKES.map((t) => [`one${t}`, { en: `The bright one is fine around ${t} °C`, ko: `밝은 한 사람은 ${t} °C 안팎이면 편합니다` }])),
		// from so many to so many people
		...Object.fromEntries(Array.from({ length: 41 * 41 }, (_, i) => [Math.floor(i / 41), i % 41]).filter(([lo, hi]) => lo < hi).map(([lo, hi]) => [`to${lo}-${hi}`, { en: span(lo, hi), ko: span(lo, hi, '~') }])),
		grey: { en: 'not asked yet', ko: '아직 묻지 않음' },
		cold: { en: 'too cold', ko: '추운 사람' },
		fine: { en: 'comfortable', ko: '편한 사람' },
		warm: { en: 'too warm', ko: '더운 사람' },
		count: { en: 'Comfortable, of 40', ko: '40명 중 편한 사람' },
		...Object.fromEntries(AIRS.map((t) => [`n${t}`, (n: Numbers) => ({ en: span(n[`fine${t}`], n[`most${t}`]), ko: span(n[`fine${t}`], n[`most${t}`], '~') })])),
		...Object.fromEntries(AIRS.map((t) => [`t${t}`, t === 23 ? { en: 'now 23', ko: '지금 23' } : same(t === 20 || t === 29 ? `${t} °C` : `${t}`)])),
		...Object.fromEntries(AIRS.map((t) => [`s${t}`, same(`${t}`)])),
		oddsT: { en: 'Chance of comfort', ko: '편할 확률' },
		odds: (n) => ({ en: `${span(share(n.fineLo), share(n.fineHi))} %`, ko: `${span(share(n.fineLo), share(n.fineHi), '~')}%` }),
		oddsW: { en: 'for whoever walks in', ko: '누가 들어오든' },
		powerT: { en: 'Electricity for cooling', ko: '냉방 전기' },
		power: (n) => (n.power ? same(`${n.power < 0 ? '−' : '+'}${Math.abs(n.power)} %`) : { en: 'as now', ko: '지금 그대로' }),
		powerW: (n) => (n.power ? { en: 'compared with 23 °C', ko: '23 °C일 때와 견주어' } : { en: 'at 23 °C', ko: '23 °C일 때' })
	},
	how: {
		en: 'Forty people in a summer office, simulated. Each is fine within 2 °C of a temperature of their own, somewhere from 19 to 30 °C. They answer twice a day at 22 to 28 °C and are counted where they most likely belong. A degree warmer takes 4.7 % less electricity for cooling, a degree cooler 6.5 % more (Korea Energy Agency).',
		ko: '여름_사무실의 마흔_사람을 모의했습니다. 저마다 19~30 °C_가운데 제_온도가_있고, 거기서 2 °C_안이면 편하다고_봅니다. 22~28 °C에서 하루_두_번_묻고, 사람_수는 있을_가능성이 가장_큰_자리에서_셉니다. 냉방_전기는 1 °C_높이면 4.7%_덜, 1 °C_낮추면 6.5%_더_듭니다(한국에너지공단).'
	}
};
