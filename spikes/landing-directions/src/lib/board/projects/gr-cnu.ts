// The GR talent programme's public site on the board: every study of src/lib/gr-cnu/directions.ts
// with a page under /sites/gr-cnu/, broken into the elements of src/lib/gr-cnu/catalog/. Their short
// names and stories are in src/lib/gr-cnu/concepts.ts (the board's route passes them).
import { directions } from '../../gr-cnu/directions.js';
import { elements } from '../../gr-cnu/catalog.js';
import { styleFamilies, studyStyle, themes } from '../../gr-cnu/styles.js';
import { boardData, type BoardProject } from '../data.js';

export const grCnu: BoardProject = {
	kind: 'sites',
	id: 'gr-cnu',
	name: 'GR 인재양성',
	data: boardData('sites', 'gr-cnu', directions, elements),
	seed: {},
	taste: [],
	sorting: { styles: styleFamilies, studyStyle, themes },
	settled: { slug: 'e1-drawn-v2', on: '2026-12-20' },
	tabs: { elements: true, compare: true, specs: false },
	storage: { board: 'gr-cnu-board-v1', basket: 'gr-cnu-board-basket', prefix: 'gr-cnu-board-v6' }
};
