// What the page says: what the courses of each stage are about, told by one model of a building that every stage adds to.
// No course is named here; a term's courses are announced in the notices. A line of short words is written as the phrases it
// may be broken between (../Phrases.svelte).

export const OPEN = {
	title: { d: ['교과목'], p: ['교과목'] },
	lead: ['두 전공의 교과 가운데', '그린리모델링과 닿는 과목을', '단계마다 모았습니다.']
};

export type Stage = {
	name: string;
	/** what the stage adds to the model */
	adds: string;
	/** the model at that stage, for one who does not see it */
	alt: string;
	/** what the courses of the two majors are about */
	eng: string[];
	des: string[];
};
export const STAGES: readonly [Stage, Stage, Stage, Stage] = [
	{
		name: '기초',
		adds: '벽과 바닥, 창과 볕',
		alt: '2층 건물을 세로로 자른 단면 모형. 단열재를 넣은 벽과 바닥, 지붕이 드러나고, 창으로 든 볕이 빈 방의 마룻바닥에 떨어진다.',
		eng: ['건물이', '열과 공기, 빛을 다루는', '원리와 짓는 법'],
		des: ['건축과 도시를', '계획하는 법과 그 규칙']
	},
	{
		name: '심화 일반',
		adds: '발코니와 마당, 이웃집',
		alt: '같은 모형에 나무 발코니와 철 계단, 담장을 두른 잔디 마당과 나무 한 그루, 뒤편의 이웃집이 더해졌다.',
		eng: ['건물의 정보를', '모델로 다루고', '공학으로 설계하는 법'],
		des: ['친환경 건축과 설비,', '설계 스튜디오와', '도시 설계']
	},
	{
		name: '심화 코어',
		adds: '환기와 난방, 태양광',
		alt: '같은 모형의 천장 위에 환기 덕트와 장치가, 바닥 밑에 난방관이, 지붕에 태양광 패널과 히트펌프가 놓였다.',
		eng: ['실내 환경을', '조절하는 시스템과', '건물 에너지의 계산'],
		des: ['실내 환경을', '조절하는 시스템과', '통합 계획']
	},
	{
		name: '종합설계',
		adds: '사람이 지내는 건물',
		alt: '같은 모형의 방마다 탁자와 책장, 종이로 오린 사람이 들어서고, 마당에는 미끄럼틀이 달린 놀이집이 놓였다.',
		eng: ['한 대상지의', '성능 진단과 개선안'],
		des: ['한 대상지의', '공간을 다시 짜는', '통합 계획']
	}
];
export const STEPS = '단계마다 모형에 더해지는 것';

export const TABLE = { title: '단계마다 듣는 과목', majors: ['건축공학전공', '건축 · 도시설계전공'] as const };

/** What else a student needs to know: this term's courses, and what they count towards. */
export const NOTES = [
	{
		title: '이번 학기에 여는 과목',
		line: ['학기마다 여는 과목과', '시간표는', '공지의 학사 분류로 알립니다.'],
		link: { label: '학사 공지 보기', path: 'news/notices/?kind=학사' }
	},
	{
		title: '장학 학점으로 인정되는 과목',
		line: ['위 과목을', '정해진 성적 이상으로 이수하면,', '그 학점이', '장학 단계의 학점으로 쌓입니다.'],
		link: { label: '장학 제도 보기', path: 'apply/scholarship/' }
	}
];
