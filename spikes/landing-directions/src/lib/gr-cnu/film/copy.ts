// Every word the page shows. Nothing here states a fact about the programme (numbers, partners,
// course titles, people, addresses): the fields are the general work of a green retrofit, and the
// notices, stories and activities are written the way such lines read, without a claim in them.

export const SITE = {
	name: '그린리모델링 인재양성 사업단',
	home: '전남대학교 건축학부',
	title: '그린리모델링 인재양성 사업단 — 전남대학교 건축학부',
	description: '낡은 건물을 적은 에너지로 따뜻한 건물로 고치는 일, 그린리모델링을 배우는 전남대학교 건축학부의 과정입니다.'
};

export const NAV = [
	{ href: '#course', label: '과정 소개' },
	{ href: '#notice', label: '공지' },
	{ href: '#news', label: '소식' },
	{ href: '#feed', label: '활동' }
];
export const APPLY = { href: '#apply', label: '지원 안내' };

/** The opening line, broken where it is to be broken on a wide screen and on a small one. */
export const OPENING = {
	wide: ['낡은 건물을', '고칠 사람을', '기릅니다.'],
	small: ['낡은 건물을 고칠', '사람을 기릅니다.'],
	hint: '아래로 내리면, 이 건물을 고칩니다.'
};

export type Field = {
	id: string;
	/** The name on the edge of the film and at the head of its card. */
	name: string;
	/** What is learned in it, in the words of the work. */
	learn: string;
	/** The picture of its card. */
	shot: string;
	alt: string;
};

/** The five fields of the course, in the order a building is repaired. The film has one scene for each. */
export const FIELDS: Field[] = [
	{
		id: 'audit',
		name: '에너지 진단',
		learn: '도면과 사용 기록을 읽고, 건물을 직접 재어 열이 어디로 새는지 찾습니다. 고칠 순서는 여기서 정해집니다.',
		shot: 'c0',
		alt: '낡은 타일 외벽 앞에서 입면 스케치를 끼운 판과 거리 측정기를 든 손'
	},
	{
		id: 'window',
		name: '창호',
		learn: '유리의 겹과 창틀의 단열, 창과 벽이 만나는 이음을 다룹니다. 열이 가장 쉽게 드나드는 자리입니다.',
		shot: 'c1',
		alt: '타일 벽의 개구부에 새로 끼운 짙은 색 창틀 둘레에 기밀 테이프를 붙이는 손'
	},
	{
		id: 'envelope',
		name: '단열과 기밀',
		learn: '벽과 지붕을 바깥에서 끊김 없이 감싸는 법, 틈으로 새는 공기를 막는 법을 배웁니다. 열교와 결로도 함께 봅니다.',
		shot: 'c2',
		alt: '타일 벽 위에 붙인 두꺼운 단열재에 흙손으로 바탕 마감을 바르는 손'
	},
	{
		id: 'systems',
		name: '설비와 재생에너지',
		learn: '환기와 냉난방을 히트펌프로 바꾸고, 옥상의 태양광으로 쓰는 만큼을 만드는 설계를 합니다.',
		shot: 'c3',
		alt: '옥상에 줄지어 놓인 태양광 패널과 그 뒤의 히트펌프 실외기 세 대'
	},
	{
		id: 'verify',
		name: '실측과 검증',
		learn: '고친 뒤의 온도와 에너지를 재어, 시뮬레이션으로 내다본 값과 맞대어 봅니다. 쾌적한지도 숫자로 확인합니다.',
		shot: 'c4',
		alt: '새 창 옆 벽에 붙인 온도 센서와 창턱의 기록 장치, 유리 가까이에 댄 측정 막대'
	}
];

/** The sentence that fills, word by word, while a scene of the film plays. One for each clip. */
export const LINES: { field: number; text: string }[] = [
	{ field: 1, text: '먼저 창을 바꿉니다. 열이 가장 쉽게 빠져나가던 자리입니다.' },
	{ field: 2, text: '벽은 바깥에서 감쌉니다. 단열재가 끊기는 곳이 없도록.' },
	{ field: 3, text: '옥상에는 전기를 만드는 판과 열을 옮기는 기계가 놓입니다.' },
	{ field: 4, text: '고친 건물은 적은 에너지로 따뜻합니다. 그 차이는 재서 확인합니다.' }
];

/** What each still of the film shows, for a reader who cannot see it. */
export const SCENES = [
	'해 질 무렵의 낡은 4층 건물. 타일 외벽에 알루미늄 창이 줄지어 있고 옥상에 노란 물탱크가 서 있다.',
	'같은 건물. 모든 창이 짙은 색 틀의 새 창으로 바뀌었다.',
	'같은 건물. 외벽 전체가 밝은 회백색 외단열 마감으로 덮이고 창 위에 차양이 달렸다.',
	'같은 건물. 옥상의 물탱크가 사라지고 태양광 패널과 히트펌프 실외기가 놓였다.',
	'저녁이 된 같은 건물. 창마다 따뜻한 불이 켜져 있다.'
];

export const COURSE = {
	title: ['진단에서 검증까지,', '한 채를 고치는 순서로 배웁니다.'],
	lead: '그린리모델링은 낡은 건물의 외피와 설비를 고쳐, 적은 에너지로 쾌적하게 쓰도록 되돌리는 일입니다. 과정은 그 일의 순서를 그대로 따라갑니다.',
	steps: [
		{ name: '원리를 익힌다', text: '열이 벽과 창을 어떻게 드나드는지, 건물이 에너지를 어디에 쓰는지부터 시작합니다.' },
		{ name: '건물을 읽는다', text: '도면과 실측으로 지금의 상태를 모델로 옮기고, 시뮬레이션으로 약한 곳을 찾습니다.' },
		{ name: '한 채를 고쳐 본다', text: '건물 하나를 놓고 외피와 설비의 개선안을 끝까지 설계합니다.' },
		{ name: '재서 확인한다', text: '설계한 값과 잰 값을 맞대어 보고, 그 차이를 설명합니다.' }
	]
};

export type Tone = 'call' | 'event' | 'visit' | 'paper';
export const TONES: Record<Tone, string> = { call: '모집', event: '행사', visit: '답사', paper: '서류' };

export const NOTICES: { tone: Tone; title: string; date: string }[] = [
	{ tone: 'call', title: '다음 학기 과정 지원 안내', date: '2026-12-01' },
	{ tone: 'event', title: '과정 설명회 안내', date: '2026-11-24' },
	{ tone: 'visit', title: '겨울 현장 답사 참가 신청', date: '2026-11-17' },
	{ tone: 'paper', title: '지원 서류 제출 방법 안내', date: '2026-11-10' },
	{ tone: 'event', title: '학기말 발표회 일정 안내', date: '2026-11-03' }
];

export const NEWS: { title: string; excerpt: string; date: string; shot: string; alt: string }[] = [
	{
		title: '단열 성능을 직접 재 본 하루',
		excerpt: '벽에 센서를 붙이고 하루 동안 열이 지나는 양을 쟀습니다. 계산으로만 보던 값이 벽 앞에서 어떻게 달라지는지 확인한 날입니다.',
		date: '2026-11-20',
		shot: 'n1',
		alt: '빈 방의 벽에 줄지어 붙인 센서와 그 앞에 쪼그려 앉은 학생 둘의 뒷모습'
	},
	{
		title: '창호 교체 전후를 열화상으로 보다',
		excerpt: '같은 창을 고치기 전과 뒤에 찍어, 창틀 둘레의 색이 어떻게 달라지는지 살폈습니다.',
		date: '2026-11-06',
		shot: 'n2',
		alt: '두 손에 든 열화상 카메라의 화면에 비친 창과, 그 너머의 실제 창'
	},
	{
		title: '모형으로 풀어 본 외단열의 모서리',
		excerpt: '벽 모서리의 단면 모형을 만들어, 단열재가 끊기기 쉬운 자리를 손으로 이어 보았습니다.',
		date: '2026-10-23',
		shot: 'n3',
		alt: '작업대 위의 벽 모서리 단면 모형에 단열재 조각을 끼우는 손'
	}
];

export const FEED: { date: string; title: string; text: string; shot: string; alt: string }[] = [
	{
		date: '2026-09-18',
		title: '낡은 건물 답사',
		text: '고치기 전의 외벽과 창을 가까이에서 살폈습니다.',
		shot: 'a1',
		alt: '안전모를 쓴 학생 넷이 낡은 타일 건물을 올려다보는 뒷모습'
	},
	{
		date: '2026-10-02',
		title: '기밀 시험',
		text: '출입문에 송풍기를 달아 건물에서 새는 공기의 양을 쟀습니다.',
		shot: 'a2',
		alt: '출입문에 끼운 붉은 천의 송풍기 틀과 그 옆에 앉아 장치를 만지는 학생의 뒷모습'
	},
	{
		date: '2026-10-16',
		title: '단열재 견본 실습',
		text: '여러 단열재를 잘라 단면을 견주어 보았습니다.',
		shot: 'a3',
		alt: '작업대에 늘어놓은 단열재 견본과 긴 칼로 한 덩이를 자르는 손'
	},
	{
		date: '2026-10-30',
		title: '창틀 단면 읽기',
		text: '잘라 놓은 창틀에서 단열이 끊기는 자리와 유리의 겹을 짚었습니다.',
		shot: 'a4',
		alt: '창틀 모서리의 단면 견본을 세워 들고 연필로 유리 끝을 가리키는 손'
	},
	{
		date: '2026-11-13',
		title: '옥상 설비 견학',
		text: '태양광 패널 사이를 걸으며 히트펌프와 배관이 놓인 방식을 보았습니다.',
		shot: 'a5',
		alt: '옥상의 태양광 패널 사이에 서서 히트펌프 실외기를 바라보는 학생들의 뒷모습'
	},
	{
		date: '2026-11-27',
		title: '설계 스튜디오',
		text: '건물 모형과 도면을 펼쳐 놓고 개선안을 다듬었습니다.',
		shot: 'a6',
		alt: '건물 모형과 도면이 놓인 큰 탁자에 몸을 기울인 학생들'
	},
	{
		date: '2026-12-11',
		title: '학기말 발표',
		text: '한 학기 동안 고친 한 채를 도면과 모형으로 내놓았습니다.',
		shot: 'a7',
		alt: '벽에 붙인 도면 앞에서 발표하는 사람과 앉아서 듣는 학생들의 뒷모습'
	}
];

export const CLOSING = {
	title: ['다음 건물을 고칠', '학생을 기다립니다.'],
	rows: [
		{ name: '지원', text: '지원 방법과 일정은 학기마다 공지로 안내합니다.' },
		{ name: '문의', text: '궁금한 점은 공지에 적힌 담당자에게 물어 주세요.' }
	],
	action: { href: '#notice', label: '지원 안내 공지 보기' },
	again: { href: '#top', label: '처음부터 다시 보기' }
};

/** `2026-11-24` as `2026.11.24`. */
export const dotted = (date: string) => date.replaceAll('-', '.');
/** `2026-11-24` as `11.24`. */
export const monthDay = (date: string) => date.slice(5).replace('-', '.');
