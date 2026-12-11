// Every word of the page. In the answers, a no-break space (\u00a0) holds a two-word term on one
// line. Lines broken by hand carry one array per screen: `d` for a wide screen,
// `p` for a phone; each item is one line, split where the meaning turns. Nothing here states a fact
// about the programme that has no public source — no numbers, no names of courses, people, partners
// or buildings. What was written to fill a place (notices, stories, dates) is listed in
// notes/gr-cnu/drawn.md.

/** A line set broken by hand: `d` on a wide screen, `p` on a phone. */
export type Lines = { d: string[]; p: string[] };

/**
 * The page of the site's structure model that stands for a part not yet built. Relative to this
 * page (served at …/gr-cnu/drawn/), so it holds wherever the hub is mounted.
 */
export const page = (path: string) => `../site-structure/index.html#/${path}`;

export const SITE = {
	name: '그린리모델링 인재양성 사업단',
	house: '전남대학교 건축학부',
	motto: '탄소중립 건축의 기술과 공간을 잇는 융합 전문가 양성',
	title: '그린리모델링 인재양성 사업단 — 전남대학교 건축학부',
	description:
		'낡은 다세대 주택, 작은도서관, 보건소, 경로당, 골목. 한 건물의 문제를 설계와 공학이 함께 읽고 고치는 전남대학교 건축학부의 그린리모델링 인재양성 사업단입니다.'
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
export type Spot = 'top-left' | 'bottom-left' | 'right';
/** The ink the words take over the picture: light over a dark place, dark over a bright wall or sky. */
export type Ink = 'light' | 'dark';

export const OPENING = {
	title: { d: ['종이 위의 선으로', '낡은 동네를', '다시 읽습니다'], p: ['종이 위의 선으로', '낡은 동네를 다시 읽습니다'] } as Lines,
	lead: {
		d: ['벽과 창, 볕, 설비, 옥상, 골목.', '낡은 건물의 문제를 설계는 공간으로,', '공학은 에너지와 환경으로 읽고', '두 답을 한 장의 도면 위에서 맞춥니다.'],
		p: ['벽과 창, 볕, 설비, 옥상, 골목.', '낡은 건물의 문제를 설계는 공간으로,', '공학은 에너지와 환경으로 읽고', '두 답을 한 장의 도면 위에서 맞춥니다.']
	} as Lines,
	alt: '새벽 남색 하늘의 설계실 창. 창에 테이프로 붙인 트레이싱지 너머로 언덕 동네가 비치고, 책상 위 주황 스탠드 하나가 켜져 있다.'
};

export type Scene = {
	/** the field and the building, for the strip below the walk */
	field: string;
	building: string;
	title: Lines;
	/** the design's answer: space, proportion, place */
	design: string;
	/** the engineering's answer: heat, air, equipment, energy, water */
	tech: string;
	spot: Spot;
	ink: Ink;
	/** what the camera sees before and after, for a reader that does not see the picture */
	alt: string;
	altAfter: string;
};

export const SCENES: Scene[] = [
	{
		field: '빌딩피직스',
		building: '다세대 주택',
		title: { d: ['발코니 슬래브를 타고', '벽 속의 열이 새어 나갑니다'], p: ['발코니 슬래브를 타고', '벽 속의 열이 새어 나갑니다'] },
		design: '창을 단열한\u00a0벽\u00a0안쪽으로 깊이\u00a0들이고, 입면의\u00a0비례를 다시\u00a0정합니다.',
		tech: '단열을 슬래브\u00a0끝까지 끊김\u00a0없이\u00a0두르고, 창은 단열층\u00a0안에 기밀하게\u00a0앉힙니다.',
		spot: 'bottom-left',
		ink: 'light',
		alt: '아침 볕이 드는 2층 다세대 주택의 입면. 기와지붕 아래 타일 벽과 흰 난간의 발코니가 있고, 발코니 슬래브 끝과 창 모서리에 거뭇한 얼룩이 번져 있다.',
		altAfter: '같은 집의 고친 뒤. 벽이 외단열로 한 켜 두꺼워져 창이 깊은 벽 안에 앉았고, 짙은 회색 새 창과 깨끗한 슬래브 끝이 드러난다.'
	},
	{
		field: '건축 열환경',
		building: '작은도서관',
		title: { d: ['낮은 겨울 볕은 눈부시고', '창가 자리는 시립니다'], p: ['낮은 겨울 볕은 눈부시고', '창가 자리는 시립니다'] },
		design: '창가에 깊은\u00a0앉음\u00a0자리를\u00a0두어, 볕이\u00a0드는\u00a0자리를 읽는\u00a0자리로\u00a0바꿉니다.',
		tech: '해의\u00a0높이에\u00a0맞춰 각도를\u00a0바꾸는 외부\u00a0루버와 고성능\u00a0창으로 볕과\u00a0열을 고르게\u00a0나눕니다.',
		spot: 'top-left',
		ink: 'dark',
		alt: '작은도서관 2층 열람실. 낮은 볕이 낡은 홑유리 창으로 쏟아져 책상 위가 눈부시고, 창가 책상 밑에 작은 전기난로가 놓여 있다.',
		altAfter: '같은 열람실의 고친 뒤. 창밖에 세로 루버가 서서 볕이 줄무늬로 고르게 들고, 창 아래로 길게 앉음 자리가 놓였다.'
	},
	{
		field: '건축설비',
		building: '보건소',
		title: { d: ['덧단 실외기와 배관이', '벽을 덮고,', '환기는 창뿐입니다'], p: ['덧단 실외기와 배관이', '벽을 덮고,', '환기는 창뿐입니다'] },
		design: '흩어진\u00a0설비를 한자리에\u00a0모아\u00a0가리고, 뒷면을 건물의\u00a0한\u00a0면으로\u00a0되찾습니다.',
		tech: '폐열회수\u00a0환기장치가 나가는\u00a0공기의\u00a0열을 들어오는\u00a0공기에\u00a0넘기고, 냉난방은 히트펌프가\u00a0맡습니다.',
		spot: 'right',
		ink: 'dark',
		alt: '3층 보건소 건물의 뒷벽. 층마다 매단 실외기와 엉킨 배관, 그을린 연통이 벽을 덮었고, 한 창은 찬 날에도 열려 있다.',
		altAfter: '같은 뒷벽의 고친 뒤. 실외기와 배관이 모두 걷혔고, 창마다 옆에 작은 환기 그릴 한 쌍이 있다. 바닥에는 히트펌프 실외기 두 대가 나무 가림막 뒤에 모였다.'
	},
	{
		field: '재생에너지 시스템',
		building: '경로당',
		title: { d: ['볕을 가장 오래 받는 옥상이', '아무 일도 하지 않습니다'], p: ['볕을 가장 오래 받는 옥상이', '아무 일도 하지 않습니다'] },
		design: '태양광\u00a0지붕\u00a0아래에 그늘진\u00a0쉼터와 옥상\u00a0정원을\u00a0둡니다.',
		tech: '패널의\u00a0기울기를 해의\u00a0길에\u00a0맞추고, 남은\u00a0바닥은 녹화와\u00a0차열\u00a0도장으로\u00a0덜\u00a0달굽니다.',
		spot: 'top-left',
		ink: 'dark',
		alt: '한낮의 경로당 평지붕. 방수 도장이 벗겨지고 물 고인 자국이 남은 빈 옥상에 낡은 파란 물탱크 하나가 서 있다.',
		altAfter: '같은 옥상의 고친 뒤. 가운데에 태양광 패널을 얹은 퍼걸러가 그늘을 드리우고 그 아래 벤치가 놓였다. 둘레는 낮은 풀과 관목의 옥상 정원, 남은 바닥은 흰 차열 도장이다.'
	},
	{
		field: '도시환경',
		building: '골목',
		title: { d: ['빗물은 포장 위로 흘러 고이고', '빈 담은 볕을 그대로 받습니다'], p: ['빗물은 포장 위로 흘러 고이고', '빈 담은 볕을', '그대로 받습니다'] },
		design: '빈\u00a0담을 녹색\u00a0벽으로, 나무\u00a0아래를 둘러앉는\u00a0자리로\u00a0바꿔 골목을 함께\u00a0쓰는\u00a0마당으로\u00a0만듭니다.',
		tech: '투수\u00a0포장과\u00a0빗물정원으로 비를\u00a0땅에\u00a0돌려보내고, 바람길과\u00a0그늘로 골목의\u00a0열을\u00a0덜어\u00a0냅니다.',
		spot: 'top-left',
		ink: 'light',
		alt: '오후 볕이 드는 언덕 골목과 커다란 은행나무. 갈라진 포장 위로 막힌 배수구에서 물자국이 번지고, 긴 빈 담 앞에 스쿠터 두 대가 서 있다.',
		altAfter: '같은 골목의 고친 뒤. 빈 담은 붉게 물든 담쟁이 벽이 되었고 그 발치에 빗물정원이 이어진다. 포장은 줄눈이 열린 블록이고, 은행나무 둘레에 둥근 벤치가 놓였다.'
	}
];

/**
 * The neighbourhood once the work is done, seen whole from where the walk first saw it: every line
 * names a change the picture shows.
 */
export const AFTER = {
	title: { d: ['같은 창 밖,', '같은 동네의', '다음 모습입니다'], p: ['같은 창 밖,', '같은 동네의 다음 모습입니다'] } as Lines,
	lead: {
		d: ['외단열과 새 창이 벽의 열을 지키고,', '지붕의 태양광과 녹화가 볕을 받아 씁니다.', '계단길에는 나무와 화단이 들어섰습니다.'],
		p: ['외단열과 새 창이 벽의 열을 지키고,', '지붕의 태양광과 녹화가 볕을 받아 씁니다.', '계단길에는 나무와 화단이 들어섰습니다.']
	} as Lines,
	spot: 'top-left' as Spot,
	ink: 'light' as Ink,
	alt: '해 질 녘, 고쳐진 같은 언덕 동네. 가운데 집은 밝은 외단열 마감과 새 창을 두르고 지붕에 태양광 패널을 얹었다. 앞집 지붕은 밝은 금속으로 바뀌었고, 오른쪽 건물은 패널로 벽을 감싸고 옥상에 태양광 그늘막과 화단을 들였다. 계단길을 따라 어린나무와 화단이 섰다.'
};

/** The end, on the tracing paper: who the programme raises, its aim, its name. */
export const REVEAL = {
	lead: '이 미래를 함께 지을 사람을 기릅니다.',
	title: { d: ['탄소중립 건축의', '기술과 공간을 잇는', '융합 전문가 양성'], p: ['탄소중립 건축의', '기술과 공간을 잇는', '융합 전문가 양성'] } as Lines,
	alt: '해 질 녘의 같은 설계실 창. 트레이싱지 너머로 고쳐진 동네의 창마다 불이 켜졌고, 스탠드의 주황 불빛이 종이 아래를 데운다.'
};

export const DUSK_ALT = '해 질 녘의 언덕 동네. 하늘이 짙은 남색으로 바뀌고 창마다 불이 켜진다.';

export const ABOUT = {
	title: { d: ['설계와 공학이', '한 건물 앞에 함께 섭니다'], p: ['설계와 공학이', '한 건물 앞에 함께 섭니다'] } as Lines,
	body: [
		'그린리모델링은 낡은 건물의 에너지와 환경을 고치는 일이면서, 그 안의 공간을 다시 짜는 일입니다. 주택만이 아니라 어린이집, 도서관, 보건소, 경로당처럼 동네가 함께 쓰는 건물이 모두 그 대상입니다.',
		'사업단은 건축학과 건축공학을 함께 아우르는 교육과정으로, 한 건물의 문제를 설계와 공학의 두 눈으로 읽고 하나의 답으로 그려 내는 융합 전문가를 양성합니다.'
	],
	door: { label: '교육과정 살펴보기', href: page('curriculum') },
	/** the five places of the walk, again: a press goes back to where the camera stood */
	stripLabel: '다섯 건물'
};

export type Notice = { kind: string; title: string; date: string };
export type Story = { title: string; date: string; excerpt: string; alt: string; photo: string };

export const NEWS = {
	title: '소식',
	stories: [
		{
			title: '다세대 주택 한 동을 두고, 단면부터 다시 그리다',
			date: '2026.12.04',
			excerpt: '건축학과\u00a0건축공학\u00a0과정생이 한\u00a0조가\u00a0되어, 발코니\u00a0슬래브의\u00a0열교와 입면의\u00a0비례를 같은\u00a0단면\u00a0위에서 함께\u00a0검토했습니다.',
			alt: '작업대 위 동네 항공사진에 트레이싱지를 겹쳐 놓고, 벽 단면과 해의 각도를 연필로 그린 도면. 옆에 삼각 스케일과 낡은 도서관 사진이 놓여 있다.',
			photo: 'n1'
		},
		{
			title: '외단열 안에 앉힌 창, 현장에서 켜를 확인하다',
			date: '2026.11.21',
			excerpt: '공공건축물\u00a0그린리모델링\u00a0현장에서, 단열재와\u00a0창틀이\u00a0만나는\u00a0자리의 기밀\u00a0처리\u00a0순서를 켜별로\u00a0살폈습니다.',
			alt: '낡은 콘크리트 벽에 미네랄울 단열판을 고정하고, 그 단열층 안에 짙은 회색 새 창을 앉힌 시공 중의 창 둘레.',
			photo: 'n2'
		}
	] as Story[],
	storiesMore: { label: '뉴스 전체 보기', href: page('news/story') },
	notices: [
		{ kind: '모집', title: '2027학년도 1학기 과정 지원 안내', date: '2026.12.08' },
		{ kind: '행사', title: '겨울 과정 설명회 안내', date: '2026.12.02' },
		{ kind: '학사', title: '현장 답사 참가 신청', date: '2026.11.25' }
	] as Notice[],
	noticesMore: { label: '공지 전체 보기', href: page('news/notice') }
};

export const FOOTER = {
	columns: [
		{ head: '알아보기', links: [{ label: '그린리모델링이란?', href: page('gr') }, { label: '교육과정', href: page('curriculum') }] },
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
