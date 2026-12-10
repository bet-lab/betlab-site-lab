// Every word of the page. Lines that are broken by hand carry one array per screen: `d` for a wide
// screen, `p` for a phone. Each item is one line, split where the meaning turns (subject / predicate,
// modifier / what it modifies). Nothing here states a fact about the programme that has no public
// source — no numbers, no names of courses, people, partners or buildings. What was written to fill
// a place (notices, stories, dates) is listed in notes/gr-cnu/thermal.md.
/** A line set broken by hand: `d` on a wide screen, `p` on a phone. */
export type Lines = { d: string[]; p: string[] };

/**
 * The page of the site's structure model that stands for a part not yet built. Relative to this page
 * (served at …/gr-cnu/thermal/), so it holds wherever the hub is mounted.
 */
export const page = (path: string) => `../site-structure/index.html#/${path}`;

export const SITE = {
	name: '그린리모델링 인재양성 사업단',
	house: '전남대학교 건축학부',
	title: '그린리모델링 인재양성 사업단 — 전남대학교 건축학부',
	description:
		'낡은 건물이 새는 열과 덥고 추운 방, 낡은 설비, 버려지는 햇빛, 식지 않는 거리. 이 문제를 풀 사람을 기르는 전남대학교 건축학부의 그린리모델링 인재양성 사업단입니다.'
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
	// three short lines on every screen: on the wide one they stay over the dark lane left of the building
	title: { d: ['익숙한 골목을', '열의 눈으로', '다시 봅니다'], p: ['익숙한 골목을', '열의 눈으로', '다시 봅니다'] } as Lines,
	lead: {
		d: ['낡은 건물이 쓰는 에너지와 도시의 더위는', '눈에 보이지 않는 자리에서 시작됩니다.'],
		p: ['낡은 건물이 쓰는 에너지와 도시의 더위는', '눈에 보이지 않는 자리에서 시작됩니다.']
	} as Lines
};

/** The scale beside the heat picture: words only, no values. */
export const SCALE = { warm: '따뜻함', cold: '차가움' };

export type SceneCopy = { title: Lines; line: string; alt: string };

export const SCENES: SceneCopy[] = [
	{
		title: { d: ['낡은 건물은', '오늘도 조용히 열을 잃습니다'], p: ['낡은 건물은', '오늘도 조용히', '열을 잃습니다'] },
		line: '창 둘레와 층마다 드러난 슬래브 끝, 발코니의 뿌리로 겨울밤의 온기가 새어 나갑니다.',
		alt: '겨울밤 벽돌 다세대 주택의 정면. 같은 자리를 열로 보면 창 둘레와 층마다 이어진 슬래브 띠가 가장 밝게 빛난다.'
	},
	{
		title: { d: ['같은 방 안에서도', '바닥은 덥고 창가는 춥습니다'], p: ['같은 방 안에서도', '바닥은 덥고', '창가는 춥습니다'] },
		line: '찬 유리와 벽의 모서리에는 이슬이 맺히고, 그 자리에 곰팡이가 앉습니다.',
		alt: '겨울밤 오래된 방의 안. 열로 보면 장판 바닥은 밝고 단창과 벽의 위 모서리는 어둡게 식어 있다.'
	},
	{
		title: { d: ['벽마다 매단 기계가', '골목으로 열을 쏟아 냅니다'], p: ['벽마다 매단 기계가', '골목으로', '열을 쏟아 냅니다'] },
		line: '오래된 설비는 에너지를 많이 쓰고도 집 안을 고르게 데우거나 식히지 못합니다.',
		alt: '여름 오후 실외기가 층마다 매달린 벽돌 건물의 옆벽. 열로 보면 실외기 앞과 배관이 가장 밝고 더운 바람이 벽을 타고 오른다.'
	},
	{
		title: { d: ['하루 종일 햇빛이 내리는데', '지붕은 비어 있습니다'], p: ['하루 종일', '햇빛이 내리는데', '지붕은 비어 있습니다'] },
		line: '옥상과 벽에 떨어지는 볕도, 발밑의 땅이 품은 열도 쓰이지 않은 채 흩어집니다.',
		alt: '여름 한낮 언덕 동네의 평지붕들. 열로 보면 빈 옥상마다 햇빛을 받아 하얗게 달아 있다.'
	},
	{
		title: { d: ['해가 져도', '골목은 식지 않습니다'], p: ['해가 져도', '골목은 식지 않습니다'] },
		line: '그늘 없는 포장면과 실외기의 열이 쌓여, 건물이 모인 도시 전체가 더워집니다.',
		alt: '밤의 언덕 골목. 열로 보면 해가 진 뒤에도 아스팔트 길이 밝게 남아 있고, 벽의 실외기도 따뜻하다.'
	}
];

export const REVEAL = {
	title: { d: ['이 문제를 풀 사람을', '기릅니다'], p: ['이 문제를 풀 사람을', '기릅니다'] } as Lines,
	alt: '저녁 골목에서 열화상 카메라를 든 학생의 손. 카메라 화면에 앞의 골목이 열로 보인다.'
};

export const ABOUT = {
	title: { d: ['벽에서 도시까지', '한 건물을 함께 봅니다'], p: ['벽에서 도시까지', '한 건물을 함께 봅니다'] } as Lines,
	body: [
		'새는 열과 고르지 않은 방, 낡은 설비와 버려지는 햇빛, 식지 않는 거리는 따로 떨어진 문제가 아닙니다. 모두 한 건물, 한 동네에서 함께 일어납니다.',
		'사업단은 건축 에너지와 환경을 함께 다루는 교육과정으로, 낡은 건물을 진단하고 고칠 길을 세우고 고친 뒤를 다시 재 보는 사람을 기릅니다.'
	],
	door: { label: '교육과정 보기', href: page('curriculum') },
	/** the five pictures again, named by their problem */
	strips: ['새는 열', '고르지 않은 방', '낡은 설비', '버려지는 햇빛', '식지 않는 거리']
};

export type Notice = { kind: string; title: string; date: string };
export type Story = { title: string; date: string; excerpt: string; alt: string };

export const NEWS = {
	title: '소식',
	notices: [
		{ kind: '모집', title: '1학기 과정 지원 안내', date: '2026.12.08' },
		{ kind: '행사', title: '겨울 과정 설명회 안내', date: '2026.12.01' },
		{ kind: '학사', title: '현장 답사 참가 신청', date: '2026.11.24' },
		{ kind: '학사', title: '활동 보고서 제출 안내', date: '2026.11.17' }
	] as Notice[],
	noticesMore: { label: '공지 전체 보기', href: page('news/notice') },
	stories: [
		{
			title: '겨울 오후, 창 둘레를 열화상으로 보다',
			date: '2026.12.03',
			excerpt: '해가 기운 오후, 동네의 오래된 집을 찾아 창과 벽이 만나는 자리를 열화상 카메라로 살폈습니다.',
			alt: '학생들이 오래된 집의 창 둘레에 열화상 카메라를 대고 있다.'
		},
		{
			title: '옥상에 올라 햇빛이 머무는 자리를 재다',
			date: '2026.11.19',
			excerpt: '한낮의 평지붕에서 볕이 드는 시간과 면의 온도를 재며, 비어 있는 지붕이 무엇을 할 수 있는지 이야기했습니다.',
			alt: '여름 낮 평지붕 위에서 측정 기구를 놓고 앉은 학생들의 뒷모습.'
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
