// What the pages under the four parts of the menu say, those this study adds to E1's or says anew.
// The programme is told by its frame only: the two majors, the stages they go through, the three kinds
// of work outside the classes, how students are chosen and how the grants follow the stages. No amount,
// credit count, course name, head count, person or partner is named; those places are laid out to stand
// without them. The school's address, telephone and homepage are its public ones.
import type { Lines } from './walk/copy.js';

const same = (...l: string[]): Lines => ({ d: l, p: l });

// ── 소개 ───────────────────────────────────────────────────────────────────────────────────────

export const INTRO = {
	title: same('사업단 소개'),
	lead: '전남대학교 건축학부의 그린리모델링 인재양성 사업단입니다. 오래된 건물을 저탄소 · 고효율의 건물로 다시 쓰는 일을 함께 배웁니다.',
	aimHead: '사업단이 기르는 사람',
	does: [
		{ head: '한 건물을 함께 읽는다', line: '공간과 외피, 설비를 따로 보지 않고 한 건물 안에서 함께 봅니다.' },
		{ head: '현장에서 배운다', line: '실제 건물을 재고, 고치는 현장을 찾아가 손으로 확인합니다.' },
		{ head: '고친 만큼 확인한다', line: '고친 안이 에너지와 탄소를 얼마나 줄이는지 따져 봅니다.' }
	],
	majorsHead: '두 전공이 함께',
	majorsLead: '한 학부 안의 두 전공이라, 서로의 과목을 듣고 한 프로젝트를 함께 합니다.',
	majors: [
		{ name: '건축공학전공', side: '기술', line: '건물의 성능을 진단하고, 에너지를 시뮬레이션하고, 제로에너지 설비를 설계합니다.' },
		{ name: '건축 · 도시설계전공', side: '공간', line: '도시의 맥락을 읽고, 공간을 재생하고, 친환경 설계로 다시 그립니다.' }
	],
	teamsHead: '운영 체계',
	teamsLead: '네 팀이 사업단을 꾸립니다. 팀마다 두 전공의 교수진이 함께 맡습니다.',
	teams: [
		{ name: '교육과정지원팀', line: '교과와 비교과를 운영하고 이수를 관리합니다.' },
		{ name: '산학협력팀', line: '인턴십을 잇고 지역 기관과의 협약을 맡습니다.' },
		{ name: '학생지원팀', line: '장학생을 뽑고 돌보며, 진로를 함께 그립니다.' },
		{ name: '성과관리팀', line: '사업의 살림과 성과를 살핍니다.' }
	]
};

export const PARTNERS = {
	title: same('함께하는 기관'),
	lead: '교실 밖의 배움은 지역의 기관과 함께 만듭니다. 그린리모델링 사업을 돕는 공공기관과 지역의 기후 · 에너지 기관, 설계사무소와 건설사가 함께합니다.',
	kindsHead: '함께하는 곳',
	kinds: [
		{ name: '그린리모델링 지원 기관', line: '공공건축물의 그린리모델링 사업을 지원하는 기관' },
		{ name: '지역 기후 · 에너지 기관', line: '지역의 탄소중립과 에너지 전환을 맡는 기관' },
		{ name: '설계사무소', line: '건물을 진단하고 고치는 안을 그리는 지역의 사무소' },
		{ name: '건설사', line: '고치는 안을 현장에서 짓는 지역의 회사' }
	],
	waysHead: '함께하는 방식',
	ways: [
		{ name: '현장 견학', line: '학기 중에 그린리모델링 사업 현장을 찾아갑니다.' },
		{ name: '인턴십', line: '방학 동안 지역의 기관과 회사에서 일해 봅니다.' },
		{ name: '종합설계 공동 지도', line: '현장의 실무자가 멘토로 종합설계 수업에 함께합니다.' },
		{ name: '지역 협력 프로젝트', line: '실제 사업 대상지를 두고 함께 문제를 풉니다.' }
	]
};

export const LOCATION = {
	title: same('찾아오는 길'),
	lead: '사업단은 전남대학교 광주캠퍼스의 건축학부에 있습니다.',
	place: ['전남대학교', '건축학부'],
	address: ['광주광역시 북구', '용봉로 77'],
	phone: { label: '학부 사무실', number: '062-530-1630', tel: '0625301630' },
	home: { label: '건축학부 홈페이지', href: 'https://archi.jnu.ac.kr/archi/index.do' },
	map: { label: '지도에서 보기', href: 'https://map.kakao.com/link/search/전남대학교 광주캠퍼스' },
	visit: '찾아오기 전에 학부 사무실에 연락해 그린리모델링 사업단 담당자를 찾아 주세요.'
};

// ── 교육과정 ───────────────────────────────────────────────────────────────────────────────────

export type Stage = { name: string; also?: string; line: string };

/** The stages, in order. The middle one has a part each major takes and a core both take. */
export const STAGES: Stage[] = [
	{ name: '기초', line: '건물과 도시를 읽는 바탕을 닦습니다.' },
	{ name: '심화', also: '일반 · 코어', line: '전공의 깊이를 더하고, 두 전공이 함께 듣는 코어를 이수합니다.' },
	{ name: '종합설계', also: '캡스톤', line: '한 대상지를 두고 두 전공이 함께 개선안을 그립니다.' }
];

export const SYSTEM = {
	title: same('이수 체계'),
	lead: '두 전공이 기초에서 시작해 심화를 거쳐, 한 대상지를 두고 함께 하는 종합설계로 모입니다.',
	pathHead: '두 전공의 길',
	tracks: [
		{
			name: '건축공학전공',
			side: '기술',
			cells: ['건물의 환경과 재료, 짓는 법과 설비', '성능 진단과 에너지 시뮬레이션, 제로에너지 설비']
		},
		{
			name: '건축 · 도시설계전공',
			side: '공간',
			cells: ['건축 계획과 도시, 법규와 구조', '친환경 설계와 공간 재생, 도시 설계']
		}
	],
	core: '두 전공이 함께 듣는 코어',
	capstone: '실제 사업 대상지를 두고, 현장의 실무자와 함께 개선안을 그립니다.',
	alongHead: '이수하는 동안 함께',
	along: [
		{ name: '비교과 프로그램', line: '특강과 답사, 인턴십, 학회 발표가 세 갈래로 이어집니다.', path: 'curriculum/programs/' },
		{ name: '단계마다 장학', line: '이수한 학점이 단계에 이를 때마다 장학을 받습니다.', path: 'apply/scholarship/' }
	]
};

export const COURSES = {
	title: same('교과목'),
	lead: '두 전공의 교과 가운데 그린리모델링과 닿는 과목을 단계마다 모았습니다.',
	tableHead: '단계마다 듣는 과목',
	rows: [
		{
			stage: '기초',
			eng: '건물이 열과 공기, 빛을 다루는 원리와 짓는 법',
			des: '건축과 도시를 계획하는 법과 그 규칙'
		},
		{
			stage: '심화 일반',
			eng: '건물의 정보를 모델로 다루고 공학으로 설계하는 법',
			des: '친환경 건축과 설비, 설계 스튜디오와 도시 설계'
		},
		{
			stage: '심화 코어',
			eng: '실내 환경을 조절하는 시스템과 건물 에너지의 계산',
			des: '실내 환경을 조절하는 시스템과 통합 계획'
		},
		{
			stage: '종합설계',
			eng: '한 대상지의 성능 진단과 개선안',
			des: '한 대상지의 공간을 다시 짜는 통합 계획'
		}
	],
	termHead: '이번 학기에 여는 과목',
	termLine: '학기마다 여는 과목과 시간표는 공지의 학사 분류로 알립니다.',
	termLink: { label: '학사 공지 보기', path: 'news/notices/?kind=학사' },
	countHead: '장학 학점으로 인정되는 과목',
	countLine: '위 과목을 정해진 성적 이상으로 이수하면, 그 학점이 장학 단계의 학점으로 쌓입니다.',
	countLink: { label: '장학 제도 보기', path: 'apply/scholarship/' }
};

export const PROGRAMS = {
	title: same('비교과 프로그램'),
	lead: '교과 밖의 배움을 세 갈래로 엽니다. 이수하는 동안 갈래마다 고루 참여합니다.',
	kinds: [
		{
			name: '이론 · 탐색',
			line: '현장의 사람에게서 듣고, 함께 읽고 토론합니다.',
			items: ['특강과 멘토링', '세미나와 워크숍', '스터디 모임', '외부 교육']
		},
		{
			name: '경험 · 실습',
			line: '건물과 현장에서 직접 재고, 일해 봅니다.',
			items: ['현장 답사와 견학', '현장 실습', '인턴십', '산학 · 지역 협력 프로젝트']
		},
		{
			name: '성과 창출',
			line: '배운 것을 밖에 내놓고 평가받습니다.',
			items: ['공모전과 대회', '학회 발표', '논문 게재', '수상']
		}
	],
	logHead: '참여한 활동',
	logLine: '참여한 활동은 과정생 포털에 쌓이고, 장학 단계의 비교과 기준을 채웁니다.',
	feedLink: { label: '활동 사진 보기', path: 'activity/' },
	noticeLink: { label: '행사 공지 보기', path: 'news/notices/?kind=행사' }
};

// ── 모집 ───────────────────────────────────────────────────────────────────────────────────────

export const RECRUIT = {
	title: same('모집 안내'),
	lead: '과정생은 회차마다 모집 공지로 뽑습니다. 지원 자격과 일정, 제출 서류는 그 회차의 모집 요강에 실립니다.',
	whoHead: '지원 자격',
	who: '건축학부의 두 전공, 건축공학전공과 건축 · 도시설계전공의 재학생이 지원할 수 있습니다.',
	whoMore: '학년과 이수 학점, 평점 기준은 회차마다 모집 요강에 적습니다.',
	stepsHead: '선발 절차',
	steps: [
		{ name: '모집 공지와 설명회', line: '학부 홈페이지와 이곳 공지에 요강을 올리고, 설명회를 엽니다.' },
		{ name: '서류', line: '학업계획서와 지원동기서로 그린리모델링에 대한 이해와 학업 역량을 봅니다.' },
		{ name: '면접', line: '진로 계획과 참여 의지, 두 전공을 잇는 역량을 발표로 듣습니다.' },
		{ name: '최종 선발', line: '서류와 면접을 함께 보고 뽑습니다. 결과는 지원할 때 남긴 연락처로 알립니다.' }
	],
	noticesHead: '모집 공지'
};

export const SCHOLARSHIP = {
	title: same('장학 제도'),
	lead: '장학은 한꺼번에 나누지 않고, 이수한 만큼 단계마다 받습니다. 교과 밖에서 거둔 성과에는 장려금이 따로 있습니다.',
	stepsHead: '이수 단계마다',
	steps: [
		{ name: '1단계', at: '기초', line: '그린리모델링 관련 교과를 정해진 학점만큼 이수하면 받습니다.' },
		{ name: '2단계', at: '심화', line: '심화 교과까지 학점이 쌓이면 받습니다.' },
		{ name: '3단계', at: '마무리', line: '심화 코어를 포함해 이수하고, 비교과 기준을 채우면 받습니다.' }
	],
	rulesHead: '인정과 심사',
	rules: [
		'관련 교과를 정해진 성적 이상으로 이수한 학점만 단계의 학점으로 셉니다.',
		'단계는 학기 말마다 장학생 관리위원회가 이수 증빙을 보고 정합니다.',
		'단계마다의 금액과 학점 기준은 회차의 모집 요강에 실립니다.'
	],
	bonusHead: '성과 장려금',
	bonusLine: '비교과에서 거둔 대외 성과에는 단계 장학과 별도로 장려금을 줍니다. 성과의 종류와 수준에 따라 정합니다.',
	bonus: ['공모전과 대회', '학회 발표', '논문 게재', '수상']
};
