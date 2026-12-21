// The words this candidate adds to the page's own (../../about/facts.ts): the long line broken by hand,
// the three kinds of education told short, the names of their lists and links, and what each picture
// shows. No names or figures stand here: the programme's people, partners and statistics are read from the
// plan's file kept out of git, and a section that needs them is left out when the file is not there.
import type { Lines } from '../../walk/copy.js';

/** a space that does not break: between words that read as one */
const NB = ' ';
/** the page's own words with a pair joined by a middle dot (건축 · 도시설계) kept on one line */
export const tie = (s: string) => s.replaceAll(' · ', `${NB}·${NB}`);

/** the 인재상, in the plan's words (ABOUT.vision.person), broken where its meaning breaks */
export const PERSON: Lines = {
	d: [`건축공학의 기술과 건축${NB}·${NB}도시설계의`, '공간 설계 역량을 아우르는 융합적 사고력과', `문제${NB}해결 역량을 갖춘 실무형${NB}전문가`],
	p: [
		'건축공학의 기술과',
		`건축${NB}·${NB}도시설계의 공간 설계`,
		'역량을 아우르는',
		'융합적 사고력과',
		`문제${NB}해결 역량을 갖춘`,
		`실무형${NB}전문가`
	]
};

export type Pic = 'desk' | 'site' | 'seminar';
/** which of the plan's lists a kind of education shows under its words */
export type ListOf = 'courses' | 'partners' | 'universities';

/** The three kinds of education (ABOUT.strategies, by key), each told in two short sentences, with the
 * picture over it, the list under it and the page it leads to. */
export const TEACH: Record<string, { line: string; pic: Pic; alt: string; list: { of: ListOf; head: string }; link: { label: string; path: string } }> = {
	'교육 혁신': {
		line: `두 전공의 학생이 한 팀이 되어 같은 건물을 진단하고, 개선안을 설계하고, 공간의 재생을 제안합니다.`,
		pic: 'desk',
		alt: '해 질 녘 설계실의 책상. 트레이싱지에 그린 벽과 창의 단면 옆에 열화상 사진이 놓여 있고, 두 사람의 손이 같은 창을 짚는다.',
		list: { of: 'courses', head: '두 전공이 함께 듣는 융합 교과' },
		link: { label: '이수 체계 살펴보기', path: 'curriculum/' }
	},
	'산학 연계': {
		line: `산업체 전문가가 멘토로 수업에 들어오고 종합설계의 최종 발표를 함께 심사합니다. 학생은 인턴십과 산학 프로젝트로 실무를 쌓습니다.`,
		pic: 'site',
		alt: '고치는 중인 건물 외벽의 비계 위. 장갑 낀 손이 새 단열재와 창틀이 만나는 자리를 가리키고, 다른 손은 그 자리의 단면도를 든다.',
		list: { of: 'partners', head: '함께하는 기관' },
		link: { label: '함께하는 기관 보기', path: 'about/partners/' }
	},
	'글로벌 역량': {
		line: `해외 대학의 연구자를 정기적으로 초청해 세미나를 열고, 국제 학술대회에서 연구를 발표하는 학생을 지원합니다.`,
		pic: 'seminar',
		alt: '해 질 녘 학술대회의 포스터 전시장. 회색 게시판에 붙인 연구 포스터에 낡은 콘크리트 건물 외벽의 열화상과 벽 단면도, 그래프 두 개가 실려 있고, 등을 보인 한 사람이 손을 뻗어 열화상에서 주황으로 번진 창틀을 가리킨다. 뒤로 키 큰 창 너머 남색 하늘이 보인다.',
		list: { of: 'universities', head: '초청하는 해외 대학' },
		link: { label: '비교과 프로그램 보기', path: 'curriculum/programs/' }
	}
};

/** The pictures of the first two sections, from the landing's walk. */
export const SEEN = {
	vision: '해 질 녘, 고쳐 지은 비탈의 동네. 지붕에 태양광 패널이 얹혔고 넓어진 창마다 불이 켜졌다.',
	why: '비탈을 따라 오래된 다세대주택과 단독주택이 모인 동네. 해가 지기 전, 빛바랜 타일 벽과 파란 함석지붕이 그대로다.'
};

export const STATS_UNIT = '%';
export const FACULTY = { teaches: '맡는 교과' };
export const NEXT = { head: '이어서 보기', paths: ['curriculum/', 'apply/'] };
