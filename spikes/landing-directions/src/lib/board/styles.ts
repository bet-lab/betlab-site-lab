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
	| 'scale-zoom'
	| 'blueprint';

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
		cover: 'c3-editorial:1'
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
		what: '받침 위의 아이소메트릭 도시 모형을 렌즈마다 다르게 본다.',
		cover: 'k1-lenses-v2:1'
	},
	{
		id: 'scale-zoom',
		title: '규모를 오가는 장면',
		what: '방에서 도시까지 물러나는 카메라와 척도 눈금.',
		cover: 'k2-scale:1'
	},
	{
		id: 'blueprint',
		title: '도면',
		what: '짙은 바탕의 큰 도면 한 장을 카메라가 옮겨 다닌다.',
		cover: 'k4-masterplan:1'
	}
];

export const studyStyle: Record<string, StyleId> = {
	'b4-footage': 'footage',
	'k6-model': 'miniature',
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
	'd-nature': 'photo-dots',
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
	'b2-cinematic': 'footage',
	'b3-cinematic': 'footage',
	'b3-cinematic-v2': 'footage',
	'f1-flow': 'flow-lines',
	'f1-flow-v2': 'flow-lines',
	'c-editorial': 'line-data',
	'c2-editorial': 'line-data',
	'c3-editorial': 'line-data',
	'l1-lens': 'lens',
	'k5-data': 'dot-data',
	'k5-data-v2': 'dot-data',
	'k1-lenses': 'miniature',
	'k1-lenses-v2': 'miniature',
	'k2-scale': 'scale-zoom',
	'k4-masterplan': 'blueprint'
};

/** Research themes as the owner names them, for the theme facet. */
export const themeTitle = {
	network: '재생에너지 네트워크',
	uncertainty: '확률 예측·불확실성',
	ml: 'ML·전이학습',
	exergy: '엑서지',
	general: '주제와 무관(여는 장면·마무리 등)'
} as const;
