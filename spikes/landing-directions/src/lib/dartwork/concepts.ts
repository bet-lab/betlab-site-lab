// What each of dartwork's studies is, for the board's 시안 and 비교 tabs: its name, its line and its elements in
// scroll order, by round (the board's route passes the list). Everything is read from directions.ts and the
// elements, so a new study needs no line here; a new round needs its title (roundTitle).
import type { Concept, ConceptGroup } from '../compare/concepts.js';
import { dartwork } from '../board/projects/dartwork.js';

const { studies, studyBySlug, boardElements, rounds } = dartwork.data;

/** "name — line" (directions.ts nameKo) as its two parts. */
function parts(nameKo: string): [string, string] {
	const i = nameKo.indexOf(' — ');
	return i < 0 ? [nameKo, ''] : [nameKo.slice(0, i), nameKo.slice(i + 3)];
}

// Board order (the 시안 tab's), so a study sits in the same place on every tab.
const concepts: Concept[] = studies.map((s) => {
	const [name, line] = parts(s.nameKo);
	const original = s.revises ? studyBySlug.get(s.revises) : undefined;
	return {
		id: s.label,
		slug: s.slug,
		round: s.round as Concept['round'],
		status: original ? `${s.round}차 수정판` : `${s.round}차`,
		// A revision carries its original's name; its line says what it changed.
		title: original ? parts(original.nameKo)[0] : name,
		story: line || name,
		flow: boardElements
			.filter((e) => e.study === s.slug)
			.sort((a, b) => a.at - b.at)
			.map((e) => e.title)
	};
});

const roundTitle: Record<number, string> = {
	7: '7차 — 랜딩부터 속 페이지까지 사이트 한 벌',
	6: '6차 — 첫 화면의 인상에서 출발한 세 방향과 그 수정판',
	5: '5차 — 실사 영상 위의 다섯 분야',
	4: '4차 — 3차의 수정판, 분야마다 따로 그린 대상',
	3: '3차 — 시안마다 새 효과 하나',
	2: '2차 — 한 장치가 스크롤 끝까지',
	1: '1차 — 첫 화면과 그 아래 페이지'
};

export const groups: ConceptGroup[] = rounds
	.map((r) => ({ title: roundTitle[r] ?? `${r}차`, items: concepts.filter((c) => c.round === r) }))
	.filter((g) => g.items.length > 0);
