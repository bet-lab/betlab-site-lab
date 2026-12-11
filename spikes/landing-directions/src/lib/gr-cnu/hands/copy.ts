// Every word of the page. Lines broken by hand carry one array per screen: `d` for a wide screen,
// `p` for a phone; each item is one line, split where the meaning turns. Nothing here states a fact
// about the programme that has no public source — no numbers, no names of courses, people, partners
// or buildings. What was written to fill a place (the five places' records, notices, stories,
// dates) is listed in notes/gr-cnu/hands.md.

/** A line set broken by hand: `d` on a wide screen, `p` on a phone. */
export type Lines = { d: string[]; p: string[] };

/**
 * The page of the site's structure model that stands for a part not yet built. Relative to this
 * page (served at …/gr-cnu/hands/), so it holds wherever the hub is mounted.
 */
export const page = (path: string) => `../site-structure/index.html#/${path}`;

export const SITE = {
	name: '그린리모델링 인재양성 사업단',
	house: '전남대학교 건축학부',
	motto: '탄소중립 건축의 기술과 공간을 잇는 융합 전문가 양성',
	title: '그린리모델링 인재양성 사업단 — 전남대학교 건축학부',
	description:
		'젖는 외벽, 볕에 달아오른 열람실, 공기가 고인 방, 비어 있는 옥상, 그늘 없는 골목. 오래된 건물의 문제를 설계와 공학이 함께 고칩니다. 전남대학교 건축학부 그린리모델링 인재양성 사업단.'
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
	title: { d: ['오래된 건물의 문제를,', '공간과 기술이 함께 고칩니다'], p: ['오래된 건물의 문제를,', '공간과 기술이 함께 고칩니다'] } as Lines,
	lead: '벽과 방, 설비와 지붕, 그리고 골목까지. 다섯 자리의 문제마다 설계의 답과 공학의 답이 나란히 놓입니다.',
	alt: '뿌옇게 흐린 날, 오래된 동네를 옥상에서 내려다본 풍경. 도장한 콘크리트와 타일, 벽돌 마감이 섞인 낮은 건물들, 초록 방수 칠이 벗겨진 평지붕과 물탱크, 전깃줄이 먼 언덕까지 이어진다.'
};

/** The three cuts of a place, in order. */
export const TAGS = ['문제', '설계', '공학'] as const;

export type Field = {
	/** the field's name, as the programme names it */
	name: string;
	/** where the film stands for it: the kind of building and the part of it */
	place: string;
	/** what each cut says: the problem, design's answer, engineering's answer */
	lines: [string, string, string];
	/** what each cut shows, for a reader who does not see the picture */
	alts: [string, string, string];
};

export const FIELDS: Field[] = [
	{
		name: '빌딩피직스',
		place: '보건소의 외벽',
		lines: [
			'층마다 드러난 슬래브 끝과 창 아래로 열이 새고, 차가워진 자리마다 물이 맺혀 벽이 얼룩집니다.',
			'벽을 두꺼운 단열로 감싸고, 창은 깊은 틀 안에 앉혀 스스로 그늘을 드리우게 합니다.',
			'창을 단열층 안으로 내어 달고, 창틀 둘레를 기밀 테이프로 이어 열과 공기가 새는 길을 끊습니다.'
		],
		alts: [
			'칠이 벗겨진 콘크리트 외벽과 커튼이 드리운 낡은 알루미늄 창. 슬래브 끝을 따라 얼룩진 띠가 지나가고, 벽 아래쪽으로 검은 물 얼룩이 번져 있다.',
			'같은 자리의 고친 외벽. 단열로 두꺼워진 매끈한 회색 벽에, 짙은 청동색 창틀이 벽 밖으로 깊게 나와 새 창에 그늘을 드리운다.',
			'같은 창의 공사 중 모습. 창 둘레의 벽에 광물면 단열판이 고정 핀으로 붙어 있고, 단열층 안으로 내어 단 새 창의 틀 아래를 장갑 낀 손이 기밀 테이프로 눌러 붙인다. 유리에 길 건너 건물이 비친다.'
		]
	},
	{
		name: '건축 열환경',
		place: '도서관의 열람실',
		lines: [
			'서향 창으로 낮게 든 오후 볕이 책상을 달구고, 눈부신 창가 자리는 비어 있습니다.',
			'창밖에 세로 루버를 세워, 볕을 막아 버리지 않고 고르게 나누어 들입니다.',
			'앉은 사람의 높이에서 흑구온도와 기온 · 습도 · 기류를 재어, 고친 자리가 실제로 쾌적한지 확인합니다.'
		],
		alts: [
			'오래된 도서관 열람실. 왼쪽 서향 창으로 낮은 오후 볕이 들어와 긴 나무 책상과 바닥에 밝은 볕 조각을 드리우고, 창가 의자들은 비어 있다.',
			'같은 열람실을 같은 자리에서 본 모습. 창밖에 흰 세로 루버가 줄지어 서고, 볕이 책상 위에 고른 빗살무늬로 나뉘어 든다. 천장에는 가는 선형 조명이 지난다.',
			'같은 열람실. 빗살무늬 볕이 든 책상 옆 통로에 삼각대가 서 있고, 앉은 사람 높이에 검은 흑구온도계와 그 위에 기온 · 습도 · 기류 감지기가 달려 있다.'
		]
	},
	{
		name: '건축설비',
		place: '경로당의 온돌방',
		lines: [
			'창을 닫아 둔 방은 공기가 고이고, 찬 유리 안쪽에는 물이 맺혀 흘러내립니다.',
			'천장을 나무 살로 다시 짜고, 바람이 나오는 길을 그 결 안에 한 줄로 숨깁니다.',
			'나무 살 위 천장 속으로 단열한 환기 덕트를 놓아, 창을 닫아 두어도 바깥 공기가 들고 나게 합니다.'
		],
		alts: [
			'오래된 경로당의 온돌방. 얼룩진 천장 텍스와 형광등, 창 위의 낡은 벽걸이 에어컨, 아래쪽이 뿌옇게 김 서린 창, 낮은 상과 방석, 선풍기.',
			'같은 방. 천장이 밝은 나무 살로 바뀌어 가는 선형 조명이 나란히 지나고, 그 사이로 검은 띠 모양의 디퓨저가 한 줄로 길게 나 있다. 김이 걷힌 창 너머로 동네가 보인다.',
			'공사 중인 같은 천장을 올려다본 모습. 나무 살 사이로, 콘크리트 슬래브 아래에 매단 은박 단열재를 감은 덕트와 전선 받침대가 보인다.'
		]
	},
	{
		name: '재생에너지 시스템',
		place: '복지관의 옥상',
		lines: [
			'하루 종일 볕을 받는 옥상은 비어 있고, 낡은 방수층은 그 열을 그대로 아래층에 넘깁니다.',
			'옥상을 낮은 풀로 덮어 쉬는 마당으로 바꾸고, 가운데 나무 퍼걸러로 그늘을 놓습니다.',
			'퍼걸러 지붕에 태양광 모듈을 얹고, 가대와 배선을 그 아래에 단정하게 정리합니다.'
		],
		alts: [
			'바로 위에서 내려다본 복지관의 평지붕. 초록 방수 칠이 군데군데 벗겨져 회색 바닥이 드러났고, 물 고였던 자국과 물탱크, 실외기만 놓여 있다.',
			'같은 옥상을 같은 높이에서 내려다본 모습. 낮은 풀과 다육 식물이 옥상을 덮고, 가운데 나무 데크 길 위에 태양광 모듈을 얹은 퍼걸러가 그늘을 드리운다.',
			'퍼걸러 아래에서 올려다본 태양광 모듈의 뒷면. 흰 뒷면마다 작은 접속함과 케이블이 달려 있고, 알루미늄 가대가 나무 보에 고정되어 있다.'
		]
	},
	{
		name: '도시환경',
		place: '오래된 골목',
		lines: [
			'벽에서 벽까지 아스팔트인 골목은 한낮에 달아오르고, 큰비가 오면 물이 갈 곳이 없습니다.',
			'길 한쪽에 나무를 심어 그늘을 잇고, 다른 쪽은 낮게 파서 빗물정원을 둡니다.',
			'큰비에는 포장 위의 물이 낮은 정원으로 흘러들어, 땅에 스며들 시간을 법니다.'
		],
		alts: [
			'한낮의 오래된 골목. 칠이 바랜 콘크리트 건물과 갈색 타일 건물 사이로 그늘 없는 아스팔트가 이어지고, 한쪽에 차들이 서 있다. 머리 위로 전깃줄이 지난다.',
			'같은 골목을 같은 자리에서 본 모습. 밝은 블록 포장이 깔리고, 오른쪽에 가로수와 담쟁이 벽과 벤치, 왼쪽에 풀을 심은 빗물정원이 길을 따라 이어진다.',
			'비가 내리는 같은 골목을 낮은 눈높이에서 본 모습. 젖은 블록 포장과 낮은 연석을 따라, 풀과 둥근 돌, 배수 덮개가 있는 빗물정원이 이어진다.'
		]
	}
];

/**
 * The future: the renovated health centre of the first place, then the same neighbourhood as the
 * opening, from the same roof, renovated. Its words answer the opening's.
 */
export const FUTURE = {
	title: { d: ['고친 건물이 모여,', '동네의 내일이 됩니다'], p: ['고친 건물이 모여,', '동네의 내일이 됩니다'] } as Lines,
	lead: {
		d: ['단열한 벽과 새 창, 볕을 모으는 지붕, 나무가 선 골목.', '에너지를 덜 쓰고 탄소를 덜 내는 건물들이 한 동네를 이룹니다.'],
		p: ['단열한 벽과 새 창, 볕을 모으는 지붕,', '나무가 선 골목. 에너지를 덜 쓰고', '탄소를 덜 내는 건물들이 한 동네를 이룹니다.']
	} as Lines,
	/** what the four pictures of the future show: the health centre near, pulled back; the neighbourhood, risen */
	alts: [
		'해 질 녘, 길 건너에서 가까이 본 고친 2층 보건소의 정면. 따뜻한 회색 벽에 깊은 검은 창틀이 고르게 놓이고, 창마다 불이 켜졌다. 입구 앞에 어린 나무와 낮은 화단.',
		'같은 보건소를 길 건너에서 물러나 본 모습. 지붕 위에는 태양광 퍼걸러, 앞쪽에는 어린 나무와 낮은 화단, 양옆으로 이웃 건물과 길. 지평선의 주황빛이 위로 갈수록 푸르게 짙어진다.',
		'해 질 녘, 처음과 같은 옥상에서 내려다본 같은 동네의 고친 모습. 평지붕마다 낮은 풀과 태양광 모듈이 놓이고, 가운데 지붕에는 태양광을 얹은 나무 퍼걸러가 섰다. 오른쪽 건물들에는 새 창이 달렸고, 골목을 따라 어린 나무가 자라며 창마다 불이 켜졌다.',
		'카메라가 높이 들려, 고친 동네의 지붕들이 화면 아래로 내려가고 해 질 녘 하늘이 넓게 펼쳐진다. 지붕 위의 태양광 모듈과 풀 덮인 옥상, 불 켜진 창들이 보인다.'
	] as [string, string, string, string]
};

/** The last words, over the sky the camera rose into: who will make that future, then the programme. */
export const REVEAL = {
	title: { d: ['이 내일을 만들어 갈', '사람을 기릅니다'], p: ['이 내일을 만들어 갈', '사람을 기릅니다'] } as Lines
};

export const ABOUT = {
	title: { d: ['건축학과 건축공학이', '한 건물 앞에 함께 섭니다'], p: ['건축학과 건축공학이', '한 건물 앞에 함께 섭니다'] } as Lines,
	body: [
		'그린리모델링은 오래된 건물을 허물지 않고 고쳐, 에너지를 덜 쓰면서 더 쾌적하게 쓰도록 바꾸는 일입니다. 주택만이 아니라 어린이집과 보건소, 도서관과 경로당처럼 날마다 쓰이는 공공건축물, 상가와 사무소까지 그 대상입니다.',
		'전남대학교 건축학부의 사업단은 건축학과 건축공학을 함께 다룹니다. 공간을 다시 짜는 설계와 열 · 공기 · 에너지를 다루는 공학이, 실제 건물의 문제 앞에서 같은 도면을 펼칩니다.'
	],
	door: { label: '교육과정 살펴보기', href: page('curriculum') },
	/** the five places again, small: a press goes back to the place's first cut */
	stripLabel: '다섯 자리'
};

export type Notice = { kind: string; title: string; date: string };
export type Story = { title: string; date: string; excerpt: string; alt: string; photo: string };

export const NEWS = {
	title: '소식',
	stories: [
		{
			title: '옥상 하나를 두고 설계와 공학이 같은 단면을 그리다',
			date: '2026.12.03',
			excerpt:
				'오래된 복지관의 옥상을 두고 한쪽은 쉬는 마당의 동선과 그늘을, 다른 쪽은 모듈 배치와 하중 · 배선을 맡아 하나의 단면 모형 위에서 맞춰 보았습니다.',
			alt: '작업대 위의 단면 모형. 회색 판지 벽을 두꺼운 단열이 감싸고, 깊은 검은 창틀과 지붕 위 태양광 퍼걸러가 붙어 있다. 아래에 연필 단면도와 쇠자가 놓였다.',
			photo: 'n1'
		},
		{
			title: '나무를 심은 골목에 관측 삼각대를 세운 하루',
			date: '2026.11.21',
			excerpt: '가로수와 빗물정원을 들인 골목의 그늘에 관측 장비를 세우고, 한낮의 기온과 흑구온도, 바람을 시간마다 기록했습니다.',
			alt: '투수 블록이 깔린 골목의 나무 그늘에 선 알루미늄 삼각대. 흰 복사 차폐 안의 온습도 감지기, 꼭대기의 풍속계와 풍향계, 옆 팔의 검은 흑구온도계가 달려 있다.',
			photo: 'n2'
		}
	] as Story[],
	storiesMore: { label: '뉴스 전체 보기', href: page('news/story') },
	notices: [
		{ kind: '학사', title: '겨울 현장 답사 참가 신청', date: '2026.12.08' },
		{ kind: '행사', title: '과정 설명회 일정 안내', date: '2026.12.01' },
		{ kind: '학사', title: '2학기 활동 보고서 제출 안내', date: '2026.11.24' }
	] as Notice[],
	noticesMore: { label: '공지 전체 보기', href: page('news/notice') }
};

export const FOOTER = {
	columns: [
		{ head: '과정', links: [{ label: '그린리모델링이란?', href: page('gr') }, { label: '교육과정', href: page('curriculum') }] },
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
