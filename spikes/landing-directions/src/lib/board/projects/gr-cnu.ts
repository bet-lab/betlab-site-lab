// The GR talent programme's public site on the board: every study of src/lib/gr-cnu/directions.ts
// with a page under /sites/gr-cnu/, broken into the elements of src/lib/gr-cnu/catalog/. The 비교
// tab is off until there are studies to set side by side (then: src/lib/compare/registry.ts).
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
	tabs: { elements: true, compare: false, specs: false },
	storage: { board: 'gr-cnu-board-v1', basket: 'gr-cnu-board-basket', prefix: 'gr-cnu-board-v6' }
};
