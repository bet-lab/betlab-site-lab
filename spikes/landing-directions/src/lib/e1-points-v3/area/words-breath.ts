// The words of the classroom and its second-hand air.
import { AIRINGS, CLASS, EACH, lesson, PEOPLE, TILL } from './breath.js';
import type { Numbers } from './scene.js';
import { clock, same, type SceneWords } from './say.js';

const WAYS = [{ en: 'windows shut', ko: '창을 닫아 둠' }, { en: 'wide open in the breaks', ko: '쉬는 시간에 활짝' }, { en: 'one window ajar', ko: '창 하나를 조금' }, { en: 'both sides ajar', ko: '양쪽 창을 모두 조금' }, { en: 'ventilation unit', ko: '환기 장치' }];
/** the same on a phone, where each stands under a small graph */
const SHORT = [{ en: 'shut', ko: '닫음' }, { en: 'breaks', ko: '쉬는 시간' }, { en: 'one ajar', ko: '창 하나' }, { en: 'both ajar', ko: '양쪽 창' }, { en: 'unit', ko: '환기 장치' }];
/** how often one breathes what somebody has breathed out: a count is told sooner than a share */
const times = (n: number) => ({ en: `1 in ${n}`, ko: `${n}번에 1번` });
/** how many small heaters of a kilowatt give as much heat */
const HEATERS = { en: ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'], ko: ['영', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟'] };

export const words: SceneWords = {
	head: { en: ['Who breathed', 'this_air before you?'], ko: ['지금 마신 숨,', '누가 내쉰 걸까요?'] },
	column: { en: ['Who breathed', 'this air', 'before you?'], ko: ['지금 마신 숨,', '누가 내쉰', '걸까요?'] },
	say: (n) => {
		const h = Math.round(n.heat);
		return [
			// what airing has to do with who falls ill: Rudnick and Milton 2003, of influenza and other common infections of the airways
			{ en: `The windows stay shut because it is cold. One breath in_${n.again} is air that somebody has breathed out_before. Flu and other infections travel in that_air.`, ko: `추워서 창을_닫아 두었습니다. 숨_${n.again}번에 한_번꼴로 이미 누군가_내쉰 공기를_마십니다. 독감_같은 병도 그_공기를_타고 옮습니다.` },
			{ en: `Ten minutes with the windows wide open clear the room, but the next lesson fills it_again. One breath in_${n.again} is still second-hand.`, ko: `쉬는_시간_10분만 창을_활짝_열어도 교실이_비워집니다. 하지만 수업이_시작되면 다시_찹니다. 그래도 숨_${n.again}번에 한_번꼴로 줄었습니다.` },
			{ en: `One window ajar all morning does about as much as opening up in every_break: one breath in_${n.again}.`, ko: `창_하나를 오전_내내 조금_열어_두면 쉬는_시간마다 활짝_여는_것과 비슷합니다. 숨_${n.again}번에 한_번꼴입니다.` },
			{ en: `With windows ajar on both sides, fresh air crosses the room all_morning: one breath in_${n.again}. But warming that much cold_air takes as much heat as ${HEATERS.en[h]} small electric_heaters.`, ko: `양쪽_창을 모두 조금씩_열면 새_공기가 교실을_가로지릅니다. 숨_${n.again}번에 한_번꼴로 줄지만, 그_찬_공기를 데우는_데 작은_전기_히터 ${HEATERS.ko[h]}_대만큼의 열이_듭니다.` },
			{ en: `A ventilation unit hands the warmth of the outgoing_air to the fresh air coming_in. The room is about as fresh as with both sides_open, for less than a_third of the_heat.`, ko: `환기_장치는 나가는_공기의 온기를 들어오는_새_공기에 넘겨_줍니다. 양쪽_창을_연_것만큼 맑은데, 데우는_열은 3분의_1도_안_듭니다.` }
		][n.v];
	},
	set: { en: 'Airing the room', ko: '환기하는 방법' },
	value: (v) => WAYS[v],
	mark: () => same(''),
	in: {
		...Object.fromEntries(WAYS.map((name, i) => [`n${i}`, name])),
		...Object.fromEntries(SHORT.map((name, i) => [`s${i}`, name])),
		...Object.fromEntries(WAYS.map((_, i) => [`w${i}`, (n: Numbers) => times(n[`w${i}`])])),
		...Object.fromEntries(WAYS.map((_, i) => [`x${i}`, (n: Numbers) => ({ ...times(n[`w${i}`]), ko: `1/${n[`w${i}`]}` })])),
		limit: { en: 'classroom limit (1,000_ppm_CO₂)', ko: '교실_기준 (CO₂_1,000_ppm)' },
		key: (n) => ({ en: `Each red dot: ${n.each} litres of breathed-out air`, ko: `붉은 점 하나: 누군가 내쉰 공기 ${n.each}리터` }),
		cold: { en: '0 °C outside', ko: '바깥 0 °C' },
		unit: { en: 'outgoing air warms the incoming air', ko: '나가는 공기가 들어오는 공기를 데웁니다' },
		// whether they sit there or have gone out goes with the hour
		hour: (n) => (lesson(n.hour) && n.hour < TILL ? { en: `${clock(n.hour)} lesson`, ko: `${clock(n.hour)} 수업 중` } : { en: `${clock(n.hour)} break`, ko: `${clock(n.hour)} 쉬는 시간` }),
		lungs: (n) => ({ en: `One breath at ${clock(n.hour)}`, ko: `${clock(n.hour)}에 마신 숨` }),
		againT: { en: 'Second-hand breaths', ko: '누군가 내쉰 숨' },
		again: (n) => times(n.again),
		againW: { en: 'average of the_lessons', ko: '수업 시간 평균' },
		heatT: { en: 'Heat for the fresh air', ko: '새 공기를 데우는 열' },
		heat: (n) => same(`${n.heat.toFixed(1)} kW`),
		heatW: { en: 'average of the_morning', ko: '오전 평균' }
	},
	how: {
		en: `Three lessons of 50 minutes with ${PEOPLE} people in a classroom of ${CLASS.long * CLASS.deep} m², on a morning at 0 °C. Three in four go out during the breaks. The ventilation unit moves ${EACH} m³ of air an hour for each person and keeps ${100 * AIRINGS[4].back}% of the heat.`,
		ko: `${CLASS.long * CLASS.deep} m²_교실에서 ${PEOPLE}명이 50분_수업을 세_번_하는 0 °C의_아침입니다. 쉬는_시간에는 넷_중_셋이 나갑니다. 환기_장치는 한_사람에 시간당_${EACH} m³의 공기를_바꾸고 열의_${100 * AIRINGS[4].back}%\u2060를 되돌립니다.`
	}
};
