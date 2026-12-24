// What the page says of the work outside the classes, and what its pictures show, for one who does not see them. A line of
// short words is written as the phrases it may be broken between (../Phrases.svelte).

export const OPEN = {
	title: { d: ['비교과 프로그램'], p: ['비교과 프로그램'] },
	/** two sentences, each on a line of its own */
	lead: [['교과 밖의 배움을', '세 갈래로 엽니다.'], ['이수하는 동안', '갈래마다 고루 참여합니다.']]
};

/** The stage: the model on the desk, the building itself on the model's board, and the place it stands in. */
export const ALT = {
	model: '밤 책상 위에서, 세로로 자른 2층 건물 모형과 그 단면을 연필로 그린 종이가 스탠드 불빛을 받고 있다.',
	real: '모형이 있던 나무 받침 위에 이제 실제 건물이 서 있다. 흰 벽에 나무 발코니와 잔디 마당, 지붕에는 태양광 패널이 있다.',
	place: '볕이 드는 마을. 희게 고친 2층 건물의 앞마당에서 다섯 사람이 도면을 펼쳐 들고 건물을 올려다본다. 뒤로 기와집들과 솔숲이, 옆으로 마을 길이 이어진다.'
};

export type Kind = {
	/** its two pictures: the model, and the same as it is */
	id: 'talk' | 'build' | 'show';
	name: string;
	line: string[];
	items: readonly string[];
	alt: string;
	/** what the picture keeps where it is cut to a lower shape */
	keep: string;
};
export const KINDS: readonly Kind[] = [
	{
		id: 'talk',
		name: '이론 · 탐색',
		line: ['실무자에게 듣고,', '함께 읽고 토론합니다.'],
		items: ['특강과 멘토링', '세미나와 워크숍', '스터디 모임', '외부 교육'],
		alt: '큰 창으로 볕이 드는 방에서 다섯 사람이 탁자에 모여 단열재와 도면을 놓고 이야기한다.',
		keep: '50% 72%'
	},
	{
		id: 'build',
		name: '경험 · 실습',
		line: ['건물과 현장에서', '직접 재고, 일해 봅니다.'],
		items: ['현장 답사와 견학', '현장 실습', '인턴십', '산학 · 지역 협력 프로젝트'],
		alt: '마루에 쪼그려 앉은 사람이 창에 줄자를 대고 폭을 잰다. 옆에 수첩이 펼쳐져 있다.',
		keep: '50% 84%'
	},
	{
		id: 'show',
		name: '성과 창출',
		line: ['배운 것을 밖에 내놓고', '평가받습니다.'],
		items: ['공모전과 대회', '학회 발표', '논문 게재', '수상'],
		alt: '밝은 전시장의 흰 받침대 위에 건물 단면 모형이 놓여 있고, 뒤에서 세 사람이 벽에 걸린 그림을 본다.',
		keep: '50% 61%'
	}
];

/** What else a student needs to know: where the work is kept and what it counts towards, and where it is announced. */
export const NOTES = [
	{
		title: '참여한 활동',
		line: ['참여한 활동은', '과정생 포털에 쌓이고,', '장학 단계의', '비교과 기준을 채웁니다.'],
		link: { label: '활동 사진 보기', path: 'activity/' }
	},
	{
		title: '행사 일정',
		line: ['특강과 답사, 공모전의 일정은', '공지의 행사 분류로 알립니다.'],
		link: { label: '행사 공지 보기', path: 'news/notices/?kind=행사' }
	}
];
