// The studies the board can show (built routes only), in board order: each original followed
// directly by its revisions, and the elements joined with their study.
import { directions } from '../directions.js';
import { elements } from './catalog.js';
import { elementId, handleOf, type BoardElement } from './types.js';

const built = new Set(
	Object.keys(import.meta.glob('/src/routes/*/+page.svelte')).map((p) => p.split('/')[3])
);

export type Study = {
	slug: string;
	label: string;
	name: string;
	nameKo: string;
	round: number;
	/** Slug of the study this one revises, when it is a revision ("-v2" …). */
	revises?: string;
};

const baseOf = (slug: string) => slug.replace(/-v\d+$/, '');

const all: Study[] = directions
	.filter((d) => built.has(d.slug))
	.map((d) => ({
		slug: d.slug,
		label: d.label,
		name: d.name,
		nameKo: d.nameKo,
		round: d.round,
		revises: baseOf(d.slug) !== d.slug ? baseOf(d.slug) : undefined
	}));

const revisionOrder = (s: Study) => Number(s.slug.match(/-v(\d+)$/)?.[1] ?? 0);

/** Originals in the order of directions.ts (newest round first), each followed by its revisions. */
export const studies: Study[] = (() => {
	const known = new Set(all.map((s) => s.slug));
	const out: Study[] = [];
	for (const s of all) {
		if (s.revises && known.has(s.revises)) continue;
		out.push(s);
		out.push(
			...all.filter((r) => r.revises === s.slug).sort((a, b) => revisionOrder(a) - revisionOrder(b))
		);
	}
	return out;
})();

export const studyBySlug = new Map(studies.map((s) => [s.slug, s]));
export const rounds = [...new Set(studies.map((s) => s.round))].sort((a, b) => b - a);

export type BoardEl = BoardElement & {
	id: string;
	handle: string;
	round: number;
	label: string;
};

const order = new Map(studies.map((s, i) => [s.slug, i]));

/** Elements of built studies, in board order (study order, then n). */
export const boardElements: BoardEl[] = elements
	.filter((e) => studyBySlug.has(e.study))
	.map((e) => {
		const s = studyBySlug.get(e.study)!;
		return { ...e, id: elementId(e), handle: handleOf(s.label, e.n), round: s.round, label: s.label };
	})
	.sort((a, b) => (order.get(a.study)! - order.get(b.study)!) || a.n - b.n);

export const elementById = new Map(boardElements.map((e) => [e.id, e]));

/** A request target whose element or study is no longer on the board (the study was removed). */
export function targetGone(id: string): boolean {
	return id.includes(':') ? !elementById.has(id) : !studyBySlug.has(id.split('@')[0]);
}

/** "S1v3-2" for an element id, the study label for a study id, the id itself otherwise. */
export function handleForId(id: string): string {
	const e = elementById.get(id);
	if (e) return e.handle;
	const s = studyBySlug.get(id);
	return s ? s.label.replace(/\s+/g, '') : id;
}

/** `root` is the site root relative to the page ('./' on the board at /, '../' one route deeper). */
export const thumbOf = (e: Pick<BoardElement, 'study' | 'n'>, root = './') =>
	`${root}board/media/${e.study}-${e.n}.webp`;
