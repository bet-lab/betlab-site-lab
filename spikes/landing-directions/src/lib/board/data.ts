// What a board shows for one project: its studies (built routes only) in board order, each original
// followed directly by its revisions, and the elements joined with their study. One board
// (view/Board.svelte) takes a project; studies.ts holds the one on screen.
import elsewhere from './elsewhere.json';
import { originalOf } from './lineage.js';
import type { TasteStatement } from './taste.js';
import { elementId, handleOf, type BoardElement, type ItemState, type Topic } from './types.js';

/** A study as a project lists it (betlab: src/lib/directions.ts). */
export type Direction = {
	slug: string;
	round: number;
	/** The day it was first built (YYYY-MM-DD). */
	made: string;
	/** The study it was built on (its slug), when that is not the version before it. */
	basis?: string;
	label: string;
	name: string;
	/** "What it is — in one line"; a revision's line says what it changed. */
	nameKo: string;
	primary?: string;
};

export type Study = {
	slug: string;
	label: string;
	name: string;
	nameKo: string;
	round: number;
	made: string;
	basis?: string;
	/** Slug of the study this one revises, when it is a revision ("-v2" …). */
	revises?: string;
};

export type BoardEl = BoardElement & {
	id: string;
	handle: string;
	round: number;
	label: string;
};

export type BoardData = {
	studies: Study[];
	studyBySlug: Map<string, Study>;
	/** Rounds that have a study, newest first. */
	rounds: number[];
	/** Elements of built studies, in board order (study order, then n). */
	boardElements: BoardEl[];
	elementById: Map<string, BoardEl>;
};

/** Studies that share one design language (betlab: board/styles.ts). */
export type StyleFamily = {
	id: string;
	/** Short Korean name the owner can say aloud. */
	title: string;
	/** One line: what the language looks like. */
	what: string;
	/** Element id whose thumbnail stands for the family. */
	cover: string;
};

/** A research theme of the project, as the 주제 filter names it. */
export type Theme = { id: Topic; title: string; what: string };

export type BoardProject = {
	/** The kind of work (the first part of the address: /sites/…). */
	kind: string;
	/** The project's id (the second part: /sites/betlab/…). Also the key its board state is kept under. */
	id: string;
	/** Shown in the board's header. */
	name: string;
	data: BoardData;
	/** Verdicts given in conversation, laid over the saved state (merge.ts). */
	seed: Record<string, ItemState>;
	/** Statements about the owner's taste for the board to confirm (older boards; exported with the board). */
	taste: TasteStatement[];
	/**
	 * What the 요소 tab sorts the elements by: the style families (each study in one, by slug) and
	 * the research themes, in the order the filters list them.
	 */
	sorting: { styles: StyleFamily[]; studyStyle: Record<string, string>; themes: Theme[] };
	/** The study the project settled on, and the day it did (YYYY-MM-DD): the 시안 and 비교 tabs start from it. */
	settled?: { slug: string; on: string };
	/** The tabs beyond 시안 that this project has the material for. */
	tabs: { elements: boolean; compare: boolean; specs: boolean };
	/**
	 * Browser-storage names. betlab keeps the names it had before projects, so what a browser saved
	 * then (a board kept without the server, the request basket, the last tab) is still read.
	 */
	storage: { board: string; basket: string; prefix: string };
};

/** The project's folder (/<kind>/<project>/) seen from its board. */
export const ROOT = '../';

/** Routes built under each project, as "<kind>/<project>/<slug>". */
const built = new Set(
	Object.keys(import.meta.glob('/src/routes/*/*/*/+page.svelte')).map((p) => p.split('/').slice(3, 6).join('/'))
);

/** Pages another branch put on the preview, as long as their route is not here (elsewhere.json): address → the pages below. */
const served = new Map(Object.entries(elsewhere.pages as Record<string, string[]>).filter(([address]) => !built.has(address)));

/** Whether its page is made here (and so its code is in this repository). */
export const isRouted = (kind: string, project: string, slug: string) => built.has(`${kind}/${project}/${slug}`);
/** Whether a page exists at /<kind>/<project>/<slug>/, in this build or put there by another branch. */
export const isBuilt = (kind: string, project: string, slug: string) =>
	isRouted(kind, project, slug) || served.has(`${kind}/${project}/${slug}`);

/** The pages under a study's own (a study built as a whole site), as paths below it: "research", "contact/students"… */
export function pagesUnder(kind: string, project: string, slug: string): string[] {
	const own = `/src/routes/${kind}/${project}/${slug}/`;
	const found = Object.keys(import.meta.glob('/src/routes/*/*/*/**/+page.svelte'))
		.filter((p) => p.startsWith(own))
		.map((p) => p.slice(own.length, -'+page.svelte'.length).replace(/^\[\[[^\]]+\]\]\//, '').replace(/\/$/, ''))
		// The page itself, its other language, and pages of one entry of a list are not named.
		.filter((p) => p && p !== 'ko' && !p.includes('['));
	return [...new Set([...found, ...(served.get(`${kind}/${project}/${slug}`) ?? [])])];
}

const revisionOrder = (s: Study) => Number(s.slug.match(/-v(\d+)$/)?.[1] ?? 0);

/** The board's lists for one project: only studies whose page is built. */
export function boardData(kind: string, project: string, directions: readonly Direction[], elements: readonly BoardElement[]): BoardData {
	const all: Study[] = directions
		.filter((d) => isBuilt(kind, project, d.slug))
		.map((d) => ({
			slug: d.slug,
			label: d.label,
			name: d.name,
			nameKo: d.nameKo,
			round: d.round,
			made: d.made,
			basis: d.basis,
			revises: originalOf(d.slug) !== d.slug ? originalOf(d.slug) : undefined
		}));

	// Originals in the order of the project's list, each followed by its revisions.
	const known = new Set(all.map((s) => s.slug));
	const studies: Study[] = [];
	for (const s of all) {
		if (s.revises && known.has(s.revises)) continue;
		studies.push(s);
		studies.push(...all.filter((r) => r.revises === s.slug).sort((a, b) => revisionOrder(a) - revisionOrder(b)));
	}
	const studyBySlug = new Map(studies.map((s) => [s.slug, s]));
	const order = new Map(studies.map((s, i) => [s.slug, i]));
	const boardElements: BoardEl[] = elements
		.filter((e) => studyBySlug.has(e.study))
		.map((e) => {
			const s = studyBySlug.get(e.study)!;
			return { ...e, id: elementId(e), handle: handleOf(s.label, e.n), round: s.round, label: s.label };
		})
		.sort((a, b) => order.get(a.study)! - order.get(b.study)! || a.n - b.n);
	return {
		studies,
		studyBySlug,
		rounds: [...new Set(studies.map((s) => s.round))].sort((a, b) => b - a),
		boardElements,
		elementById: new Map(boardElements.map((e) => [e.id, e]))
	};
}
