// The words of the holes: how many of them heat a hospital, that this hangs on how well the ground carries heat, what three
// days of warm water have to say on that, and how many are drilled for the best guess and how many to be safe.
import { same, won, type SceneWords } from './say.js';

const NUMBERS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];

export const words: SceneWords = {
	head: { en: ['How many holes', 'heat a hospital?'], ko: ['땅속 구멍 몇 개면', '병원이 따뜻할까요?'] },
	picks: { en: 'How safe it has to be', ko: '얼마나 안전하게 뚫을지' },
	say: (n) =>
		n.v < 1
			? { en: `A hospital draws its heat from holes in the ground: ${n.least} where the ground carries heat well, ${n.most} where it does so poorly. Nobody knows which it is, so ${n.first} are drilled to be safe.`, ko: `병원이_땅속_구멍에서 열을_얻습니다. 열을_잘_전하는_땅이면 ${n.least}개, 잘_못_전하는_땅이면 ${n.most}개가_듭니다. 어떤_땅인지 모르니_넉넉히 ${n.first}개를_뚫습니다.` }
			: !n.guessed
				? { en: 'So one hole is tested first, with warm water. The better the ground carries the heat away, the less the water warms. The first hours tell little.', ko: `그래서_구멍_하나로 먼저_시험합니다. 더운_물을_돌리면 땅이_열을_잘_전할수록 덜_뜨거워집니다. 처음_몇_시간은 알_수_있는_것이 적습니다.` }
				: n.v < 72
					? { en: `After ${n.v} hours the best guess is a conductivity of_${n.best.toFixed(1)}, which takes ${n.guess} holes. But they are enough in only ${n.half} cases of_100, so ${NUMBERS[n.extra]} more ${n.extra === 1 ? 'is' : 'are'} drilled to be safe.`, ko: `${n.v}시간을_재고_나니 가장_그럴듯한 열전도율은_${n.best.toFixed(1)}이고, 그러면 ${n.guess}개가_듭니다. 하지만 100가지_경우_중 ${n.half}가지에서만_충분해서, 안전하게 ${n.extra}개를_더_뚫습니다.` }
					: { en: `After three days the best guess takes ${n.guess} holes, enough in ${n.half} cases of_100. With one more it is_${n.enough}. Without the test, ${n.first} would have been drilled.`, ko: `사흘을_재고_나니 가장_그럴듯한_값으로는 ${n.guess}개, 100가지_경우_중 ${n.half}가지에서_충분합니다. 하나만_더_뚫으면 ${n.enough}가지에서_충분합니다. 재지_않았다면 ${n.first}개를_뚫었을_것입니다.` },
	set: { en: 'Warm water has run for', ko: '더운 물을 돌린 시간' },
	value: (v) => ({ en: v === 1 ? '1 hour' : `${v} hours`, ko: `${v}시간` }),
	mark: (v) => (v ? { en: `${v} h`, ko: `${v}시간` } : { en: 'before', ko: '재기 전' }),
	in: {
		deg: same(''),
		n: same(''),
		k: same(''),
		...Object.fromEntries([24, 48, 72].map((h) => [`h${h}`, { en: `${h} h`, ko: `${h}시간` }])),
		testT: { en: 'Water in the test hole', ko: '시험 구멍의 물 온도' },
		testW: { en: 'warms less in better ground', ko: '땅이_열을_잘_전할수록 덜_오릅니다' },
		carryT: { en: 'How well the ground carries heat', ko: '땅이 열을 전하는 정도' },
		carryW: { en: 'thermal conductivity, W/m·K', ko: '열전도율, W/m·K' },
		longT: { en: 'How much must be drilled', ko: '뚫어야 할 길이' },
		longW: { en: 'probability density', ko: '확률밀도' },
		sure95: { en: 'Enough in 95 of 100', ko: '95가지에서 충분' },
		sure99: { en: 'in 99', ko: '99가지에서' },
		poorly: { en: 'poorly', ko: '잘 못 전함' },
		well: { en: 'well', ko: '잘 전함' },
		now: (n) => ({ en: `Water ${n.water.toFixed(1)} °C`, ko: `물 ${n.water.toFixed(1)} °C` }),
		warmth: { en: 'Water', ko: '물 온도' },
		one: { en: 'One thread, one possible ground', ko: '실 하나가 있을 법한 땅 하나' },
		oneP: { en: 'One_thread, one_possible ground', ko: '실_하나가 있을_법한_땅_하나' },
		oneW: { en: 'The higher they pile up, the likelier', ko: '높이 쌓인 곳일수록 그럴듯합니다' },
		deep: { en: '150 m', ko: '150 m' },
		test: { en: 'Test hole', ko: '시험 구멍' },
		guessW: (n) => (n.guessed ? { en: `Best guess, enough in ${n.half} cases of 100`, ko: `가장 그럴듯한 값, 100가지 중 ${n.half}가지에서 충분` } : { en: `Middle of the range, enough in ${n.half} cases of 100`, ko: `가운데 값, 100가지 중 ${n.half}가지에서 충분` }),
		guessP: (n) => (n.guessed ? { en: `Best guess, enough in ${n.half} of 100`, ko: `가장 그럴듯한 값, 100가지 중 ${n.half}` } : { en: `Middle, enough in ${n.half} of 100`, ko: `가운데 값, 100가지 중 ${n.half}` }),
		guessQ: (n) => (n.guessed ? { en: `Best guess, ${n.half} of 100`, ko: `가장 그럴듯한 값, 100가지 중 ${n.half}` } : { en: `Middle, ${n.half} of 100`, ko: `가운데 값, 100가지 중 ${n.half}` }),
		guessN: { en: 'maximum likelihood', ko: '최대가능도 추정' },
		guess: (n) => ({ en: `${n.guess} holes`, ko: `${n.guess}개` }),
		drillW: (n) => ({ en: `To be safe, enough in ${n.enough} cases of 100`, ko: `안전하게, 100가지 중 ${n.enough}가지에서 충분` }),
		drillP: (n) => ({ en: `Safe, enough in ${n.enough} of 100`, ko: `안전하게, 100가지 중 ${n.enough}` }),
		drillQ: (n) => ({ en: `Safe, ${n.enough} of 100`, ko: `안전하게, 100가지 중 ${n.enough}` }),
		drillN: (n) => ({ en: `${n.rule}th percentile`, ko: `${n.rule}번째 백분위수` }),
		drill: (n) => ({ en: `${n.drill} holes`, ko: `${n.drill}개` }),
		fewer: (n) => ({ en: `${n.fewer} fewer`, ko: `${n.fewer}개 덜` }),
		odds: { en: 'Holes to drill', ko: '뚫을 구멍 수' },
		oddsP: { en: 'Holes to drill, probability density', ko: '뚫을 구멍 수, 확률밀도' },
		extraT: { en: 'Drilled only to be safe', ko: '몰라서 더 뚫는 구멍' },
		extra: (n) => ({ en: n.extra === 1 ? '1 hole' : `${n.extra} holes`, ko: `${n.extra}개` }),
		extraW: (n) => ({ en: n.guessed ? `beyond the ${n.guess} of the best guess` : `beyond ${n.guess}, the middle of the range`, ko: `${n.guessed ? '가장_그럴듯한_값' : '가운데_값'} ${n.guess}개에 더해` }),
		sparedT: { en: 'Drilling saved', ko: '덜 드는 공사비' },
		spared: (n) => (n.fewer ? { en: `₩${n.spared / 100} million`, ko: `${won(n.spared)}만 원` } : { en: '₩0', ko: '0원' }),
		sparedW: (n) => (n.fewer ? { en: `${won(n.metres)} m not drilled`, ko: `${won(n.metres)} m를 덜 뚫습니다` } : { en: `${won(n.all)} m to drill`, ko: `모두 ${won(n.all)} m를 뚫습니다` })
	},
	how: {
		en: 'A hospital of 2,400 m² that a heat pump heats, rooms and hot water, from holes 6 m apart in one row. The test, a thermal response test, is worked out, not measured. The best guess is what fits the water best by least squares, the maximum likelihood; to be safe, the length is taken at the 95th or the 99th percentile. The hundred grounds stand for the posterior, and how fast it narrows follows the lab’s own paper on the test. They differ only in how well they carry heat. A length is enough if the water is still warm enough after twenty winters. Prices of 2014, without the cost of the test.',
		ko: '난방과_온수를_히트펌프로_대는 2,400 m²_병원이고, 구멍은_한_줄로 6 m마다_뚫습니다. 이런_시험을 열응답시험이라고_합니다. 물의_온도는 잰_값이_아니라_계산한_값입니다. 가장_그럴듯한_값은 최소제곱으로_잰_온도에_가장_잘_맞춘 최대가능도_추정값이고, 안전한_길이는 95번째나_99번째 백분위수로_정합니다. 백_가지_땅은 사후분포를_나타내고, 그_폭이_좁혀지는_빠르기는 이_시험을_다룬 연구실의_논문을_따랐습니다. 땅마다 열을_전하는_정도만_다릅니다. 스무_번째_겨울에도 물이_너무_차가워지지_않으면_충분하다고_봅니다. 공사비는 2014년_값이고, 시험하는_비용은_빼지_않았습니다.'
	}
};
