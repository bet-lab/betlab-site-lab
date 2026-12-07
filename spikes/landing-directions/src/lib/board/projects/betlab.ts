// The betlab homepage studies on the board: every study of src/lib/directions.ts with a page under
// /sites/betlab/, broken into the elements of src/lib/board/catalog/.
import { directions } from '../../directions.js';
import { elements } from '../catalog.js';
import { boardData, type BoardProject } from '../data.js';
import { seed } from '../seed.js';
import { tasteStatements } from '../taste.js';

export const betlab: BoardProject = {
	kind: 'sites',
	id: 'betlab',
	name: 'betlab',
	data: boardData('sites', 'betlab', directions, elements),
	seed,
	taste: tasteStatements,
	tabs: { elements: true, compare: true, specs: true },
	storage: { board: 'betlab-board-v1', basket: 'betlab-board-basket', prefix: 'betlab-board-v6' }
};
