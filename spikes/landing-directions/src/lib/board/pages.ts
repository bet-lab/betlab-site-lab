// What the pages of a study built as a whole site are called on the board: by project, or by study for one whose menu
// is its own, and by path below the study, in the order of its menu.
const names: Record<string, Record<string, string>> = {
	betlab: {
		research: 'Research',
		publications: 'Publications',
		software: 'Software',
		people: 'People',
		news: 'News & Blog',
		contact: 'Contact',
		'contact/students': 'Contact · 예비 학생',
		'contact/collaboration': 'Contact · 협업'
	},
	dartwork: {
		about: 'About',
		works: 'Works',
		products: 'Products',
		books: 'Books',
		blog: 'Blog',
		news: 'News',
		careers: 'Careers',
		contact: 'Contact'
	},
	'gr-cnu': {
		about: '사업단 소개',
		gr: '그린리모델링이란?',
		'about/partners': '함께하는 기관',
		'about/location': '찾아오는 길',
		curriculum: '이수 체계',
		'curriculum/courses': '교과목',
		'curriculum/programs': '비교과 프로그램',
		apply: '모집 안내',
		'apply/scholarship': '장학 제도',
		faq: '자주 묻는 질문',
		'news/notices': '공지',
		'news/stories': '뉴스',
		activity: '활동 사진',
		login: '로그인',
		portal: '과정생 포털'
	},
	'gr-cnu/e1-drawn': {
		about: '사업단 소개',
		gr: '그린리모델링이란?',
		curriculum: '교육과정',
		news: '소식',
		'news/notices': '공지',
		'news/stories': '뉴스',
		activity: '활동',
		apply: '지원 안내',
		faq: '자주 묻는 질문',
		login: '로그인',
		portal: '과정생 포털',
		'portal/board': '과정생 게시판'
	}
};

/** The named pages of a study, of those it has, in the order of its menu. */
export function namedPages(project: string, slug: string, paths: string[]): { path: string; name: string }[] {
	return Object.entries(names[`${project}/${slug}`] ?? names[project] ?? {})
		.filter(([path]) => paths.includes(path))
		.map(([path, name]) => ({ path, name }));
}
