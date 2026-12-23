// The scenes of a study none of whose scenes is an element of the board, for the 비교 tab's list.

/** One whose page goes through the same scenes at the same places as another version's (its slug). */
export const scenesOfAnother: Record<string, string> = {
	'e2-film-v3': 'e2-film-v2',
	'e3-strata-v2': 'e3-strata',
	'drawn-v3': 'drawn-v2'
};

/** Its own: how long the page scrolls and the place of each scene, in screens of a 1440×900 window. */
export const ownScenes: Record<string, { length: number; scenes: [title: string, at: number][] }> = {
	// Measured 2026-12-23 on the served page.
	'e1-drawn-v2': {
		length: 19.34,
		scenes: [
			['창에 붙인 트레이싱지', 0.2],
			['종이를 지나 창밖으로', 1.2],
			['빌딩피직스 — 다세대 주택', 3.2],
			['건축 열환경 — 작은도서관 열람실', 5.45],
			['건축설비 — 보건소 뒷면', 7.7],
			['재생에너지 시스템 — 경로당 옥상', 9.85],
			['도시환경 — 골목 아래의 지열', 12.05],
			['해 질 녘 동네가 고쳐진 동네로', 13.6],
			['같은 동네의 다음 모습', 14.4],
			['종이 위의 모토', 16],
			['교육과 활동', 17.3],
			['다섯 장면 다시 보기', 18.1],
			['종이색 바탕의 소식', 18.87],
			['사이트맵 발치', 19.34]
		]
	}
};
