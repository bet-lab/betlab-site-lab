// Every word on the page. Headlines are broken by hand into lines of sense: `desk` is the break on a
// wide screen, `phone` on a narrow one (a line that would wrap again on the phone gets its own
// break). Nothing here states a number, a name or a fact about the programme that no public source
// gives: what was written for this page is listed in notes/gr-cnu/forms.md.
import { asset } from '$app/paths';

/** `asset` is typed by the files in the repo; the structure model is a folder of them. */
const at = asset as unknown as (path: string) => string;

export type Lines = { desk: string[]; phone: string[] };

/** A page of the site structure (the inner pages are not built yet: the menu opens that model). */
export const page = (path: string) => `${at('sites/gr-cnu/site-structure/index.html')}#/${path}`;

export const SITE = {
	name: '그린리모델링 인재양성 사업단',
	home: '전남대학교 건축학부',
	title: '그린리모델링 인재양성 사업단 — 전남대학교 건축학부',
	description: '낡은 건물과 도시의 에너지 · 환경 문제를 풀어 갈 사람을 기르는 전남대학교 건축학부의 그린리모델링 인재양성 사업단입니다.'
};

export const NAV = [
	{ label: '그린리모델링이란?', href: page('gr') },
	{ label: '교육과정', href: page('curriculum') },
	{ label: '소식', href: page('news/notice') },
	{ label: '활동', href: page('activity') }
];
export const APPLY = { label: '지원 안내', href: page('apply') };

export const OPEN = {
	head: {
		desk: ['평범한 낡은 건물 한 채에', '도시의 에너지 문제가', '담겨 있습니다'],
		phone: ['평범한 낡은 건물 한 채에', '도시의 에너지 문제가', '담겨 있습니다']
	} satisfies Lines,
	note: '벽에서 방으로, 설비에서 옥상으로, 그리고 골목으로.'
};

export type Scene = {
	/** a short name for the list of scenes beside the stage */
	name: string;
	head: Lines;
	body: string;
	/** what the sculpture shows, said plainly (the picture's text alternative) */
	alt: string;
};

export const SCENES: Scene[] = [
	{
		name: '새는 열',
		head: {
			desk: ['낡은 건물은', '오늘도 조용히 열을 잃습니다'],
			phone: ['낡은 건물은', '오늘도 조용히', '열을 잃습니다']
		},
		body: '슬래브 끝과 발코니, 창 둘레처럼 이어진 자리마다 겨울밤의 온기가 바깥으로 새어 나갑니다.',
		alt: '겨울밤의 낡은 4층 건물 모형. 층마다 슬래브 끝과 발코니가 벽에 붙은 자리, 창 둘레와 옥상 난간 밑에서 주황빛 열이 새어 나온다.'
	},
	{
		name: '고르지 않은 방',
		head: {
			desk: ['같은 집 안에서도', '방은 고르지 않습니다'],
			phone: ['같은 집 안에서도', '방은 고르지 않습니다']
		},
		body: '바닥은 따뜻한데 창가는 차고, 찬 유리에는 물기가 맺힙니다.',
		alt: '앞면을 잘라 연 방 하나의 모형. 안쪽 바닥은 주황빛으로 따뜻하고 창가로 갈수록 식어 회색이 되며, 홑유리 아래쪽에 물방울이 맺혀 있다.'
	},
	{
		name: '낡은 설비',
		head: {
			desk: ['많이 쓰고도', '쾌적하지 않은 설비'],
			phone: ['많이 쓰고도', '쾌적하지 않은 설비']
		},
		body: '벽마다 매달린 실외기와 오래된 보일러가 쓰고 남은 열을 그대로 내보냅니다.',
		alt: '실외기 여러 대와 보일러, 얽힌 배관과 덕트가 매달린 벽 모형. 실외기 팬과 보일러 연도에서 주황빛 열기가 흘러나온다.'
	},
	{
		name: '버려지는 햇빛과 땅',
		head: {
			desk: ['햇빛은 하루 종일', '빈 옥상에 떨어집니다'],
			phone: ['햇빛은 하루 종일', '빈 옥상에 떨어집니다']
		},
		body: '지붕에 닿는 햇빛도, 발밑의 땅이 품은 고른 온기도 아직 쓰이지 않습니다.',
		alt: '단면이 드러난 땅 덩어리 위에 선 낡은 건물의 꼭대기 층. 아무것도 없는 평지붕에 한낮의 햇빛이 쏟아지고, 땅 맨 아래층에 옅은 주황빛 온기가 고르게 깔려 있다.'
	},
	{
		name: '뜨거운 골목',
		head: {
			desk: ['건물이 모여', '도시가 더워집니다'],
			phone: ['건물이 모여', '도시가 더워집니다']
		},
		body: '그늘 없는 포장면과 실외기의 열이 골목에 고여, 밤이 되어도 쉽게 식지 않습니다.',
		alt: '좁은 골목을 사이에 두고 낡은 저층 건물들이 빽빽이 선 블록 모형. 나무 그늘 없는 골목 바닥과 벽에 매달린 실외기 둘레에 주황빛 열이 고여 있다.'
	}
];

export const OPEN_ALT = '해 질 녘의 낡은 4층 다세대 건물 모형. 작은 타일 외벽, 알루미늄 창과 방범창, 발코니, 벽걸이 실외기, 옥상 물탱크가 있다.';

export const REVEAL = {
	head: {
		desk: ['이 문제들을 풀어 갈', '사람을 기릅니다'],
		phone: ['이 문제들을 풀어 갈', '사람을 기릅니다']
	} satisfies Lines
};

export const PROGRAM = {
	head: {
		desk: ['건축 에너지와 환경을', '함께 다루는 교육과정'],
		phone: ['건축 에너지와 환경을', '함께 다루는 교육과정']
	} satisfies Lines,
	body: [
		'그린리모델링 인재양성 사업단은 낡은 건물의 외피와 실내 환경, 설비와 재생에너지, 그리고 건물이 모인 도시의 환경을 한 흐름으로 배우는 교육과정을 운영합니다.',
		'건물을 진단하고, 계산하고, 직접 재어 보며 고칠 방법을 찾는 사람으로 자라도록 돕습니다.'
	],
	go: { label: '교육과정 살펴보기', href: page('curriculum') },
	more: { label: '그린리모델링이란?', href: page('gr') },
	alt: '해 질 녘의 낡은 4층 다세대 건물 모형.'
};

export type Notice = { date: string; kind: string; title: string };
export const NOTICES: Notice[] = [
	{ date: '2026.12.03', kind: '모집', title: '2027년 봄 학기 과정 지원 안내' },
	{ date: '2026.11.27', kind: '행사', title: '겨울 현장 답사 참가 신청' },
	{ date: '2026.11.18', kind: '행사', title: '과정 설명회 안내' },
	{ date: '2026.11.05', kind: '학사', title: '과정생 제출 서류 안내' }
];

export type Story = { date: string; title: Lines; lede: string; photo: string; alt: string };
export const STORIES: Story[] = [
	{
		date: '2026.11.21',
		title: { desk: ['창 둘레의 열을', '열화상으로 보다'], phone: ['창 둘레의 열을', '열화상으로 보다'] },
		lede: '해 질 무렵 오래된 다세대 건물 앞에서, 열화상 카메라로 알루미늄 창틀과 벽이 만나는 자리를 차례로 재어 보았습니다.',
		photo: 'n1',
		alt: '해 질 녘, 타일 외벽의 낡은 알루미늄 창틀에 열화상 카메라를 겨눈 학생의 손과 뒷모습.'
	},
	{
		date: '2026.10.30',
		title: { desk: ['석고 모형으로 다시 짠', '여름 골목'], phone: ['석고 모형으로 다시 짠', '여름 골목'] },
		lede: '좁은 골목과 낮은 건물들을 석고 모형으로 만들고, 그늘이 드는 자리와 열이 고이는 자리를 단면 스케치로 옮겼습니다.',
		photo: 'n2',
		alt: '작업대 위의 흰 석고 골목 모형. 두 학생의 손이 자와 연필로 골목의 단면을 짚고 있다.'
	}
];

export const NEWS = {
	head: '소식',
	notices: '공지',
	stories: '뉴스',
	allNotices: { label: '공지 모두 보기', href: page('news/notice') },
	allStories: { label: '뉴스 모두 보기', href: page('news/story') }
};

export const FOOT = {
	cols: [
		{ head: '사업단', items: [{ label: '사업단 소개' }, { label: '참여 기관' }, { label: '자주 묻는 질문' }] },
		{
			head: '배우는 것',
			items: [
				{ label: '그린리모델링이란?', href: page('gr') },
				{ label: '교육과정', href: page('curriculum') }
			]
		},
		{
			head: '소식',
			items: [
				{ label: '공지', href: page('news/notice') },
				{ label: '뉴스', href: page('news/story') },
				{ label: '활동', href: page('activity') }
			]
		},
		{ head: '지원', items: [{ label: '지원 안내', href: page('apply') }, { label: '로그인' }] }
	] as { head: string; items: { label: string; href?: string }[] }[]
};
