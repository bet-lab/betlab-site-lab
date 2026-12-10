// Wording written for this study, in both languages. None of it is the lab's own text yet: see
// notes/site.md for what is proposed here and what comes from the lab's record (facts.ts).
// Menu names and the names of research areas stay in English on the Korean version.
import type { Lang, Text, TopicId } from './topics.js';

export const menu = [
	{ id: 'research', name: 'Research', path: 'research/' },
	{ id: 'publications', name: 'Publications', path: 'publications/' },
	{ id: 'software', name: 'Software', path: 'software/' },
	{ id: 'people', name: 'People', path: 'people/' },
	{ id: 'news', name: 'News & Blog', path: 'news/' }
] as const;
export type MenuId = (typeof menu)[number]['id'] | 'contact' | 'home';

export const ways = [
	{
		id: 'students',
		path: 'contact/students/',
		name: 'Prospective students',
		title: { en: 'Graduate study in the lab', ko: '대학원 진학 안내' },
		about: {
			en: "For students considering a master's or doctoral degree with us.",
			ko: '석사 · 박사 과정 진학을 생각하는 학생을 위한 안내입니다.'
		},
		ask: {
			en: ['Your CV', 'Your transcript', 'The research areas you want to work on'],
			ko: ['이력서', '성적증명서', '연구하고 싶은 분야']
		},
		cta: { en: 'Email about graduate study', ko: '대학원 진학 문의 메일 쓰기' },
		subject: 'Graduate study',
		hue: 214
	},
	{
		id: 'collaboration',
		path: 'contact/collaboration/',
		name: 'Collaboration',
		title: { en: 'Industry and research partnerships', ko: '기업 · 연구 협업' },
		about: {
			en: 'For companies, public agencies, and research groups that want to work with the lab.',
			ko: '연구실과 함께 일하려는 기업, 공공기관, 연구 그룹을 위한 안내입니다.'
		},
		ask: {
			en: ['Your organization', 'The problem you want to solve', 'Your timeline'],
			ko: ['소속 기관', '풀고 싶은 문제', '일정']
		},
		cta: { en: 'Email about collaboration', ko: '협업 문의 메일 쓰기' },
		subject: 'Collaboration',
		hue: 28
	}
] as const;
export type Way = (typeof ways)[number];

export const t = {
	siteTitle: { en: 'betlab · Building Energy Technology lab', ko: 'betlab · 건물에너지기술 연구실' },
	siteAbout: {
		en: 'Building Energy Technology lab at Chonnam National University: research on energy and the environment in buildings and cities.',
		ko: '전남대학교 건물에너지기술 연구실. 건물과 도시의 에너지 · 환경을 연구합니다.'
	},
	home: { en: 'betlab, home', ko: 'betlab, 처음으로' },
	skip: { en: 'Skip to content', ko: '본문으로 건너뛰기' },
	menuButton: { en: 'Menu', ko: '메뉴' },
	close: { en: 'Close', ko: '닫기' },
	language: { en: 'Language', ko: '언어' },
	contact: { en: 'Contact', ko: 'Contact' },

	panelHead: { en: 'Research for buildings, energy systems, and cities', ko: '건물, 에너지 시스템, 도시를 위한 연구' },
	allAreas: { en: 'All research areas', ko: '연구 분야 전체' },

	heroTitle: { en: 'Energy research for buildings and cities', ko: '건물과 도시를 위한 에너지 연구' },
	heroLead: {
		en: 'We study how to keep the built environment comfortable and safe with less energy, bringing building physics and data science together.',
		ko: '건축 환경을 더 적은 에너지로 쾌적하고 안전하게 유지하는 방법을, 건물 물리와 데이터 사이언스를 함께 써서 연구합니다.'
	},
	areas: { en: 'Research areas', ko: '연구 분야' },
	previous: { en: 'Previous', ko: '이전' },
	next: { en: 'Next', ko: '다음' },
	recentPapers: { en: 'Recent publications', ko: '최근 논문' },
	allPapers: { en: 'All publications', ko: '논문 전체' },
	latestNews: { en: 'News', ko: '소식' },
	allNews: { en: 'All news and posts', ko: '소식 · 글 전체' },
	openSource: { en: 'Open-source software', ko: '오픈소스 소프트웨어' },
	allSoftware: { en: 'All software', ko: '소프트웨어 전체' },

	researchLead: { en: 'Methods and systems for buildings, energy, and cities.', ko: '건물, 에너지, 도시를 위한 방법과 시스템.' },
	moreAreas: { en: 'More research areas', ko: '다른 연구 분야' },
	inThisArea: { en: 'Publications in this area', ko: '이 분야의 논문' },
	allInArea: { en: 'All publications in this area', ko: '이 분야의 논문 전체' },
	softwareInArea: { en: 'Software in this area', ko: '이 분야의 소프트웨어' },
	relatedPapers: { en: 'Related publications', ko: '관련 논문' },

	pubsLead: {
		en: 'Journal papers, conference papers, and other writing from the lab.',
		ko: '연구실의 학술지 논문, 학술대회 논문, 그 밖의 글.'
	},
	allTopics: { en: 'All areas', ko: '전체 분야' },
	types: {
		all: { en: 'All', ko: '전체' },
		journal: { en: 'Journal', ko: '학술지' },
		conference: { en: 'Conference', ko: '학술대회' },
		other: { en: 'Other', ko: '기타' }
	},
	filterArea: { en: 'Research area', ko: '연구 분야' },
	filterType: { en: 'Type', ko: '종류' },
	/** the parts of a publication list, in their order */
	pubKinds: {
		journal: { en: 'Journal Articles', ko: '학술지 논문' },
		conference: { en: 'Conference Papers', ko: '학술대회 논문' },
		other: { en: 'Other Publications', ko: '기타' }
	},
	pubKindsNav: { en: 'Kinds of publication', ko: '논문의 갈래' },
	count: { en: (n: number) => `${n} publication${n === 1 ? '' : 's'}`, ko: (n: number) => `논문 ${n}편` },
	none: { en: 'Nothing matches these filters.', ko: '이 조건에 맞는 항목이 없습니다.' },

	softwareLead: {
		en: 'Tools the lab builds for its research and releases as open source on GitHub.',
		ko: '연구에 쓰려고 만들고 GitHub에 오픈소스로 공개한 도구.'
	},
	docs: { en: 'Documentation', ko: '문서' },
	code: { en: 'Code on GitHub', ko: 'GitHub의 코드' },
	datasets: { en: 'Datasets', ko: '데이터셋' },
	organization: { en: 'The lab on GitHub', ko: 'GitHub의 연구실' },
	datasetsLead: {
		en: 'Measurements the lab has published for others to use.',
		ko: '다른 연구자가 쓸 수 있게 공개한 측정 자료.'
	},

	leaderHead: { en: 'Group leader', ko: '지도교수' },
	education: { en: 'Education', ko: '학력' },
	teaching: { en: 'Teaching', ko: '강의' },
	undergraduate: { en: 'Undergraduate courses', ko: '학부 과목' },
	graduate: { en: 'Graduate courses', ko: '대학원 과목' },
	groups: {
		graduate: { en: 'Graduate students', ko: '대학원생' },
		undergraduate: { en: 'Undergraduate students', ko: '학부생' }
	},
	interest: { en: 'Research interest', ko: '관심 연구' },
	aboutLab: { en: 'The lab', ko: '연구실' },
	members: { en: 'Members', ko: '구성원' },

	newsLead: {
		en: 'What the lab has been doing, and notes on the tools we build along the way.',
		ko: '연구실의 소식과, 연구하며 만든 도구에 대한 글.'
	},
	kinds: {
		all: { en: 'All', ko: 'All' },
		news: { en: 'News', ko: 'News' },
		blog: { en: 'Blog', ko: 'Blog' }
	},
	newsKinds: {
		conference: { en: 'Conference', ko: '학술대회' },
		activity: { en: 'Activity', ko: '활동' },
		award: { en: 'Award', ko: '수상' },
		blog: { en: 'Blog', ko: 'Blog' }
	},
	show: { en: 'Show', ko: '보기' },
	allPosts: { en: 'All news and posts', ko: '소식 · 글 전체' },
	aboutTool: { en: 'The tool', ko: '도구' },
	morePosts: { en: 'More posts', ko: '다른 글' },

	include: { en: 'Include in your message', ko: '메일에 넣을 것' },
	visit: { en: 'Visit', ko: '오시는 길' },
	email: { en: 'Email', ko: '메일' },
	phone: { en: 'Phone', ko: '전화' },
	otherWay: { en: 'Writing about something else?', ko: '다른 일로 연락하시나요?' },
	fitHead: { en: 'The lab is a good fit for students who', ko: '이런 학생에게 맞는 연구실입니다' },
	disciplines: { en: 'What the research draws on', ko: '연구에 쓰는 지식' },
	tools: { en: 'Tools we work with', ko: '쓰는 도구' },
	recentWork: { en: 'Recent work with other groups', ko: '최근의 공동 연구' },
	collabLead: {
		en: 'We work with companies, public agencies, and research groups on problems in building energy systems, from field tests and modeling to forecasting and control.',
		ko: '건물 에너지 시스템의 문제를 기업, 공공기관, 연구 그룹과 함께 풉니다. 현장 시험과 모델링에서 예측과 제어까지 다룹니다.'
	},

	footLine: { en: 'School of Architecture, Chonnam National University', ko: '전남대학교 건축학부' },
	rights: { en: '© 2026 betlab', ko: '© 2026 betlab' }
} as const;

/** Three short statements under an area's opening, where the area has no longer piece yet. */
export const approach: Partial<Record<TopicId, { head: Text; body: Text }[]>> = {
	probabilistic: [
		{
			head: { en: 'Estimate', ko: '추정' },
			body: {
				en: 'Bayesian inference turns field tests and sensor data into parameters with stated uncertainty.',
				ko: '베이지안 추론으로 현장 시험과 센서 데이터에서 불확실성이 명시된 파라미터를 얻습니다.'
			}
		},
		{
			head: { en: 'Quantify', ko: '정량화' },
			body: {
				en: 'Sensitivity analysis shows which inputs move a result, and by how much.',
				ko: '민감도 분석으로 어떤 입력이 결과를 얼마나 움직이는지 봅니다.'
			}
		},
		{
			head: { en: 'Decide', ko: '결정' },
			body: {
				en: 'Design, control, and retrofit options are compared by probability instead of a single number.',
				ko: '설계 · 제어 · 리트로핏의 대안을 하나의 수가 아니라 확률로 견줍니다.'
			}
		}
	],
	renewable: [
		{
			head: { en: 'Test', ko: '시험' },
			body: {
				en: 'Thermal response and thermal performance tests read the ground before a system is built.',
				ko: '열응답 시험과 열성능 시험으로 시스템을 짓기 전에 지반을 읽습니다.'
			}
		},
		{
			head: { en: 'Design', ko: '설계' },
			body: {
				en: 'Borehole heat exchangers, energy walls, and multi-source heat pump systems are sized against that reading.',
				ko: '그 값에 맞춰 지중 열교환기, 에너지 월, 복합 열원 히트펌프 시스템의 규모를 정합니다.'
			}
		},
		{
			head: { en: 'Operate', ko: '운전' },
			body: {
				en: 'Operation chooses among heat sources as ground temperature and load change.',
				ko: '지중 온도와 부하가 바뀌는 데 맞춰 열원을 골라 운전합니다.'
			}
		}
	],
	environment: [
		{
			head: { en: 'Comfort', ko: '쾌적' },
			body: {
				en: 'Models of thermal sensation that account for how people differ, and how one person differs from hour to hour.',
				ko: '사람마다, 그리고 한 사람 안에서도 시간마다 달라지는 온열감을 반영한 모델을 만듭니다.'
			}
		},
		{
			head: { en: 'Ventilation', ko: '환기' },
			body: {
				en: 'Natural ventilation and double-skin facades, with their parameters estimated from measurement.',
				ko: '자연환기와 이중외피를 다루고, 그 파라미터를 측정에서 추정합니다.'
			}
		},
		{
			head: { en: 'Wind', ko: '바람' },
			body: {
				en: 'The wind people meet at street level, assessed as a probability.',
				ko: '보행자가 거리에서 만나는 바람을 확률로 평가합니다.'
			}
		}
	]
};

/** Technical writing outside the research itself: each post introduces a tool the lab has released.
 *  The title and the one-line summary are written here; the post's text is the tool's own README
 *  (facts.ts). */
/** The label a news item is listed under. The lab's news carries no labels; this reads one from
 *  the title. */
export type NewsKind = 'conference' | 'activity' | 'award';
export const kindOf = (title: string): NewsKind => (/\baward\b/i.test(title) ? 'award' : /\bconference\b/i.test(title) ? 'conference' : 'activity');

export type Post = { slug: string; date: string; title: string; about: string; repo: string };
export const posts: Post[] = [
	{
		slug: 'tmhp-thermodynamic-models-for-heat-pumps',
		date: '2026-07-01',
		title: 'TMHP: thermodynamic models for heat pumps',
		about: 'Cycle-resolved heat pump models that run in Python, inside EnergyPlus, and as FMUs.',
		repo: 'TMHP'
	},
	{
		slug: 'checking-every-reference-in-a-bibtex-file',
		date: '2026-01-05',
		title: 'Checking every reference in a BibTeX file',
		about: 'reference-validator compares each entry with the public record before a manuscript goes out.',
		repo: 'reference-validator'
	},
	{
		slug: 'deeptimeseries-time-series-forecasting-on-pytorch',
		date: '2022-03-15',
		title: 'DeepTimeSeries: time series forecasting on PyTorch',
		about: 'A framework for designing deep learning models for time series, with common models built in.',
		repo: 'DeepTimeSeries'
	}
];
export const postBySlug = (slug: string) => posts.find((p) => p.slug === slug);

export const tx = (text: Text, lang: Lang) => text[lang];
