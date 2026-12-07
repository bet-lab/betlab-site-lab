// The dartwork homepage studies on the board: every study of src/lib/dartwork/directions.ts with a
// page under /sites/dartwork/. The studies are not broken into elements yet, so only the 시안 tab shows.
import { directions } from '../../dartwork/directions.js';
import { boardData, type BoardProject } from '../data.js';

export const dartwork: BoardProject = {
	kind: 'sites',
	id: 'dartwork',
	name: 'dartwork',
	data: boardData('sites', 'dartwork', directions, []),
	seed: {},
	taste: [],
	tabs: { elements: false, compare: false, specs: false },
	storage: { board: 'dartwork-board-v1', basket: 'dartwork-board-basket', prefix: 'dartwork-board-v6' }
};
