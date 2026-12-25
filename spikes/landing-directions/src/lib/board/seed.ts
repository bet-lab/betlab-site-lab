// Verdicts the owner already gave in conversation, used as the board's starting state for studies.
// They are laid over the saved state when it is shown (merge.ts): a bucket chosen on the board after a
// verdict was given stands over it. Each says when it was given (`t`), which is weighed there and said on
// the page (hands.ts): the moment, or the day alone where no more is known.
import type { ItemState } from './types.js';
import timed from './seed-timed.json';

/** The day the verdicts of rounds 3 to 5 were given, and that of round 7. */
const ROUNDS_3_TO_5 = '2026-12-03';
const ROUND_7 = '2026-12-04';

export const seed: Record<string, ItemState> = {
	// Round 7 (2026-12-04): the owner chose M1, O1 and H1 as landing candidates, and for W1 and P1
	// ticked both "landing candidate" and "keep as a part". After seeing the revisions the same day
	// the owner took M1, W1 and P1 out of the landing candidates, and kept H1 v2 as one (its ending
	// is to be designed again with the owner).
	// A verdict given after its study had already been on the board has the moment the owner gave it,
	// and lives in seed-timed.json. It is weighed against the time the entry's bucket was chosen on the
	// board (`bt`): a bucket chosen before `t` gives way, one chosen after `t` stands, and a like or a
	// note added in between changes nothing (merge.ts). A verdict is never written into the saved state
	// — it is laid over it when shown — so correcting one here is all it takes.
	'o1-objects': { bucket: 'landing', t: ROUND_7 },
	'h1-haze': { bucket: 'landing', t: ROUND_7 },
	...(timed as Record<string, ItemState>),
	'b3-cinematic': { bucket: 'landing', note: '숏리스트. 더 프로페셔널하게 다듬을 것.', t: ROUNDS_3_TO_5 },
	'b3-cinematic-v2': { bucket: 'landing', t: ROUNDS_3_TO_5 },
	'a3-instrument': { bucket: 'landing', t: ROUNDS_3_TO_5 },
	'a3-instrument-v2': { bucket: 'landing', t: ROUNDS_3_TO_5 },
	'f1-flow': { bucket: 'landing', t: ROUNDS_3_TO_5 },
	'f1-flow-v2': { bucket: 'landing', t: ROUNDS_3_TO_5 },
	's1-reality-v3': { bucket: 'landing', t: ROUNDS_3_TO_5 },
	's1-reality-v4': { bucket: 'landing', t: ROUNDS_3_TO_5 },
	'd3-nature': { bucket: 'landing', t: ROUNDS_3_TO_5 },
	'd2-nature': {
		like: 1,
		reasons: ['임팩트'],
		note: '점묘로 데이터가 3차원으로 두께감 있게 흘러가는 것이 가장 멋짐.',
		t: ROUNDS_3_TO_5
	},
	'l1-lens': {
		bucket: 'element',
		note: '엑서지 관점, 벽체 열교, 미지 파라미터 추론 같은 곳에 쓸 수 있는 기법.',
		t: ROUNDS_3_TO_5
	},
	's1-reality': { note: 'ML·엑서지 그림이 촌스러움. 여는 점묘가 거칠어 사진의 원형이 안 보임.', t: ROUNDS_3_TO_5 },
	's1-reality-v2': { note: '사진에서 점묘로 가는 구간이 너무 김.', t: ROUNDS_3_TO_5 }
};
