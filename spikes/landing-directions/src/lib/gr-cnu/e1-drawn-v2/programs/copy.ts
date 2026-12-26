// What the page says of the work outside the classes, and what its pictures show, for one who does not see them. What there
// is to take part in, and how much of it is asked for, are the plan's (../programme.ts); where this checkout does not have
// it, the activities are named and no more. A line of short words is written as the phrases it may be broken between
// (../Phrases.svelte).
import { PLAN, type Side } from '../programme.js';

export const OPEN = {
	title: { d: ['비교과 프로그램'], p: ['비교과 프로그램'] },
	/** two sentences, each on a line of its own */
	lead: [
		['교과 밖의 활동을', '세 갈래로 운영합니다.'],
		PLAN ? [`갈래마다 ${PLAN.points.kind}점 이상,`, `모두 합해 ${PLAN.points.all}점 이상을 채웁니다.`] : ['이수하는 동안', '세 갈래에 고루 참여합니다.']
	]
};

/** The stage: the model on the desk, the building itself on the model's board, and the place it stands in. */
export const ALT = {
	model: '밤의 책상 위에서 스탠드 불빛이 세로로 자른 2층 건물 모형과 그 단면을 연필로 그린 종이를 비춘다.',
	real: '모형이 있던 나무 받침 위에 이제 실제 건물이 서 있다. 흰 벽에 나무 발코니와 잔디 마당, 지붕에는 태양광 패널이 있다.',
	place: '볕이 드는 마을. 희게 고친 2층 건물의 앞마당에서 다섯 사람이 도면을 펼쳐 들고 건물을 올려다본다. 뒤로 기와집들과 솔숲이, 옆으로 마을 길이 이어진다.'
};

export type Kind = {
	/** its two pictures: the model, and the same as it is */
	id: Side;
	name: string;
	line: string[];
	/** what there is to take part in, where the plan is not at hand */
	items: readonly string[];
	alt: string;
	/** what the picture keeps where it is cut to a lower shape */
	keep: string;
};
export const KINDS: readonly Kind[] = [
	{
		id: 'talk',
		name: '이론·탐색',
		line: ['전문가에게 듣고,', '함께 모여 공부합니다.'],
		items: ['특강과 멘토링', '세미나와 워크숍', '동아리 학습활동', '외부 교육'],
		alt: '큰 창으로 볕이 드는 방에서 다섯 사람이 탁자에 모여 단열재와 도면을 놓고 이야기한다.',
		keep: '50% 72%'
	},
	{
		id: 'build',
		name: '경험·실습',
		line: ['현장에서 건물을 재고,', '실무를 경험합니다.'],
		items: ['현장 답사와 견학', '현장 실습', '인턴십', '산학·지역 협력 프로젝트'],
		alt: '마루에 쪼그려 앉은 사람이 창에 줄자를 대고 폭을 잰다. 옆에 수첩이 펼쳐져 있다.',
		keep: '50% 84%'
	},
	{
		id: 'show',
		name: '성과 창출',
		line: ['배운 것을 발표하고', '평가받습니다.'],
		items: ['공모전과 대회', '학회 발표', '논문 게재', '수상'],
		alt: '밝은 전시장의 흰 받침대 위에 건물 단면 모형이 놓여 있고, 뒤에서 세 사람이 벽에 걸린 그림을 본다.',
		keep: '50% 61%'
	}
];

/** One way to the points, kind by kind, and what counts besides. */
export const EXAMPLE = {
	title: PLAN ? `${PLAN.points.all}점을 채우는 예` : '',
	note: PLAN ? [['점수는', '참여할 때마다 쌓입니다.'], ['위에 없는 활동도', '사업단 위원회가 인정하면', `${PLAN.points.other}점까지 받습니다.`]] : []
};

/** What else a student needs to know: where the work is kept, how it comes to count, and where it is announced. */
export const NOTES = [
	{
		title: '활동 기록',
		line: ['참여 내역은', '과정생 포털에 기록됩니다.', '활동 모습은', '활동 사진에 올립니다.'],
		link: { label: '활동 사진 보기', path: 'activity/' }
	},
	{
		title: '활동을 인정받으려면',
		line: [['사업단이 공지한 활동은', '참여한 뒤에', '보고서와 증빙을', '냅니다.'], ['스스로 찾은 활동은', '시작하기 전에', '활동계획서를 내고', '먼저 인정을 받습니다.']],
		link: { label: '자주 묻는 질문 보기', path: 'faq/' }
	},
	{
		title: '행사 일정',
		line: ['특강과 답사, 공모전 일정은', '공지의 행사 분류에', '올립니다.'],
		link: { label: '행사 공지 보기', path: 'news/notices/?kind=행사' }
	}
];
