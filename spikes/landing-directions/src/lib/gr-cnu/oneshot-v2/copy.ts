// Every word of the page. Lines broken by hand carry one array per screen: `d` for a wide screen,
// `p` for a phone; each item is one line, split where the meaning turns. Nothing here states a fact
// about the programme that has no public source — no numbers, no names of courses, people, partners
// or buildings. What was written to fill a place (notices, stories, dates) is listed in
// notes/gr-cnu/oneshot.md (the original study) and notes/gr-cnu/oneshot-v2.md.

/** A line set broken by hand: `d` on a wide screen, `p` on a phone. */
export type Lines = { d: string[]; p: string[] };

/**
 * The page of the site's structure model that stands for a part not yet built. Relative to this
 * page (served at …/gr-cnu/oneshot-v2/), so it holds wherever the hub is mounted.
 */
export const page = (path: string) => `../site-structure/index.html#/${path}`;

export const SITE = {
	name: '그린리모델링 인재양성 사업단',
	house: '전남대학교 건축학부',
	title: '그린리모델링 인재양성 사업단 — 전남대학교 건축학부',
	description:
		'열이 새는 벽, 시린 창가, 낡은 보일러, 비어 있는 옥상, 식지 않는 골목. 낡은 동네의 이 문제를 풀 사람을 기르는 전남대학교 건축학부의 그린리모델링 인재양성 사업단입니다.'
};

export const NAV = [
	{ label: '그린리모델링이란?', href: page('gr') },
	{ label: '교육과정', href: page('curriculum') },
	{ label: '소식', href: page('news/notice') },
	{ label: '활동', href: page('activity') }
];
export const APPLY = { label: '지원 안내', href: page('apply') };
export const LOGIN = '로그인';

/** Where the words stand on a wide screen: in the part of the picture that has room for them. */
export type Spot = 'top-left' | 'bottom-left' | 'right' | 'top-right';
/** The ink the words take over the picture: light over a dark place, dark over a bright sky. */
export type Ink = 'light' | 'dark';

export const OPENING = {
	title: { d: ['익숙한 골목 끝까지', '천천히 걸어 들어갑니다'], p: ['익숙한 골목 끝까지', '천천히 걸어 들어갑니다'] } as Lines,
	lead: '벽과 창, 방과 설비, 옥상과 거리. 낡은 건물이 안고 있는 에너지와 환경의 문제를 차례로 지나갑니다.',
	spot: 'top-left' as Spot,
	alt: '눈이 남은 겨울 해 질 녘의 언덕 골목. 오른쪽에 창마다 불이 켜진 낡은 3층 벽돌 다세대 주택이 서 있다.'
};

export type Scene = {
	/** the problem in a few words, for the strip below the walk */
	name: string;
	title: Lines;
	line: string;
	spot: Spot;
	ink: Ink;
	/** what the camera sees here, for a reader that does not see the picture */
	alt: string;
};

export const SCENES: Scene[] = [
	{
		name: '열이 새는 벽',
		title: { d: ['낡은 벽은', '겨울밤 내내 열을 흘립니다'], p: ['낡은 벽은', '겨울밤 내내 열을 흘립니다'] },
		line: '서리가 먼저 녹는 자리가 열이 새는 자리입니다. 창 둘레와 층마다 드러난 슬래브 끝이 가장 먼저 젖습니다.',
		spot: 'bottom-left',
		ink: 'light',
		alt: '꼭대기 층 창 앞까지 다가간 벽돌 외벽. 서리 낀 벽에서 창 둘레만 젖어 짙게 물들었고, 슬래브 끝에는 고드름이 달렸다.'
	},
	{
		name: '시린 창가',
		title: { d: ['같은 방 안에서도', '창가만 시리게 춥습니다'], p: ['같은 방 안에서도', '창가만 시리게 춥습니다'] },
		line: '찬 유리에 맺힌 물이 흘러내리고, 볕이 닿지 않는 천장 모서리에는 곰팡이가 앉습니다.',
		spot: 'right',
		ink: 'light',
		alt: '김 서린 창을 지나 들어온 작은 방. 홑유리 창에 물이 맺혀 흐르고, 천장 모서리가 거뭇하다. 개어 둔 이불 옆에 등이 켜져 있다.'
	},
	{
		name: '낡은 보일러',
		title: {
			d: ['오래된 보일러는', '많이 태우고도', '고르게 데우지 못합니다'],
			p:['오래된 보일러는', '많이 태우고도', '고르게 데우지 못합니다']
		},
		line: '녹슨 배관을 지나는 동안 열이 식고, 다 쓰지 못한 열은 연기와 함께 창밖으로 나갑니다.',
		spot: 'bottom-left',
		ink: 'light',
		alt: '다용도실 벽에 걸린 누렇게 바랜 보일러. 녹슨 배관과 가스통이 이어져 있고, 연통에서 나온 김이 작은 창으로 빠져나간다.'
	},
	{
		name: '비어 있는 옥상',
		title: { d: ['하루 종일 볕이 드는 옥상은', '오늘도 비어 있습니다'], p: ['하루 종일 볕이 드는 옥상은', '오늘도 비어 있습니다'] },
		line: '지붕에 쏟아지는 햇빛도, 발밑의 땅이 품은 열도 쓰이지 않은 채 흩어집니다.',
		spot: 'top-right',
		ink: 'dark',
		alt: '계단 끝 문을 열고 나온 겨울 한낮의 평지붕. 파란 물탱크와 빨랫줄만 있는 빈 옥상에 볕이 가득하고, 멀리 언덕의 지붕들이 이어진다.'
	},
	{
		name: '식지 않는 골목',
		title: { d: ['그늘 없는 골목은', '해가 져도 식지 않습니다'], p: ['그늘 없는 골목은', '해가 져도 식지 않습니다'] },
		line: '볕에 달아오른 포장면과 벽마다 매단 실외기의 더운 바람이 모여, 동네 전체가 더워집니다.',
		spot: 'bottom-left',
		ink: 'light',
		alt: '난간 너머로 내려다본 한여름 한낮의 빈터. 벽돌 건물들 사이 그늘 없는 포장면에 볕이 들고, 벽마다 실외기가 줄지어 매달려 있다.'
	}
];

export const REVEAL = {
	title: { d: ['이 문제를 풀 사람을', '여기서 기릅니다'], p: ['이 문제를 풀 사람을', '여기서 기릅니다'] } as Lines,
	spot: 'top-left' as Spot,
	alt: '고개를 든 카메라 앞에 펼쳐진 해 질 녘의 언덕 동네. 물탱크를 인 지붕들 위로 하늘이 노을에서 짙은 남색으로 바뀌고, 창마다 불이 켜진다.'
};

export const ABOUT = {
	title: { d: ['벽에서 거리까지,', '한 동네를 함께 봅니다'], p: ['벽에서 거리까지,', '한 동네를 함께 봅니다'] } as Lines,
	body: [
		'새는 열과 시린 창가, 낡은 설비와 비어 있는 옥상, 식지 않는 골목은 따로 떨어진 문제가 아닙니다. 모두 한 건물, 한 동네에서 함께 일어납니다.',
		'사업단은 건축 에너지와 환경을 함께 다루는 교육과정으로, 낡은 건물을 진단하고 고칠 길을 세우고 고친 뒤를 다시 재 보는 사람을 기릅니다.'
	],
	door: { label: '교육과정 살펴보기', href: page('curriculum') },
	/** the five places of the walk, again: a press goes back to where the camera stood */
	stripLabel: '지나온 다섯 자리'
};

export type Notice = { kind: string; title: string; date: string };
export type Story = { title: string; date: string; excerpt: string; alt: string; photo: string };

export const NEWS = {
	title: '소식',
	notices: [
		{ kind: '모집', title: '1학기 과정 지원 안내', date: '2026.12.08' },
		{ kind: '행사', title: '겨울 과정 설명회 안내', date: '2026.12.02' },
		{ kind: '학사', title: '동네 답사 참가 신청', date: '2026.11.25' },
		{ kind: '학사', title: '활동 보고서 제출 안내', date: '2026.11.18' }
	] as Notice[],
	noticesMore: { label: '공지 전체 보기', href: page('news/notice') },
	stories: [
		{
			title: '눈 온 다음 날, 골목의 벽을 열화상으로 읽다',
			date: '2026.12.04',
			excerpt: '해가 기울 무렵 오래된 다세대 주택 앞에 서서, 창 둘레와 층마다 드러난 슬래브 끝을 열화상 카메라로 차례로 살폈습니다.',
			alt: '눈이 남은 겨울 골목에서 학생 둘이 낡은 벽돌 다세대 주택을 향해 열화상 카메라를 들고 있다.',
			photo: 'n1'
		},
		{
			title: '창틀에 기록계를 두고 일주일을 재다',
			date: '2026.11.20',
			excerpt: '결로가 잦은 방의 창틀에 작은 기록계를 놓아 두고, 밤과 낮의 온도와 습도가 어떻게 오가는지 일주일 동안 모았습니다.',
			alt: '물기 어린 창틀 위에 손이 작은 온습도 기록계를 놓고 있다. 창밖으로 눈 덮인 골목이 보인다.',
			photo: 'n3'
		}
	] as Story[],
	storiesMore: { label: '뉴스 전체 보기', href: page('news/story') }
};

/** One line of the news as one stream: a story or a notice, with where it leads. */
export type Item =
	| ({ type: 'story'; href: string } & Story)
	| ({ type: 'notice'; href: string } & Notice);

/** The stories and the notices in one stream, newest first. */
export const FEED: Item[] = [
	...NEWS.stories.map((s) => ({ type: 'story' as const, href: NEWS.storiesMore.href, ...s })),
	...NEWS.notices.map((n) => ({ type: 'notice' as const, href: NEWS.noticesMore.href, ...n }))
].sort((a, b) => b.date.localeCompare(a.date));

/** A date as the `datetime` of its <time>. */
export const iso = (date: string) => date.replaceAll('.', '-');

export const FOOTER = {
	columns: [
		{ head: '배우는 것', links: [{ label: '그린리모델링이란?', href: page('gr') }, { label: '교육과정', href: page('curriculum') }] },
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
