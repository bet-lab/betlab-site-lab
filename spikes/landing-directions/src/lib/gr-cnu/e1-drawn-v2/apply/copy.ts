// What the page says of the choosing, and what its pictures show, for one who does not see them. Who may apply, and how many
// the next calls take, are the plan's (../programme.ts); where this checkout does not have it, they are left to the call. The
// days of a call are in the call itself. A line of short words is written as the phrases it may be broken between
// (../Phrases.svelte).
import { TABLE } from '../courses/copy.js';
import { PLAN, type Major, type Programme } from '../programme.js';

export const OPEN = {
	title: { d: ['모집 안내'], p: ['모집 안내'] },
	/** two sentences, each on a line of its own */
	lead: [['이 자리에', '함께 설 사람을 찾습니다.'], ['과정생은 회차마다', '모집 공지로 뽑습니다.']]
};

/** The stage: the free place with someone drawn in it, and everybody there. */
export const ALT = {
	drawn: '오래된 아파트 앞마당에 네 사람이 뒷모습으로 서서 건물을 올려다본다. 가운데 빈자리에, 배낭을 메고 도면 통을 든 한 사람이 연필로 그려진다.',
	there: '오래된 5층 아파트 앞마당에 다섯 사람이 나란히 서서 건물을 올려다본다. 연필로 그렸던 사람이 가운데 서 있다.'
};

export const WHO = {
	name: '지원 자격',
	who: PLAN
		? ['건축공학전공과', '건축 · 도시설계전공의', `${PLAN.who.year} 이상 재학생이`, '지원할 수 있습니다.']
		: ['건축학부의 두 전공,', '건축공학전공과', '건축 · 도시설계전공의 재학생이', '지원할 수 있습니다.'],
	/** a sentence to a line */
	more: PLAN
		? [
				[`지금까지 ${PLAN.who.credits}학점 이상을 이수하고,`, `평균 평점이 ${PLAN.who.gpa} 이상(${PLAN.who.of} 만점)이어야 합니다.`],
				['과정을 모두 마칠 학기가', '남아 있어야 합니다.', '심화 코어 과목을 모두 들었다면', '지원할 수 없습니다.']
			]
		: [['과정을 모두 마칠 학기가', '남아 있어야 합니다.'], ['학년과 이수 학점, 평점 기준은', '회차마다 모집 요강에 적습니다.']]
};

export const STEPS = {
	name: '선발 절차',
	of: [
		{
			name: '모집 공지와 설명회',
			line: ['학부 홈페이지와', '이곳 공지에 요강을 올리고,', '설명회를 엽니다.'],
			alt: '네 사람 사이의 빈자리에 사람이 설 자리와 키만 옅은 연필로 표시되어 있다.'
		},
		{
			name: '서류',
			line: ['학업계획서와 지원동기서로', '그린리모델링에 대한 이해와', '학업 역량을 봅니다.'],
			alt: '표시 위에 한 사람의 윤곽이 연필로 그어져 있다.'
		},
		{
			name: '면접',
			line: ['그린리모델링 분야의', '진로 계획과 참여 의지,', '융합 역량을 묻고,', '비전 발표를 듣습니다.'],
			alt: '윤곽 안에 옷의 솔기와 주름, 머리카락과 그늘까지 그려져 있다.'
		},
		{
			name: '최종 선발',
			line: ['서류와 면접의 결과를', '함께 보고 뽑습니다.', '뽑힌 학생마다', '지도교수를 정합니다.'],
			alt: '그 자리에 실제로 한 사람이 서서, 옆 사람들과 함께 건물을 올려다본다.'
		}
	]
};

export const CALLS = {
	name: '모집 공지',
	/** what is still to come, a sentence each */
	next: PLAN ? [PLAN.calls.next, PLAN.calls.end] : [],
	all: '모집 공지 전체 보기',
	faq: '자주 묻는 질문'
};

/** For one who wants to know whether they may apply: what is asked, and what the answers come to. The rules are the plan's, so
 * without it nothing is asked. */
type Ask = { id: 'year' | 'credits' | 'gpa' | 'left'; name: string; of: string[]; ok: (at: number) => boolean; no: string[]; ever?: boolean };
const YEARS = ['1학년', '2학년', '3학년', '4학년'];
const check = (p: Programme) => ({
	name: '지원 자격 확인',
	lead: ['건축학부 재학생이면', '아래에서', '지원할 수 있는지', '알아볼 수 있습니다.'],
	major: { name: '전공', of: TABLE.majors },
	asks: [
		{ id: 'year', name: '학년', of: YEARS, ok: (at) => at >= YEARS.indexOf(p.who.year), no: [`${p.who.year}부터`, '지원할 수 있습니다.'] },
		{
			id: 'credits',
			name: '이수 학점',
			of: [`${p.who.credits}학점 미만`, `${p.who.credits}학점 이상`],
			ok: (at) => at === 1,
			no: [`지금까지 ${p.who.credits}학점 이상을`, '이수해야 합니다.']
		},
		{
			id: 'gpa',
			name: '평균 평점',
			of: [`${p.who.gpa} 미만`, `${p.who.gpa} 이상`],
			ok: (at) => at === 1,
			no: [`평균 평점이 ${p.who.gpa} 이상`, `(${p.who.of} 만점)이어야 합니다.`]
		},
		{
			id: 'left',
			name: '졸업까지 남은 학기',
			of: [`${p.who.left}보다 적음`, `${p.who.left} 이상`],
			ok: (at) => at === 1,
			no: ['과정을 모두 마치려면', '졸업까지', `${p.who.left}가 남아 있어야 합니다.`],
			ever: true
		}
	] satisfies Ask[] as Ask[],
	/** the core courses one may have had already, of the major chosen */
	had: { name: '이미 들은 심화 코어', none: '전공을 고르면 과목이 나옵니다.', of: (m: Major) => p.courses[m].core.map((c) => c.name) },
	kept: '고른 내용은 저장하지 않습니다.',
	wait: { all: ['전공부터 남은 학기까지', '고르면', '여기에서 알려 드립니다.'], some: '아직 고르지 않은 것' },
	yes: '지원할 수 있습니다',
	notYet: '아직 지원할 수 없습니다',
	never: '지원할 수 없습니다',
	allHad: ['심화 코어 과목을', '모두 들었다면', '지원할 수 없습니다.'],
	/** what is left to take, once in: by how many of the core courses one has had */
	todo: {
		name: '과정생이 되면 들을 학점',
		of: (had: number) => [
			{ name: '기초', credits: p.credits.base },
			{ name: '심화 코어', credits: p.before[had].core },
			{ name: '심화 일반', credits: p.before[had].general }
		],
		more: ['기초는 미리 들은 과목을', `${p.credits.back}학점까지 인정합니다.`]
	},
	link: { label: '이수 체계 보기', path: 'curriculum/' }
});
export const CHECK = PLAN && check(PLAN);
