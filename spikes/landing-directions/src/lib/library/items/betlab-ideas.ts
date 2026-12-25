// betlab's own scenes for a landing (part of the hub's one list, index.ts): what the landings of E1 v4 and
// E3 v2 tried in their places and did not keep. Each opens its landing as it stood that day, at the scene.
// The pages are builds of the commits that hold those versions, kept out of git with their media under
// sites/betlab/media/ideas-<landing>/<commit>/; a recording of each scene and its poster are beside the
// 참고 page's media. E1 v4's commits are the tag `e1-points-v4-scenes`; E3 v2's are the tags
// `e3-strata-v2-scenes` and `e3-strata-v2-geo-d-h`.
import type { IdeaRef } from '../types.js';

type Notes = { 무엇: string; 조작: string; 까닭: string };

/** The scenes of one landing that were not kept: `scene(area, [commit, query], slug, name, notes)` is the
 *  area it stood in, the build it stands in (and the query that picks it there), and what became of it. */
const scenesOf = <Commit extends string, Area extends string>(landing: {
	/** `e1v4`: names the pages' folder, the recordings, the set (sets.ts) and the source (sources.ts) */
	id: string;
	/** the study's folder under sites/betlab/ */
	page: string;
	/** how many screens of its stage down the landing the area's scene stands: the page opens at `#at=…` */
	at: (commit: Commit, area: Area) => number;
	/** what each area's place came to */
	settled: Record<Area, string>;
}) => {
	const { id, page, at, settled } = landing;
	return (area: Area, [commit, query]: [Commit, string?], slug: string, name: string, notes: Notes): IdeaRef => ({
		kind: 'idea',
		slug: `${id}-${slug}`,
		name,
		url: `sites/betlab/media/ideas-${id}/${commit}/sites/betlab/${page}/${query ?? ''}#at=${at(commit, area)}`,
		source: `betlab-scenes-${id}`,
		tags: { projects: ['betlab'], set: `scenes-${id}`, section: `scene-${area}` },
		media: { dir: 'sites/betlab/refs/media/ideas', clip: `${id}-${slug}.mp4`, poster: `${id}-${slug}.jpg` },
		notes: { 무엇: notes.무엇, 조작: notes.조작, 그다음: `${notes.까닭} ${settled[area]}` }
	});
};

const byItself = '스크롤로 들어가면 저절로 진행';

// ---------- E1 v4 ----------

/** Where the places of the landing start in each of the builds, in screens of scroll. */
const starts = {
	fa86127c: { probabilistic: 0.5, ai: 2.76, exergy: 4.32, renewable: 5.88 },
	'801ff25c': { probabilistic: 0.5, ai: 2.76, exergy: 4.57, renewable: 6.38 },
	'07852a5b': { probabilistic: 0.5, ai: 2.86, exergy: 5.02, renewable: 7.18 },
	'95e50c6d': { probabilistic: 0.5, ai: 2.86, exergy: 5.02, renewable: 7.18 }
};

const scene = scenesOf<keyof typeof starts, keyof (typeof starts)['fa86127c']>({
	id: 'e1v4',
	page: 'e1-points-v4',
	at: (commit, area) => starts[commit][area],
	settled: {
		probabilistic: '확률 장면은 「백 가지 아침」으로 정해졌습니다.',
		ai: 'AI 장면은 「도시 전체에게 배우는 새 건물」로 정해졌습니다.',
		exergy: '엑서지 장면은 「불의 폭포」로 정해졌습니다.',
		renewable: '재생에너지 장면은 여름 해를 땅에 두었다가 겨울 바닥을 데우는 판으로 정해졌습니다.'
	}
});

// ---------- E3 v2 ----------

/** E3 v2's landing has the same places in all four builds: where an area's own link lands. */
const stands = { renewable: 5.42, exergy: 4.32 };

const strata = scenesOf<'a71f4e86' | 'b7ad8eb4' | '42e159fc' | '2d86e110', keyof typeof stands>({
	id: 'e3v2',
	page: 'e3-strata-v2',
	at: (_, area) => stands[area],
	settled: {
		renewable: '재생에너지 장면은 건물 하나를 열어 보이는 「열리는 건물」로 정해졌습니다.',
		exergy: '엑서지 장면은 쓸모만큼 물건이 붉어지는 낮의 부엌으로 정해졌습니다.'
	}
});

export const items: IdeaRef[] = [
	// 확률
	scene('probabilistic', ['fa86127c', '?scene=skies'], 'skies', '하늘들', {
		무엇: '물 건너 건물의 풍경이 세로 띠로 갈라지고, 띠마다 같은 밤이 다른 날씨(맑음 · 눈 · 폭풍 · 열대야 · 안개)로 돌아간다. 창 하나가 켜지면 어느 하늘 아래에서든 나머지 창이 따라 켜진다.',
		조작: byItself,
		까닭: '그림은 좋지만 확률 예측과 결정으로 읽히지 않아 물렸습니다.'
	}),
	scene('probabilistic', ['fa86127c', '?scene=street'], 'street', '거리', {
		무엇: '건물이 문처럼 갈라지며 같은 건물이 늘어선 거리가 열린다. 집 하나가 있을 수 있는 앞날 하나다. 선택이 거리를 따라 번지면 왼쪽 집들의 창은 거의 꺼지고, 오른쪽 집들은 거의 다 켜진다.',
		조작: byItself,
		까닭: '그림은 좋지만 확률 예측과 결정으로 읽히지 않아 물렸습니다.'
	}),
	// AI
	scene('ai', ['fa86127c'], 'evening', '저녁을 먼저 그리는 건물', {
		무엇: '젖은 광장의 건물에서 창들이 서랍처럼 층층이 빠져나와 신경망이 된다. 빛이 그 망을 지나 건너편에 같은 건물을 푸른빛으로 세우고 다가올 저녁의 창을 먼저 켜면, 본래 건물이 한 층씩 따라 켜진다.',
		조작: byItself,
		까닭: '장면들을 다시 지을 때 「스카이라인」으로 바뀌었습니다.'
	}),
	scene('ai', ['95e50c6d', '?ai=skyline'], 'skyline', '스카이라인', {
		무엇: '내일 하루가 푸른 도시의 윤곽으로 선다. 탑 하나가 한 시간이고, 높이가 그때 쓸 전력이다. 저녁 탑의 꼭대기 층들이 밤과 한낮으로 옮겨 가고, 해가 지나간 자리부터 예측이 불 켜진 진짜 건물이 된다. 저녁의 최대 전력이 38% 낮아진다.',
		조작: '스크롤, 끝에서는 시각을 끌어 옮김',
		까닭: '다른 건물에게 배우거나 스스로 연습하는, 더 새로운 이야기를 찾으며 물렸습니다.'
	}),
	scene('ai', ['95e50c6d', '?ai=suns'], 'suns', '만 번의 해', {
		무엇: '자료가 없는 새 건물 위로 은빛 해가 뜨고 지며 길을 남긴다. 하나하나가 모의로 연습한 하루이고, 만 날의 길이 돔을 이루는 동안 창이 아래층부터 켜진다. 마지막에 금빛 해 하나, 진짜 첫날이 뜬다.',
		조작: '스크롤, 끝에서는 연습한 날 수를 끌어 옮김',
		까닭: '「가르치는 건물들」을 고쳐 가기로 하며 물렸습니다.'
	}),
	scene('ai', ['95e50c6d', '?ai=city'], 'city', '가르치는 건물들', {
		무엇: '첫 건물이 겪은 날들이 호박색 강으로 광장을 건너 신경망에 들어가고, 가는 가닥으로 나와 옆 건물의 창을 켠다. 배우는 데 180일, 151일, 109일이 걸리다가, 배움이 지붕에서 지붕으로 번진 도시의 마지막 건물은 하루면 된다.',
		조작: '스크롤, 끝에서는 가르치는 건물의 수를 끌어 옮김',
		까닭: '이 장면을 고친 판이 정해졌습니다.'
	}),
	// 엑서지
	scene('exergy', ['fa86127c'], 'roofs', '지붕의 열이 밤하늘로', {
		무엇: '밤의 지붕에서 굴뚝의 열이 붉게 달아오른 점으로 솟아, 바람에 휘고 밤공기에 섞이며 재로 식는다. 시점이 물러나면 옆의 설비와 도시의 다른 지붕들도 같은 열을 내보내고 있다.',
		조작: byItself,
		까닭: '장면들을 다시 지을 때 「불의 폭포」로 바뀌었습니다.'
	}),
	scene('exergy', ['801ff25c'], 'falls-first', '불의 폭포, 첫 판', {
		무엇: '가스의 높이에서 떨어진 불이 온수와 방열기를 거쳐 방에 이르면, 열은 90%가 남아도 쓸모는 6%만 남는다. 이어 폭포가 마르고, 전기의 가는 줄기와 바깥에서 거꾸로 올라오는 물이 같은 방을 데운다. 히트펌프다.',
		조작: byItself,
		까닭: '끝의 히트펌프가 앞의 이야기와 이어지지 않고 색의 폭이 좁아 고쳤습니다.'
	}),
	scene('exergy', ['07852a5b', '?exergy=layers'], 'layers', '층으로 선 열', {
		무엇: '도시 위에 열이 다섯 층으로 선다. 맨 위는 하얗게 단 전기, 그 아래로 불꽃 · 온수 · 방열기 · 방의 공기다. 하늘이 한 번 저어지면 층이 소용돌이로 섞여 온통 잿빛이 되고, 아직 일할 수 있는 몫이 42%에서 7%로 준다.',
		조작: '스크롤, 끝에서는 손잡이를 끌어 되돌림',
		까닭: '사양이 낮은 기기에 무거워 물렸습니다.'
	}),
	// 재생에너지
	scene('renewable', ['fa86127c'], 'roots', '땅속의 뿌리', {
		무엇: '잔디가 가라앉으며 땅의 단면이 열리고, 집마다 가는 관이 뿌리처럼 깊이 내려간다. 겨울에는 푸르게 내려간 물이 땅의 열을 안고 주황으로 올라와 창을 밝히고, 집끼리도 땅 바로 아래로 열을 나눈다.',
		조작: byItself,
		까닭: '장면들을 다시 지을 때 「땅속의 두 번째 해」로 바뀌었습니다.'
	}),
	scene('renewable', ['801ff25c'], 'second-year', '땅속의 두 번째 해, 첫 판', {
		무엇: '지붕에 쏟아지는 여름 해가 잔디 아래 땅에 모여, 깊이 22 m의 땅이 가을에 59 °C까지 달아오른다. 눈이 내리면 여섯 달 전의 그 열이 다시 올라와 네 집의 창을 밝힌다.',
		조작: `${byItself}, 달을 끌어 옮김`,
		까닭: '땅의 온도가 너무 높고 집과 땅을 잇는 선이 어색해 고쳤습니다.'
	}),

	// ---------- E3 v2 ----------

	// 재생에너지
	strata('renewable', ['a71f4e86', '?geo=a'], 'cut-ground', '계절 색이 바뀌는 땅, 세 판', {
		무엇: '태양광 지붕의 집들 아래로 땅이 잘려 보이고, 보어홀이 여름에는 주황, 겨울에는 파랑이 된다. ?geo=a는 굵은 U자 관이 계절의 색으로 차오른다. ?geo=b는 관을 먹선으로 두고 열이 땅으로 번져 지난 계절이 겹으로 남는다. ?geo=c는 집 아래 땅 전체가 색을 바꾸고 지금의 계절이 글로 적힌다. 녹화는 a, b, c 차례다.',
		조작: byItself,
		까닭: '더 깊이 있는 그림을 찾으며 물렸습니다.'
	}),
	strata('renewable', ['b7ad8eb4', '?geo=d'], 'quiet-ground', '은은한 땅속, 다섯 판', {
		무엇: '같은 구도를 사진 위에 옅게 다시 그렸다. ?geo=d는 보어홀 둘레의 흙빛이 계절을 따라 데워지고 식는다. ?geo=e는 흙 알갱이가 하나씩 색을 바꾸고 겨울 잔디에 서리가 앉는다. ?geo=f는 가는 등온선이 물결처럼 퍼진다. ?geo=g는 집과 땅이 한 숨처럼 빛을 주고받아 겨울에 창이 켜진다. ?geo=h는 열이 고운 알갱이 구름이 되어 흙으로 흩어졌다가 다시 모인다. 녹화는 d부터 h까지 차례다.',
		조작: byItself,
		까닭: '다섯 가운데 고른 것이 없었습니다.'
	}),
	strata('renewable', ['a71f4e86', '?geo=i'], 'iso-boreholes', '비스듬히 자른 집과 보어홀', {
		무엇: '지붕에 태양광판을 얹은 집 한 채를 땅 덩어리째 비스듬히 잘라 본 그림. 방과 지하의 흙이 함께 열리고, 보어홀 둘레의 흙과 방의 빛이 계절을 따라 따뜻해지고 차가워진다.',
		조작: byItself,
		까닭: '일러스트를 걷고 실사로만 가기로 하며 물렸습니다.'
	}),
	strata('renewable', ['a71f4e86', '?geo=j'], 'iso-loop', '비스듬히 자른 마당의 수평 관', {
		무엇: '같은 모양의 집 마당을 얕게 파고, 도랑 바닥에 감아 눕힌 수평 관을 드러낸 그림. 관과 둘레의 흙이 계절의 색으로 바뀐다.',
		조작: byItself,
		까닭: '일러스트를 걷고 실사로만 가기로 하며 물렸습니다.'
	}),
	strata('renewable', ['a71f4e86', '?geo=k'], 'depth-ground', '원근으로 본 땅 덩어리', {
		무엇: '잔디 위의 집을 위에서 비스듬히 내려다보고, 그 아래 깊은 흙 단면에 보어홀이 선다. 계절마다 관과 둘레의 흙이 주황과 파랑으로 바뀐다. 사진의 원근을 그대로 쓴 판이다.',
		조작: byItself,
		까닭: '동네가 열을 나누는 이야기로 넓히며 물렸습니다.'
	}),
	strata('renewable', ['a71f4e86', '?geo=l'], 'depth-lines', '선 그림으로 바뀌는 땅', {
		무엇: '같은 원근의 집 아래에서, 흙 사진이 내려갈수록 선 그림으로 바뀌고 보어홀 둘레만 색을 띤다.',
		조작: byItself,
		까닭: '동네가 열을 나누는 이야기로 넓히며 물렸습니다.'
	}),
	strata('renewable', ['a71f4e86', '?geo=m'], 'evening-cut', '저녁빛 단면', {
		무엇: '저녁 햇빛이 드는 동네에서 집 한 채와 마당의 땅을 잘라 냈다. 방이 열려 보이고, 보어홀이 계절마다 따뜻한 빛과 찬 빛을 띤다.',
		조작: byItself,
		까닭: '동네가 열을 나누는 이야기로 넓히며 물렸습니다.'
	}),
	strata('renewable', ['a71f4e86', '?geo=n'], 'grains', '알갱이로 흩어지는 땅', {
		무엇: '집 아래 땅 덩어리의 아래와 가장자리가 고운 알갱이로 풀려 흩어진다. 보어홀 둘레에는 여름에 따뜻한, 겨울에 찬 알갱이가 모인다.',
		조작: byItself,
		까닭: '동네가 열을 나누는 이야기로 넓히며 물렸습니다.'
	}),
	strata('renewable', ['a71f4e86', '?geo=o'], 'district-cut', '동네를 자른 단면', {
		무엇: '낮은 건물 여러 채와 놀이터를 땅째 잘랐다. 잘린 건물의 층과 지하 기계실이 보이고, 그 아래 보어홀 여럿이 계절마다 색을 바꾼다.',
		조작: byItself,
		까닭: '닫힌 건물을 뚫고 드는 선이 어색해, 건물 하나를 크게 열어 보이기로 하며 물렸습니다.'
	}),
	strata('renewable', ['a71f4e86', '?geo=p'], 'district-above', '위에서 본 동네 에너지망', {
		무엇: '아파트와 학교, 상가가 선 동네를 높은 데서 내려다본다. 열이 알갱이가 되어 길을 건너 필요한 집에 모이고, 남는 열은 운동장 아래 땅에 쌓였다가 겨울에 다시 올라온다.',
		조작: byItself,
		까닭: '닫힌 건물을 뚫고 드는 선이 어색해, 건물 하나를 크게 열어 보이기로 하며 물렸습니다.'
	}),
	strata('renewable', ['a71f4e86', '?geo=q'], 'district-reshot', '흐린 날의 동네 단면, 세 판', {
		무엇: '동네를 자른 구도를 흐린 날의 밝은 콘크리트로 다시 찍었다. ?geo=q는 사진 위에 관을 옅게 그린다. ?geo=v는 흙을 한 단 어둡게 하고 관을 빛으로 띄운다. ?geo=w는 장면에 들어서면 보어홀부터 관이 그려져 나간다. 녹화는 q, v, w 차례다.',
		조작: byItself,
		까닭: '닫힌 건물을 뚫고 드는 선이 어색해, 건물 하나를 크게 열어 보이기로 하며 물렸습니다.'
	}),
	strata('renewable', ['a71f4e86', '?geo=r'], 'five-buildings', '잔디밭을 둘러싼 다섯 건물', {
		무엇: '옆 지붕에서 넓은 잔디밭과 둘레의 건물 다섯 채를 본다. 함께 쓰는 열망이 바닥에 가는 줄로 비치고, 열이 짧은 토막으로 건물에서 건물로 흐른다.',
		조작: byItself,
		까닭: '닫힌 건물을 뚫고 드는 선이 어색해, 건물 하나를 크게 열어 보이기로 하며 물렸습니다.'
	}),
	strata('renewable', ['a71f4e86', '?geo=x'], 'network-light', '다섯 건물의 에너지망, 두 판', {
		무엇: '다섯 건물의 같은 사진 위에 망을 다르게 그렸다. ?geo=x는 바닥을 한 단 가라앉히고 망을 빛으로 띄운다. ?geo=y는 지금 열이 가는 길만 짙고 넓게 드러낸다. 녹화는 x, y 차례다.',
		조작: byItself,
		까닭: '닫힌 건물을 뚫고 드는 선이 어색해, 건물 하나를 크게 열어 보이기로 하며 물렸습니다.'
	}),
	strata('renewable', ['a71f4e86', '?geo=z2'], 'year-cut', '한 해가 지나는 단면', {
		무엇: '작은 사무 건물과 땅을 곧게 잘라 정면에서 본다. 눈보라가 겨울을 몰고 오고, 땅에서 데워진 관이 층마다 방을 채운 뒤 여름이 같은 길로 돌아온다. 바깥과 실내, 땅속의 온도가 벽 곁에 적힌다.',
		조작: byItself,
		까닭: '견주어 「열리는 건물」을 골랐습니다.'
	}),
	// 엑서지
	strata('exergy', ['2d86e110'], 'band', '계단 건물에 두른 띠', {
		무엇: '계단처럼 물러나는 건물의 모서리를 따라 띠 하나가 내려온다. 전기에서 90 °C, 45 °C, 22 °C의 열로 단이 내려갈수록 띠가 가늘고 옅어진다.',
		조작: byItself,
		까닭: '층마다 나눈 쓸모가 처음 보는 사람에게 읽히지 않아 물렸습니다.'
	}),
	strata('exergy', ['2d86e110', '?ex=a'], 'night-steps', '밤에 달궈진 계단 건물', {
		무엇: '해가 지고, 계단 건물의 층이 위부터 쓸모만큼 붉게 달아오른다. 같은 에너지라도 전기는 100%, 90 °C의 열은 22%, 45 °C는 11%, 22 °C는 4%, 바깥은 0%라고 층 곁에 적힌다.',
		조작: byItself,
		까닭: '층마다 나눈 쓸모가 처음 보는 사람에게 읽히지 않아 물렸습니다.'
	}),
	strata('exergy', ['2d86e110', '?ex=18a'], 'six-windows', '여섯 창', {
		무엇: '눈 쌓인 저녁의 외벽에 창 여섯과 실외기가 있다. 전등, 보일러, 화면, 가스불, 전열기가 저마다 켜졌다가 창이 하나씩 같은 미지근한 빛이 되며, 쓸모가 100%에서 7%, 바깥의 0%로 내려간다.',
		조작: byItself,
		까닭: '필름 셋을 견주어 「열로 보는 방」을 골랐습니다.'
	}),
	strata('exergy', ['2d86e110', '?ex=18b'], 'room-film', '열로 보는 방, 첫 필름', {
		무엇: '저녁의 부엌을 열의 눈으로 본다. 전기 100%, 가스 93%에서 시작해 끓는 주전자, 바닥의 온수 관, 방의 공기가 차례로 붉게 떠오르고, 100 °C는 27%, 29 °C는 10%, 20 °C는 7%, 바깥은 0%라고 적힌다.',
		조작: byItself,
		까닭: '에너지의 단계가 적고 수가 물건에서 떨어져 있어 다시 지었습니다.'
	}),
	strata('exergy', ['2d86e110', '?ex=18c'], 'snow-paths', '녹은 눈길', {
		무엇: '눈 덮인 옥상에 콘센트, 가스보일러, 히트펌프가 나란히 있다. 저마다의 열이 눈을 녹여 길을 내는데 히트펌프의 길이 훨씬 멀리 뻗는다. 전기 100%, 가스 93%, 0 °C의 열 2%, 바깥 0%와 함께 히트펌프의 열이 3.5배라고 적힌다.',
		조작: byItself,
		까닭: '필름 셋을 견주어 「열로 보는 방」을 골랐습니다.'
	}),
	strata('exergy', ['42e159fc', '?ex=room'], 'red-room', '붉게 물든 방', {
		무엇: '낮의 부엌에서 전기 100%, 빛 88%, 달군 선 72%, 가스 93%, 불꽃 66%, 끓는 물 15%처럼 물건마다 쓸모가 붙는 동안 방 전체가 붉게 물들고, 방 7%, 바깥 0%에 이른다. 끝에는 같은 온기를 보일러로 지킬 때(7%)와 히트펌프로 지킬 때(24%)를 견준다.',
		조작: byItself,
		까닭: '방 전체가 붉어, 색을 에너지를 나르는 물건에만 두기로 하며 물렸습니다.'
	}),
	strata('exergy', ['2d86e110', '?ex=eve'], 'evening-kitchen', '저녁의 부엌', {
		무엇: '밝은 부엌이 저녁으로 어두워지고, 방은 제 색으로 둔 채 에너지를 나르는 물건에만 쓸모만큼 붉은색이 앉는다. 전기 100%부터 바닥 10%까지 적힌 뒤 방 7%, 바깥 0%에 이르고, 끝에는 보일러(7%)와 히트펌프(24%)를 견준다.',
		조작: byItself,
		까닭: '낮의 부엌을 골랐습니다.'
	})
];
