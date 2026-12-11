// Every word of the page. Lines broken by hand carry one array per screen: `d` for a wide screen,
// `p` for a phone; each item is one line, split where the meaning turns. Nothing here states a fact
// about the programme that has no public source — no numbers, no names of courses, people, partners
// or buildings. What was written to fill a place (the answers, notices, stories, dates) is listed in
// notes/gr-cnu/seam.md.

/** A line set broken by hand: `d` on a wide screen, `p` on a phone. */
export type Lines = { d: string[]; p: string[] };

/**
 * The page of the site's structure model that stands for a part not yet built. Relative to this
 * page (served at …/gr-cnu/seam/), so it holds wherever the hub is mounted.
 */
export const page = (path: string) => `../site-structure/index.html#/${path}`;

export const SITE = {
	name: '그린리모델링 인재양성 사업단',
	house: '전남대학교 건축학부',
	title: '그린리모델링 인재양성 사업단 — 전남대학교 건축학부',
	description:
		'겨울의 열을 흘리고 여름의 열을 머금는 오래된 건물과 골목. 같은 자리를 고치는 설계와 공학의 답, 그리고 같은 동네의 내일. 그 내일을 만들어 갈 사람을 기르는 전남대학교 건축학부 그린리모델링 인재양성 사업단.'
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
	title: {
		d: ['오래된 건물과 골목은', '겨울의 열을 흘리고 여름의 열을 머금습니다'],
		p: ['오래된 건물과 골목은', '겨울의 열을 흘리고', '여름의 열을 머금습니다']
	} as Lines
};

/** One place, cut in two at a real upright of the building: the design's answer on the left, the engineering's on the right. */
export type Scene = {
	/** the file stem of the pair under media/ */
	key: string;
	/** the field, as the scene's title; empty where the opening's own title stays */
	name: string;
	/** the problem the building has, one sentence */
	problem: string;
	/** the words under the left half and the right half */
	design: string;
	engineering: string;
	/** the names over those words, when they are not the design's and the engineering's answers */
	tags?: [string, string];
	/** the place does not move: its two halves are stills, with no film */
	still?: boolean;
	/** what each half shows, for a reader that does not see the picture */
	altL: string;
	altR: string;
};

/** The neighbourhood as it stands: the page opens on it. */
export const NOW: Scene = {
	key: 'now',
	name: '',
	problem: '',
	tags: ['건물', '골목'],
	design: '홑겹 창과 얇은 벽은 데운 공기도 식힌 공기도 흘려보내고, 벽마다 실외기가 매달립니다.',
	engineering: '나무 없는 길과 맨 지붕은 한낮의 볕을 머금었다가 밤까지 내놓습니다.',
	still: true,
	altL: '오래된 2층 공공건물. 빛바랜 도장 콘크리트 벽에 홑겹 알루미늄 창이 줄지어 있고, 창 아래마다 에어컨 실외기가 매달렸으며, 지붕에는 녹슨 물탱크가 섰다. 앞은 그늘 없는 아스팔트 주차장.',
	altR: '가로등 건너로 이어지는 길. 금 간 미장의 다세대 주택과 갈색 타일 상가, 붉은 벽돌집이 서 있고, 지붕은 비었으며 길에는 나무도 그늘도 없다.'
};

/** The same neighbourhood, from the same place, once it has been remodelled. */
export const NEXT: Scene = {
	key: 'next',
	name: '같은 동네의 내일',
	problem: '벽과 창을 고친 공공건물, 볕을 받는 지붕, 그늘이 든 길. 같은 동네가 에너지를 덜 쓰고 덜 달궈지는 곳이 됩니다.',
	tags: ['건물', '골목'],
	design: '외단열과 새 창, 얇은 차양을 두른 공공건물. 지붕에는 태양광 판과 낮은 풀이 섭니다.',
	engineering: '집의 벽을 다시 감싸고 지붕에 태양광을 얹었습니다. 덩굴 오른 담장과 가로수가 길에 그늘을 들입니다.',
	altL: '같은 공공건물이 밝은 미장의 외단열과 새 창, 창마다 얇은 차양으로 바뀌었고, 지붕에는 기울인 태양광 판과 낮은 풀이 있다. 앞은 밝은 투수 포장과 가로수 세 그루, 연석을 따라 빗물 화단.',
	altR: '같은 길. 다세대 주택은 매끈한 외단열 미장과 새 창, 지붕의 태양광 판으로 바뀌었고, 담장에는 덩굴이, 보도에는 가로수가 섰다. 붉은 벽돌집은 그대로다.'
};

export const SCENES: Scene[] = [
	{
		key: 'envelope',
		name: '빌딩피직스',
		problem: '오래된 콘크리트 벽과 창은 겨울 내내 열과 바람을 흘려보냅니다.',
		design: '벽에 단열을 한 겹 입혀 창을 깊게 들이고, 창마다 얇은 차양을 얹어 입면을 새로 짭니다.',
		engineering: '같은 건물의 현관 문틀에 송풍기를 끼우고, 안팎의 압력 차로 공기가 새는 틈을 잽니다.',
		altL: '연회색으로 마감한 외벽에 창이 깊게 들어가 있고, 창 위마다 얇은 차양이 달린 단층 건물의 정면.',
		altR: '같은 정면의 현관. 열어 둔 유리문의 문틀 안에 붉은 막과 둥근 팬을 끼운 기밀 시험 장치가 있고, 문 옆 의자 위에 차압계가 놓였다.'
	},
	{
		key: 'thermal',
		name: '건축 열환경',
		problem: '남쪽으로 긴 창을 낸 열람실은 여름 오후마다 뜨겁고 눈이 부십니다.',
		design: '창 밖에 세운 날개가 각도를 바꿔 해를 거르고, 책상 위에는 고른 빛만 남깁니다.',
		engineering: '책상 곁에 측정대를 세우고, 흑구 온도계와 센서로 기온과 복사열, 기류를 잽니다.',
		altL: '바깥에 세로 날개를 단 긴 창 앞으로 나무 책상이 줄지어 놓인 도서관 열람실.',
		altR: '같은 열람실의 기둥과 책상 사이에 검은 흑구 온도계와 센서를 단 측정 삼각대가 서 있고, 바닥에 기록 장치가 놓였다.'
	},
	{
		key: 'systems',
		name: '건축설비',
		problem: '창을 닫으면 공기가 탁해지고, 열면 데운 공기가 빠져나갑니다.',
		design: '천장을 나무 살로 다시 짜고, 바람이 나오는 자리를 살의 결 안에 넣습니다.',
		engineering: '옆 기계실의 폐열회수 환기장치가 나가는 공기의 열로 들어오는 바깥 공기를 데웁니다.',
		altL: '나무 살 천장에 가는 바람길을 넣은 온돌방. 낮은 상과 방석, 화분이 놓였고 은색 덕트가 천장 아래로 지나간다.',
		altR: '검은 틀 너머의 기계실. 천장에 매단 환기장치에서 덕트가 갈라지고, 벽에 설비 장치와 배관이 붙어 있다.'
	},
	{
		key: 'renewables',
		name: '재생에너지 시스템',
		problem: '평평한 옥상은 여름 내내 달궈지기만 하고 아무 일도 하지 않습니다.',
		design: '태양광 판으로 그늘 지붕을 얹어, 옥상을 머물 수 있는 자리로 바꿉니다.',
		engineering: '태양광이 만든 전기로 같은 옥상의 히트펌프가 건물을 데우고 식힙니다.',
		altL: '태양광 판을 얹은 그늘 지붕 아래 나무 마루와 긴 의자, 풀을 심은 화단이 놓인 옥상.',
		altR: '같은 옥상의 히트펌프 실외기 두 대와 작은 기계실, 그 너머로 기울여 놓은 태양광 판들.'
	},
	{
		key: 'urban',
		name: '도시환경',
		problem: '그늘 없는 골목은 한낮의 열을 머금었다가 밤까지 내놓습니다.',
		design: '빈 벽에 덩굴을 올리고, 가로수와 빗물이 스미는 화단으로 길의 열을 덜어냅니다.',
		engineering: '전봇대 건너 볕 드는 쪽에 관측대를 세워 바람과 기온, 습도를 잽니다.',
		altL: '덩굴로 덮인 벽과 가로수 두 그루, 풀을 심은 긴 화단과 의자가 있는 길의 그늘 쪽.',
		altR: '전봇대 건너 볕이 드는 쪽 보도에 풍속계와 온습도 센서를 단 관측 삼각대가 서 있다.'
	}
];

export const REVEAL = {
	/** the closing line: who the programme is for */
	title: {
		d: ['이런 내일을 만들어 갈 사람을', '설계와 공학이 함께 기릅니다'],
		p: ['이런 내일을', '만들어 갈 사람을', '설계와 공학이', '함께 기릅니다']
	} as Lines,
	motto: {
		d: ['탄소중립 건축의 기술과 공간을 잇는', '융합 전문가 양성'],
		p: ['탄소중립 건축의', '기술과 공간을 잇는', '융합 전문가 양성']
	} as Lines,
	scene: {
		key: 'school',
		name: '이런 내일을 만들어 갈 사람을 설계와 공학이 함께 기릅니다',
		problem: '',
		design: '고칠 입면을 나무 모형과 단면 도면으로 짓습니다.',
		engineering: '실물 크기의 벽체를 기후 챔버에 세우고, 열이 지나는 길을 잽니다.',
		altL: '설계실 책상 위의 나무 건물 모형과, 뒤에 세운 입면 · 단면 도면 두 장.',
		altR: '같은 층의 실험실. 문을 연 기후 챔버 안에 창이 난 실물 크기 벽체 시편이 서 있고, 가는 전선이 기록 장치로 이어진다.'
	} as Scene
};

export const ABOUT = {
	title: { d: ['건축학과 건축공학이', '한 건물을 함께 다룹니다'], p: ['건축학과 건축공학이', '한 건물을 함께 다룹니다'] } as Lines,
	body: [
		'그린리모델링 인재양성 사업단은 전남대학교 건축학부의 건축학과 건축공학을 한 과정으로 묶습니다. 공간을 다시 짜는 설계와 열 · 공기 · 에너지를 다루는 공학이 같은 건물의 문제를 함께 봅니다.',
		'대상은 집만이 아닙니다. 어린이집과 도서관, 경로당과 보건소처럼 오래 써 온 동네의 건물을 살피고, 고칠 길을 그리고, 고친 뒤를 다시 잽니다.'
	],
	door: { label: '교육과정 보기', href: page('curriculum') }
};

export type Notice = { kind: string; title: string; date: string };
export type Story = { title: string; date: string; excerpt: string; alt: string; photo: string };

export const NEWS = {
	title: '소식',
	stories: [
		{
			title: '창 둘레를 먼저 막고 단열을 입히다',
			date: '2026.12.04',
			excerpt:
				'어린이집 외단열 공사 현장에서, 새 창의 둘레를 기밀 테이프로 콘크리트 면에 붙이고 그 위로 단열판을 덮는 순서를 기록했습니다.',
			alt: '낡은 도장 콘크리트 벽의 창 개구부. 새 창틀 둘레에 회색 기밀 테이프가 붙어 있고, 왼쪽과 위는 단열판이 이미 덮었으며, 장갑 낀 손이 오른쪽 아래의 테이프를 롤러로 누른다.',
			photo: 'news-retrofit'
		},
		{
			title: '열람실 한 면을 설계와 설비가 함께 그리다',
			date: '2026.11.27',
			excerpt: '도서관 열람실의 창과 날개, 천장 위의 덕트를 한 장의 단면 위에 겹쳐 그리고, 같은 벽을 나무 단면 모형으로 세워 검토했습니다.',
			alt: '나무 책상 위에 펼친 큰 단면 투시도와 그 위에 세운 나무 단면 모형. 한 손이 트레이싱지 위에 연필로 선을 긋는다.',
			photo: 'news-review'
		}
	] as Story[],
	storiesMore: { label: '뉴스 전체 보기', href: page('news/story') },
	notices: [
		{ kind: '공지', title: '동계 현장 실측 일정 안내', date: '2026.12.08' },
		{ kind: '공지', title: '건물물리 실험실 이용 규정 개정', date: '2026.12.01' },
		{ kind: '행사', title: '12월 공개 설계 검토 장소 변경', date: '2026.11.24' }
	] as Notice[],
	noticesMore: { label: '공지 전체 보기', href: page('news/notice') }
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

/** A file under the media folder (static/sites/gr-cnu/seam/media/, not in the repository; see MEDIA.md). */
export const media = (name: string) => `media/${name}`;
