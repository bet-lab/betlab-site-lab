// The dartwork studies' elements on the board, merged from the files in ./catalog/ (kept apart from
// betlab's src/lib/board/catalog/, which that board reads whole). Add a file there to add elements.
import type { BoardElement } from '../board/types.js';

const groups = import.meta.glob<{ elements: BoardElement[] }>('./catalog/*.ts', { eager: true });

export const elements: BoardElement[] = Object.values(groups)
	.flatMap((g) => g.elements ?? [])
	.sort((a, b) => (a.study === b.study ? a.n - b.n : a.study.localeCompare(b.study)));
