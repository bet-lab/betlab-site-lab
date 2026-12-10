// Every line of the page is here. The programme's facts are not public, so nothing below states one:
// the news, activity and notice lines are written to fill their places the way the finished site
// would (see notes/gr-cnu/magazine.md, 「지어 쓴 것」). No counts, partners, people or building names.

export const NAME = '그린리모델링 인재양성 사업단';
export const AFFILIATION = '전남대학교 건축학부';
export const DESCRIPTION =
	'낡은 건물의 벽과 창, 설비를 고쳐 에너지를 덜 쓰게 만드는 일을 배우는 전남대학교 건축학부 그린리모델링 인재양성 사업단의 소식과 활동 기록.';

export const NAV = [
	{ label: '과정 소개', href: '#course' },
	{ label: '공지', href: '#notice' },
	{ label: '소식', href: '#news' },
	{ label: '활동', href: '#feed' }
] as const;
export const APPLY = { label: '지원 안내', href: '#apply' } as const;

export const COVER = {
	title: ['낡은 건물을', '고치는 사람을', '기릅니다'],
	side: ['수업과 현장의 기록이', '한 장씩 쌓여', '건물 한 채가 됩니다'],
	body: '단열과 창호, 환기와 냉난방, 태양광까지. 그린리모델링을 배우는 학생들의 하루를 조각마다 담았습니다.',
	hint: '조각을 고르면 그날의 기록으로 갑니다',
	actions: [
		{ label: '지원 안내 보기', href: '#apply' },
		{ label: '과정 소개 읽기', href: '#course' }
	]
} as const;

export type Story = { id: string; photo: string; kind: string; date: string; title: string; lede: string };

export const NEWS = {
	title: '이번 학기, 현장에서 온 소식',
	stories: [
		{
			id: 'news-1',
			photo: 'n1',
			kind: '현장',
			date: '2026-11-27',
			title: '창호 교체 전후를 열화상으로 보다',
			lede: '같은 창을 추운 아침에 두 번 찍었습니다. 창틀 둘레에서 밝게 번지던 자리가 새 창에서는 어떻게 달라지는지, 카메라를 직접 들고 확인한 하루입니다.'
		},
		{
			id: 'news-2',
			photo: 'n2',
			kind: '수업',
			date: '2026-11-19',
			title: '단열 성능을 직접 재 본 하루',
			lede: '벽에 센서를 한 줄로 붙이고 열이 지나가는 양을 읽었습니다.'
		},
		{
			id: 'news-3',
			photo: 'n3',
			kind: '실습',
			date: '2026-11-12',
			title: '문틀에 송풍기를 달고 건물의 틈을 찾다',
			lede: '실내의 압력을 낮추면 바깥 공기가 들어오는 자리가 드러납니다.'
		},
		{
			id: 'news-4',
			photo: 'n4',
			kind: '답사',
			date: '2026-11-05',
			title: '옥상에서 태양광과 히트펌프를 읽다',
			lede: '패널이 놓인 간격과 실외기에서 나온 배관의 길을 따라 걸었습니다.'
		},
		{
			id: 'news-5',
			photo: 'n5',
			kind: '수업',
			date: '2026-10-29',
			title: '벽 한 조각을 실물 크기로 지어 보다',
			lede: '구조체와 단열재, 바탕과 마감을 한 겹씩 세워 두께를 쟀습니다.'
		},
		{
			id: 'news-6',
			photo: 'n6',
			kind: '답사',
			date: '2026-10-22',
			title: '오래된 건물 앞에서 고칠 곳을 짚다',
			lede: '타일 외벽과 홑창, 벽에 매달린 실외기. 고치는 일은 건물을 오래 올려다보는 데서 시작했습니다. 무엇부터 손댈지 조마다 순서를 적었습니다.'
		}
	] satisfies Story[]
};

export type Entry = { id: string; photo: string; kind: string; date: string; text: string };

export const FEED = {
	title: '활동은 한 장씩 쌓입니다',
	body: '수업과 실습, 답사와 측정의 장면을 운영진이 올립니다.',
	records: [
		{ id: 'act-1', photo: 'a1', kind: '실습', date: '2026-12-03', text: '단열재를 치수대로 잘라 벽 모형에 끼웠다. 자투리가 남지 않게 나누는 법부터 배웠다.' },
		{ id: 'act-2', photo: 'a2', kind: '수업', date: '2026-12-01', text: '창틀 단면을 손에 들고 유리 세 겹과 간봉, 프레임 속 빈 칸을 하나씩 짚었다.' },
		{ id: 'act-3', photo: 'a3', kind: '수업', date: '2026-11-28', text: '도면을 펼쳐 놓고 열이 새는 자리를 연필로 표시했다.' },
		{ id: 'act-4', photo: 'a4', kind: '측정', date: '2026-11-26', text: '연기가 휘는 쪽에 틈이 있다. 창 둘레를 따라 연기를 천천히 옮겼다.' },
		{ id: 'act-5', photo: 'a5', kind: '답사', date: '2026-11-24', text: '천장 속 열회수 환기장치. 덕트가 어디서 꺾이는지 손전등으로 따라갔다.' },
		{ id: 'act-6', photo: 'a6', kind: '발표', date: '2026-11-20', text: '입면에 고칠 자리를 칠해 온 조별 발표. 왜 그 순서인지를 서로 물었다.' },
		{ id: 'act-7', photo: 'a7', kind: '측정', date: '2026-11-17', text: '옥상 난간을 따라 줄자를 폈다. 물탱크 옆, 패널을 올릴 자리를 잰다.' },
		{ id: 'act-8', photo: 'a8', kind: '측정', date: '2026-11-13', text: '아침의 홑창. 맺힌 물방울이 유리와 창틀 가운데 어디가 더 차가운지 알려 준다.' },
		{ id: 'act-9', photo: 'a9', kind: '측정', date: '2026-11-10', text: '벽과 천장이 만나는 모서리. 화면에서 가장 어두운 줄이 열교다.' },
		{ id: 'act-10', photo: 'a10', kind: '수업', date: '2026-11-06', text: '모형의 외벽 한 겹을 떼면 그 아래 단열층이 나온다. 덧입힐 두께를 모형으로 정했다.' },
		{ id: 'act-11', photo: 'a11', kind: '수업', date: '2026-11-03', text: '단열재를 나란히 놓고 두께와 무게, 손끝의 느낌을 견주었다.' },
		{ id: 'act-12', photo: 'a12', kind: '답사', date: '2026-10-30', text: '히트펌프 실외기 옆에서 배관의 온도를 쟀다. 들어가는 쪽과 나오는 쪽을 적는다.' },
		{ id: 'act-13', photo: 'a13', kind: '답사', date: '2026-10-27', text: '비계 너머로 본 외단열 시공. 낡은 타일 위에 단열재가 한 장씩 붙는다.' },
		{ id: 'act-14', photo: 'a14', kind: '측정', date: '2026-10-23', text: '빈 강의실 한가운데 세운 측정기. 공기 온도와 복사 온도, 기류를 함께 읽는다.' },
		{ id: 'act-15', photo: 'a15', kind: '답사', date: '2026-10-20', text: '타일 외벽의 갈라진 틈에 자를 댔다. 고치기 전에 먼저 기록한다.' },
		{ id: 'act-16', photo: 'a16', kind: '측정', date: '2026-10-16', text: '계단실 창의 크기를 거리계로 쟀다. 새 창은 이 치수에서 시작한다.' },
		{ id: 'act-17', photo: 'a17', kind: '답사', date: '2026-10-13', text: '새 창이 들어오는 날. 낡은 창을 떼어 낸 자리로 삼중 유리가 옮겨진다.' },
		{ id: 'act-18', photo: 'a18', kind: '답사', date: '2026-10-08', text: '고친 건물의 차양을 아래에서 올려다봤다. 여름 볕을 창 밖에서 막는다.' },
		{ id: 'act-19', photo: 'a19', kind: '수업', date: '2026-10-05', text: '벽 단면을 칠판에 크게 그렸다. 열이 어느 겹에서 막히는지 선으로 따라간다.' },
		{ id: 'act-20', photo: 'a20', kind: '답사', date: '2026-09-29', text: '고친 건물의 옆길을 줄지어 걸었다. 새 창과 차양, 지붕 끝의 패널을 차례로 본다.' }
	] satisfies Entry[]
};

/** The parts of the building a field works on; the plan drawing lights them (Plan.svelte). */
export type Part = 'wall' | 'window' | 'roof' | 'plant' | 'all';

export type Field = {
	id: string;
	name: string;
	title: string;
	lit: Part[];
	paras: string[];
	photo?: { id: string; caption: string };
	/** The row of the table that cuts into the article. */
	row: { where: string; tools: string; leaves: string };
};

export const COURSE = {
	title: ['낡은 건물을 고치는 일은', '재는 데서 시작해', '다시 재는 데서 끝납니다'],
	standfirst:
		'그린리모델링은 낡은 건물의 벽과 창, 설비를 고쳐 에너지를 덜 쓰고도 더 쾌적하게 만드는 일입니다. 과정은 그 일이 실제로 흘러가는 순서를 따라갑니다. 먼저 재고, 바깥을 고치고, 속을 고치고, 지붕에서 만들고, 다시 잽니다.',
	leadCaption: '고치는 일은 한쪽부터 차례로 나아간다. 낡은 타일 외벽 옆으로 단열재와 새 창이 올라간다.',
	tableTitle: '다섯 묶음이 다루는 자리',
	tableHead: ['묶음', '건물의 어디', '손에 쥐는 것', '남는 것'],
	fields: [
		{
			id: 'audit',
			name: '진단',
			title: '먼저, 어디서 새는지 찾는다',
			lit: ['all'],
			paras: [
				'고치기 전에 건물을 읽습니다. 열화상 카메라로 외벽과 창 둘레를 찍고, 문틀에 송풍기를 달아 실내의 압력을 낮춘 뒤 바람이 드는 틈을 찾습니다. 에너지를 어디에 얼마나 쓰는지 기록을 모으고, 도면이 남아 있지 않으면 줄자와 거리계로 다시 그립니다.',
				'진단에서 익히는 것은 장비보다 순서입니다. 무엇을 먼저 재야 다음 결정이 쉬워지는지, 잰 값을 어떻게 적어야 고친 뒤에 다시 견줄 수 있는지를 배웁니다.'
			],
			photo: { id: 'c1', caption: '기계실에서 시작하는 진단. 낡은 설비의 상태를 적는다.' },
			row: { where: '건물 전체', tools: '열화상 카메라, 기밀 시험 송풍기, 거리계', leaves: '새는 자리를 표시한 도면' }
		},
		{
			id: 'envelope',
			name: '외피',
			title: '벽을 덧입히고 창을 바꾼다',
			lit: ['wall', 'window'],
			paras: [
				'열이 가장 많이 드나드는 곳은 건물의 껍질입니다. 외벽 바깥에 단열재를 덧붙이면 구조체가 따뜻한 쪽에 놓이고, 슬래브 끝이나 창 둘레처럼 단열이 끊기던 자리, 곧 열교가 함께 덮입니다. 어디에서 단열이 끊기는지를 단면으로 그려 보는 일이 이 묶음의 절반입니다.',
				'창은 유리의 겹과 그 사이의 간봉, 프레임 속의 단열 끊김까지 봅니다. 그리고 틈을 막습니다. 새 창과 벽이 만나는 자리에 기밀 테이프와 막을 붙여 공기가 새지 않게 잇는 일은, 손으로 해 봐야 아는 일입니다.'
			],
			photo: { id: 'c2', caption: '새 창틀과 벽이 만나는 자리를 기밀 테이프로 잇는다.' },
			row: { where: '외벽과 창, 지붕', tools: '단열재, 창호 단면, 기밀 테이프', leaves: '벽 단면과 창 둘레의 상세' }
		},
		{
			id: 'services',
			name: '설비',
			title: '바깥 공기를 들이되 열은 붙잡는다',
			lit: ['plant'],
			paras: [
				'틈을 막은 건물은 숨 쉴 길을 따로 내야 합니다. 열회수 환기장치는 나가는 공기의 열을 들어오는 공기에 넘겨주어, 창을 열지 않고도 실내 공기를 바꿉니다. 덕트가 천장 속 어디를 지나고 어디서 꺾이는지를 도면과 현장에서 함께 따라갑니다.',
				'냉난방은 히트펌프로 옮겨 갑니다. 껍질을 고쳐 필요한 열이 줄어든 만큼 설비도 작아질 수 있다는 것, 그래서 설비는 외피 다음에 정한다는 것을 계산으로 확인합니다.'
			],
			row: { where: '천장 속과 기계실, 실외기', tools: '열회수 환기장치, 히트펌프', leaves: '덕트와 배관이 지나는 길' }
		},
		{
			id: 'renewables',
			name: '재생에너지',
			title: '지붕에서 쓸 만큼을 만든다',
			lit: ['roof'],
			paras: [
				'줄일 만큼 줄인 다음에 만듭니다. 옥상에 태양광 패널을 올릴 자리를 재고, 물탱크와 옥탑이 드리우는 그늘을 피해 줄을 세웁니다. 패널의 기울기와 간격, 한 해 동안 볕이 드는 양에서 만들 수 있는 전기를 어림합니다.',
				'만든 전기가 건물이 쓰는 때와 얼마나 겹치는지도 함께 봅니다. 히트펌프가 도는 시간과 볕이 드는 시간을 나란히 놓으면, 고친 건물의 하루가 보입니다.'
			],
			photo: { id: 'c3', caption: '옥상의 패널에서 전압을 읽는다.' },
			row: { where: '옥상', tools: '태양광 패널, 일사 자료', leaves: '올릴 자리와 만들 양의 계산' }
		},
		{
			id: 'verify',
			name: '검증',
			title: '고친 뒤에 다시 잰다',
			lit: ['wall', 'window', 'roof', 'plant'],
			paras: [
				'고치기 전에 시뮬레이션으로 내다본 값은 고친 뒤의 실측과 만나야 합니다. 같은 자리에서 같은 방법으로 다시 재고, 예측과 어긋난 곳이 있으면 까닭을 찾습니다. 진단에서 적어 둔 기록이 여기서 쓰입니다.',
				'에너지만 보지 않습니다. 실내의 공기 온도와 복사 온도, 습도와 기류를 함께 재어 그 방에 있는 사람이 실제로 더 쾌적해졌는지를 확인합니다. 고치는 일의 끝은 숫자가 아니라 그 방입니다.'
			],
			row: { where: '고친 뒤의 실내', tools: '온습도와 기류 측정기, 시뮬레이션', leaves: '고치기 전과 후를 나란히 놓은 기록' }
		}
	] satisfies Field[]
};

export type Status = 'open' | 'soon' | 'closed' | 'info';
export const STATUS: { [K in Status]: string } = { open: '접수 중', soon: '예정', closed: '마감', info: '안내' };

export type Notice = { id: string; status: Status; kind: string; title: string; date: string; body: string };

export const NOTICES = {
	title: '지원과 일정은 공지에 먼저 올립니다',
	body: '과정 지원, 설명회, 답사 신청처럼 날짜가 있는 안내는 모두 이 목록에 모읍니다.',
	list: [
		{
			id: 'apply',
			status: 'open',
			kind: '지원',
			title: '봄 학기 과정 지원 안내',
			date: '2026-12-07',
			body: '지원 방법과 제출할 서류는 이 공지의 붙임 문서에 있습니다. 지원하기 전에 과정 소개를 먼저 읽어 주세요.'
		},
		{
			id: 'notice-2',
			status: 'open',
			kind: '행사',
			title: '과정 설명회 안내',
			date: '2026-12-02',
			body: '과정의 흐름과 수업 방식을 소개하고 질문을 받는 자리입니다. 참석 방법은 붙임 문서를 확인해 주세요.'
		},
		{
			id: 'notice-3',
			status: 'soon',
			kind: '답사',
			title: '겨울 현장 답사 참가 신청',
			date: '2026-11-25',
			body: '신청이 열리면 이 공지에 방법을 올립니다. 답사에는 안전모와 편한 신발이 필요합니다.'
		},
		{
			id: 'notice-4',
			status: 'closed',
			kind: '서류',
			title: '서류 제출 안내',
			date: '2026-11-11',
			body: '제출이 끝났습니다. 낸 서류에 고칠 곳이 있으면 사업단으로 알려 주세요.'
		},
		{
			id: 'notice-5',
			status: 'info',
			kind: '안전',
			title: '현장 답사 안전 수칙 안내',
			date: '2026-10-14',
			body: '옥상과 기계실, 공사 현장에 들어갈 때 지킬 것을 모았습니다. 답사 전에 한 번 읽어 주세요.'
		}
	] satisfies Notice[]
};

export const CLOSING = {
	title: ['다음 조각은', '당신의 현장입니다'],
	body: '지원 방법과 일정은 공지에 올립니다. 궁금한 점은 전남대학교 건축학부 그린리모델링 인재양성 사업단으로 문의해 주세요.',
	actions: [
		{ label: '지원 안내 보기', href: '#apply' },
		{ label: '과정 소개 읽기', href: '#course' }
	]
} as const;

const two = (n: number) => String(n).padStart(2, '0');
/** '2026-11-27' as the page writes a date: 2026. 11. 27. */
export const day = (iso: string) => {
	const [y, m, d] = iso.split('-').map(Number);
	return `${y}. ${two(m)}. ${two(d)}.`;
};
