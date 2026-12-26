// What the page says of the grants, and what its pictures show, for one who does not see them. It tells how the grants go: how
// much they are, and the credits and the marks they hang on, are told to the students and stand on no page. A line of short
// words is written as the phrases it may be broken between (../Phrases.svelte).

export const OPEN = {
	title: { d: ['장학 제도'], p: ['장학 제도'] },
	/** two sentences, each on a line of its own, or on two */
	lead: [
		['이수 단계를 채울 때마다', '장학금을 받습니다.'],
		['교과 밖에서 거둔 성과에는', '장려금을 따로 줍니다.']
	]
};

/** The three steps, from the ground up. */
export const STEPS = {
	name: '이수 단계',
	more: ['기준을 채운 학기 말에', '심사해 지급합니다.'],
	/** what a step takes */
	of: [
		{
			name: '1단계 · 기초',
			line: ['기초 교과의', '학점을 채우면', '받습니다.']
		},
		{ name: '2단계 · 심화', line: ['심화 교과의', '학점까지 채우면', '받습니다.'] },
		{ name: '3단계 · 완수', line: ['교과를 모두', '이수하고,', '비교과까지', '채우면 받습니다.'] }
	]
};

export const ALT = {
	before: '오래된 5층 아파트의 정면. 그 위에 덮은 종이에 새 창과 차양, 발코니와 옥상의 태양광 패널, 앞마당의 나무가 연필로 그려져 있다.',
	after: '그린 대로 고친 같은 아파트. 발코니 난간과 옥상에 태양광 패널이 있고, 창마다 차양이 달려 있다. 화단 사이로 한 사람이 자전거를 끌고 들어가고, 2층 발코니에서 한 사람이 화분에 물을 준다.'
};

/** The separate grant for work shown outside the classes, and what counts. */
export const AWARDS = {
	name: '성과 장려금',
	line: [
		['비교과에서 거둔', '대외 성과에는', '단계별 장학금과 별도로', '장려금을 지급합니다.'],
		['금액은 성과의 종류와', '수준에 따라 다릅니다.']
	],
	/** what counts */
	of: ['공모전과 대회', '학회 발표', '논문 게재', '수상'],
	link: { label: '비교과 프로그램 보기', path: 'curriculum/programs/' },
	alt: '전시장의 넓은 벽에 앞의 아파트 입면이 크게 걸려 있다. 위의 두 층은 연필 도면이고 아래 세 층은 고친 뒤의 모습이다. 세 사람이 그 앞에 서서 보고, 한 사람은 손을 들어 가리킨다.'
};

/** Who decides, and where the rest is told. */
export const NOTES = [
	{
		title: '단계 심사',
		line: ['학기 말마다', '사업단이 이수 증빙을', '심의해', '이수 단계를 확정합니다.'],
		link: { label: '이수 체계 보기', path: 'curriculum/' }
	},
	{
		title: '금액과 기준',
		line: ['단계별 금액과', '자세한 기준은', '과정생에게', '따로 안내합니다.'],
		link: { label: '모집 안내 보기', path: 'apply/' }
	}
];
