// Draft: the spec of each study — type, colour, layout, motion, effects and technique — one JSON
// file per study in ./studies/<slug>.json (read from the study's code; the code wins where its note
// says otherwise). Term ids are from terms.ts, terms-proposed.ts, or a study file's own
// `proposedTerms`. Spans are in screens at 1440×900; `n` is the board element the step belongs to.
// One file per study so several people can write specs at once; `node scripts/specs-check.mjs`
// checks every file.
import { betlab } from '../board/projects/betlab.js';
import type { StudySpec, Term } from './types.js';

export type StudySpecFile = StudySpec & { proposedTerms?: Term[] };

const files = import.meta.glob<StudySpecFile>('./studies/*.json', { eager: true, import: 'default' });
const bySlug = new Map(Object.values(files).map((f) => [f.study, f]));

const strip = (f: StudySpecFile): StudySpec => {
	const { proposedTerms: _proposed, ...spec } = f;
	return spec;
};
// The specs are of betlab's studies (the 스펙 tab is betlab's).
const { studies } = betlab.data;
const onBoard = new Set(studies.map((s) => s.slug));

/** Specs of the studies on the board, in board order, then any study not on the board yet. */
export const specs: StudySpec[] = [
	...studies.flatMap((s) => {
		const f = bySlug.get(s.slug);
		return f ? [strip(f)] : [];
	}),
	...[...bySlug.values()].filter((f) => !onBoard.has(f.study)).map(strip)
];

/** True when the study is on the board (a spec can be written before its study is registered). */
export const isOnBoard = (slug: string) => onBoard.has(slug);

/** Terms proposed inside study files (kept apart until they are merged into the glossary). */
export const studyProposedTerms: Term[] = Object.values(files).flatMap((f) => f.proposedTerms ?? []);
