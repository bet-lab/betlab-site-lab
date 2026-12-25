// The words of the street and its trees.
import type { SceneWords } from './say.js';
import { air, STREET } from './shade.js';
import { hourWords } from './shade-hours.js';

/** hours to a tenth, but none is none */
const tenth = (h: number) => (h ? h.toFixed(1) : '0');
const years = (n: number) => `${n} ${n === 1 ? 'year' : 'years'}`;

export const words: SceneWords = {
	head: { en: ['Two rows of trees,', 'and it feels six degrees cooler'], ko: ['나무 두 줄이면', '6도 덜 덥습니다'] },
	column: { en: ['Two rows', 'of trees, and', 'it feels six', 'degrees cooler'], ko: ['나무 두 줄이면', '6도 덜 덥습니다'] },
	say: (n) =>
		n.v < 3
			? { en: `The trees have just been planted. At three on an August afternoon the sun beats down on the pavement, and it feels like ${n.feels} °C.`, ko: `나무를_막_심었습니다. 8월_오후_3시, 보도에_햇볕이_내리쬐고 ${n.feels} °C처럼_느껴집니다.` }
			: !n.meet
				? { en: `After ${n.v} years there are still gaps between the treetops. At three it feels like ${n.feels} °C, ${n.less} °C less than without trees.`, ko: `심은_지_${n.v}년, 나무_사이로 아직_해가_듭니다. 오후_3시에_${n.feels} °C처럼_느껴져 나무가_없을_때보다_${n.less}도_낮습니다.` }
				: { en: `After ${n.v} years the treetops meet. The air is just as hot as before, but in their shade it feels like ${n.feels} °C instead of ${n.was} °C.`, ko: `심은_지_${n.v}년이면 그늘이_이어집니다. 공기는_여전히_뜨거운데, 그늘에서는_${n.was} °C가_아니라 ${n.feels} °C처럼_느껴집니다.` },
	set: { en: 'Years since planting', ko: '심은 뒤' },
	value: (v) => ({ en: v < 0.5 ? 'just planted' : years(Math.round(v)), ko: v < 0.5 ? '막 심었을 때' : `${Math.round(v)}년` }),
	mark: (v) => ({ en: v ? `${v}` : 'today', ko: v ? `${v}년` : '오늘' }),
	in: {
		mother: { en: 'A mother and her daughter', ko: '엄마와 딸' },
		same: (n) => ({ en: `The same two, ${n.v} years on`, ko: `${n.v}년 뒤의 두 사람` }),
		grandson: (n) => ({ en: `Now with her grandson, ${n.v} years on`, ko: `${n.v}년 뒤, 손자와 함께` }),
		// the same in two lines, of which the lower one is always there
		mother1: { en: 'A mother and', ko: '' },
		mother2: { en: 'her daughter', ko: '엄마와 딸' },
		same1: (n) => ({ en: 'The same two,', ko: `${n.v}년 뒤의` }),
		same2: (n) => ({ en: `${n.v} years on`, ko: '두 사람' }),
		grandson1: (n) => ({ en: 'Now with her grandson,', ko: `${n.v}년 뒤,` }),
		grandson2: (n) => ({ en: `${n.v} years on`, ko: '손자와 함께' }),
		feelsT: { en: 'What it feels like at 3 pm', ko: '오후 3시의 체감온도' },
		feels: (n) => ({ en: `${n.feels} °C`, ko: `${n.feels} °C` }),
		feelsW: (n) => (n.less ? { en: `${n.was} °C without trees`, ko: `나무가 없으면 ${n.was} °C` } : { en: 'the same as without trees', ko: '나무가 없을 때와 같음' }),
		groundT: { en: 'The pavement at 3 pm', ko: '오후 3시의 바닥 온도' },
		ground: (n) => ({ en: `${n.ground} °C`, ko: `${n.ground} °C` }),
		groundW: (n) => (n.groundWas > n.ground ? { en: `${n.groundWas} °C without trees`, ko: `나무가 없으면 ${n.groundWas} °C` } : { en: 'the same as without trees', ko: '나무가 없을 때와 같음' }),
		danger: (n) => ({ en: `Over ${n.danger} °C: very strong heat stress`, ko: `${n.danger} °C를 넘으면 매우 강한 더위 스트레스` }),
		// those that are just planted take a few minutes off it, which would only be asked about
		long: (n) => (n.v < 3 ? { en: `${tenth(n.hotWas)} h a day without trees`, ko: `나무가 없으면 하루 ${tenth(n.hotWas)}시간` } : { en: `${tenth(n.hotWas)} h a day without trees, ${tenth(n.hot)} h with_them`, ko: `나무가 없으면 하루 ${tenth(n.hotWas)}시간, 있으면 ${tenth(n.hot)}시간` }),
		strain: (n) => ({ en: `from_${n.strain} °C: strong_heat_stress`, ko: `${n.strain} °C를 넘으면 강한_더위_스트레스` }),
		over: (n) => ({ en: `${n.danger} °C`, ko: `${n.danger} °C` }),
		bare: { en: 'without trees', ko: '나무가 없으면' },
		with: (n) => (n.v < 1 ? { en: 'just planted', ko: '막 심었을 때' } : { en: `after ${years(n.v)}`, ko: `심은 지 ${n.v}년` }),
		row: { en: 'Feels like at 3 pm', ko: '오후 3시 체감' },
		...hourWords
	},
	how: {
		en: `A clear day early in August in Gwangju; the air is ${air(15)} °C at three. A street ${STREET.wide} m wide between buildings ${STREET.high} m high, with zelkova trees every ${STREET.apart} m on both sides. What it feels like (UTCI) counts sun, heat from the ground and walls, wind and humidity for somebody walking on the sunnier side without_a_parasol.`,
		ko: `맑은_8월_초의_광주, 오후_3시_기온은 ${air(15)} °C입니다. ${STREET.high} m_높이의_건물_사이 폭_${STREET.wide} m_거리에 느티나무를_${STREET.apart} m마다 두_줄로_심었습니다. 체감온도\u2060(UTCI)\u2060는 햇볕, 바닥과_벽의_열, 바람, 습도를 함께_계산한_값이고, 해가_더_드는_쪽을 양산_없이_걷는_사람의_것입니다.`
	}
};
