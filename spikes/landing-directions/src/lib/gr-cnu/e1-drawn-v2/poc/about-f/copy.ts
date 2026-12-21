// The words this version of 사업단 소개 adds to the page's own (../../about/facts.ts): the names of its
// chapters, the words under its pictures, the labels of its charts. No names or figures stand here: every
// name, number and title on the page is read from the plan's file (PRIVATE).
import type { Member } from '../../about/facts.js';

/** The page's chapters, in the order the film runs, as the bar at the foot of the screen names them. */
export const CHAPTERS = [
	{ id: 'f-vision', label: '비전' },
	{ id: 'f-why', label: '생긴 까닭' },
	{ id: 'f-person', label: '인재상' },
	{ id: 'f-ways', label: '지향하는 교육' },
	{ id: 'f-faculty', label: '교수진' },
	{ id: 'f-record', label: '쌓아 온 일' },
	{ id: 'f-place', label: '배우는 곳' }
] as const;
export type ChapterId = (typeof CHAPTERS)[number]['id'];

/** What each moving picture shows, for those who cannot see it. */
export const ALT = {
	street: '해 질 녘 길 건너에서 바라본 오래된 동네 공공건물. 몇몇 창에 불이 켜져 있다.',
	thermal: '같은 외벽을 열화상으로 본 모습. 창틀과 층마다의 슬래브 끝에서 열이 새어 나간다.',
	hands: '작업 장갑을 낀 두 손이 낡은 외벽에 단열재 판을 붙인다. 곁에는 새 창호가 끼워져 있다.',
	studio: '밤의 설계실 책상. 스탠드 불빛 아래 트레이싱지 위의 단면 스케치와 흰 모형이 놓여 있다.',
	laser: '모형제작실의 레이저 커터가 얇은 나무판에서 창틀 부재를 잘라 낸다.'
};

/** The chart of old buildings: the line that halves it. */
export const HALF = '절반';
export const SOURCE = '출처';

/** The lists under each of the three ways it teaches, named. */
export const WAY_LIST = {
	education: '두 전공에 여는 융합 교과',
	industry: '함께하는 기관',
	global: '세미나에 초청하는 해외 대학'
};

/** The faculty index: the row that narrows it, and the words of an opened name. */
export const FACULTY = {
	all: '전체',
	fields: '연구분야',
	teaches: 'GR 담당 교과',
	filter: '교수진 거르기'
};

/**
 * The strands of a building the faculty covers, as the page's lead names them, and the words of a
 * research field that put a member under each. A member may stand under more than one.
 */
export const STRANDS: { key: string; words: string[] }[] = [
	{ key: '구조와 재료', words: ['구조', '내진', '건축진동', '건축제어', '콘크리트', '재료', '섬유'] },
	{ key: '시공', words: ['시공', '건설'] },
	{ key: '환경과 설비', words: ['설비', '음향', '소음', '열환경', '미기후'] },
	{ key: '에너지', words: ['에너지', '친환경', '지속가능'] },
	{ key: '건축 계획과 설계', words: ['건축설계', '건축계획', '건축이론', '노인시설'] },
	{ key: '도시와 역사', words: ['도시', '역사', '문화유산'] }
];
export const strandsOf = (m: Member) =>
	STRANDS.filter((s) => m.fields.some((f) => s.words.some((w) => f.includes(w)))).map((s) => s.key);

/** The ribbon of what has been built up: the names of its lanes. */
export const RIBBON = {
	research: '연구과제',
	events: '세미나 · 특강 · 수상',
	award: '수상',
	transfers: '기술이전',
	patent: '특허',
	more: '자문',
	label: '연대'
};

/** The bar of chapters, named for those who hear the page. */
export const CHAPTER_NAV = '사업단 소개 차례';

/** Word pairs held on one line, so a line never parts them. */
const PAIRS = ['전문 인력', '산업체 전문가', '해외 대학', '최종 발표', '국제 학술대회', '탄소중립 건축', '에너지 효율', '공간의 재생', '같은 건물', '공간 설계', '문제 해결'];
const PAIRED = new RegExp(PAIRS.join('|'), 'g');

/**
 * A line set for reading: two single words joined by a middle dot held as one (건축 · 도시설계), any other
 * dot kept with the word before it so no line starts with it, a figure kept with the word after it, and
 * the pairs above held together.
 */
const NB = '\u00a0';
export const bind = (text: string) =>
	text
		.replace(/(^|\s)([^\s·]+) · ([^\s·]+)(?=\s|$|[,.])/g, `$1$2${NB}·${NB}$3`)
		.replaceAll(' · ', `${NB}· `)
		.replace(/(\d) (?=\S)/g, `$1${NB}`)
		.replace(PAIRED, (m) => m.replace(' ', NB));

/** The rooms and tools, as the last scene lays them out and the credits list them. */
export const PLACE = {
	area: '연면적',
	studio: '설계실',
	seats: '개인 책상',
	open: '개방',
	tools: '정밀 가공 장비',
	software: '소프트웨어',
	rooms: '강의 · 발표 공간',
	shop: '제작과 실험',
	library: '자료'
};
