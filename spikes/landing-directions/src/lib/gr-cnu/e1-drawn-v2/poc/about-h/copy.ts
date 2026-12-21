// 사업단 소개, walked on from where the landing ends. The landing closes on the studio window at dusk with the
// programme's aim on its paper; this page opens on that same window and walks a few steps further: out over
// the old neighbourhood (why), into the three kinds of teaching the programme aims at, and back over the same
// neighbourhood once it is mended, where the person it raises is named. Under the walk, the people who teach.
//
// Every word is the page's own (../../about/facts.ts) or put together from it here. The names and figures —
// courses, partners, universities, the statistics, the faculty — are read from PRIVATE at build time and never
// written in this file; without them each scene says its words from ABOUT alone.
import { ABOUT, PRIVATE } from '../../about/facts.js';
import type { Lines } from '../../walk/copy.js';
import { walk } from '../../site.js';
import { asset } from '$app/paths';

const file = asset as unknown as (path: string) => string;
/** This candidate's own pictures (not in the repository; see the work folder's MEDIA.md). */
export const mine = (name: string) => file(`/sites/gr-cnu/e1-drawn-v2/media/about/h/${name}`);

/** A no-break space, so a name or a two-word term stays on one line. */
const nb = (s: string) => s.replaceAll(' ', '\u00a0');
/** Names in a row: each on one line, the dot after a name staying with it. */
const list = (xs: string[]) => xs.map(nb).join('\u00a0· ');
/**
 * A paragraph kept from breaking where it should not: a pair joined by a dot (건축 · 도시설계) stays on one
 * line, and the closing verb (높여야 합니다, 몰려 있습니다) stays with the word before it.
 */
const keep = (s: string) => s.replaceAll(' · ', '\u00a0·\u00a0').replace(/ (합니다|있습니다)([.,])/g, '\u00a0$1$2');

/**
 * A sentence of facts.ts broken by hand into lines, by how many words each line takes: the words stay where
 * they are written. If the sentence has changed so the counts no longer add up, it stands on one line.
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

/** Where the words stand over the picture on a wide screen, and the ink they take there. */
export type Spot = 'wall' | 'top-left' | 'bottom-left' | 'right';
export type Ink = 'light' | 'dark';

export type Scene = {
	id: 'open' | 'why' | 'edu' | 'industry' | 'global' | 'person';
	/** the wide picture and the upright 4:5 one */
	d: string;
	p: string;
	/** across the wide picture, where `object-fit: cover` holds it (0 – 1) */
	fx: number;
	spot: Spot;
	ink: Ink;
	/** screens of scrolling the scene holds */
	len: number;
	/** where the camera drifts toward, as a share of the picture */
	toward: [number, number];
	/** the small name over the title: one word, or a section and its part */
	kicker?: [string] | [string, string];
	title: Lines;
	/** one short paragraph, or lines broken by hand */
	body: string | Lines;
	alt: string;
};

const S = ABOUT.strategies;
const P = PRIVATE?.strategies;

export const SCENES: Scene[] = [
	{
		id: 'open',
		d: walk('d/k0d.webp'),
		p: walk('p/k0d.webp'),
		fx: 0,
		spot: 'wall',
		ink: 'light',
		len: 0.75,
		toward: [0.6, 0.48],
		title: ABOUT.vision.title,
		body: keep(ABOUT.lead),
		alt: '해 질 녘의 설계실 창. 테이프로 붙인 트레이싱지 너머로 언덕 동네의 창마다 불이 켜졌고, 책상 위 스탠드의 주황 불빛이 창턱을 데운다.'
	},
	{
		id: 'why',
		d: walk('d/k6.webp'),
		p: walk('p/k6.webp'),
		fx: 0.5,
		spot: 'top-left',
		ink: 'light',
		len: 1.55,
		toward: [0.72, 0.62],
		kicker: [ABOUT.why.head],
		title: byWords(ABOUT.why.lines[1].line, [2, 5, 2], [2, 5, 2]),
		body: keep(`${ABOUT.why.lines[0].line} ${ABOUT.why.lines[2].line}`),
		alt: '해 질 녘의 언덕 동네. 붉은 기와를 인 타일 벽의 다세대 주택과 파란 금속 지붕의 낮은 집, 평지붕의 시멘트 건물들 사이로 은행나무가 섰고, 창마다 불이 켜진다. 그 위에 트레이싱지 한 장이 붙어 있다.'
	},
	{
		id: 'edu',
		d: mine('edu-d.webp'),
		p: mine('edu-p.webp'),
		fx: 0.5,
		spot: 'top-left',
		ink: 'light',
		len: 1.05,
		toward: [0.56, 0.66],
		kicker: [S.head, S.items[0].key],
		title: byWords(S.items[0].head, [6], [2, 4]),
		body: P
			? keep(`종합설계에서는 두 전공의 학생이 한 팀이 되어 같은 건물을 진단하고 개선안을 설계합니다. ${list(P.education.openCourses)} 같은 융합 교과는 두 전공 모두에 열려 있습니다.`)
			: keep(S.items[0].line),
		alt: '해 질 녘 설계실의 나무 책상. 왼쪽 손은 평면도 위에 겹친 트레이싱지에 연필로 벽 단면을 그리고, 오른쪽 손은 같은 집의 열화상 사진에서 주황으로 번진 발코니 끝을 짚는다. 둘 사이에 그 집의 흰 판지 모형과 켜진 스탠드가 있고, 창밖으로 언덕 동네의 불빛이 보인다.'
	},
	{
		id: 'industry',
		d: mine('field-d.webp'),
		p: mine('field-p.webp'),
		fx: 0.8,
		spot: 'right',
		ink: 'dark',
		len: 1.05,
		toward: [0.4, 0.7],
		kicker: [S.head, S.items[1].key],
		title: byWords(S.items[1].head, [4, 2], [4, 2]),
		body: P
			? keep(`${list(P.industry.partners)} 등 지역의 기후 · 에너지 기관과 기업이 교육에 함께합니다. 산업체 전문가가 멘토로 수업에 들어오고, 학생은 인턴십과 산학 프로젝트로 실무를 쌓습니다.`)
			: keep(S.items[1].line),
		alt: '늦가을 오후 볕이 드는 3층 보건소의 뒷벽. 층마다 매단 실외기와 엉킨 냉매관 앞 골목에서, 작업복 차림의 한 사람이 벽의 배관을 가리키고 옆의 학생이 클립보드에 받아 적는다. 둘 다 등을 보인다.'
	},
	{
		id: 'global',
		d: mine('global-d.webp'),
		p: mine('global-p.webp'),
		fx: 0.5,
		spot: 'top-left',
		ink: 'light',
		len: 1.05,
		toward: [0.62, 0.36],
		kicker: [S.head, S.items[2].key],
		title: byWords(S.items[2].head, [3], [3]),
		body: P
			? keep(`${list(P.global.universities)} 등 해외 대학의 연구자를 정기적으로 초청해 세미나를 열고, 국제 학술대회에서 연구를 발표하는 학생을 지원합니다.`)
			: keep(S.items[2].line),
		alt: '해 질 녘 학술대회의 포스터 전시장. 회색 게시판에 붙인 연구 포스터에 낡은 콘크리트 건물 외벽의 열화상과 벽 단면도, 그래프 두 개가 실려 있고, 등을 보인 한 사람이 손을 뻗어 열화상에서 주황으로 번진 창틀을 가리킨다. 뒤로 키 큰 창 너머 남색 하늘이 보인다.'
	},
	{
		id: 'person',
		d: walk('d/k6f.webp'),
		p: walk('p/k6f.webp'),
		fx: 0.5,
		spot: 'top-left',
		ink: 'light',
		len: 0.95,
		toward: [0.6, 0.56],
		kicker: [ABOUT.vision.personHead],
		title: byWords(ABOUT.vision.person, [5, 4, 6, 2], [2, 3, 4, 2, 4, 2]),
		// the two-line form on every screen: under an upright picture the title already takes six lines
		body: { d: ABOUT.why.then.d, p: ABOUT.why.then.d },
		alt: '해 질 녘, 고쳐진 같은 언덕 동네. 집들은 밝은 외단열 마감과 새 창으로 바뀌었고, 여러 지붕에 태양광 패널이 얹혔다. 오른쪽 건물 옥상에는 태양광 그늘막과 작은 정원이 섰고, 창마다 불이 켜진다.'
	}
];

/** The statistics on the sheet, said in words for a reader that does not see the drawing. */
export function statsSaid() {
	const s = PRIVATE?.stats;
	if (!s) return '';
	const items = s.items.map((i) => `${i.region} ${i.value}%`).join(', ');
	return `${s.label}: ${items}. ${s.note}, 출처 ${s.source}.`;
}

/** Under the walk: the people who teach, and the two pages a reader goes on to. */
export const BELOW = {
	head: ABOUT.facultyHead,
	lead: ABOUT.facultyLead,
	fieldsHead: '연구분야',
	teachesHead: '맡는 교과',
	next: [
		{ label: '교육과정 살펴보기', path: 'curriculum/' },
		{ label: '모집 안내 보기', path: 'apply/' }
	]
};
