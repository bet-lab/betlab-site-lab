// What the page says: the courses of each stage, told by one model of a building that every stage adds to. The courses
// themselves, and how much of each stage is asked for, are the plan's (../programme.ts); where this checkout does not have
// it, a word on what they are about stands in their place. A line of short words is written as the phrases it may be broken
// between (../Phrases.svelte).
import { PLAN, type Major, type Round } from '../programme.js';

export const OPEN = {
	title: { d: ['교과목'], p: ['교과목'] },
	lead: ['두 전공의 교과 가운데', '그린리모델링과 닿는 과목을', '단계마다 모았습니다.']
};

export type Stage = {
	id: Round;
	name: string;
	/** how much of it is asked for */
	asks: string;
	/** what it is for */
	line: string[];
	/** what the stage adds to the model */
	adds: string;
	/** the model at that stage, for one who does not see it */
	alt: string;
	/** what the courses of the two majors are about */
	about: Record<Major, string[]>;
};
export const STAGES: readonly [Stage, Stage, Stage, Stage] = [
	{
		id: 'base',
		name: '기초',
		asks: PLAN ? `${PLAN.credits.base}학점` : '',
		line: ['건축환경과 재료,', '구조와 계획의', '공통 기반'],
		adds: '벽과 바닥, 창과 볕',
		alt: '2층 건물을 세로로 자른 단면 모형. 단열재를 넣은 벽과 바닥, 지붕이 드러나고, 창으로 든 볕이 빈 방의 마룻바닥에 떨어진다.',
		about: { eng: ['건축환경과 재료,', '짓는 법과 설비, 시공'], des: ['건축 계획과 도시,', '법규와 구조'] }
	},
	{
		id: 'general',
		name: '심화 일반',
		asks: PLAN ? `${PLAN.credits.general}학점 이상` : '',
		line: ['설계와 설비,', '시공과 법규, 정보의', '실무 지식'],
		adds: '발코니와 마당, 이웃집',
		alt: '같은 모형에 나무 발코니와 철 계단, 담장을 두른 잔디 마당과 나무 한 그루, 뒤편의 이웃집이 더해졌다.',
		about: {
			eng: ['공학 설계 프로젝트와', '건물 정보 모델,', '법규와 스마트 시스템'],
			des: ['환경과 재료, 설비,', '설계 스튜디오와 도시 설계,', '시공 관리']
		}
	},
	{
		id: 'core',
		name: '심화 코어',
		asks: PLAN ? `${PLAN.credits.core}학점 이상` : '',
		line: ['그린리모델링과', '바로 이어지는', '핵심 과목'],
		adds: '환기와 난방, 태양광',
		alt: '같은 모형의 천장 위에 환기 덕트와 장치가, 바닥 밑에 난방관이, 지붕에 태양광 패널과 히트펌프가 놓였다.',
		about: {
			eng: ['실내 환경의 조절과', '제로에너지 기술,', '에너지 시뮬레이션과 설비'],
			des: ['실내 환경의 조절과', '환경 성능 분석,', '통합 계획']
		}
	},
	{
		id: 'last',
		name: '인턴십 · 종합설계',
		asks: '심화 일반에 포함',
		line: ['현장의 실무와', '팀으로 하는', '프로젝트'],
		adds: '사람이 지내는 건물',
		alt: '같은 모형의 방마다 탁자와 책장, 종이로 오린 사람이 들어서고, 마당에는 미끄럼틀이 달린 놀이집이 놓였다.',
		about: { eng: ['현장 인턴십과', '팀으로 하는', '캡스톤디자인'], des: ['건축사의 실무와', '리모델링의 기획'] }
	}
];
export const STEPS = '단계마다 모형에 더해지는 것';

export const TABLE = {
	title: '단계마다 듣는 과목',
	note: PLAN ? `${PLAN.heavy.name}은 ${PLAN.heavy.credits}학점, 나머지는 모두 ${PLAN.heavy.rest}학점입니다.` : '',
	majors: [
		{ id: 'eng', name: '건축공학전공' },
		{ id: 'des', name: '건축 · 도시설계전공' }
	] as { id: Major; name: string }[],
	/** a course of both majors, and one that is open to the other */
	shared: '두 전공 공통',
	open: '두 전공에 개방'
};

/** What else a student needs to know: this term's courses, and what they count towards. */
export const NOTES = [
	{
		title: '이번 학기에 여는 과목',
		line: ['학기마다 여는 과목과', '시간표는', '공지의 학사 분류로 알립니다.'],
		link: { label: '학사 공지 보기', path: 'news/notices/?kind=학사' }
	},
	{
		title: '장학 학점으로 인정되는 과목',
		line: PLAN
			? [`${PLAN.grade.letter}(${PLAN.grade.points}) 이상을 받은 과목만`, '장학 단계의 학점으로', '쌓입니다.', '이수한 학점에는', '영향이 없습니다.']
			: ['위 과목을', '정해진 성적 이상으로 이수하면,', '그 학점이', '장학 단계의 학점으로 쌓입니다.'],
		link: { label: '장학 제도 보기', path: 'apply/scholarship/' }
	}
];
