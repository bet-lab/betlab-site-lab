// Concept candidates of betlab's round 3, shown under the effects on the 참고 page's 효과 tab: each
// names the effects it would use by their numbers (`n` of the effects in src/lib/library/).
export type Concept = { id: string; title: string; story: string; scroll: string; uses: number[] };

/** Concept candidates for the next round (no time-of-day or season narratives). */
export const concepts: Concept[] = [
	{
		id: 'K1',
		title: '한 도시, 네 개의 렌즈',
		story: '같은 도시를 네 가지 방법으로 다시 본다.',
		scroll:
			'미니어처 도시가 화면에 고정된다. 스크롤하면 도시가 보이는 방식이 바뀐다: 에너지 네트워크, 불확실성, AI 예측, 에너지의 질(엑서지). 렌즈 하나가 연구 주제 하나다.',
		uses: [4, 2, 5, 12]
	},
	{
		id: 'K2',
		title: '방에서 도시까지',
		story: '방 하나의 온도에서 도시의 에너지까지, 같은 방법이 통한다.',
		scroll:
			'스크롤이 줌아웃이다. 방, 건물, 지구, 도시로 물러나며 앞 장면이 다음 장면 속 작은 점이 된다. 규모마다 연구 주제가 하나씩 놓인다.',
		uses: [1, 3, 7, 6]
	},
	{
		id: 'K4',
		title: '마스터플랜 도면',
		story: '연구실의 계획이 한 장의 큰 도면이다.',
		scroll:
			'큰 도면 위를 이동하고 확대한다. 구역마다 연구 주제가 움직이는 도해로 그려지고, 끝에서 물러나면 도면 전체가 사이트 지도가 된다.',
		uses: [10, 6, 8, 12]
	},
	{
		id: 'K5',
		title: '데이터가 결정이 되기까지',
		story: '측정값이 모이고, 분포가 되고, 예측이 되고, 더 나은 운전이 된다.',
		scroll:
			'점 수천 개가 장면마다 모양을 바꾼다. 도시 그림 대신 데이터 과학을 앞세우고, 큰 글자가 이야기를 끈다.',
		uses: [3, 5, 9, 11]
	}
];
