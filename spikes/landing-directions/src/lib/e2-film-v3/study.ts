// The graduate-study page in Korean: the shared `study` (`#lib/site/facts.js`, English) said in Korean,
// with the same items in the same order. The tools keep their names; only what they are for is Korean.
// Words that belong together ('데이터 사이언스', '건물 물리', '영향력 있는' …) are joined by no-break spaces, so a line
// never parts them.
import { study } from '#lib/site/facts.js';

export const studyKo = {
	intro:
		'betlab은 건축\u00a0환경의 복잡한 에너지 · 환경\u00a0문제를 푸는 데 집중합니다. 건물\u00a0물리의 원리와 데이터\u00a0사이언스의 첨단 기법을 엮어, 새롭기만 한 것이 아니라 실용적이고 영향력\u00a0있는 해법을 개척하려 합니다. 지적\u00a0호기심이 넘치고 의욕이 높은 학생을 찾습니다.',
	fit: [
		'건물 에너지 시스템을 포함한 건물\u00a0물리, 그리고 데이터\u00a0사이언스를 배우고 싶은 학생',
		'건축\u00a0환경 · 에너지 분야의 엔지니어나 연구자, 또는 여러 공학 분야와 협업할 수 있는 데이터\u00a0분석가로 성장하고 싶은 학생',
		'수요가 있는 서비스로 가치를 만드는 스타트업에 관심이 있는 학생',
		'기술의 발전과 혁신이 일으키는 변화를 즐겨 따라가는 학생',
		'에너지, 환경, 기술, 데이터\u00a0사이언스 같은 키워드에 익숙한 학생'
	],
	disciplines: ['건물\u00a0물리(열 · 물질 전달, 유체역학, 열역학)', '수치해석', '최적화 이론', '머신러닝', '베이지안 통계'],
	tools: [
		['프로그래밍', study.tools[0][1]],
		['데이터 분석', study.tools[1][1]],
		['과학 계산', study.tools[2][1]],
		['머신러닝', study.tools[3][1]],
		['통계 분석', study.tools[4][1]],
		['데이터 시각화', study.tools[5][1]],
		['건물 에너지 시뮬레이션', study.tools[6][1]]
	]
} as const;
