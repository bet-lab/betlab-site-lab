// What the page says of the choosing, and what its pictures show, for one who does not see them. Who may apply is the
// plan's (../programme.ts); where this checkout does not have it, it is left to the call. The days of a call and how many it
// takes are in the call itself. A line of short words is written as the phrases it may be broken between
// (../Phrases.svelte).
import { PLAN } from '../programme.js';

export const OPEN = {
	title: { d: ['모집 안내'], p: ['모집 안내'] },
	/** two sentences, each on a line of its own */
	lead: [['이 자리에', '함께 설 사람을 찾습니다.'], ['과정생은 서류와 면접으로', '선발합니다.']]
};

/** The stage: the free place with someone drawn in it, and everybody there. */
export const ALT = {
	drawn: '오래된 아파트 앞마당에 네 사람이 뒷모습으로 서서 건물을 올려다본다. 가운데 빈자리에, 배낭을 메고 도면 통을 든 한 사람이 연필로 그려진다.',
	there: '오래된 5층 아파트 앞마당에 다섯 사람이 나란히 서서 건물을 올려다본다. 연필로 그렸던 사람이 가운데 서 있다.'
};

export const WHO = {
	name: '지원 자격',
	who: PLAN
		? ['건축공학전공과', '건축·도시설계전공의', `${PLAN.who.year} 이상 재학생이`, '지원할 수 있습니다.']
		: ['건축학부의 두 전공,', '건축공학전공과', '건축·도시설계전공의 재학생이', '지원할 수 있습니다.'],
	/** a sentence to a line */
	more: PLAN
		? [
				[`지금까지 ${PLAN.who.credits}학점 이상을 이수하고,`, `평균 평점이 ${PLAN.who.gpa} 이상(${PLAN.who.of} 만점)이어야 합니다.`],
				['과정을 모두 마칠 학기가', '남아 있어야 합니다.', '기초나 심화 코어의', '전 과목을 이미 들었다면', '지원할 수 없습니다.']
			]
		: [['과정을 모두 마칠 학기가', '남아 있어야 합니다.'], ['학년과 이수 학점, 평점 기준은', '모집 요강에서 안내합니다.']]
};

export const STEPS = {
	name: '선발 절차',
	of: [
		{
			name: '모집 공지와 설명회',
			line: ['학부 홈페이지와', '사업단 공지에', '모집 요강을 올리고,', '설명회를 엽니다.'],
			alt: '네 사람 사이의 빈자리에 사람이 설 자리와 키만 옅은 연필로 표시되어 있다.'
		},
		{
			name: '서류 심사',
			line: ['학업계획서와 지원동기서로', '그린리모델링에 대한 이해와', '학업 역량을 봅니다.'],
			alt: '표시 위에 한 사람의 윤곽이 연필로 그려져 있다.'
		},
		{
			name: '면접',
			line: ['그린리모델링 분야의', '진로 계획과 참여 의지,', '융합 역량을 묻고,', '비전 발표를 듣습니다.'],
			alt: '윤곽 안에 옷의 솔기와 주름, 머리카락과 명암까지 그려져 있다.'
		},
		{
			name: '최종 선발',
			line: ['서류와 면접 결과를', '종합해 선발합니다.', '선발된 학생마다', '지도교수를 배정합니다.'],
			alt: '그 자리에 실제로 한 사람이 서서, 옆 사람들과 함께 건물을 올려다본다.'
		}
	]
};

export const CALLS = {
	name: '모집 공지',
	/** when, and how many: a call says it, and this page does not, since it stays when the call is over */
	when: ['모집할 때마다', '설명회 날짜와 접수 기간,', '선발 인원을', '공지로 알립니다.'],
	all: '모집 공지 전체 보기',
	faq: '자주 묻는 질문'
};

/** Whether one may apply, and what the answers come to (./Check.svelte). It is asked where the plan is here to tell. */
const WHOM = PLAN?.who;
export const CHECK = {
	name: '지원 자격 확인',
	credits: [
		{ value: 'yes' as const, name: `${WHOM?.credits}학점 이상` },
		{ value: 'no' as const, name: `${WHOM?.credits}학점 미만` }
	],
	grade: [
		{ value: 'yes' as const, name: `${WHOM?.gpa} 이상` },
		{ value: 'no' as const, name: `${WHOM?.gpa} 미만` }
	],
	stay: [
		{ value: 'yes' as const, name: `${WHOM?.left} 이상` },
		{ value: 'no' as const, name: `${WHOM?.left} 미만` }
	],
	wait: [['빈칸을 채우면', '지원 자격과', '들을 과목을', '확인할 수 있습니다.'], ['고른 내용은', '저장하지 않습니다.']],
	yes: ['지원할 수 있습니다.'],
	notYet: ['아직 지원할 수 없습니다.'],
	never: ['지원할 수 없습니다.'],
	no: {
		credits: [`${WHOM?.credits}학점 이상을`, '이수한 뒤에', '지원해 주세요.'],
		grade: [`평균 평점이 ${WHOM?.gpa} 이상이어야 합니다.`],
		base: ['기초 과목을 이미', '모두 들어서', '새로 들을 과목이', '남지 않습니다.'],
		core: ['심화 코어 과목을 이미', '모두 들어서', '새로 들을 과목이', '남지 않습니다.'],
		stay: ['과정을 모두 마치려면', '그 학기부터', `${WHOM?.left}를 다녀야 합니다.`]
	}
};
