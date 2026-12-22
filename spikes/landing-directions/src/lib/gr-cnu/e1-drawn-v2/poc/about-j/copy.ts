// What the page says. The words are the page's own (../../about/facts.ts), broken into lines by hand or put
// together shorter here; the names and figures — the statistics, the courses, the partners, the universities,
// the teachers — are read from PRIVATE at build time and stand nowhere in this file.
import { ABOUT, PRIVATE } from '../../about/facts.js';
import type { Lines } from '../../walk/copy.js';
import { asset } from '$app/paths';

const file = asset as unknown as (path: string) => string;
/** This candidate's own pictures (kept out of the repository). */
export const mine = (name: string) => file(`sites/gr-cnu/e1-drawn-v2/media/about/j/${name}.webp`);

const NB = '\u00a0';
/** Words read in one breath. */
const TIED = [
	'오래된 건물을 고쳐',
	'바로 일할 수 있는',
	'두 전공의 학생이',
	'한 팀이 되어',
	'같은 건물을',
	'융합 교과는',
	'교육에 함께합니다',
	'산업체 전문가가',
	'수업에 들어오고',
	'해외 대학의',
	'세미나를 열고',
	'국제 학술대회에서',
	'함께 가르칩니다',
	'건축 계획과 설계'
];
/** A pair joined by a dot (건축 · 도시설계), the words above and a closing verb with the word before it stay on one line. */
export const keep = (s: string) =>
	TIED.reduce((t, w) => t.replaceAll(w, w.replaceAll(' ', NB)), s.replaceAll(' · ', `${NB}·${NB}`)).replace(
		/ (합니다|있습니다|기릅니다|다룹니다|지원합니다|설계합니다|쌓습니다)([.,])/g,
		`${NB}$1$2`
	);
/** Names in a row: each on one line, the dot after a name staying with it. */
export const list = (xs: readonly string[]) => xs.map((x) => x.replaceAll(' ', NB)).join(`${NB}· `);

/**
 * A sentence of facts.ts broken by hand, by how many words each line takes, so the words stay where they are
 * written. If the sentence has changed and the counts no longer add up, it stands on one line.
 */
export function byWords(sentence: string, d: number[], p: number[]): Lines {
	const words = sentence.replace(/[.。]\s*$/, '').split(' ');
	const cut = (counts: number[]) => {
		if (counts.reduce((a, b) => a + b, 0) !== words.length) return [words.join(' ')];
		let at = 0;
		return counts.map((n) => words.slice(at, (at += n)).join(' '));
	};
	return { d: cut(d), p: cut(p) };
}

export const OPEN = {
	title: ABOUT.vision.title,
	lead: keep(ABOUT.lead),
	alt: {
		old: '해 질 녘, 언덕 동네 어귀의 오래된 3층 공공건물. 외벽에는 금이 가고 물 자국이 흘렀으며, 옥상에는 파란 물탱크가, 창 아래에는 실외기가 매달려 있다.',
		sheet: '건물 앞면 위에 트레이싱지 한 장이 붙어 있다. 종이 안에서는 같은 건물이 고친 모습으로 보인다. 밝은 외단열 외벽에 깊은 새 창이 나고, 지붕에는 태양광 패널이 얹히고, 1층은 길 쪽으로 넓게 열려 불이 켜졌다. 연필의 실선이 새로 만드는 것을, 점선이 걷어 내는 것을 짚는다.'
	}
};

export const WHY = {
	head: ABOUT.why.head,
	title: byWords(ABOUT.why.lines[1].line, [2, 5, 2], [2, 5, 2]),
	/** three sentences, each begun on a line of its own */
	body: [ABOUT.why.lines[0].line, ABOUT.why.lines[2].line, ABOUT.why.then.d.join(' ')].map(keep),
	alt: '해 질 녘의 언덕 동네. 낡은 시멘트 건물과 타일 벽의 다세대주택, 기와집이 비탈을 가득 메웠고, 가운데 은행나무 옆에 첫 장면의 3층 건물이 보인다.',
	half: '절반',
	all: '전체'
};

const S = ABOUT.strategies;
const P = PRIVATE?.strategies;

export type Lesson = { key: string; pic: 'desk' | 'site' | 'world'; head: Lines; line: string; alt: string; link: { label: string; path: string } };
/** The three kinds of education, each told in two short sentences under its picture. */
export const LESSONS: Lesson[] = [
	{
		key: S.items[0].key,
		pic: 'desk',
		head: byWords(S.items[0].head, [2, 4], [2, 4]),
		line: keep(
			`종합설계에서는 두 전공의 학생이 한 팀이 되어 같은 건물을 진단하고 개선안을 설계합니다.${P ? ` ${list(P.education.openCourses.slice(0, 3))} 같은 융합 교과는 두 전공 모두에 열려 있습니다.` : ''}`
		),
		alt: '스탠드를 켠 밤의 설계 책상. 첫 장면의 건물 사진 위에 트레이싱지를 겹쳐 한 손이 연필로 새 창을 그리고, 맞은편의 다른 손은 같은 건물의 열화상 사진에서 열이 새는 맨 위층 창가를 짚는다. 그 사이에 흰 건물 모형이 놓여 있다.',
		link: { label: '교과목 보기', path: 'curriculum/courses/' }
	},
	{
		key: S.items[1].key,
		pic: 'site',
		head: byWords(S.items[1].head, [6], [4, 2]),
		line: keep(
			`${P ? `${list(P.industry.partners)}${NB}등 지역의 기관과 기업이 교육에 함께합니다. ` : ''}산업체 전문가가 멘토로 수업에 들어오고, 학생은 인턴십과 산학 프로젝트로 실무를 쌓습니다.`
		),
		alt: '늦가을 오후, 고치는 중인 같은 건물의 옆벽. 비계 너머로 노란 단열재가 벽을 덮었고, 안전모를 쓴 두 사람이 등을 보이고 서서 한 사람은 벽을 가리키고 한 사람은 도면을 펼쳐 들었다.',
		link: { label: '함께하는 기관 보기', path: 'about/partners/' }
	},
	{
		key: S.items[2].key,
		pic: 'world',
		head: byWords(S.items[2].head, [3], [3]),
		line: keep(
			`${P ? `${list(P.global.universities)}${NB}등 ` : ''}해외 대학의 연구자를 정기적으로 초청해 세미나를 열고, 국제 학술대회에서 연구를 발표하는 학생을 지원합니다.`
		),
		alt: '저녁, 대학의 전시 공간. 회색 게시판에 같은 건물의 열화상과 고친 뒤의 사진이 나란히 붙어 있고, 한 사람의 손이 열화상에서 열이 새는 자리를 가리킨다.',
		link: { label: '비교과 프로그램 보기', path: 'curriculum/programs/' }
	}
];
export const TEACH = { head: S.head };

export const FACULTY = {
	head: ABOUT.facultyHead,
	lead: keep(ABOUT.facultyLead),
	fields: '연구분야',
	teaches: '교과',
	director: PRIVATE?.director.role ?? '',
	alt: '늦가을 오후, 고치는 중인 같은 건물. 왼쪽 옆면은 콘크리트 골조가 드러났고, 앞면은 단열재를 붙여 가는 벽과 테이프를 두른 새 창, 나무 틀을 짜 넣은 1층, 태양광 패널을 얹은 지붕이 차례로 보인다. 왼쪽에는 은행나무와 기와지붕의 옛 골목이 이어진다.'
};

export const PERSON = {
	head: ABOUT.vision.personHead,
	line: byWords(ABOUT.vision.person, [5, 4, 6, 2], [2, 3, 4, 2, 4, 2]),
	alt: '해 질 녘, 다 고친 같은 건물. 밝은 외벽의 깊은 창마다 불이 켜졌고, 지붕에는 태양광 패널이 얹혔으며, 1층의 넓은 창 안으로 책장과 긴 탁자가 보인다. 트레이싱지 두루마리를 팔에 낀 사람이 등을 보이고 서서 건물을 올려다본다.',
	next: [
		{ label: '교육과정 살펴보기', path: 'curriculum/' },
		{ label: '모집 안내 보기', path: 'apply/' }
	]
};
