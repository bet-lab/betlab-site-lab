// The dartwork homepage studies on the board: every study of src/lib/dartwork/directions.ts with a
// page under /sites/dartwork/, broken into the elements of src/lib/dartwork/catalog/.
import { directions } from '../../dartwork/directions.js';
import { elements } from '../../dartwork/catalog.js';
import { styleFamilies, studyStyle, themes } from '../../dartwork/styles.js';
import { boardData, type BoardProject } from '../data.js';

export const dartwork: BoardProject = {
	kind: 'sites',
	id: 'dartwork',
	name: 'dartwork',
	data: boardData('sites', 'dartwork', directions, elements),
	seed: {},
	taste: [],
	sorting: { styles: styleFamilies, studyStyle, themes },
	settled: { slug: 'object-site', on: '2026-12-13' },
	tabs: { elements: true, compare: true, specs: false },
	storage: { board: 'dartwork-board-v1', basket: 'dartwork-board-basket', prefix: 'dartwork-board-v6' }
};
