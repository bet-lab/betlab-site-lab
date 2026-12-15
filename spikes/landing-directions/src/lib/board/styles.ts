// Style families: studies that share one design language, whatever round they were built in.
// The owner browses by style and by research theme; rounds are only the order things were made in.
// A new study joins a family by one line in `studyStyle`; a new language gets a new family.

export type StyleId =
	| 'one-form'
	| 'haze'
	| 'specimens'
	| 'weave'
	| 'overprint'
	| 'photo-dots'
	| 'glow-lines'
	| 'line-data'
	| 'footage'
	| 'flow-lines'
	| 'lens'
	| 'dot-data'
	| 'miniature'
	| 'film-strips'
	| 'field-front'
	| 'strands'
	| 'twin'
	| 'emblems'
	| 'strata';

export type StyleFamily = {
	id: StyleId;
	/** Short Korean name the owner can say aloud. */
	title: string;
	/** One line: what the language looks like. */
	what: string;
	/** Element id whose thumbnail stands for the family. */
	cover: string;
};

/** In browsing order: the families the owner kept as landing candidates first. */
export const styleFamilies: StyleFamily[] = [
	// Round 11 (verdict pending): whole sites, the landing's language carried into every page.
	{
		id: 'strata',
		title: '사진의 층',
		what: '흐린 날의 건축 사진을 하늘과 건물로 갈라, 그 사이와 건물 위에서 그 분야의 계산이 움직인다.',
		cover: 'e3-strata:5'
	},
	// Round 10 (verdict pending): five landings for the lab site, one language each.
	{
		id: 'film-strips',
		title: '다섯 편의 필름',
		what: '전면 영상이 세로 띠 다섯으로 갈라지고, 같은 영상들이 흰 종이 위에서 자리를 옮긴다.',
		cover: 'r1-films:3'
	},
	{
		id: 'field-front',
		title: '사진 위의 물리량',
		what: '어두운 실사 사진 위를 선 하나가 지나가며 사물에 열 · 빛 · 공기의 양을 칠한다.',
		cover: 'r2-fields:5'
	},
	{
		id: 'strands',
		title: '선 다발',
		what: '밝은 종이 위 가는 가닥 수백 올이 한 다발로 남아 주제마다 다른 꼴을 이룬다.',
		cover: 'r3-ensemble:2'
	},
	{
		id: 'twin',
		title: '실물과 선 도면',
		what: '설비 사진과 같은 자리에 맞춘 선 도면이 스캔선 하나로 갈리고, 도면 위에 운영 화면이 맞물린다.',
		cover: 'r4-twin:1'
	},
	{
		id: 'emblems',
		title: '주제의 조형',
		what: '밝은 바탕의 조형 하나가 주제마다 형태를 바꾸고, 같은 조형이 문과 목록에 다시 쓰인다.',
		cover: 'r5-emblems:3'
	},
	// Round 7 (verdict pending): generated images and video, or stock under a coded treatment.
	{
		id: 'one-form',
		title: '하나의 형태, 여러 재질',
		what: '밝은 스튜디오 공간의 덩어리 하나가 끝까지 남고, 재질과 빛만 바뀐다.',
		cover: 'm1-material:3'
	},
	{
		id: 'haze',
		title: '안개 속의 세계',
		what: '이어진 안개 속을 카메라가 지나가고, 빛줄 하나가 설비와 창에 걸린다.',
		cover: 'h1-haze:1'
	},
	{
		id: 'specimens',
		title: '흰 표본',
		what: '설비·부재·도시 블록이 같은 크기의 흰 모형으로 떠 있고, 계측 표지가 붙는다.',
		cover: 'o1-objects:2'
	},
	{
		id: 'weave',
		title: '색실과 직물',
		what: '건축 사진의 창에서 색실이 나와 위아래로 엇갈리며 직물로 짜인다.',
		cover: 'w1-weave:3'
	},
	{
		id: 'overprint',
		title: '망점 인쇄',
		what: '사진이 한 가지 잉크색의 망점 인쇄물이 되어 종이 위에서 겹친다.',
		cover: 'p1-print:2'
	},
	{
		id: 'photo-dots',
		title: '사진이 점으로',
		what: '실제 사진이 점묘가 되고, 점이 흩어져 흐르거나 그림으로 모인다.',
		cover: 'd3-nature:3'
	},
	{
		id: 'glow-lines',
		title: '빛나는 선과 입체',
		what: '어두운 바탕 위 빛나는 3D 선 그림과 작은 계측 라벨.',
		cover: 'a3-instrument:6'
	},
	{
		id: 'footage',
		title: '영상 위의 주석',
		what: '실제 영상의 사물에 지시선·수치·그려지는 선이 맞물린다.',
		cover: 'b3-cinematic-v2:1'
	},
	{
		id: 'flow-lines',
		title: '흐름선',
		what: '가는 선 수천 개가 사진과 화면 위를 흐르며 묶이고 갈라진다.',
		cover: 'f1-flow-v2:1'
	},
	{
		id: 'line-data',
		title: '선으로 그린 데이터',
		what: '밝은 종이 위 가는 선의 능선·부채꼴·띠. 절제된 편집 타이포.',
		cover: 'c2-editorial:1'
	},
	{
		id: 'lens',
		title: '판독 렌즈',
		what: '사진은 그대로 두고 렌즈 안에서만 열·윤곽선·데이터로 읽는다.',
		cover: 'l1-lens:1'
	},
	{
		id: 'dot-data',
		title: '점이 그리는 도표',
		what: '어두운 무대에서 같은 점들이 분포·예측·네트워크로 모양을 바꾼다.',
		cover: 'k5-data-v2:1'
	},
	{
		id: 'miniature',
		title: '미니어처 도시',
		what: '받침 위의 아이소메트릭 모형을 렌즈나 불빛으로 부분마다 다르게 본다.',
		cover: 'k6-model:1'
	}
];

export const studyStyle: Record<string, StyleId> = {
	'e1-points': 'photo-dots',
	'e1-points-v2': 'photo-dots',
	'e1-points-v3': 'photo-dots',
	'e2-film': 'field-front',
	'e2-film-v2': 'field-front',
	'e3-strata': 'strata',
	'r1-films': 'film-strips',
	'r2-fields': 'field-front',
	'r3-ensemble': 'strands',
	'r4-twin': 'twin',
	'r5-emblems': 'emblems',
	'r5-emblems-v4': 'emblems',
	'r5-emblems-v5': 'emblems',
	'b4-footage': 'footage',
	'k6-model': 'miniature',
	'k7-miniature': 'miniature',
	'd4-depthdots': 'photo-dots',
	'a4-lightlines': 'glow-lines',
	'm1-material': 'one-form',
	'm1-material-v2': 'one-form',
	'h1-haze': 'haze',
	'h1-haze-v2': 'haze',
	'o1-objects': 'specimens',
	'o1-objects-v2': 'specimens',
	'w1-weave': 'weave',
	'w1-weave-v2': 'weave',
	'p1-print': 'overprint',
	'p1-print-v2': 'overprint',
	'd2-nature': 'photo-dots',
	'd3-nature': 'photo-dots',
	's1-reality': 'photo-dots',
	's1-reality-v2': 'photo-dots',
	's1-reality-v3': 'photo-dots',
	's1-reality-v4': 'photo-dots',
	's2-swarm': 'photo-dots',
	's2-swarm-v2': 'photo-dots',
	'a-instrument': 'glow-lines',
	'a2-instrument': 'glow-lines',
	'a3-instrument': 'glow-lines',
	'a3-instrument-v2': 'glow-lines',
	'b-cinematic': 'footage',
	'b3-cinematic': 'footage',
	'b3-cinematic-v2': 'footage',
	'b3-cinematic-v8': 'footage',
	'b3-cinematic-v9': 'footage',
	'f1-flow': 'flow-lines',
	'f1-flow-v2': 'flow-lines',
	'c-editorial': 'line-data',
	'c2-editorial': 'line-data',
	'l1-lens': 'lens',
	'k5-data-v2': 'dot-data',
};

/** Research themes as the owner names them, for the theme facet. */
export const themeTitle = {
	network: '재생에너지 네트워크',
	uncertainty: '확률 예측·불확실성',
	ml: 'ML·전이학습',
	exergy: '엑서지',
	general: '주제와 무관(여는 장면·마무리 등)'
} as const;
