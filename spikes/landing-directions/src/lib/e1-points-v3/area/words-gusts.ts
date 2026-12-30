// The words of the neighbourhood to which three buildings have come, and of its wind.
import type { SceneWords } from './say.js';

/** what the new buildings do to the wind */
const WHY = {
	down: { en: 'Wind that strikes the tower pours down to the street.', ko: '고층_건물에 부딪힌_바람이 길로 쏟아져_내려옵니다.' },
	round: { en: 'Wind that strikes the tower pours down and speeds up round its corners.', ko: '고층_건물에 부딪힌_바람이 아래로 쏟아지고, 모퉁이를_돌며 빨라집니다.' },
	spent: { en: 'The wind that the tower turns down does not get this far.', ko: '고층_건물_주변에서 세진_바람이 여기까지는 오지_않습니다.' },
	roofs: { en: 'Where houses are low and close together, most of the wind passes over their roofs.', ko: '낮은_집이 촘촘히_모인_곳에서는 바람이 대부분 지붕_위로 지나갑니다.' },
	aside: { en: 'Wind that strikes the long buildings goes round them and speeds up a little.', ko: '긴_건물에 부딪힌_바람이 옆으로 돌아_나가며 조금_세집니다.' },
	corner: { en: 'Wind that strikes the long buildings speeds up round their corners.', ko: '긴_건물에 부딪힌_바람이 모퉁이를_돌며 빨라집니다.' },
	out: { en: 'Once it is out from between the buildings, the wind spreads and slows down again.', ko: '건물_사이를 빠져나온_바람은 퍼지면서 다시_약해집니다.' },
	between: { en: 'The wind is squeezed between the two long buildings and speeds up.', ko: '긴_건물 두_동_사이로 바람이_몰려 빨라집니다.' }
} as const;
/** the places of the walk, one after another: their names with the new buildings and while their lots were empty, and why the
 *  wind there is as it is now */
const AT = [
	{ after: { en: 'In front of the tower', ko: '고층 건물 바로 앞' }, before: { en: 'In front of the left lot', ko: '왼쪽 빈 땅 바로 앞' }, why: WHY.down },
	{ after: { en: 'Beside the tower', ko: '고층 건물 바로 옆' }, before: { en: 'Beside the left lot', ko: '왼쪽 빈 땅 바로 옆' }, why: WHY.round },
	{ after: { en: '20 m past the tower', ko: '고층 건물에서 20 m' }, before: { en: '15 m past the left lot', ko: '왼쪽 빈 땅에서 15 m' }, why: WHY.round },
	{ after: { en: '40 m past the tower', ko: '고층 건물에서 40 m' }, before: { en: '36 m past the left lot', ko: '왼쪽 빈 땅에서 36 m' }, why: WHY.spent },
	{ after: { en: 'Among the old houses', ko: '오래된 집들 사이' }, before: { en: 'Among the old houses', ko: '오래된 집들 사이' }, why: WHY.roofs },
	{ after: { en: 'Facing the long buildings', ko: '긴 건물 두 동 앞' }, before: { en: 'In front of the right lot', ko: '오른쪽 빈 땅 앞' }, why: WHY.aside },
	{ after: { en: 'At a long building’s corner', ko: '긴 건물 모퉁이' }, before: { en: 'At the right lot’s corner', ko: '오른쪽 빈 땅 모퉁이' }, why: WHY.corner },
	{ after: { en: 'Between the long buildings', ko: '긴 건물 두 동 사이' }, before: { en: 'On the right lot', ko: '오른쪽 빈 땅 안' }, why: WHY.between },
	{ after: { en: 'Past the long buildings', ko: '긴 건물을 지난 곳' }, before: { en: 'Past the right lot', ko: '오른쪽 빈 땅을 지난 곳' }, why: WHY.out }
] as const;
const per = (n: number) => (n ? `${n}%` : 'under 1%'), perKo = (n: number) => (n ? `${n}%` : '1% 미만'), wasKo = (n: number) => (n ? `${n}%였습니다` : '1% 미만이었습니다');
const LEFT = { en: 'left lot', ko: '왼쪽 빈 땅' }, RIGHT = { en: 'right lot', ko: '오른쪽 빈 땅' };

export const words: SceneWords = {
	head: { en: ['Three new buildings.', 'Where does the wind catch you?'], ko: ['새 건물 셋이 들어섰습니다.', '어디에서 바람이 세질까요?'] },
	column: { en: ['Three new', 'buildings.', 'Where does the', 'wind catch you?'], ko: ['새 건물 셋이', '들어섰습니다.', '어디에서 바람이', '세질까요?'] },
	say: (n) =>
		n.before
			? { en: `Before the new buildings came, the chance of a gust here on a windy day was ${per(n.then)}. With them it is ${per(n.now)}.`, ko: `새_건물이 들어서기_전에는 바람이_센_날 이곳에 돌풍이_불_확률이_${wasKo(n.then)}. 들어선_뒤에는 ${perKo(n.now)}입니다.` }
			: { en: `${AT[n.at].why.en} On a windy day the chance of a gust here is ${per(n.now)}. Before the new buildings came it was ${per(n.then)}.`, ko: `${AT[n.at].why.ko} 바람이_센_날 이곳에 돌풍이_불_확률은_${perKo(n.now)}입니다. 새_건물이 들어서기_전에는 ${wasKo(n.then)}.` },
	set: { en: 'You stand', ko: '서 있는 곳' },
	picks: { en: 'The neighbourhood', ko: '동네' },
	value: (v, pick) => AT[Math.round(v)][pick ? 'before' : 'after'],
	mark: (v, pick) => (v === 4 ? { en: 'old houses', ko: '오래된 집들' } : pick ? (v < 4 ? LEFT : RIGHT) : v < 4 ? { en: 'tower', ko: '고층 건물' } : { en: 'long buildings', ko: '긴 건물 두 동' }),
	in: {
		after: { en: 'With the new buildings', ko: '새 건물이 들어선 뒤' },
		before: { en: 'Before them', ko: '들어서기 전' },
		dot: { en: 'one dot: a 1% chance of a gust on a windy day', ko: '점 하나: 바람이_센_날 돌풍이_불_확률 1%' },
		wind: { en: 'wind', ko: '바람' },
		strong: { en: 'strong wind', ko: '센 바람' },
		gust: { en: 'gust', ko: '돌풍' },
		from: { en: 'strong north-west wind', ko: '강한 북서풍' },
		lot0: { en: 'where the tower will stand', ko: '고층_건물이 들어설_곳' },
		lot1: { en: 'where two long buildings will stand', ko: '긴_건물 두_동이 들어설_곳' },
		towerN: { en: 'tower', ko: '고층 건물' },
		longN: { en: 'two long buildings', ko: '긴 건물 두 동' },
		oldN: { en: 'existing building', ko: '원래 있던 건물' }
	},
	how: {
		en: 'A windy day is one of the windiest third of all days. The dots show the chance that, at least once on such a day, a gust of 10 m/s or more blows there, strong enough to blow washing off the line. The chance counts winds from every side: it comes from a wind-tunnel test on a model of a real neighbourhood in Japan and from Tokyo’s wind record. The lines that move are one of those winds, a north-west wind as strong as on the two windiest days of a year, simulated with all its eddies.',
		ko: '‘바람이_센_날’은 모든_날_가운데 바람이_가장_센 3분의_1을 뜻합니다. 점_기둥은 그런_날 빨래가 날아갈_만큼 센_돌풍(초속_10 m 이상)이 한_번이라도_불_확률을 보여_줍니다. 일본에_실제로_있는 동네의_모형에 모든_방향의_바람을 불어_본_실험과 도쿄의_바람_기록으로 확률을_계산했습니다. 흐르는_선은 한_방향만_골라, 한_해_가운데 바람이_가장_센_이틀에만_불_만큼 강한_북서풍이 소용돌이치는_모습까지 시뮬레이션한_것입니다.'
	}
};
