// What the page says of the grants, and what its pictures show, for one who does not see them. The amounts, and the credits a
// step takes, are the plan's (../programme.ts); where this checkout does not have it, the page tells how the grants go and
// leaves the figures to the call. A line of short words is written as the phrases it may be broken between
// (../Phrases.svelte).
import { PLAN } from '../programme.js';

export const OPEN = {
	title: { d: ['장학 제도'], p: ['장학 제도'] },
	/** two sentences, each on a line of its own, or on two */
	lead: [
		PLAN ? ['교과를 이수한 만큼 단계마다,', `모두 ${PLAN.grants.most}까지 받습니다.`] : ['장학은 한꺼번에 나누지 않고,', '이수한 만큼 단계마다 받습니다.'],
		['교과 밖에서 거둔 성과에는', '장려금이 따로 있습니다.']
	]
};

const [ONE, TWO, THREE] = PLAN?.grants.steps ?? [];
/** The three steps, from the ground up. */
export const STEPS = {
	name: '이수 단계',
	more: PLAN ? ['기준을 채운 학기 말에', '심사해 지급합니다.'] : ['단계마다의 금액과 학점 기준은', '회차의 모집 요강에 실립니다.'],
	/** what a step takes, a condition to a line */
	of: [
		{
			name: '1단계 · 기초',
			amount: ONE?.amount,
			line: PLAN
				? [[`누적 ${ONE.credits}학점`], ['앞서 들은 기초 과목도', `${PLAN.grants.back}학점까지 셉니다.`]]
				: [['그린리모델링', '관련 교과를', '정해진 학점만큼', '이수하면 받습니다.']]
		},
		{ name: '2단계 · 심화', amount: TWO?.amount, line: PLAN ? [[`누적 ${TWO.credits}학점`]] : [['심화 교과까지', '학점이 쌓이면', '받습니다.']] },
		{
			name: '3단계 · 완수',
			amount: THREE?.amount,
			line: PLAN
				? [[`누적 ${THREE.credits}학점,`, `코어 ${PLAN.credits.core}학점 포함`], [`비교과 ${PLAN.points.all}점`]]
				: [['심화 코어를', '포함해 이수하고,', '비교과 기준을', '채우면 받습니다.']]
		}
	]
};

export const ALT = {
	before: '오래된 5층 아파트의 정면. 그 위에 덮은 종이에 새 창과 차양, 발코니의 태양광 패널, 옥상의 태양광과 앞마당의 나무가 연필로 그려져 있다.',
	after: '그린 대로 고친 같은 아파트. 발코니 난간과 옥상에 태양광 패널이 있고, 창마다 차양이 달려 있다. 화단 사이로 한 사람이 자전거를 끌고 들어가고, 2층 발코니에서 한 사람이 화분에 물을 준다.'
};

/** The separate grant for work shown outside the classes, and what counts. */
export const AWARDS = {
	name: '성과 장려금',
	line: [
		['비교과에서 거둔', '대외 성과에는', '단계 장학과 별도로', '장려금을 줍니다.'],
		PLAN ? ['아래 금액 안에서,', '참여 학생 수와 성취에 따라', '정합니다.'] : ['성과의 종류와 수준에 따라', '정합니다.']
	],
	/** what counts, where the plan is not at hand */
	of: ['공모전과 대회', '학회 발표', '논문 게재', '수상'],
	link: { label: '비교과 프로그램 보기', path: 'curriculum/programs/' },
	alt: '전시장의 넓은 벽에 앞의 아파트 입면이 크게 걸려 있다. 위의 두 층은 연필 도면이고 아래 세 층은 고친 뒤의 모습이다. 세 사람이 그 앞에 서서 보고, 한 사람은 손을 들어 가리킨다.'
};

/** How a step is counted, who decides, and when a grant is stopped. */
export const NOTES = [
	{
		title: '학점 인정',
		line: PLAN
			? [`${PLAN.grade.letter}(${PLAN.grade.points}) 이상을 받은 교과만`, '장학 학점으로 셉니다.', '수료에 필요한 학점에는', '영향이 없습니다.']
			: ['관련 교과를', '정해진 성적 이상으로', '이수한 학점만', '단계의 학점으로 셉니다.'],
		link: { label: '교과목 보기', path: 'curriculum/courses/' }
	},
	{
		title: '단계 심사',
		line: ['단계는 학기 말마다', '사업단이 이수 증빙을', '심의해 정합니다.'],
		link: { label: '이수 체계 보기', path: 'curriculum/' }
	},
	...(PLAN
		? [
				{
					title: '중단과 반환',
					line: [
						`특성화 교과의 평균 평점이 ${PLAN.stop.gpa} 미만이거나`,
						'의무 비교과에 참여하지 않으면',
						'경고를 받고,',
						`${PLAN.stop.warned} 경고에 장학금이 멈춥니다.`,
						'중간에 그만두면',
						'그 학기 장학금을 모두 돌려줍니다.'
					],
					link: { label: '자주 묻는 질문 보기', path: 'faq/' }
				}
			]
		: [])
];
