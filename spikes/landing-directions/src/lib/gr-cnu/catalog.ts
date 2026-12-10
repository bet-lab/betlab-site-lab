// The gr-cnu studies' elements on the board, merged from the files in ./catalog/ (one file per
// study or group of studies, each exporting `elements`). Add a file there to add elements.
import type { BoardElement } from '../board/types.js';

const groups = import.meta.glob<{ elements: BoardElement[] }>('./catalog/*.ts', { eager: true });

export const elements: BoardElement[] = Object.values(groups)
	.flatMap((g) => g.elements ?? [])
	.sort((a, b) => (a.study === b.study ? a.n - b.n : a.study.localeCompare(b.study)));
