// All elements, merged from the per-group files in ./catalog/. Add a new file there to add
// elements; nothing here needs editing.
import type { BoardElement } from './types.js';

const groups = import.meta.glob<{ elements: BoardElement[] }>('./catalog/*.ts', { eager: true });

export const elements: BoardElement[] = Object.values(groups)
	.flatMap((g) => g.elements ?? [])
	.sort((a, b) => (a.study === b.study ? a.n - b.n : a.study.localeCompare(b.study)));
