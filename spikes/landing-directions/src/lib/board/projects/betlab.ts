// The betlab homepage studies on the board: every study of src/lib/directions.ts with a page under
// /sites/betlab/, broken into the elements of src/lib/board/catalog/.
import { directions } from '../../directions.js';
import { elements } from '../catalog.js';
import { boardData, type BoardProject } from '../data.js';
import { seed } from '../seed.js';
import { styleFamilies, studyStyle, themeTitle } from '../styles.js';
import { tasteStatements } from '../taste.js';

export const betlab: BoardProject = {
	kind: 'sites',
	id: 'betlab',
	name: 'betlab',
	data: boardData('sites', 'betlab', directions, elements),
	seed,
	taste: tasteStatements,
	sorting: {
		styles: styleFamilies,
		studyStyle,
		themes: [
			{ id: 'network', title: '재생에너지 네트워크', what: themeTitle.network },
			{ id: 'uncertainty', title: '확률 예측·불확실성', what: themeTitle.uncertainty },
			{ id: 'ml', title: 'ML·전이학습', what: themeTitle.ml },
			{ id: 'exergy', title: '엑서지', what: themeTitle.exergy },
			{ id: 'general', title: '주제와 무관', what: themeTitle.general }
		]
	},
	settled: { slug: 'e1-points-v3', on: '2026-12-15' },
	tabs: { elements: true, compare: true, specs: true },
	storage: { board: 'betlab-board-v1', basket: 'betlab-board-basket', prefix: 'betlab-board-v6' }
};
