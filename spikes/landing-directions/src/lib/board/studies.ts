// The project the board is showing, and its lists. A board page calls useProject(project) before it
// draws; until then (and on a page that never does) the project is betlab. The lists
// below are live bindings: a module that reads them when it runs (a component drawing, a function
// called) sees the project in use; a module-level value computed once from them does not — keep
// those per project (flow.ts) or tied to one project (compare/concepts.ts, specs-draft/specs.ts).
//
// Moving between boards of two projects is always a full page load (the board's links carry
// data-sveltekit-reload), so one page never shows two projects.
import type { ConceptGroup } from '../compare/concepts.js';
import type { BoardElement } from './types.js';
import type { BoardData, BoardEl, BoardProject, Study } from './data.js';
import { betlab } from './projects/betlab.js';

export type { BoardEl, BoardProject, Study };

export let project: BoardProject = betlab;
export let studies: Study[] = betlab.data.studies;
export let studyBySlug: Map<string, Study> = betlab.data.studyBySlug;
export let rounds: number[] = betlab.data.rounds;
export let boardElements: BoardEl[] = betlab.data.boardElements;
export let elementById: Map<string, BoardEl> = betlab.data.elementById;
/** What each round was about, and each study's short name, story and scenes (betlab: compare/concepts.ts). */
export let conceptGroups: ConceptGroup[] = [];

/** Show this project on the board (call before the board draws). */
export function useProject(p: BoardProject, groups: ConceptGroup[] = []) {
	conceptGroups = groups;
	if (p === project) return;
	const d: BoardData = p.data;
	project = p;
	studies = d.studies;
	studyBySlug = d.studyBySlug;
	rounds = d.rounds;
	boardElements = d.boardElements;
	elementById = d.elementById;
}

/** A request target whose element or study is no longer on the board (the study was removed). */
export function targetGone(id: string): boolean {
	// A style canvas of the common library is not the board's to judge.
	if (id.startsWith('taste:')) return false;
	return id.includes(':') ? !elementById.has(id) : !studyBySlug.has(id.split('@')[0]);
}

/** "S1v3-2" for an element id, the study label for a study id, the id itself otherwise. */
export function handleForId(id: string): string {
	const e = elementById.get(id);
	if (e) return e.handle;
	const s = studyBySlug.get(id);
	return s ? s.label.replace(/\s+/g, '') : id;
}

/** The project's folder (/<kind>/<project>/) seen from its board. */
export const ROOT = '../';
/** `root` is the project root relative to the page ('../' on a board one route below it). */
export const thumbOf = (e: Pick<BoardElement, 'study' | 'n'>, root = './') =>
	`${root}board/media/${e.study}-${e.n}.webp`;
