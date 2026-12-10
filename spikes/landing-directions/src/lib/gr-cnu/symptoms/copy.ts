// Every word of the page. Lines broken by hand carry one array per screen: `d` for a wide screen, `p`
// for a phone; each item is one line, split where the meaning turns (subject / predicate, modifier /
// what it modifies). The notices, stories, dates and the programme's description were written to fill
// their places; every one of them is listed in notes/gr-cnu/symptoms.md. No numbers, no names of
// courses, people, partners or buildings.

/** A line set broken by hand: `d` on a wide screen, `p` on a phone. */
export type Lines = { d: string[]; p: string[] };

/**
 * The page of the site's structure model that stands for a part not yet built. Relative to this page
 * (served at …/gr-cnu/symptoms/), so it holds wherever the hub is mounted.
 */
export const page = (path: string) => `../site-structure/index.html#/${path}`;

export const SITE = {
	name: '그린리모델링 인재양성 사업단',
	house: '전남대학교 건축학부',
	title: '그린리모델링 인재양성 사업단 — 전남대학교 건축학부',
	description:
		'먼저 녹는 서리, 창에 맺히는 이슬, 벽에서 피는 김, 비어 있는 옥상, 식지 않는 골목. 낡은 건물이 보이는 증상 너머의 원인을 읽고 고칠 사람을 기르는 전남대학교 건축학부의 그린리모델링 인재양성 사업단입니다.'
};

export const NAV = [
	{ label: '그린리모델링이란?', href: page('gr') },
	{ label: '교육과정', href: page('curriculum') },
	{ label: '소식', href: page('news/notice') },
	{ label: '활동', href: page('activity') }
];
export const APPLY = { label: '지원 안내', href: page('apply') };
export const LOGIN = '로그인';

export const OPENING = {
	title: { d: ['낡은 건물의 문제는', '맨눈에도 보입니다'], p: ['낡은 건물의 문제는', '맨눈에도 보입니다'] } as Lines,
	lead: '겨울과 여름마다 동네의 오래된 집들은 같은 자리에서 같은 증상을 냅니다. 그 자리를 따라가 봅니다.'
};

export type SceneCopy = { title: Lines; line: string; alt: string };

export const SCENES: SceneCopy[] = [
	{
		title: { d: ['서리는', '열이 새는 자리부터 녹습니다'], p: ['서리는', '열이 새는 자리부터 녹습니다'] },
		line: '층마다 드러난 슬래브 끝과 창 둘레, 지붕의 가장자리로 겨울밤의 온기가 빠져나갑니다.',
		alt: '눈 내린 겨울 저녁, 서리가 앉은 벽돌 다세대의 정면. 층마다 이어진 콘크리트 띠와 창 둘레, 지붕 난간을 따라서만 서리가 녹아 붉은 벽돌이 줄무늬로 드러난다.'
	},
	{
		title: { d: ['찬 창가에는', '이슬이 맺혀 흘러내립니다'], p: ['찬 창가에는', '이슬이 맺혀 흘러내립니다'] },
		line: '단창의 유리와 바깥벽의 모서리는 방보다 차가워, 그 자리에 물이 고이고 곰팡이가 앉습니다.',
		alt: '겨울 아침 오래된 방의 알루미늄 단창. 유리의 아래쪽부터 김이 서리고 물방울이 맺혀 흘러내리며, 천장과 바깥벽이 만나는 모서리에 얼룩이 번진다.'
	},
	{
		title: { d: ['낡은 보일러와 실외기가', '벽에서 김과 열을 뿜습니다'], p: ['낡은 보일러와 실외기가', '벽에서 김과 열을 뿜습니다'] },
		line: '오래된 설비는 에너지를 많이 쓰고도 집 안을 고르게 데우거나 식히지 못합니다.',
		alt: '층마다 실외기와 보일러 연도가 매달린 오래된 건물의 옆벽. 연도 끝에서 흰 김이 피어올라 벽을 타고 오르고, 실외기 앞의 공기가 일렁인다.'
	},
	{
		title: { d: ['빈 옥상 위로', '하루의 볕이 그냥 지나갑니다'], p: ['빈 옥상 위로', '하루의 볕이 그냥 지나갑니다'] },
		line: '아침부터 저녁까지 지붕과 벽에 닿는 햇빛도, 발밑의 땅이 품은 열도 쓰이지 않습니다.',
		alt: '언덕 동네의 초록 방수 칠 평지붕들. 아침에서 저녁까지 해가 옮겨 가며 물탱크와 난간의 그림자가 돌고, 비어 있는 지붕마다 볕이 가득 내린다.'
	},
	{
		title: { d: ['그늘 없는 골목은', '밤까지 일렁입니다'], p: ['그늘 없는 골목은', '밤까지 일렁입니다'] },
		line: '달궈진 포장면과 실외기의 열이 쌓여, 해가 진 뒤에도 동네가 식지 않습니다.',
		alt: '나무 한 그루 없는 벽돌 골목의 여름 오후. 포장면 위의 공기가 아지랑이로 일렁이고, 해가 져 어두워진 뒤에도 그 일렁임이 남는다.'
	}
];

export const REVEAL = {
	title: { d: ['보이는 증상 너머의 원인을', '읽고 고칠 사람을 기릅니다'], p: ['보이는 증상 너머의', '원인을 읽고', '고칠 사람을 기릅니다'] } as Lines,
	alt: '맑게 갠 늦가을 아침의 언덕 동네. 벽돌 다세대와 평지붕들이 먼 산까지 또렷하다.'
};

/** The five symptoms again, named by what is seen and where it shows. */
export const INDEX = [
	{ name: '먼저 녹는 서리', where: '슬래브 끝 · 창 둘레 · 지붕 가장자리', pic: 'still/d1.webp' },
	{ name: '창에 맺히는 이슬', where: '단창의 유리 · 바깥벽의 모서리', pic: 'still/d2.webp' },
	{ name: '벽에서 피는 김', where: '보일러 연도 · 실외기', pic: 'still/d3.webp' },
	{ name: '비어 있는 옥상', where: '평지붕 · 쓰이지 않는 땅', pic: 'still/d4.webp' },
	{ name: '식지 않는 골목', where: '포장면 · 실외기의 바람', pic: 'still/d5.webp' }
];

export const ABOUT = {
	title: { d: ['증상은 달라도', '뿌리는 한 건물에 있습니다'], p: ['증상은 달라도', '뿌리는 한 건물에 있습니다'] } as Lines,
	body: [
		'녹는 서리와 맺히는 이슬, 벽에서 피는 김과 빈 옥상, 식지 않는 골목은 따로 떨어진 문제가 아닙니다. 모두 한 건물의 외피와 설비, 그 건물들이 모인 동네에서 함께 일어납니다.',
		'사업단은 건축 에너지와 환경을 함께 다루는 교육과정으로, 증상에서 원인을 진단하고, 고칠 방법을 세우고, 고친 뒤를 다시 재 보는 사람을 기릅니다.'
	],
	door: { label: '교육과정 보기', href: page('curriculum') },
	indexTitle: '다섯 가지 증상'
};

export type Notice = { kind: string; title: string; date: string };
export type Story = { title: string; date: string; excerpt: string; alt: string; pic: string };

export const NEWS = {
	title: '소식',
	noticeTitle: '공지',
	notices: [
		{ kind: '안내', title: '겨울 현장 실습 참가 신청 안내', date: '2026.12.09' },
		{ kind: '행사', title: '건물 진단 실습 설명회', date: '2026.12.02' },
		{ kind: '학사', title: '2학기 활동 기록 제출 안내', date: '2026.11.25' },
		{ kind: '안내', title: '실습실 측정 장비 대여 일정', date: '2026.11.18' }
	] as Notice[],
	noticesMore: { label: '공지 전체 보기', href: page('news/notice') },
	storyTitle: '뉴스',
	stories: [
		{
			title: '창틀 모서리의 온도를 재다',
			date: '2026.12.04',
			excerpt: '결로가 맺히는 오래된 단창을 찾아, 유리와 틀이 만나는 자리의 표면 온도를 손으로 재고 그 단면을 수첩에 그렸습니다.',
			alt: '김 서린 겨울 창가에서 한 손으로 온도계 탐침을 창틀 모서리에 대고, 다른 손에 창의 단면을 그린 수첩을 든 모습.',
			pic: 'news/n1-window.webp'
		},
		{
			title: '옥상에서 하루의 볕을 기록하다',
			date: '2026.11.20',
			excerpt: '언덕 동네의 평지붕에 작은 일사 센서를 세우고, 볕이 드는 시간과 그늘이 지나가는 길을 하루 동안 기록했습니다.',
			alt: '초록 칠이 바랜 평지붕 위에서 두 사람이 물탱크 옆에 삼각대와 센서를 세우고 있는 뒷모습.',
			pic: 'news/n2-roof.webp'
		}
	] as Story[],
	storiesMore: { label: '뉴스 전체 보기', href: page('news/story') }
};

export const FOOTER = {
	columns: [
		{ head: '사업단', links: [{ label: '그린리모델링이란?', href: page('gr') }, { label: '교육과정', href: page('curriculum') }] },
		{
			head: '소식',
			links: [
				{ label: '공지', href: page('news/notice') },
				{ label: '뉴스', href: page('news/story') },
				{ label: '활동', href: page('activity') }
			]
		},
		{ head: '지원', links: [{ label: '지원 안내', href: page('apply') }] }
	],
	/** parts of the site that have no page yet in the structure model: written, not linked */
	plain: ['사업단 소개', '참여 기관', '자주 묻는 질문']
};
