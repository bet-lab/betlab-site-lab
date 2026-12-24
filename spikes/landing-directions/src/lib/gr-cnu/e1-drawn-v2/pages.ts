// What the pages under 모집 say, and the address and the e-mail that several pages carry. The other pages have words of their
// own (copy.ts in about/ · gr/ · partners/ · location/ · curriculum/ · courses/ · programs/).
// The programme is told by its frame only: how students are chosen and how the grants follow the stages. No amount,
// credit count, course name, head count, person or partner is named here; those places are laid out to stand
// without them (사업단 소개 and 함께하는 기관 read their names from files kept out of git). The school's address and
// homepage are its public ones; the e-mail is the programme's own.
import type { Lines } from './walk/copy.js';

const same = (...l: string[]): Lines => ({ d: l, p: l });

// ── 소개 ───────────────────────────────────────────────────────────────────────────────────────

/** Where the programme is and how to reach it; 찾아오는 길 has the rest (location/copy.ts). */
export const LOCATION = {
	title: same('찾아오는 길'),
	address: ['전남광주통합특별시 북구', '용봉로 77'],
	/** The programme's one contact: it has no telephone. */
	mail: 'cnu.grplatform@gmail.com',
	home: { label: '건축학부 홈페이지', href: 'https://archi.jnu.ac.kr/archi/index.do' }
};

// ── 모집 ───────────────────────────────────────────────────────────────────────────────────────

export const RECRUIT = {
	title: same('모집 안내'),
	lead: '과정생은 회차마다 모집 공지로 뽑습니다. 지원 자격과 일정, 제출 서류는 그 회차의 모집 요강에 실립니다.',
	whoHead: '지원 자격',
	who: '건축학부의 두 전공, 건축공학전공과 건축 · 도시설계전공의 재학생이 지원할 수 있습니다.',
	whoMore: '학년과 이수 학점, 평점 기준은 회차마다 모집 요강에 적습니다.',
	stepsHead: '선발 절차',
	steps: [
		{ name: '모집 공지와 설명회', line: '학부 홈페이지와 이곳 공지에 요강을 올리고, 설명회를 엽니다.' },
		{ name: '서류', line: '학업계획서와 지원동기서로 그린리모델링에 대한 이해와 학업 역량을 봅니다.' },
		{ name: '면접', line: '진로 계획과 참여 의지, 두 전공을 잇는 역량을 발표로 듣습니다.' },
		{ name: '최종 선발', line: '서류와 면접을 함께 보고 뽑습니다. 결과는 지원할 때 남긴 연락처로 알립니다.' }
	],
	noticesHead: '모집 공지'
};

export const SCHOLARSHIP = {
	title: same('장학 제도'),
	lead: '장학은 한꺼번에 나누지 않고, 이수한 만큼 단계마다 받습니다. 교과 밖에서 거둔 성과에는 장려금이 따로 있습니다.',
	stepsHead: '이수 단계마다',
	steps: [
		{ name: '1단계', at: '기초', line: '그린리모델링 관련 교과를 정해진 학점만큼 이수하면 받습니다.' },
		{ name: '2단계', at: '심화', line: '심화 교과까지 학점이 쌓이면 받습니다.' },
		{ name: '3단계', at: '마무리', line: '심화 코어를 포함해 이수하고, 비교과 기준을 채우면 받습니다.' }
	],
	rulesHead: '인정과 심사',
	rules: [
		'관련 교과를 정해진 성적 이상으로 이수한 학점만 단계의 학점으로 셉니다.',
		'단계는 학기 말마다 장학생 관리위원회가 이수 증빙을 보고 정합니다.',
		'단계마다의 금액과 학점 기준은 회차의 모집 요강에 실립니다.'
	],
	bonusHead: '성과 장려금',
	bonusLine: '비교과에서 거둔 대외 성과에는 단계 장학과 별도로 장려금을 줍니다. 성과의 종류와 수준에 따라 정합니다.',
	bonus: ['공모전과 대회', '학회 발표', '논문 게재', '수상']
};
