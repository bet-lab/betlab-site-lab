// What the page says. It is told by the pictures, so the words are few; what the works are is E1's own list
// (../content.ts), put into sentences. A line of short words is written as the phrases it may be broken between
// (../Phrases.svelte).
import { GR } from '../content.js';
import type { House } from './town.js';

type Lines = { d: string[]; p: string[] };
const same = (...l: string[]): Lines => ({ d: l, p: l });

export const OPEN = {
	title: GR.title,
	lead: ['오래된 건물을 허물지 않고 고쳐,', '에너지는 덜 쓰고', '탄소 배출은 줄이는 일입니다.'],
	alt: '해 질 녘, 오래된 3층 건물의 앞면을 가까이에서 본 모습. 벽이 다섯 칸으로 나뉘어 한 건물을 고치는 순서를 왼쪽부터 보여 준다. 열이 새는 창과 벽이 열화상에 주황빛으로 나타난 칸, 새 창을 단 칸, 노란 단열재를 붙인 칸, 밝게 마감하고 창에 바깥 차양을 단 칸, 다시 찍은 열화상에 벽이 짙은 남색으로 나타난 칸이다.'
};

/** The five parts of the wall, from the left. */
export const WORKS: { name: string[]; line: string[] }[] = [
	{ name: ['상태 진단'], line: ['열화상으로', '열이 새는 자리를', '먼저 찾습니다.'] },
	{ name: ['창 교체'], line: ['단열 성능이 높은', '창을 달고,', '둘레의 틈을', '막습니다.'] },
	{ name: ['외벽 단열'], line: ['벽 바깥에', '단열재를', '끊김 없이 붙입니다.'] },
	{ name: ['마감과 차양'], line: ['벽을 마감하고,', '창에 바깥 차양을 달아', '여름 볕을 막습니다.'] },
	{ name: ['성능 확인'], line: ['같은 자리를 다시 재어,', '새던 열이', '줄었는지 확인합니다.'] }
];

export const HOUSE = {
	title: { d: ['벽 다음은', '지붕과 1층입니다'], p: ['벽 다음은 지붕과 1층입니다'] } satisfies Lines,
	note: same('없앨 것은 점선,', '새로 만들 것은 실선입니다.'),
	done: ['옥상에는 태양광 패널과', '히트펌프를 놓고,', '1층은 창을 넓히고', '긴 처마와 경사로,', '빗물이 스미는 화단을', '만들었습니다.'],
	alt: {
		mid: '한 걸음 물러나 본 같은 건물. 벽과 창은 모두 고쳐 밝은데, 옥상에는 파란 물탱크가, 1층에는 창살이 달린 작은 창과 타일 벽이 그대로 남아 있다.',
		sheet: '건물 전체를 덮은 트레이싱지 위에 연필로 지붕과 1층을 그린다. 점선은 물탱크와 창살, 낡은 문이고, 실선은 태양광 패널과 히트펌프, 길 쪽으로 넓게 연 창과 긴 처마, 경사로와 화단이다.',
		done: '다 고친 건물. 옥상에 태양광 패널이 줄지어 놓였고, 불이 켜진 1층의 넓은 창 너머로 책장과 긴 탁자가 보인다. 문 앞에는 경사로가, 창 아래에는 풀이 자라는 화단이 있다.'
	}
};

export const TOWN = {
	title: same('집만이 아닙니다'),
	lead: ['어린이집과 보건소,', '학교와 도서관,', '가게와 사무소까지,', '우리가 매일 머무는 건물이', '모두 대상입니다.'],
	alt: {
		far: '더 멀리서 본 언덕 동네. 낡은 집과 학교, 보건소가 비탈을 메운 가운데, 다 고친 그 건물 한 채에만 창마다 불이 환하다.',
		sheet: '동네 전체를 덮은 트레이싱지 위에서 아직 고치지 않은 여덟 건물에 연필 선이 그어진다. 이미 고친 건물에는 선이 없다.'
	}
};

/** The eight buildings that wait for their work: where the name stands (the left end of the roof, in the picture's units), and what is drawn on it. */
export const NAMES: Record<House, { name: string; work: string; at: [number, number] }> = {
	kinder: { name: '어린이집', work: '옥상 녹화와 그늘막', at: [131, 552] },
	senior: { name: '경로당', work: '창과 문, 지붕 태양광', at: [343, 515] },
	health: { name: '보건소', work: '창과 외벽, 옥상 태양광', at: [355, 322] },
	library: { name: '도서관', work: '창 바깥 루버', at: [640, 350] },
	office: { name: '사무소', work: '유리벽 바깥 루버', at: [753, 250] },
	school: { name: '초등학교', work: '교실 창과 옥상 태양광', at: [958, 270] },
	house: { name: '주택', work: '창과 외벽, 지붕 태양광', at: [967, 422] },
	shops: { name: '상가', work: '창과 가게 앞 차양', at: [1074, 562] }
};
/** The order they are drawn in: round the mended building, from the shops beside it to the school on the hill… */
export const ROUND: House[] = ['shops', 'house', 'senior', 'kinder', 'health', 'library', 'office', 'school'];
/** …and from the left to the right where the screen is too narrow to show them all at once. */
export const ALONG: House[] = ['kinder', 'senior', 'health', 'library', 'office', 'school', 'house', 'shops'];

export const BODY = {
	title: { d: ['에너지는 덜 쓰고,', '기후 변화에는 더 잘 견디게'], p: ['에너지는 덜 쓰고,', '기후 변화에는 더 잘 견디게'] } satisfies Lines,
	works: [
		{
			head: '에너지 성능을 높이는 일',
			line: '외벽과 지붕, 바닥을 단열하고 창과 문의 틈을 막습니다. 버려지는 열을 되찾는 환기 장치와 고효율 냉난방 설비를 놓고, 건물에서 쓰는 전기의 일부를 태양광으로 만듭니다. 고친 뒤에는 건물이 에너지를 어디에 쓰는지 살피며 관리합니다.'
		},
		{
			head: '기후 변화에 대비하는 일',
			line: '옥상과 벽에 식물을 심고, 바깥 차양과 각도를 바꾸는 루버로 여름 볕을 가립니다. 빗물은 모으거나 땅에 스미게 하고, 물이 들어올 수 있는 곳에는 차수판을 설치합니다.'
		}
	],
	alt: '해 질 녘, 다 고친 건물의 1층. 긴 처마 아래 넓은 창마다 불이 켜져 책장과 긴 탁자가 보이고, 창 아래 화단에는 풀이 자란다.',
	next: [
		{ label: '교육과정 살펴보기', path: 'curriculum/' },
		{ label: '활동 사진 보기', path: 'activity/' }
	]
};
