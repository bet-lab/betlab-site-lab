// The library. Whole lines: the new window from wall to wall, the upright louvers outside it, the light they let
// through as it stands on the far wall, the long seat built over the shelves. Broken lines: the blinds that hung in
// the way, the frames of the old sliding windows, the heater.
import { atX, line, ring, run, sides, type Pt, type Quad } from '../../about/pencil.js';
import { add, all, off, thin, type Plan } from './hand.js';

const HEAD: [Pt, Pt] = [[500, 187.4], [1360, 44.7]];
const PANES: Quad[] = [
	[[511.5, 195.5], [579.8, 184.9], [580.2, 416.9], [512.1, 411.4]],
	[[595.6, 186.4], [682.1, 173.5], [682.8, 419.5], [596.2, 413.4]],
	[[700.8, 165.9], [807.5, 149.3], [807.5, 434.1], [701.4, 426]],
	[[828.4, 150.8], [954.5, 132.1], [954.6, 438.8], [828.6, 431.1]],
	[[988.5, 121.3], [1160.5, 94.8], [1159.9, 460.5], [988.8, 447.4]],
	[[1190.3, 96.3], [1372, 68.5], [1372, 471.5], [1189.9, 456]]
];
// each louver: where it stands, how wide it is — and where a cushion hides its far edge
const FINS: [pane: number, x: number, w: number, foot?: number][] = [
	[0, 535.8, 10.6], [0, 553, 11], [0, 571.3, 8.6], [1, 608.9, 11.2], [1, 628.8, 11.2], [1, 649.1, 11.7], [1, 672.2, 10],
	[2, 713.8, 12], [2, 736.9, 11.8], [2, 761, 11.7], [2, 785.5, 11.8], [3, 838.1, 11.8], [3, 865.5, 11.8], [3, 894.4, 11.7], [3, 924.5, 11.7],
	[4, 988.8, 12], [4, 1022.8, 12], [4, 1058.9, 11.7], [4, 1096.3, 11.6], [4, 1135.7, 11.4], [5, 1222.4, 11.1], [5, 1269.6, 11], [5, 1319.6, 10.8, 448]
];
const fin = ([k, x, w, foot]: (typeof FINS)[number]) => {
	const q = PANES[k], up = (v: number): Pt => atX(q[0], q[1], v), dn = (v: number): Pt => atX(q[3], q[2], v), drop = (v: number, d: number): Pt => [v, up(v)[1] + d];
	const e = Math.min(x + w, q[1][0]);
	return run([dn(x), drop(x, 4.5), drop(e, 7.5), foot ? [e, foot] : dn(e)]);
};
/** the panes at either end stand behind a cushion: their lines stop at it */
const END: Record<number, string> = {
	0: all(line([512, 377.4], PANES[0][0], 2), line(PANES[0][0], PANES[0][1], 3), line(PANES[0][1], PANES[0][2], 3), line([521.8, 412.2], PANES[0][2], 1)),
	5: all(line(PANES[5][0], PANES[5][1], 3), line(PANES[5][3], PANES[5][0], 3), line(PANES[5][3], [1321.6, 467.2], 2))
};
/** a pane and its louvers */
const mid = (k: number): string => all(END[k] ?? sides(PANES[k], 3), ...FINS.filter((f) => f[0] === k).map(fin));

// the light between the louvers, on the far wall: where each strip begins at its two sides, and where a table, a
// chair or the floor ends it
const LIGHT: [left: Pt, right: Pt, footLeft: number, footRight: number][] = [
	[[168, 474], [188.6, 461], 495, 503.4], [[201.6, 447.6], [220, 432.8], 526, 540.6], [[234, 420.4], [250.4, 407], 539.6, 538], [[262.8, 396.8], [278.2, 384.6], 537, 464.6],
	[[299.8, 367], [308.5, 359.6], 446, 445.2], [[320, 349.8], [334, 338.6], 444.4, 443.2], [[345.6, 328.8], [358.9, 317.8], 442.6, 455]
];

/** A window's handle: the lever that hangs from its neck, and the plate the neck comes out of. */
const handle = (left: number, right: number, top: number, foot: number, plate: number, head: number, tail: number): string =>
	all(
		run([[right, top + 3], [right, foot - 0.8], [right - 0.8, foot], [left + 0.8, foot], [left, foot - 0.8], [left, top + 1.4], [left + 1.4, top], [plate - 1.4, top], [plate - 1.4, top + 2.6], [right, top + 3]]),
		run([[right, top - 0.4], [right, head + 1.6], [right + 1.6, head], [plate - 1.4, head], [plate, head + 1.6], [plate, tail - 1.6], [plate - 1.4, tail], [right + 1.6, tail], [right, tail - 1.6]])
	);

export const library: Plan = {
	new: [
		add(run([[484.1, 376], [483.4, 184.8], [499.8, 187.4]])),
		add(line(...HEAD, 3), line([526, 193.1], [952, 126.6]), line([985.2, 114.6], [1360, 57])),
		add(line([500, 184], [500.5, 378.4], 1), line([684, 158], [682.6, 432]), line([693.2, 157], [693.6, 433]), line([965, 111], [965.3, 458]), line([973.2, 110], [973.4, 459])),
		...[0, 1, 2, 3, 4, 5].map((k) => add(mid(k))),
		add(line([525, 420.7], [1312.6, 486.2]), line([700, 434.8], [950, 456.2]), line([984.7, 458.5], [1160, 473.3])),
		add(handle(577.9, 580.4, 328, 344.6, 584.9, 324.7, 333.1), handle(808, 811.4, 324.2, 344.9, 816.5, 320.1, 330.4), handle(1167.5, 1172.5, 317, 344.8, 1176.9, 312, 326.2)),
		add(line([422, 419.6], [1360, 506.7]), line([422, 428.1], [1360, 523]), line([629.4, 438.8], [629.4, 449]), line([920, 465.6], [919.4, 478.4]), line([1312, 501], [1310.6, 518])),
		// the shelves the seat stands on
		add(line([421, 431.6], [828.9, 475.4]), line([828.9, 475.2], [1360, 531.8]), line([420.6, 427.6], [420.9, 436]), line([483.2, 438], [482.8, 447.6])),
		add(
			line([825.9, 475.4], [825.6, 512]), line([828.9, 475.6], [829, 520]), line([973.8, 490.8], [973.8, 520.4]), line([978.8, 491.4], [978.8, 519.4]),
			line([1171.1, 512], [1171.1, 539.4]), line([1177.6, 512.8], [1177.3, 541]), line([1205.6, 597.4], [1360, 623.3]), line([1205, 606.6], [1360, 632.2]), line([1200, 685.8], [1360, 722.4])
		),
		thin(...[...LIGHT].reverse().map(([l, r, a, b]) => run([[l[0], a], l, r, [r[0], b]])), run([[370.4, 431.6], [369.8, 308], [379, 300.6], [379.6, 418], [370.4, 431.6]]))
	],
	gone: [
		off(run([[473, 170], [555.6, 170], [556.4, 434], [474.4, 430]], true), ...[493, 508, 523, 537.4].map((x) => line([x, 172], [x + 1, 431]))),
		off(run([[653.4, 153], [677, 148], [678.8, 446], [652.4, 445]], true), line([666.1, 151], [666.2, 445])),
		off(run([[684, 146], [748, 136], [751, 453], [688, 447]], true), 'M700 144 Q706 300 710 449 M716 142 Q715 300 716.4 450 M731.6 139 Q734 300 734.4 452'),
		off(run([[809.2, 144], [820.8, 142], [820.8, 437], [809.3, 436]], true), run([[957.8, 119], [990, 113], [989.3, 452], [957.3, 450]], true), line([975.6, 117], [975, 451])),
		off(run([[1166.1, 88], [1179.5, 86], [1177.4, 466], [1164.4, 465]], true), line([752, 146], [1277, 54]), line([752, 160], [956, 127]), line([992, 122], [1277, 74])),
		off(run([[1277, 48], [1295, 45], [1291, 497], [1271, 495]], true), 'M1320 40 L1325 500 M1345 37 V503'),
		// the heater: its case, the grille with the two bars that glow behind it, the foot it stands on
		off('M596.5 580 L651.6 568.6 L667 572.4 Q670.6 574.4 670.6 579 L672.6 663.4 L620.6 676.6 L596.8 670.4 Z', 'M598.4 578.4 L612 581.6 Q615.6 583 615.8 588 L617.4 676'),
		off(run([[619.2, 590.2], [665.4, 581.6], [668.2, 641.4], [621.4, 655.4]], true), line([620, 609], [657, 601]), line([621, 637.6], [660, 628.6]), ring(661, 656.4, 5.2, 6)),
		off('M594 672.6 Q594 676 600 678.6 L612 684.6 Q618 686.4 627 684.6 L670 673.6 Q674.6 671.4 673.4 668.8')
	]
};
