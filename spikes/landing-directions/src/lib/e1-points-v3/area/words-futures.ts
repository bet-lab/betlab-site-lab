// The words of the hundred futures: how much insulation pays for itself.
import type { Numbers } from './scene.js';
import { same, won, type SceneWords } from './say.js';

export const words: SceneWords = {
	head: { en: ['How much insulation', 'pays for itself?'], ko: ['얼마나 두껍게 단열해야', '본전을 뽑을까요?'] },
	say: (n) =>
		n.v < 1
			? { en: 'Heat leaks through an old wall. Insulation cuts the bills, but the work is paid for first. Nobody knows the next twenty years, so we draw 100 possible futures.', ko: '낡은_벽으로 열이_샙니다. 단열하면 난방비가_줄지만 공사비가_먼저_듭니다. 앞으로_20년은 아무도_모르니 있을_법한_미래를 100가지_그려_봅니다.' }
			: n.v < 40
				? { en: `${n.v} mm is too thin. It costs ${n.dear} % of what ${n.best} mm does, yet ${n.leak} % of the heat still leaks out. The money comes back in ${n.pays} of the 100 futures.`, ko: `${n.v} mm는 너무_얇습니다. 공사비는 ${n.best} mm일_때의 ${n.dear}%\u2060나_드는데 새던_열의 ${n.leak}%\u2060가 아직_샙니다. 본전을_뽑는_미래는 100가지_중_${n.pays}가지입니다.` }
				: n.v > 200
					? { en: `${n.v} mm is too thick. Next to ${n.best} mm it costs ${n.dear - 100} %_more but saves only ${n.spares - 100} %_more. The money comes back in only ${n.pays} of the 100 futures.`, ko: `${n.v} mm는 너무_두껍습니다. ${n.best} mm보다 공사비는 ${n.dear - 100}%_더_드는데 아끼는_돈은 ${n.spares - 100}%\u2060만_늘어납니다. 본전을_뽑는_미래는 100가지_중_${n.pays}가지뿐입니다.` }
					: Math.abs(n.v - n.best) <= 10
						? { en: `Around ${n.best} mm does best. The money comes back in ${n.pays} of the 100 futures. A little thicker or thinner makes hardly any difference.`, ko: `${n.best} mm_안팎이 가장_낫습니다. 미래_100가지_중_${n.pays}가지에서 본전을_뽑습니다. 조금_두껍거나_얇아도 크게_다르지_않습니다.` }
						: n.v >= n.lo && n.v <= n.hi
							? { en: `${n.v} mm does about as well as ${n.best} mm. The money comes back in ${n.pays} of the 100 futures. Anywhere from ${n.lo} to ${n.hi} mm, it does in ${n.least} or more.`, ko: `${n.v} mm도 ${n.best} mm와 거의_같습니다. 미래_100가지_중_${n.pays}가지에서 본전을_뽑습니다. ${n.lo} mm부터 ${n.hi} mm까지는 어디를_골라도 ${n.least}가지_이상입니다.` }
							: { en: `With ${n.v} mm, the money comes back in ${n.pays} of the 100 futures. Around ${n.best} mm it does in ${n.most}.`, ko: `${n.v} mm면 미래_100가지_중_${n.pays}가지에서 본전을_뽑습니다. ${n.best} mm_안팎이면 ${n.most}가지로_더_많습니다.` },
	set: { en: 'Insulation', ko: '단열재 두께' },
	value: (v) => same(`${v} mm`),
	mark: (v) => same(v ? `${v} mm` : '0'),
	in: {
		brick: { en: 'Old wall', ko: '낡은 벽' },
		wool: { en: 'Insulation', ko: '단열재' },
		leak: (n) => (n.v ? { en: `Heat lost ${n.leak} %`, ko: `새는 열 ${n.leak}%` } : { en: 'Heat lost', ko: '새는 열' }),
		even: { en: 'Break-even', ko: '본전' },
		cost: (n) => ({ en: `Cost ₩${(n.cost / 100).toFixed(1)} million`, ko: `공사비 ${won(n.cost)}만 원` }),
		ahead: { en: '100 possible futures', ko: '있을 법한 미래 100가지' },
		left: { en: 'Gained', ko: '남는 돈' },
		owed: { en: 'Not yet back', ko: '덜 갚은 돈' },
		y0: { en: 'Today', ko: '지금' },
		...Object.fromEntries([5, 10, 15, 20].map((y) => [`y${y}`, { en: `${y} years`, ko: `${y}년 뒤` }])),
		when: { en: 'Year it breaks even', ko: '본전을 뽑는 해' },
		one: { en: 'One dot, one future', ko: '점 하나가 미래 하나' },
		each: { en: 'Each dot: the year a future breaks even', ko: '점 하나마다 미래 하나가 본전을 뽑는 해' },
		never: { en: 'Not in 20 years', ko: '20년_안에 못_뽑음' },
		odds: { en: 'Futures that break even, of 100', ko: '100가지_중 본전을_뽑는_미래' },
		...Object.fromEntries(Array.from({ length: 31 }, (_, i) => [`p${10 * i}`, (n: Numbers) => same(`${n[`p${10 * i}`]}`)])),
		// the one that is told
		...Object.fromEntries(Array.from({ length: 20 }, (_, i) => [`back${i + 1}`, { en: `year ${i + 1}`, ko: `${i + 1}년째` }])),
		made: { en: 'Each future has its own', ko: '미래마다 다른 세 가지' },
		lot0: { en: 'winters', ko: '겨울의 추위' },
		lot1: { en: 'gas price', ko: '가스 요금' },
		lot2: { en: 'thermostat', ko: '실내 온도' },
		...Object.fromEntries(Array.from({ length: 21 }, (_, i) => [`cold${i}`, { en: `${i} of 20 colder`, ko: `20년_중 ${i}년_추움` }])),
		...Object.fromEntries(Array.from({ length: 61 }, (_, i) => 5 * i - 60).map((k) => [`gas${k}`, k ? { en: `${k < 0 ? 'down' : 'up'} ${Math.abs(k)} %`, ko: `${Math.abs(k)}% ${k < 0 ? '내림' : '오름'}` } : { en: 'as today', ko: '지금과 같음' }])),
		keepLess: { en: 'cooler than most', ko: '서늘하게 지냄' },
		keepSame: { en: 'like most homes', ko: '보통으로 지냄' },
		keepMore: { en: 'warmer than most', ko: '따뜻하게 지냄' },
		paysT: { en: 'Futures that break even', ko: '본전을 뽑는 미래' },
		pays: (n) => ({ en: `${n.pays} of 100`, ko: `100 중 ${n.pays}` }),
		paysW: (n) => (n.pays < n.most ? { en: `${n.most} of 100 at best`, ko: `가장 많을 때 100 중 ${n.most}` } : { en: 'no thickness does better', ko: '이보다 나은 두께는 없습니다' }),
		netT: { en: 'Left after twenty years', ko: '20년 뒤에 남는 돈' },
		net: (n) => ({ en: n.net ? `${n.net < 0 ? '−' : '+'}₩${(Math.abs(n.net) / 100).toFixed(1)} million` : '₩0', ko: n.net ? `${n.net < 0 ? '−' : '+'}${won(Math.abs(n.net))}만 원` : '0원' }),
		netW: (n) => (n.v ? { en: 'half the futures do better', ko: '미래의 절반은 이보다 많습니다' } : { en: 'before any work', ko: '공사하기 전입니다' })
	},
	how: {
		en: 'An old house with 150 m² of wall, at today’s prices and without interest. The hundred futures differ in how cold the winters are, where the gas price goes and how warm people keep the house. Only money is compared here: new houses, built with carbon and comfort in mind too, get thicker insulation.',
		ko: '벽이_150 m²인 낡은_집입니다. 오늘_가격으로_셈하고 이자는_넣지_않았습니다. 겨울의_추위, 가스_요금, 집을_따뜻하게_지내는_정도를 저마다_다르게_잡아 미래_100가지를_만들었습니다. 이_집에서_돈만_따진_결과라, 탄소와_쾌적함까지_생각해 새로_짓는_집은 이보다_두껍게_단열합니다.'
	}
};
