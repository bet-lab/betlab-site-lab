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
	motto: '탄소중립 건축의 기술과 공간을 잇는 융합 전문가 양성',
	description:
		'열이 새는 벽, 시린 창가, 낡은 보일러, 비어 있는 옥상, 식지 않는 골목. 낡은 동네를 에너지를 덜 쓰고 탄소를 덜 내는 동네로 바꿔 갈 사람을 기르는 전남대학교 건축학부의 그린리모델링 인재양성 사업단입니다.'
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

/**
 * The end of the walk, in three beats on the neighbourhood at dusk: the five problems are one
 * neighbourhood's; the same neighbourhood renovated in front of the camera; the people who will
 * make that future, and the programme that trains them.
 */
export const WHOLE = {
	title: { d: ['다섯 문제는', '한 동네 안에 겹쳐 있습니다'], p: ['다섯 문제는', '한 동네 안에 겹쳐 있습니다'] } as Lines,
	line: '새는 벽과 시린 창, 낡은 보일러와 빈 옥상, 더운 골목. 해 질 녘 불이 켜지는 창마다 이 문제가 함께 있습니다.',
	spot: 'top-left' as Spot,
	alt: '고개를 든 카메라 앞에 펼쳐진 해 질 녘의 언덕 동네. 물탱크를 인 지붕들 위로 하늘이 노을에서 짙은 남색으로 바뀌고, 창마다 불이 켜진다.'
};

export const FUTURE = {
	title: { d: ['같은 동네가', '탄소를 덜 내는 동네로 바뀝니다'], p: ['같은 동네가', '탄소를 덜 내는 동네로 바뀝니다'] } as Lines,
	line: '단열한 벽과 새 창은 열을 지키고, 옥상은 햇빛으로 전기를 만들고, 골목에는 나무 그늘이 듭니다. 에너지를 덜 쓰는 건물이 모여 누구에게나 더 쾌적한 동네가 됩니다.',
	spot: 'top-left' as Spot,
	alt: '같은 자리에서 본 해 질 녘의 같은 언덕 동네. 앞의 세 건물은 밝은 단열 마감과 나무 외장으로 새로 고쳐졌고, 물탱크가 있던 평지붕에는 태양광 판과 낮은 녹화 지붕이 들어섰다. 언덕의 지붕들에도 태양광 판이 놓였고, 창마다 따뜻한 불이 켜져 있다.'
};

export const REVEAL = {
	title: { d: ['이 미래를 만들어 갈 사람을', '여기서 기릅니다'], p: ['이 미래를', '만들어 갈 사람을', '여기서 기릅니다'] } as Lines,
	spot: 'top-left' as Spot,
	alt: FUTURE.alt
};

export const ABOUT = {
	title: { d: ['벽에서 거리까지,', '한 동네를 함께 봅니다'], p: ['벽에서 거리까지,', '한 동네를 함께 봅니다'] } as Lines,
	body: [
		'그린리모델링은 낡은 건물의 벽과 창, 설비와 지붕, 그 둘레의 거리까지 함께 고쳐, 에너지를 덜 쓰고 탄소를 덜 내는 건물과 동네로 바꾸는 일입니다.',
		'사업단은 건축 에너지와 환경을 함께 다루는 교육과정으로, 낡은 건물을 진단하고 고칠 길을 세우고 고친 뒤를 다시 재 보는 사람을 기릅니다.'
	],
	door: { label: '교육과정 살펴보기', href: page('curriculum') },
	/** the five places of the walk, again: a press goes back to where the camera stood */
	stripLabel: '지나온 다섯 자리'
};

/** A date as the `datetime` of its <time>. */
export const iso = (date: string) => date.replaceAll('.', '-');

/**
 * What the programme did, the way its own feed tells it: a picture first, then what kind of activity
 * it was (a seminar, a workshop, a visit, practice on site, a measurement) and where, the day, and a
 * line or two. The buildings are of every kind green remodelling reaches, not houses alone. Newest
 * first. `photo` names a 4:5 picture in this revision's media/a/. No outcome is stated as a number.
 */
export type Post = { date: string; kind: string; place?: string; caption: string; alt: string; photo: string };
export const ACTIVITY = {
	title: '활동',
	more: { label: '활동 전체 보기', href: page('activity') },
	posts: [
		{
			date: '2026.12.10',
			kind: '세미나',
			caption: '저녁 초청 세미나. 열화상 한 장에서 오래된 공동주택의 열이 새는 자리를 찾아 읽는 법을 다뤘습니다.',
			alt: '저녁의 세미나실. 뒤에서 본 청중 너머로, 화면에 띄운 공동주택 외벽의 열화상 곁에서 발표자가 설명하고 있다.',
			photo: 's1'
		},
		{
			date: '2026.12.05',
			kind: '답사',
			place: '도서관',
			caption: '남쪽 열람실 바깥에 세로 루버를 단 도서관을 찾았습니다. 볕은 막고 창밖의 시야는 남긴 자리를 안팎에서 보았습니다.',
			alt: '크림색 칠의 3층 도서관. 남쪽 열람실 층의 창 바깥에 가는 세로 루버가 줄지어 달려 있고, 위층 창은 그대로다.',
			photo: 'p1'
		},
		{
			date: '2026.12.02',
			kind: '현장 실습',
			place: '경로당',
			caption: '창 둘레가 늘 먼저 젖던 경로당. 새 창틀을 기밀 테이프로 벽에 잇고, 그 둘레를 외단열로 감쌌습니다.',
			alt: '새 창틀 둘레에 검은 기밀 테이프를 붙이는 장갑 낀 손, 둘레에 고정 앵커로 붙인 회색 단열판.',
			photo: 'p2'
		},
		{
			date: '2026.11.28',
			kind: '워크숍',
			place: '어린이집',
			caption: '어린이집 옥상 마당의 퍼걸러와 차양을 모형으로 세우고, 계절마다 그늘이 어디에 떨어지는지 함께 짚었습니다.',
			alt: '도면 위에 놓인 2층 어린이집의 흰 모형. 옥상의 나무 퍼걸러와 세로 차양을 연필과 삼각 스케일로 가리키는 손들.',
			photo: 'w1'
		},
		{
			date: '2026.11.21',
			kind: '답사',
			place: '보건소',
			caption: '기름보일러를 걷어 낸 보건소. 옛 연통은 막고, 공기열 히트펌프를 벽 곁에 세워 배관을 기계실로 바로 이었습니다.',
			alt: '석재를 붙인 보건소 건물 옆, 콘크리트 받침 위의 히트펌프 실외기 두 대와 벽을 따라 기계실로 들어가는 배관. 위에 막아 둔 옛 연통.',
			photo: 'p4'
		},
		{
			date: '2026.11.18',
			kind: '실측',
			place: '다세대 주택',
			caption: '결로가 잦은 방의 창틀에 기록계를 두고, 일주일 동안 밤낮의 온도와 습도를 모았습니다.',
			alt: '물기 어린 창틀 위에 손이 작은 온습도 기록계를 놓고 있다. 창밖으로 눈 덮인 골목이 보인다.',
			photo: 'n3'
		},
		{
			date: '2026.11.12',
			kind: '현장 답사',
			place: '복지관',
			caption: '지붕 단열을 새로 깔고 태양광을 얹는 복지관 현장. 단열재가 난간 벽을 타고 올라가는 끝을 함께 살폈습니다.',
			alt: '베이지 타일 난간의 복지관 평지붕. 새로 까는 단열판과 태양광 판 곁에서 흰 안전모를 쓴 네 사람이 도면을 들고 이야기하고 있다.',
			photo: 'v1'
		},
		{
			date: '2026.10.24',
			kind: '답사',
			place: '주민공동시설',
			caption: '한낮이면 아무도 서 있지 않던 앞마당. 그늘막과 나무를 들이고, 검은 포장을 물이 스미는 밝은 블록으로 바꿨습니다.',
			alt: '여름 오후 주민공동시설 앞마당. 벤치 위의 그늘막, 새로 심은 나무 두 그루, 밝은 투수 블록 포장.',
			photo: 'p8'
		}
	] as Post[]
};

/**
 * The programme's official notices: lectures to come, the steps of the school year, the call for
 * the next term. Each carries the day it is about (`when`, its first day in `at`) and the day it was
 * posted; the next to come stands first.
 */
export type Official = { kind: string; title: string; when: string; at: string; where?: string; date: string };
export const NOTICES = {
	title: '공지',
	more: { label: '공지 전체 보기', href: page('news/notice') },
	items: [
		{ kind: '모집', title: '1학기 과정 지원 안내', when: '접수 12.14 월 – 12.26 토', at: '2026-12-14', date: '2026.12.08' },
		{ kind: '학사', title: '겨울 계절학기 수강 신청', when: '12.15 화 – 12.19 토', at: '2026-12-15', date: '2026.12.05' },
		{
			kind: '특강',
			title: '폭염의 건물, 차양\u00a0·\u00a0녹화\u00a0·\u00a0쿨루프를 함께 설계하기',
			when: '12.18 금 16:00',
			at: '2026-12-18',
			where: '세미나실',
			date: '2026.12.03'
		},
		{ kind: '행정', title: '활동 보고서 제출', when: '마감 12.22 화', at: '2026-12-22', date: '2026.12.01' },
		{
			kind: '특강',
			title: '공공건축물 그린리모델링, 진단에서 준공까지',
			when: '2027.01.08 금 15:00',
			at: '2027-01-08',
			where: '세미나실',
			date: '2026.11.30'
		}
	] as Official[]
};

export const FOOTER = {
	columns: [
		{ head: '배우는 것', links: [{ label: '그린리모델링이란?', href: page('gr') }, { label: '교육과정', href: page('curriculum') }] },
		{
			head: '소식',
			links: [
				{ label: '공지', href: page('news/notice') },
				{ label: '활동', href: page('activity') }
			]
		},
		{ head: '지원', links: [{ label: '지원 안내', href: page('apply') }] }
	],
	/** parts of the site that have no page yet in the structure model: written, not linked */
	plain: ['사업단 소개', '참여 기관', '자주 묻는 질문']
};
