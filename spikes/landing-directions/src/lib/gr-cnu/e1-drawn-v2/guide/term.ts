/** Planned topics for the public guide, drawn from the walk and studio stories.
 * The months illustrate pacing. They are not course codes, prerequisites or confirmed dates.
 */
export const TERM = '2027학년도 1학기';

export const MONTHS = [
	{ month: '3월', subject: '열과 공기, 빛의 원리', format: '강의', activity: '그린리모델링 현장 답사' },
	{ month: '4월', subject: '도면 읽기와 실측', format: '실습', activity: '열화상 측정 워크숍' },
	{ month: '5월', subject: '외피와 설비 개선안', format: '설계 스튜디오', activity: '외단열 시공 실무자 특강' },
	{ month: '6월', subject: '에너지 시뮬레이션과 발표', format: '실습 · 리뷰', activity: '에너지 모델링 워크숍' }
];

export const PROJECTS = [
	{ field: '빌딩피직스', story: 'section-first', question: '발코니로 새는 열은 어디에서 막을까?', work: '벽과 바닥이 만나는 단면에 끊김 없이 단열선을 그립니다.' },
	{ field: '건축 열환경', story: 'library-light', question: '겨울 볕이 눈부신 창가에 그늘을 얼마나 드리울까?', work: '열람실 모형에 빛을 비춰 루버 간격에 따른 그림자를 비교합니다.' },
	{ field: '건축설비', story: 'clinic-penetration', question: '배관이 벽을 지나는 자리는 어떻게 찾을까?', work: '열화상 사진과 보건소 입면도를 겹쳐 열이 새는 곳을 표시합니다.' },
	{ field: '재생에너지 시스템', story: 'roof-shade', question: '전기를 만드는 지붕 아래에 쉼터를 둘 수 있을까?', work: '태양광 패널의 기울기를 바꾸며 발전량과 그늘의 깊이를 함께 살핍니다.' },
	{ field: '도시환경', story: 'alley-water', question: '비가 그친 골목에 물이 고이는 까닭은 뭘까?', work: '물길과 그늘을 한 지도에 그려 빗물이 스며들 포장의 위치를 고릅니다.' }
];
