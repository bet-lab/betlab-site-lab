// What the page says: the two majors, their two rounds of courses, the core and the design studio are the site's own
// (../pages.ts), told by the building. A line of short words is written as the phrases it may be broken between
// (../gr/Phrases.svelte).
import { SYSTEM } from '../pages.js';

export const OPEN = {
	title: SYSTEM.title,
	lead: ['두 전공이 기초에서 시작해 심화를 거쳐,', '한 대상지를 두고 함께 하는', '종합설계로 모입니다.'],
	alt: '길 건너에서 본 오래된 2층 어린이집. 물때가 낀 벽에 좁은 창과 실외기, 배관이 달려 있다. 창살 담장 안 마당에 미끄럼틀과 단풍나무가, 건물 오른쪽에 녹슨 철 계단이 있다.'
};

export type Track = {
	id: 'tech' | 'site';
	name: string[];
	base: string[];
	deep: string[];
	/** its sheet, for one who does not see it */
	alt: string;
};
export const TRACKS: [Track, Track] = [
	{
		id: 'tech',
		name: ['건축공학전공'],
		base: ['건물의 환경과 재료,', '짓는 법과 설비'],
		deep: ['성능 진단과', '에너지 시뮬레이션,', '제로에너지 설비'],
		alt: '오래된 어린이집 위의 트레이싱지. 낡은 창과 배관, 실외기와 물탱크를 걷어 낼 것으로, 바닥까지 내려오는 새 창과 블라인드, 환기구와 지붕의 태양광 패널을 새로 놓을 것으로 그렸다.'
	},
	{
		id: 'site',
		name: ['건축 ·', '도시설계전공'],
		base: ['건축 계획과 도시,', '법규와 구조'],
		deep: ['친환경 설계와', '공간 재생,', '도시 설계'],
		alt: '같은 어린이집 위의 다른 트레이싱지. 창살 담장과 계단, 미끄럼틀을 걷어 낼 것으로, 툇마루와 발코니, 새 계단과 경사로, 놀이집과 뜰을 새로 놓을 것으로 그렸다.'
	}
];
export const ROUNDS = ['기초', '심화'] as const;

export const CORE = {
	name: ['코어'],
	line: ['심화 가운데', '그린리모델링의 핵심은', '두 전공이 함께 듣습니다.']
};
export const LAST = {
	name: ['종합설계'],
	line: ['실제 사업 대상지를 두고,', '현장의 실무자와 함께', '개선안을 그리는 캡스톤입니다.'],
	next: { label: '교과목 보기', path: 'curriculum/courses/' }
};

/** What goes along with the courses, on the street after the work (./Along.svelte). */
export const ALONG = {
	title: ['이수하는', '동안 함께'],
	items: [
		{ name: '비교과 프로그램', line: ['특강과 답사, 인턴십,', '학회 발표가', '세 갈래로 이어집니다.'], path: 'curriculum/programs/' },
		{ name: '단계마다 장학', line: ['이수한 학점이', '단계에 이를 때마다', '장학을 받습니다.'], path: 'apply/scholarship/' }
	]
};

/** What is on the stage, for one who does not see it. */
export const ALT = {
	sheet: '건물 위에 트레이싱지 한 장을 덮고, 걷어 낼 창과 배관, 담장과 계단을 연필로 그렸다.',
	base: '같은 건물이 나란히 둘로 서고, 저마다 트레이싱지가 덮여 있다. 한 장에는 창과 배관, 실외기와 물탱크를, 다른 한 장에는 담장과 계단, 미끄럼틀과 이웃한 집들을 연필로 그렸다.',
	deep: '두 장에 고칠 것이 더 그려졌다. 한 장에는 바닥까지 내려오는 새 창과 블라인드, 환기구, 지붕의 태양광 패널이, 다른 한 장에는 툇마루와 발코니, 새 계단과 경사로, 놀이집과 뜰이 있다.',
	one: '두 장이 한 장으로 포개졌다. 창과 설비, 툇마루와 뜰이 한 건물의 그림이 되었다.',
	done: '종이를 걷자 그린 대로 고친 어린이집이 서 있다. 깊은 새 창마다 블라인드가 달리고 그 앞에 나무 툇마루와 발코니가, 지붕에 태양광 패널이, 마당에 놀이집과 경사로가 있다.'
};
