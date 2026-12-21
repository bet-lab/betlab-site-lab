// The words this reading of 사업단 소개 adds to facts.ts: the page is a critique wall, the things pinned on it are
// named by what they are, the wall is read in five parts. Every name of a person, a body, a course, a figure
// and a date comes from PRIVATE at build time; none is written here.

/** A pair joined by a middle dot (기후 · 에너지) held on one line, and the paired words the page never splits. */
export const nb = (text: string) =>
	text
		.replaceAll(' · ', ' · ')
		.replaceAll('전문 인력', '전문 인력')
		.replaceAll('전임 교원', '전임 교원');

export type ZoneId = 'why' | 'teach' | 'people' | 'record' | 'place';

/** The five parts of the wall, in the order the page walks along it. The names are ABOUT's own heads. */
export const ZONES: { id: ZoneId; no: string }[] = [
	{ id: 'why', no: '01' },
	{ id: 'teach', no: '02' },
	{ id: 'people', no: '03' },
	{ id: 'record', no: '04' },
	{ id: 'place', no: '05' }
];

/** The things pinned to the wall, by file, with the short tag beside each and the words that stand in for it. */
export const THINGS = {
	thermal: {
		tag: '외벽 열화상',
		alt: '오래된 공공건축물의 외벽을 찍은 열화상 출력물. 창틀과 층마다의 슬래브 가장자리를 따라 열이 새어 주황과 노랑으로 빛난다.'
	},
	site: {
		tag: '대상 건물',
		alt: '흐린 날 찍은 오래된 2층 공공건축물의 사진. 도장한 콘크리트 벽에 갈색 타일 띠, 알루미늄 창과 실외기, 금속 차양이 있다.'
	},
	survey: {
		tag: '실측 입면도',
		alt: '오래된 2층 건물의 정면을 재어 그린 입면도. 치수선과 해칭, 연필 보조선이 있다.'
	},
	detail: {
		tag: '단열 개선 상세도',
		alt: '트레이싱지에 잉크로 그린 외벽 단열 개선 단면 상세. 콘크리트 벽 바깥에 단열재를 덧대고, 창대와 이음부를 붉은 색연필로 고쳐 표시했다.'
	},
	analysis: {
		tag: '에너지 해석 출력',
		alt: '건물 에너지 해석 결과를 인쇄한 종이. 지금 건물과 개선안의 월별 에너지 사용을 막대로 견주고, 하루의 실내 온도를 선으로 그렸다.'
	},
	model: {
		tag: '개선안 모형',
		alt: '흰 하드보드와 목재로 만든 학교 건물 개선안 모형의 사진. 새 지붕 차양과 남쪽 면의 목재 루버, 덧붙인 유리 현관이 보인다.'
	},
	samples: {
		tag: '단열재 · 창호 단면',
		alt: '회색 판지에 집게로 고정한 재료 견본. 흑연 단열재 한 토막과 삼중 유리를 끼운 창틀 단면이다.'
	},
	sketch: {
		tag: '모퉁이 스케치',
		alt: '찢어 낸 스케치 종이에 연필로 그린 투시도. 길모퉁이의 낮은 건물에 깊은 차양과 옥상 정원을 더하고, 나무 아래 벤치를 두었다.'
	}
} as const;
export type Thing = keyof typeof THINGS;

export const HERO = {
	part: '소개',
	contents: '이 벽의 다섯 구역'
};

/** The plan's one long sentence of 교육 혁신, cut into the four things a mixed team does to one building. */
export const STEPS: { name: string; thing: Thing; also?: Thing }[] = [
	{ name: '진단', thing: 'survey' },
	{ name: '개선안 설계', thing: 'detail' },
	{ name: '비용 · 성능 비교', thing: 'analysis' },
	{ name: '공간 재생 제안', thing: 'model', also: 'sketch' }
];

export const TEACH = {
	courses: '두 전공에 여는 융합 교과',
	partners: '함께하는 기관',
	partnersLink: '함께하는 기관 모두 보기',
	universities: '초청하는 해외 대학'
};

export const PEOPLE = {
	filter: '분야로 보기',
	all: '전체',
	turnAll: '모두 뒤집어 연구분야 보기',
	turnBack: '앞면으로',
	fields: '연구분야',
	teaches: '담당 교과',
	shown: (n: number) => `${n}명`,
	/** the field words of facultyLead, each with what in a member's fields it names */
	groups: [
		{ label: '구조', test: /구조|내진|진동|건축제어|안전진단/ },
		{ label: '재료', test: /재료|콘크리트/ },
		{ label: '시공', test: /시공|건설/ },
		{ label: '환경과 설비', test: /환경|설비|음향|소음|미기후/ },
		{ label: '에너지', test: /에너지/ },
		{ label: '계획과 설계', test: /계획|설계/ },
		{ label: '도시', test: /도시/ },
		{ label: '역사 · 이론', test: /역사|문화유산|이론/ }
	]
};

/** A short name of two rooms (모형제작실 · 재료실험실) in a narrow label: the dot keeps to the first, the line may turn after it. */
export const nbl = (text: string) => text.replaceAll(' · ', '\u00a0· ');

export const RECORD = {
	years: '해마다의 세미나 · 특강 · 수상',
	open: (y: number) => `${y}년 기록 펼치기`,
	close: (y: number) => `${y}년 기록 접기`,
	count: (n: number) => `${n}건`,
	award: '수상',
	research: '연구과제',
	transfers: '기술이전',
	patent: '특허',
	track: (role: string) => `${role}의 실적`
};

export const PLACE = {
	drawing: '건축학부 전용 건물의 공간',
	/** the two points the drawing names itself; the workshop and the computer room take their names from PRIVATE */
	studio: '설계실',
	rooms: '강의 · 발표 공간',
	fabHead: '가공 · 출력 장비',
	softwareHead: '소프트웨어',
	library: '도서관',
	seats: (n: number) => `${n}석`,
	machines: (n: number) => `${n}대`,
	programs: (n: number) => `${n}종`,
	places: (n: number) => `${n}곳`,
	floor: '설계실 면적'
};
