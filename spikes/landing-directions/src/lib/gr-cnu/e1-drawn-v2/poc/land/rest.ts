// The rest of the neighbourhood: the houses the walk did not stop at, one after another, on the picture of the
// whole hillside at dusk — from the roofs in front up the left side, over the hill and down to the right. Each has
// its lines and the shape it takes up in the picture: inside that shape it is mended once it is drawn.
import type { Pt } from '../../about/pencil.js';
import type { Plan } from './hand.js';
import { brick, far, front, hill, tenement, terrace, tiled } from './s0.js';
import { clamp, smooth } from './timeline.js';

export type House = Plan & { area: Pt[][] };

const on = (house: Plan, ...area: Pt[][]): House => ({ ...house, area });

export const REST: readonly House[] = [
	on(front, [[0, 500], [62, 484], [110, 484], [186, 501], [310, 498], [430, 523], [478, 556], [462, 575], [452, 622], [508, 642], [500, 680], [500, 715], [592, 715], [640, 724], [680, 706], [717, 690], [717, 765], [0, 765]]),
	on(terrace, [[0, 302], [61, 306], [108, 334], [146, 337.5], [251, 345], [282, 359], [282, 500], [186, 501], [110, 484], [62, 484], [0, 500]]),
	on(tenement, [[0, 127], [93, 141], [157, 162], [157, 190], [178, 194], [178, 238], [219, 240], [219, 342], [146, 337.5], [108, 334], [61, 306], [0, 302]]),
	on(
		hill,
		[[297, 130], [341, 124], [387, 129], [387, 203], [377, 222], [349, 234], [300, 242], [303, 222], [297, 180]],
		[[436, 183], [497, 171.5], [480, 160], [598, 176.5], [617, 188.5], [640, 192], [640, 212], [632, 214], [632, 236], [590, 242], [560, 262], [556, 253], [500, 247.5], [480, 234], [460, 226], [436, 222]]
	),
	on(brick, [[632, 214], [640, 196], [653, 189], [686, 168], [730, 174], [772, 192], [772, 204], [757, 206], [757, 226], [771, 238], [796, 256], [796, 330], [694, 334], [560, 330], [560, 262], [590, 242], [632, 236]]),
	on(tiled, [[1117, 401], [1296, 394], [1296, 470], [1117, 470]], [[1268, 322], [1360, 318], [1360, 382], [1322, 381], [1268, 352]]),
	on(far, [[1022, 214], [1060, 214], [1104, 218.5], [1143, 226.5], [1182, 241.5], [1216, 250], [1217, 228.5], [1238, 209], [1320, 203.5], [1337, 219.5], [1360, 219], [1360, 321], [1262, 325], [1200, 326], [1136, 330], [1100, 350], [1040, 345], [1022, 300]])
];

/** House i, `t` (0 – 1) of the way through the turn: how far its lines are, how much of them is left, how far it is built. */
export function restAt(i: number, t: number) {
	const from = 0.02 + (0.6 * i) / Math.max(1, REST.length - 1);
	const u = (t - from) / 0.3;
	return { drawn: clamp(u / 0.55), left: 1 - smooth(0.6, 1, u), built: smooth(0.5, 0.95, u) };
}
