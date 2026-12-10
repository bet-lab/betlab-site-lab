// Every word of the page. Lines broken by hand carry one array per screen: `d` for a wide screen,
// `p` for a phone; each item is one line, split where the meaning turns (subject / predicate,
// modifier / what it modifies). No number stands in a sentence about a problem. What was written to
// fill a place (the opening, the scenes, the notices, the stories and their dates) is listed in
// notes/gr-cnu/oneday.md under 「지어 쓴 것」.
export type Lines = { d: string[]; p: string[] };

/**
 * The page of the site's structure model that stands for a part not yet built. Relative to this page
 * (served at …/gr-cnu/oneday/), so it holds wherever the hub is mounted.
 */
export const page = (path: string) => `../site-structure/index.html#/${path}`;

export const SITE = {
	name: '그린리모델링 인재양성 사업단',
	house: '전남대학교 건축학부',
	title: '그린리모델링 인재양성 사업단 — 전남대학교 건축학부',
	description:
		'겨울 새벽 지붕으로 새는 열부터 열대야의 골목까지, 낡은 동네의 하루에는 건물의 에너지와 환경 문제가 다 들어 있습니다. 이 문제를 풀 사람을 기르는 전남대학교 건축학부의 그린리모델링 인재양성 사업단입니다.'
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
	title: { d: ['한 동네의 하루를', '곁에서 지켜보았습니다'], p: ['한 동네의 하루를', '곁에서 지켜보았습니다'] } as Lines,
	lead: {
		d: ['겨울 새벽부터 한여름 밤까지,', '낡은 건물 한 채가 제 문제를 차례로 드러냅니다.'],
		p: ['겨울 새벽부터 한여름 밤까지,', '낡은 건물 한 채가', '제 문제를 차례로 드러냅니다.']
	} as Lines
};

export type SceneCopy = { title: Lines; line: string; alt: string; name: string };

/** One for each still of the day but the last; the fifth problem takes two of them (dusk and night). */
export const SCENES: SceneCopy[] = [
	{
		name: '새는 열',
		title: { d: ['밤새 데운 열이', '지붕과 슬래브 끝으로 새어 나갑니다'], p: ['밤새 데운 열이', '지붕과 슬래브 끝으로', '새어 나갑니다'] },
		line: '골목에는 밤새 내린 눈이 그대로인데, 이 집 지붕에는 눈이 남아 있지 않습니다.',
		alt: '겨울 새벽, 언덕 골목의 낡은 벽돌 다세대. 골목 계단에는 눈이 하얗게 쌓였는데 이 집의 평지붕에는 눈이 없고, 창 몇 개에 불이 켜져 있다.'
	},
	{
		name: '차가운 창가',
		title: { d: ['해가 떠도', '창가는 차갑습니다'], p: ['해가 떠도', '창가는 차갑습니다'] },
		line: '찬 유리에 맺힌 물이 흘러내리고, 창마다 덧댄 비닐과 이불이 바람을 막고 있습니다.',
		alt: '겨울 아침 낮은 햇빛을 받은 같은 건물. 창유리마다 김이 서려 물방울이 흘러내리고, 창 안쪽에 비닐과 누빈 이불이 덧대어 있다.'
	},
	{
		name: '낡은 보일러',
		title: { d: ['오래된 보일러가', '벽으로 김을 뿜어냅니다'], p: ['오래된 보일러가', '벽으로 김을 뿜어냅니다'] },
		line: '태운 연료의 열 가운데 적지 않은 몫이 방이 아니라 하늘로 갑니다. 여름을 맡을 실외기는 녹슨 채 벽에 매달려 있습니다.',
		alt: '겨울 오전, 건물 벽과 이웃 지붕의 가는 연도에서 흰 김이 피어올라 벽을 타고 흩어진다. 벽에는 녹슨 실외기가 매달려 있다.'
	},
	{
		name: '버려지는 볕',
		title: { d: ['한낮의 햇빛이', '빈 지붕에 쏟아집니다'], p: ['한낮의 햇빛이', '빈 지붕에 쏟아집니다'] },
		line: '하루 내내 볕을 받는 옥상과 벽은 아무것도 거두지 않고, 발밑의 땅이 품은 열도 그대로 남습니다.',
		alt: '초여름 한낮, 파란 하늘 아래 같은 건물. 초록 방수 도장을 한 평지붕이 물탱크 하나만 둔 채 비어 있고 햇빛이 그대로 내리쬔다.'
	},
	{
		name: '데워지는 골목',
		title: { d: ['해가 기울수록', '실외기가 골목을 데웁니다'], p: ['해가 기울수록', '실외기가 골목을 데웁니다'] },
		line: '집 안의 열은 벽 밖으로 내보내지고, 볕에 달궈진 포장면은 그 열을 밤까지 붙잡아 둡니다.',
		alt: '한여름 해 질 녘 낮은 호박빛 햇살이 벽돌 벽과 골목을 물들인다. 층마다 매단 실외기가 돌고, 그 아래 슬래브에 물 자국이 남았다.'
	},
	{
		name: '식지 않는 밤',
		title: { d: ['밤이 깊어도', '골목은 식지 않습니다'], p: ['밤이 깊어도', '골목은 식지 않습니다'] },
		line: '창을 다 열어도 들어오는 바람은 덥고, 이웃은 가로등 아래로 나와 밤을 견딥니다.',
		alt: '한여름 밤 같은 골목. 창마다 불이 켜진 채 열려 있고, 가로등 아래 낮은 의자에 이웃 둘이 등을 보이고 앉아 있다.'
	}
];

export const REVEAL = {
	title: { d: ['이 하루의 문제를 풀', '사람을 기릅니다'], p: ['이 하루의 문제를 풀', '사람을 기릅니다'] } as Lines,
	alt: '새벽이 가까운 깊은 밤, 같은 동네의 창이 모두 꺼지고 가로등 하나만 빈 골목을 비춘다.'
};

/** The clock of each still: month and minutes since midnight (the last is past midnight, so above 24 h). */
export const CLOCK: [number, number][] = [
	[1, 6 * 60 + 10],
	[1, 8 * 60 + 20],
	[1, 10 * 60 + 40],
	[6, 12 * 60 + 50],
	[8, 19 * 60 + 30],
	[8, 23 * 60 + 50],
	[8, 28 * 60 + 30]
];

export const clockText = (month: number, minutes: number) => {
	const m = ((Math.round(minutes) % 1440) + 1440) % 1440;
	const h = Math.floor(m / 60);
	const mm = m % 60;
	return `${month}월 ${String(h).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
};

export const ABOUT = {
	title: {
		d: ['새벽의 지붕부터 자정의 골목까지', '한 동네를 끝까지 읽는 사람'],
		p: ['새벽의 지붕부터', '자정의 골목까지', '한 동네를 끝까지 읽는 사람']
	} as Lines,
	body: [
		'열이 새는 지붕과 차가운 창가, 낡은 보일러, 비어 있는 옥상, 식지 않는 골목은 따로 떨어진 문제가 아닙니다. 같은 집, 같은 동네의 하루 안에서 이어져 일어납니다.',
		'사업단은 건축 에너지와 환경을 함께 다루는 교육과정으로, 낡은 건물이 언제 어디서 에너지를 잃는지 읽어 내고, 고칠 길을 세우고, 고친 뒤를 다시 재 보는 사람을 기릅니다.'
	],
	door: { label: '교육과정 보기', href: page('curriculum') }
};

export type Notice = { kind: string; title: string; date: string };
export type Story = { title: string; date: string; excerpt: string; alt: string; photo: string };

export const NEWS = {
	title: '소식',
	noticeHead: '공지',
	storyHead: '뉴스',
	notices: [
		{ kind: '모집', title: '1학기 과정 지원 안내', date: '2026.12.08' },
		{ kind: '행사', title: '겨울 과정 설명회 안내', date: '2026.12.02' },
		{ kind: '학사', title: '동네 하루 관측 답사 참가 신청', date: '2026.11.25' },
		{ kind: '학사', title: '관측 기록 제출 안내', date: '2026.11.18' }
	] as Notice[],
	noticesMore: { label: '공지 전체 보기', href: page('news/notice') },
	stories: [
		{
			title: '겨울 아침, 창가의 찬 기운을 재다',
			date: '2026.12.04',
			excerpt: '해 뜬 직후 오래된 집의 방에 들어가, 김이 서린 단창과 창틀의 표면 온도를 차례로 재며 창가가 왜 차가운지 이야기했습니다.',
			alt: '김이 서리고 안쪽에 단열 비닐을 붙인 낡은 창. 학생의 손이 작은 적외선 온도계를 창유리에 겨누고 있다.',
			photo: 'news-window'
		},
		{
			title: '한낮의 옥상에서 하루치 볕을 세다',
			date: '2026.11.20',
			excerpt: '평지붕에 일사계를 세워 두고 해가 지날 때까지 볕의 세기를 기록했습니다. 비어 있는 지붕이 무엇을 할 수 있을지 함께 계산해 보았습니다.',
			alt: '초록 방수 도장을 한 평지붕 위, 삼각대에 올린 일사계 곁에 학생 둘이 등을 보이고 서 있다.',
			photo: 'news-roof'
		}
	] as Story[],
	storiesMore: { label: '뉴스 전체 보기', href: page('news/story') }
};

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
