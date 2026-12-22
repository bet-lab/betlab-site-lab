// The words the 「소개」 pages' other heads and bodies add to pages.ts. Every one is a part of a line
// pages.ts already says, set where a drawing or a sheet needs it: the four ways told by the time or
// place each one's own line names, and the school's office, map and homepage told as the steps of a visit.
// No name, number or date is added.

/** A pair joined by a middle dot (기후 · 에너지) held on one line, so no line starts with the dot; and a verb held
 * with the 않 / 못 that turns it (보지 않고), so the two never part at a line's end. */
export const bind = (text: string) => text.replaceAll(' · ', ' · ').replace(/지 (않|못)/g, '지 $1');

/** A paragraph cut into its sentences, so each can start on its own line on a wide screen. */
export const sentences = (text: string) => bind(text).split(/(?<=[.?!])\s+/);

/**
 * The four ways (PARTNERS.ways), in the order a student meets them going out of the classroom, each with
 * the time or place its own line names and an activity picture of the kind of work it is.
 */
export const WAYS_FLOW = [
	{ name: '현장 견학', when: '학기 중', photo: 'a10' },
	{ name: '종합설계 공동 지도', when: '종합설계 수업', photo: 'a01' },
	{ name: '지역 협력 프로젝트', when: '실제 사업 대상지', photo: 'a12' },
	{ name: '인턴십', when: '방학 동안', photo: 'a11' }
];

/**
 * The four kinds of place (PARTNERS.kinds), each marked in pencil on the one renovation site of the
 * news picture n2 (1200 × 800): the old public building, the neighbourhood behind it, the window the
 * plan set into the new wall, the boards being fixed. A loop: centre, radii, a slight turn.
 */
export const SITE_MARKS: { kind: string; loop: [number, number, number, number, number]; tag: [number, number] }[] = [
	{ kind: '그린리모델링 지원 기관', loop: [1000, 190, 82, 118, -8], tag: [1068, 84] },
	{ kind: '지역 기후 · 에너지 기관', loop: [196, 410, 60, 132, 4], tag: [236, 286] },
	{ kind: '설계사무소', loop: [588, 396, 168, 300, 2], tag: [708, 122] },
	{ kind: '건설사', loop: [338, 610, 76, 150, -4], tag: [392, 474] }
];

/** Where each kind of place lies around the school on the drawn rings (1200 × 540), and which side its words take. */
export const AROUND: { kind: string; at: [number, number]; side: 'l' | 'r' }[] = [
	{ kind: '그린리모델링 지원 기관', at: [404, 150], side: 'l' },
	{ kind: '지역 기후 · 에너지 기관', at: [812, 128], side: 'r' },
	{ kind: '설계사무소', at: [446, 404], side: 'l' },
	{ kind: '건설사', at: [790, 392], side: 'r' }
];

/** A visit, in the order to take it: call first (LOCATION.visit), find the place, then the school's own pages. */
export const VISIT_STEPS = ['먼저 연락하기', '위치 확인하기', '학부 알아보기'];
