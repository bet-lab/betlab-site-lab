// What the 사업단 소개 page says, for every candidate of it. Two halves: the words the public repo may hold
// (below), and the programme plan's own names, figures and records (faculty, statistics, seminars, awards,
// research, the rooms and tools), read at build time from a file kept out of git (../private/about.json).
// Without that file the page still builds, with the sections that need it left out.
import type { Lines } from '../walk/copy.js';

export type Member = { major: string; name: string; title: string; fields: string[]; teaches?: string[]; director?: boolean };
export type Private = {
	goal: string;
	stats: { label: string; note: string; source: string; items: { region: string; value: number }[] };
	director: { name: string; title: string; role: string; major: string };
	faculty: Member[];
	strategies: {
		education: { openCourses: string[]; allFaculty: string };
		industry: { partners: string[]; note: string };
		global: { universities: string[]; cadence: string };
	};
	seminars: { year: number; kind: string; title: string; by: string; host?: string }[];
	awards: { year: number; title: string; theme: string }[];
	research: { title: string; funder: string; period: string; role: string }[];
	transfers: { title: string; to: string }[];
	patent: { no: string; title: string };
	track: { year: string; title: string; detail: string }[];
	facilities: {
		building: string;
		rooms: string[];
		studio: string;
		shop: string;
		fab: string[];
		software: { name: string; use: string }[];
		library: string;
	};
};

const found = import.meta.glob<Private>('../private/about.json', { eager: true, import: 'default' });
/** The plan's names and figures, or null when this checkout does not have them. */
export const PRIVATE: Private | null = Object.values(found)[0] ?? null;

const same = (...l: string[]): Lines => ({ d: l, p: l });

/** The words the public repo may hold: what the programme is, why, its aim, the education it aims at. */
export const ABOUT = {
	title: same('사업단 소개'),
	lead: '전남대학교 건축학부의 그린리모델링 인재양성 사업단입니다. 건축공학전공과 건축 · 도시설계전공이 함께, 오래된 건물을 고쳐 에너지 사용과 탄소 배출을 줄일 전문가를 기릅니다.',

	why: {
		head: '사업단이 생긴 까닭',
		lines: [
			{ key: '탄소중립', line: '2050 탄소중립을 이루려면 이미 지어진 건물의 에너지 효율을 높여야 합니다.' },
			{ key: '낡은 건물', line: '광주와 전남은 지은 지 30년이 넘은 주택이 절반을 넘습니다.' },
			{ key: '사람', line: '그러나 이 일을 맡을 산업과 전문 인력은 수도권에 몰려 있습니다.' }
		],
		then: {
			d: ['그래서 지역의 건물과 도시를 잘 알고', '바로 일할 수 있는 전문가를 지역에서 기릅니다.'],
			p: ['그래서 지역의 건물과', '도시를 잘 알고', '바로 일할 수 있는 전문가를', '지역에서 기릅니다.']
		} as Lines
	},

	vision: {
		head: '비전',
		/** the programme's aim in its plan's words, broken as the landing ends on it */
		title: { d: ['탄소중립 건축의', '기술과 공간을 잇는', '융합 전문가 양성'], p: ['탄소중립 건축의', '기술과 공간을 잇는', '융합 전문가 양성'] } as Lines,
		personHead: '인재상',
		person: '건축공학의 기술과 건축 · 도시설계의 공간 설계 역량을 아우르는 융합적 사고력과 문제 해결 역량을 갖춘 실무형 전문가'
	},

	/** the plan's three strategies, under its own names */
	strategies: {
		head: '지향하는 교육',
		items: [
			{
				key: '교육 혁신',
				head: '두 전공이 한 건물을 함께 다룹니다',
				line: '두 전공이 서로의 융합 교과를 듣고, 학부의 전임교원 모두가 교육에 참여합니다. 종합설계에서는 두 전공의 학생이 한 팀이 되어 같은 건물을 진단하고, 개선안을 설계하고, 비용과 성능을 비교하고, 공간의 재생을 제안합니다.'
			},
			{
				key: '산학 연계',
				head: '지역의 기관 · 기업과 함께 가르칩니다',
				line: '지역의 기후 · 에너지 기관과 기업이 교육에 함께합니다. 산업체 전문가가 멘토로 수업에 들어오고 종합설계의 최종 발표를 함께 심사하며, 학생은 인턴십과 산학 프로젝트로 실무를 쌓습니다.'
			},
			{
				key: '글로벌 역량',
				head: '세계의 연구와 만납니다',
				line: '탄소중립 건축을 이끄는 해외 대학의 연구자를 정기적으로 초청해 세미나를 열고, 국제 학술대회에서 연구를 발표하는 학생을 지원합니다.'
			}
		]
	},

	facultyHead: '교수진',
	facultyLead: '건축공학전공과 건축 · 도시설계전공의 전임교원이 함께 가르칩니다. 구조와 재료, 시공, 환경과 설비, 에너지, 건축 계획과 설계, 도시와 역사까지 한 건물의 모든 켜를 맡습니다.',

	recordHead: '쌓아 온 일',
	recordLead: '그린리모델링과 탄소중립 건축을 두고 학부가 열어 온 세미나와 특강, 학생들의 수상, 친환경 건축 연구와 기술이전입니다.',

	placeHead: '배우는 곳',
	placeLead: '건축학부 전용 건물에서 학년별 설계실을 24시간 열고, 모형제작실과 출력실의 정밀 가공 장비, 모델링 · 해석 · 에너지 분석 소프트웨어를 갖추고 있습니다.'
};
