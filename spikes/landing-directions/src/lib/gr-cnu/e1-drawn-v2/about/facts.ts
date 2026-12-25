// What the 사업단 소개 page says, in two halves: the words the public repo may hold (below), and the programme
// plan's own names and figures (the teachers, the statistics, the courses, the partners, the universities), read
// at build time from a file kept out of git (../private/about.json). Only what the page shows is kept in that
// file, since all of it goes into the page's script. Without it the page still builds, with the sections that
// need it left out.
import type { Lines } from '../walk/copy.js';

/** `teaches`: what they have taught of late, by the university's public timetable. */
export type Member = { major: string; name: string; title: string; fields: string[]; teaches?: string[]; director?: boolean };
export type Private = {
	stats: { label: string; note: string; source: string; items: { region: string; value: number }[] };
	/** what the member marked `director` is called */
	director: { role: string };
	faculty: Member[];
	strategies: {
		education: { openCourses: string[] };
		industry: { partners: string[] };
		global: { universities: string[] };
	};
};

const found = import.meta.glob<Private>('../private/about.json', { eager: true, import: 'default' });
/** The plan's names and figures, or null when this checkout does not have them. */
export const PRIVATE: Private | null = Object.values(found)[0] ?? null;

/** The words the public repo may hold: what the programme is, why, its aim, the education it aims at. */
export const ABOUT = {
	lead: '전남대학교 건축학부의 그린리모델링 인재양성 사업단입니다. 건축공학전공과 건축 · 도시설계전공이 함께, 오래된 건물을 고쳐 에너지 사용과 탄소 배출을 줄일 전문가를 기릅니다.',

	why: {
		head: '사업단이 생긴 까닭',
		/** the aim the country has set, the region's old homes, and who there is to mend them */
		lines: [
			'2050 탄소중립을 이루려면 이미 지어진 건물의 에너지 효율을 높여야 합니다.',
			'광주와 전남은 지은 지 30년이 넘은 주택이 절반을 넘습니다.',
			'그러나 이 일을 맡을 산업과 전문 인력은 수도권에 몰려 있습니다.'
		],
		then: '그래서 지역의 건물과 도시를 잘 알고 바로 일할 수 있는 전문가를 지역에서 기릅니다.'
	},

	vision: {
		/** the programme's aim in its plan's words, broken as the landing ends on it */
		title: { d: ['탄소중립 건축의', '기술과 공간을 잇는', '융합 전문가 양성'], p: ['탄소중립 건축의', '기술과 공간을 잇는', '융합 전문가 양성'] } as Lines,
		personHead: '인재상',
		person: '건축공학의 기술과 건축 · 도시설계의 공간 설계 역량을 아우르는 융합적 사고력과 문제 해결 역량을 갖춘 실무형 전문가'
	},

	/** the plan's three strategies, under its own names */
	strategies: {
		head: '지향하는 교육',
		items: [
			{ key: '교육 혁신', head: '두 전공이 한 건물을 함께 다룹니다' },
			{ key: '산학 연계', head: '지역의 기관 · 기업과 함께 가르칩니다' },
			{ key: '글로벌 역량', head: '세계의 연구와 만납니다' }
		]
	},

	facultyHead: '교수진',
	facultyLead: '건축공학전공과 건축 · 도시설계전공의 전임교원이 함께 가르칩니다. 구조와 재료, 시공, 환경과 설비, 에너지, 건축 계획과 설계, 도시와 역사까지 한 건물의 모든 켜를 맡습니다.'
};
