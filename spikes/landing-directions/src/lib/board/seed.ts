// Verdicts the owner already gave in conversation, used as the board's starting state for studies.
// The server state overrides any of these as soon as the owner changes it on the board.
import type { ItemState } from './types.js';
import timed from './seed-timed.json';

export const seed: Record<string, ItemState> = {
	// Round 7 (2026-12-04): the owner chose M1, O1 and H1 as landing candidates, and for W1 and P1
	// ticked both "landing candidate" and "keep as a part". After seeing the revisions the same day
	// the owner took M1, W1 and P1 out of the landing candidates, and kept H1 v2 as one (its ending
	// is to be designed again with the owner).
	// A verdict given after its study had already been on the board carries `t`, the moment the
	// owner gave it, and lives in seed-timed.json. It is weighed against the time the entry's bucket
	// was chosen on the board (`bt`): a bucket chosen before `t` gives way, one chosen after `t`
	// stands, and a like or a note added in between changes nothing (merge.ts). The preview server
	// reads the same file, so a change sent by a page that does not know these verdicts (a tab left
	// open from before) is saved under them too (serve/board-api.mjs). The file's `rev` goes up with
	// every change to it: the server takes a file whole when its `rev` is not lower than the one it
	// holds, so a corrected time or a withdrawn verdict takes effect without a restart.
	'o1-objects': { bucket: 'landing' },
	'h1-haze': { bucket: 'landing' },
	...(timed.verdicts as Record<string, ItemState>),
	'k2-scale': { bucket: 'drop', note: '시각적으로는 훌륭하지만 공간 규모를 지나치게 강조.' },
	'k4-masterplan': {
		bucket: 'drop',
		like: -1,
		reasons: ['취향 아님'],
		note: '색·디자인·서체가 취향이 아님.'
	},
	'k5-data': { note: '멋지지만 서체가 과시적.' },
	'k1-lenses': { note: '디테일이 모자라 판단하기 어려움.' },
	'b3-cinematic': { bucket: 'landing', note: '숏리스트. 더 프로페셔널하게 다듬을 것.' },
	'b3-cinematic-v2': { bucket: 'landing' },
	'a3-instrument': { bucket: 'landing' },
	'a3-instrument-v2': { bucket: 'landing' },
	'f1-flow': { bucket: 'landing' },
	'f1-flow-v2': { bucket: 'landing' },
	's1-reality-v3': { bucket: 'landing' },
	's1-reality-v4': { bucket: 'landing' },
	'd3-nature': { bucket: 'landing' },
	'd2-nature': {
		like: 1,
		reasons: ['임팩트'],
		note: '점묘로 데이터가 3차원으로 두께감 있게 흘러가는 것이 가장 멋짐.'
	},
	'l1-lens': {
		bucket: 'element',
		note: '엑서지 관점, 벽체 열교, 미지 파라미터 추론 같은 곳에 쓸 수 있는 기법.'
	},
	'c3-editorial': { bucket: 'element' },
	's1-reality': { note: 'ML·엑서지 그림이 촌스러움. 여는 점묘가 거칠어 사진의 원형이 안 보임.' },
	's1-reality-v2': { note: '사진에서 점묘로 가는 구간이 너무 김.' }
};
