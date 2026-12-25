// betlab's own scenes for a landing (part of the hub's one list, index.ts): what the landing of E1 v4 tried
// in its places and did not keep. Each opens the landing as it stood that day, at the scene. The pages are
// builds of four commits of the tag `e1-points-v4-scenes`, kept out of git with their media under
// sites/betlab/media/ideas-e1v4/<commit>/; a recording of each scene and its poster are beside the 참고 page's media.
import type { IdeaRef } from '../types.js';

/** Where the places of the landing start in each of the builds, in screens of scroll: the page opens at `#at=…`. */
const starts = {
	fa86127c: { probabilistic: 0.5, ai: 2.76, exergy: 4.32, renewable: 5.88 },
	'801ff25c': { probabilistic: 0.5, ai: 2.76, exergy: 4.57, renewable: 6.38 },
	'07852a5b': { probabilistic: 0.5, ai: 2.86, exergy: 5.02, renewable: 7.18 },
	'95e50c6d': { probabilistic: 0.5, ai: 2.86, exergy: 5.02, renewable: 7.18 }
};
type Commit = keyof typeof starts;
type Area = keyof (typeof starts)[Commit];

/** What each area's place came to. */
const settled: Record<Area, string> = {
	probabilistic: '확률 장면은 「백 가지 아침」으로 정해졌습니다.',
	ai: 'AI 장면은 「도시 전체에게 배우는 새 건물」로 정해졌습니다.',
	exergy: '엑서지 장면은 「불의 폭포」로 정해졌습니다.',
	renewable: '재생에너지 장면은 여름 해를 땅에 두었다가 겨울 바닥을 데우는 판으로 정해졌습니다.'
};

/** A scene: its area, the build it stands in (and the query that picks it there), and what became of it. */
const scene = (area: Area, [commit, query]: [Commit, string?], slug: string, name: string, notes: { 무엇: string; 조작: string; 까닭: string }): IdeaRef => ({
	kind: 'idea',
	slug: `e1v4-${slug}`,
	name,
	url: `sites/betlab/media/ideas-e1v4/${commit}/sites/betlab/e1-points-v4/${query ?? ''}#at=${starts[commit][area]}`,
	source: 'betlab-scenes-e1v4',
	tags: { projects: ['betlab'], set: 'scenes-e1v4', section: `scene-${area}` },
	media: { dir: 'sites/betlab/refs/media/ideas', clip: `e1v4-${slug}.mp4`, poster: `e1v4-${slug}.jpg` },
	notes: { 무엇: notes.무엇, 조작: notes.조작, 그다음: `${notes.까닭} ${settled[area]}` }
});

const byItself = '스크롤로 들어가면 저절로 진행';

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
	})
];
