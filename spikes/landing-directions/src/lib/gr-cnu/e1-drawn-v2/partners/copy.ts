// What the page says, but for the partners' own names (names.ts): the four kinds of them and the ways of working with them,
// told together, each kind with the way it stands closest to. A line of short words is written as the phrases it may be
// broken between (../Phrases.svelte).
import { PARTNERS } from '../pages.js';
import type { Who } from './space.js';

type Lines = { d: string[]; p: string[] };

export const OPEN = {
	title: PARTNERS.title,
	lead: ['교실 밖의 배움은', '지역의 기관과 함께 만듭니다.'],
	names: '협력 기관 보기',
	alt: '길 건너에서 본, 고치는 중인 3층 건물의 앞면. 네 무리가 저마다 일하고 있다. 왼쪽부터 현관에 붉은 천을 치고 팬을 돌려 건물의 틈을 재는 두 사람, 길가의 탁자에 도면을 펴고 창의 폭을 재는 세 사람, 쌓아 둔 단열재의 두께를 확인하는 두 사람, 비계 위에서 벽에 단열재를 붙이는 세 사람이다.'
};

export type Place = {
	name: string[];
	/** What they do here, in one breath, under them on the first screen. */
	line: string[];
	does: string[];
	/** How the students meet them. */
	way: { name: string; line: string[] };
	alt: string;
};
export const PLACES: Record<Who, Place> = {
	energy: {
		name: ['지역 기후 ·', '에너지 기관'],
		line: ['열이 새는 곳을', '찾아 잽니다.'],
		does: ['지역의 탄소중립과', '에너지 전환을 맡습니다.', '건물이 어디로', '열을 잃는지 잽니다.'],
		way: { name: '인턴십', line: ['방학 동안', '지역의 기관과 회사에서', '일해 봅니다.'] },
		alt: '현관문 한 짝을 붉은 천으로 막고 그 아래에 단 검은 팬으로 건물의 틈을 잰다. 한 사람은 팬 앞에 쪼그려 앉아 가는 호스를 잡고, 한 사람은 서서 계측기를 본다.'
	},
	design: {
		name: ['설계사무소'],
		line: ['고치는 안을', '그립니다.'],
		does: ['건물을 진단하고', '고치는 안을 그립니다.'],
		way: { name: '종합설계 공동 지도', line: ['실무자가 멘토로', '종합설계 수업에', '함께합니다.'] },
		alt: '길가에 편 탁자 위의 흰 도면에 두 사람이 몸을 굽혀 연필로 선을 긋는다. 뒤에서는 한 사람이 창살이 달린 낡은 창의 폭을 줄자로 잰다.'
	},
	support: {
		name: ['연구원과 학회'],
		line: ['두께와 성능을', '확인합니다.'],
		does: ['재료와 성능을 확인하고,', '고치는 방법에 조언합니다.'],
		way: { name: '지역 협력 프로젝트', line: ['실제 사업 대상지를 두고', '함께 문제를 풉니다.'] },
		alt: '팔레트에 쌓인 노란 단열재 옆에서 회색 외투를 입은 사람이 접자를 세워 두께를 재고, 맞은편 사람은 태블릿을 들고 확인한다.'
	},
	build: {
		name: ['건설 협회와', '회원사'],
		line: ['그린 안을', '건물에 옮깁니다.'],
		does: ['그린 안을 받아', '건물에 그대로 옮깁니다.'],
		way: { name: '현장 견학', line: ['학기 중에', '고치는 중인 건물을', '찾아갑니다.'] },
		alt: '비계 위에서 안전대를 맨 두 사람이 벽에 노란 단열재를 붙이고 고정한다. 아래 발판에서는 한 사람이 다음 판을 들고 걸어간다. 왼쪽 벽에는 새로 단 창과 둘레의 검은 기밀 테이프가 보인다.'
	}
};

/** Over the list of the partners' own names. */
export const NAMES = {
	id: 'partners-names',
	head: '협력 기관',
	lead: ['사업단의 수업과 실습을', '함께 만드는', '지역의 기관입니다.']
};

export const LAST = {
	title: { d: ['저마다의 일이 한 건물에서 만납니다'], p: ['저마다의 일이', '한 건물에서 만납니다'] } satisfies Lines,
	alt: '같은 자리에서 본 저녁, 다 고친 건물. 밝은 벽의 창마다 불이 켜지고, 긴 처마 아래 1층에는 책장과 긴 탁자가 보인다. 한 사람이 경사로를 올라와 현관문을 연다.',
	next: [
		{ label: '비교과 프로그램 보기', path: 'curriculum/programs/' },
		{ label: '찾아오는 길', path: 'about/location/' }
	]
};
