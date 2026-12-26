// What the page says: the two majors, their two rounds of courses, the core and the capstone, told by the building; then what
// it takes to complete the programme, and in which order. How many credits, and the names of the courses, are the plan's
// (../programme.ts). A line of short words is written as the phrases it may be broken between (../Phrases.svelte).
import { PLAN } from '../programme.js';

export const OPEN = {
	title: { d: ['이수 체계'], p: ['이수 체계'] },
	lead: PLAN
		? [`교과 ${PLAN.credits.all}학점과`, `비교과 ${PLAN.points.all}점을 채우면`, '수료합니다.']
		: ['두 전공이 저마다', '기초와 심화를 차례로 듣고,', '한 건물을 함께 다룹니다.'],
	jump: '수료 요건 보기',
	alt: '길 건너에서 본 오래된 2층 어린이집. 물때가 낀 벽에 좁은 창이 나 있고, 실외기와 배관이 달려 있다. 창살 담장 안 마당에 미끄럼틀과 단풍나무가, 건물 오른쪽에 녹슨 철 계단이 있다.'
};

export type Track = {
	id: 'tech' | 'site';
	name: string[];
	base: string[];
	deep: string[];
	/** its sheet, for one who does not see it */
	alt: string;
};
export const TRACKS: [Track, Track] = [
	{
		id: 'tech',
		name: ['건축공학전공'],
		base: ['건물의 환경과 재료,', '공법과 설비'],
		deep: ['성능 진단과', '에너지 시뮬레이션,', '제로에너지 설비'],
		alt: '오래된 어린이집 위의 트레이싱지. 낡은 창과 배관, 실외기와 물탱크를 없애고, 바닥까지 내려오는 새 창과 블라인드, 환기구와 지붕의 태양광 패널을 새로 다는 모습을 그렸다.'
	},
	{
		id: 'site',
		name: ['건축·도시설계전공'],
		base: ['건축 계획과 도시,', '법규와 구조'],
		deep: ['친환경 설계와', '공간 재생,', '도시 설계'],
		alt: '같은 어린이집 위의 다른 트레이싱지. 창살 담장과 계단, 미끄럼틀을 없애고, 툇마루와 발코니, 새 계단과 경사로, 놀이집과 뜰을 새로 만드는 모습을 그렸다.'
	}
];
export const ROUNDS = PLAN ? [`기초 ${PLAN.credits.base}학점`, `심화 ${PLAN.credits.deep}학점`] : ['기초', '심화'];

export const CORE = {
	name: ['코어'],
	line: PLAN
		? [`심화 가운데 ${PLAN.credits.core}학점 이상은`, '코어 과목입니다.', `${PLAN.shared}는`, '두 전공이 함께 듣습니다.']
		: ['심화의 핵심인 코어에는', '두 전공이 함께 듣는', '과목이 있습니다.']
};
export const LAST = {
	name: ['캡스톤디자인'],
	line: ['두 전공이 한 팀을 이루어', '실제 대상지의 건물을 진단하고,', '산업체의 실무자와 함께', '개선안을 만듭니다.'],
	next: { label: '교과목 보기', path: 'curriculum/courses/' }
};

/** What it takes to complete the programme, on the street after the work (./Along.svelte). */
type Need = { name: string; line: string[][]; link: { label: string; path: string } };
const COURSES = { label: '교과목 보기', path: 'curriculum/courses/' };
const PROGRAMS = { label: '비교과 프로그램 보기', path: 'curriculum/programs/' };
export const NEED: { id: string; title: string[]; items: Need[] } = {
	/** the first view's link leads here */
	id: 'curriculum-need',
	title: ['수료에', '필요한 것'],
	items: PLAN
		? [
				{
					name: `교과 ${PLAN.credits.all}학점`,
					line: [
						[`기초 ${PLAN.credits.base}학점과`, `심화 ${PLAN.credits.deep}학점 이상을 듣습니다.`],
						['심화 가운데', `${PLAN.credits.core}학점 이상은`, '코어 과목으로 채웁니다.']
					],
					link: COURSES
				},
				{
					name: `비교과 ${PLAN.points.all}점`,
					line: [['이론·탐색, 경험·실습,', '성과 창출의', '세 갈래에서 각각', `${PLAN.points.kind}점 이상을 얻습니다.`]],
					link: PROGRAMS
				}
			]
		: [
				{ name: '교과', line: [['기초와 심화 과목을 듣고,', '심화의 핵심인', '코어 과목을 채웁니다.']], link: COURSES },
				{ name: '비교과', line: [['이론·탐색, 경험·실습,', '성과 창출의', '세 갈래에 고루 참여합니다.']], link: PROGRAMS }
			]
};

const MAJORS = { eng: '건축공학전공', des: '건축·도시설계전공' };
const COUNT = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열'];
const MORE = ['일반 대신', '코어를 더 들어도 됩니다.'];
/** Why it is as many of each for one who had some before (./Credits.svelte). */
const WHY = {
	/** `back`: the credits that count; `left`: how many courses there still are */
	base: (back: number, left: number) => (!left ? ['새로 들을 기초 과목이', '남지 않습니다.'] : back ? ['기초는', `${PLAN?.credits.back}학점까지`, '인정됩니다.'] : []),
	more: MORE,
	/** `had`: how many of the core one had; `left`: the names of those one has not */
	deep: (had: number, left: string[]) => {
		if (!left.length) return ['새로 들을 코어 과목이', '남지 않습니다.'];
		if (!had) return MORE;
		if (left.length === 1) return ['전공에 남은 코어는', `${left[0]} 하나입니다.`, '나머지는 일반이나', '다른 전공의 코어로', '채웁니다.'];
		return [`코어를 ${COUNT[had]} 과목 들은 만큼`, '일반을 더 듣습니다.', ...MORE];
	}
};

/** The map of the courses, and what is asked and said on it (./Take.svelte, ./Had.svelte, ./Credits.svelte, ./CourseMap.svelte). */
export const MAP = {
	name: '학기별 이수 과목',
	majors: MAJORS,
	/** the same two, to choose from */
	of: (['eng', 'des'] as const).map((value) => ({ value, name: MAJORS[value] })),
	kinds: { base: '기초', general: '심화 일반', core: '심화 코어' },
	/** a term past the last year of a major */
	after: '이듬해',
	year: (y: number) => `${y}학년 과목`,
	/** the blank for the term, and the courses had before it */
	when: '몇 학년 몇 학기',
	before: ['그 전까지 들은 과목을', '모두 눌러 주세요.', '남은 과목으로', '이수 계획을 다시 짭니다.'],
	all: PLAN ? [`모두 ${PLAN.credits.all}학점을`, '이수하면', '교과를 마칩니다.'] : [],
	none: ['들은 과목이 없다면'],
	yes: (terms: number, courses: number) => [`${COUNT[terms]} 학기 동안`, `${COUNT[courses]} 과목을 듣고`, '교과를 마칩니다.'],
	once: `시작한 뒤 ${PLAN?.credits.deep}학점`,
	why: WHY,
	start: ['시작할 학기를 고르면', '앞으로 들을 과목만', '보여 드립니다.'],
	/** `short`: one's own major does not do for all of it; `picked`: one put a course of the other major there */
	example: (major: keyof typeof MAJORS, whose: 'own' | 'short' | 'picked') => [
		...{
			own: [`${MAJORS[major]} 과목으로`, '짠 예입니다.'],
			short: [`${MAJORS[major]} 과목으로 짜고,`, '모자란 만큼만', '다른 전공의 과목으로', '채운 예입니다.'],
			picked: [`${MAJORS[major]} 과목에`, '다른 전공의 과목을', '더한 예입니다.']
		}[whose],
		'과목을 누르면',
		'다른 과목으로 바꿀 수 있습니다.'
	],
	change: '다른 과목으로 바꾸기',
	again: '처음으로 되돌리기',
	late: PLAN ? [`졸업까지 ${PLAN.who.left}가 남아 있어야`, '지원할 수 있습니다.'] : [],
	no: {
		base: ['기초 과목을 이미', '모두 들었다면', '지원할 수 없습니다.'],
		core: ['심화 코어 과목을 이미', '모두 들었다면', '지원할 수 없습니다.'],
		both: ['기초와 심화 코어 과목을 이미', '모두 들었다면', '지원할 수 없습니다.'],
		none: ['이 학기에 시작하면', '남은 과목으로 학점을', '다 채우지 못합니다.', '사업단에 이메일로', '문의해 주세요.']
	}
};

/** How the terms go, one after another (./Way.svelte). */
export const FLOW = {
	title: '학기별 이수 흐름',
	lead: PLAN
		? [`보통 ${PLAN.length.usual},`, `길게는 ${PLAN.length.most}에 걸쳐`, '이수합니다.']
		: ['여러 학기에 걸쳐', '차례로 이수합니다.'],
	of: [
		{ when: '첫 학기', name: '진입기', line: [['기초 과목을 듣고,', '지도교수와 1:1로 만나', '진로를 상담합니다.'], ['특강과 현장 견학에', '참여합니다.']] },
		{ when: '둘째 학기', name: '도약기', line: [['에너지 시뮬레이션과', '친환경 설계 같은', '심화 과목을 듣습니다.'], ['지역의 노후 건물을 대상으로', '프로젝트를 합니다.']] },
		{ when: '셋째 학기', name: '심화기', line: [['두 전공 학생이 한 팀으로', '캡스톤디자인을 합니다.'], ['원하면 인턴십으로', '현장을 경험하고,', '학회와 공모전에도', '나갑니다.']] }
	]
};

/** What else to read on about. */
export const NOTES = [
	{
		title: '미리 들은 과목',
		line: PLAN
			? [
					['기초 과목은', `${PLAN.credits.back}학점까지 인정되어,`, `${PLAN.credits.anew}학점만`, '새로 들으면 됩니다.'],
					['심화 과목은', '인정되지 않습니다.', '코어를 미리 들었다면', '그만큼 일반을 더 들어', `${PLAN.credits.deep}학점 이상을`, '채웁니다.', '일반 대신', '코어를 더 들어도 됩니다.']
				]
			: [
					['기초 과목은', '일부가 인정됩니다.'],
					['심화 과목은', '인정되지 않습니다.', '코어를 미리 들었다면', '그만큼 일반을', '더 듣습니다.']
				],
		link: { label: '지원 자격 보기', path: 'apply/' }
	},
	{
		title: '다른 전공의 과목',
		line: PLAN
			? [['심화 과목은', '다른 전공 과목도', '들을 수 있습니다.'], ['일반은 일반 학점으로,', '코어는 코어 학점으로', '인정됩니다.']]
			: ['심화 과목은', '다른 전공 과목도', '들을 수 있습니다.'],
		link: { label: '교과목 보기', path: 'curriculum/courses/' }
	},
	{
		title: '단계별 장학금',
		line: ['이수 단계를', '채울 때마다', '장학금을 받습니다.'],
		link: { label: '장학 제도 보기', path: 'apply/scholarship/' }
	}
];

/** What is on the stage, for one who does not see it. */
export const ALT = {
	sheet: '건물 위에 트레이싱지 한 장을 덮고, 없앨 창과 배관, 담장과 계단을 연필로 그렸다.',
	base: '같은 건물이 나란히 둘로 서 있고, 각각 트레이싱지가 덮여 있다. 한 장에는 창과 배관, 실외기와 물탱크를, 다른 한 장에는 담장과 계단, 미끄럼틀과 이웃한 집들을 연필로 그렸다.',
	deep: '두 장에 고칠 것이 더 그려졌다. 한 장에는 바닥까지 내려오는 새 창과 블라인드, 환기구, 지붕의 태양광 패널이, 다른 한 장에는 툇마루와 발코니, 새 계단과 경사로, 놀이집과 뜰이 있다.',
	one: '두 장이 하나로 포개졌다. 창과 설비, 툇마루와 뜰이 한 건물의 그림이 되었다.',
	done: '종이를 걷자 그린 대로 고친 어린이집이 서 있다. 바닥까지 내려오는 새 창마다 블라인드가 달리고 그 앞에 나무 툇마루와 발코니가, 지붕에 태양광 패널이, 마당에 놀이집과 경사로가 있다.'
};
