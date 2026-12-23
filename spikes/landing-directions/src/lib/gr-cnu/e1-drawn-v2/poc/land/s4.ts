// The roof of the village hall. Whole lines: the solar roof on its steel frame, the benches in its shade, the new
// railing all round, the beds with their steel edges, the strips of gravel beside them and what grows there. Broken
// lines: the water tank on its blocks with its hose, the blocked drain, the places where the water stood.
import { along, line, ring, run, type Pt } from '../../about/pencil.js';
import { add, all, behind, off, stems, thin, type Plan } from './hand.js';
import { BACK as BED_BEHIND, FRONT as BED_IN_FRONT, LEFT as BED_LEFT } from './traced.js';

const BACK: Pt[] = [[478.3, 301], [560.7, 307.8], [640, 315.2], [700.2, 320.4], [760, 325.4], [830, 334], [1022.9, 374]];
const JOINTS: [Pt, Pt][] = [[[560.7, 307.8], [760.6, 359.2]], [[638, 315.2], [842.5, 364]], [[700.2, 320.4], [910.9, 368.6]], [[760, 325.4], [971.7, 371.6]]];
/** A post of the frame, from its head to its foot plate. */
const post = (a: number, b: number, head: number, foot: number, plate = 5): string =>
	all(line([a, head], [a, foot]), line([b, head], [b, foot]), run([[a - plate, foot + 2], [a, foot - 5], [b, foot - 5], [b + plate, foot + 2]], true));
/** The two posts that stand before the benches. */
const P2 = [646.4, 659.3] as const, P5 = [838.1, 848.9] as const;
/**
 * A clump of fountain grass as it stands in the picture: every plume from its tip to its neck, and its stem down
 * to the ground the clump leaves at `foot`, which bows outward the more the plume leans.
 */
const grass = (foot: Pt, spread: number, plumes: [tip: Pt, neck: Pt][]): string =>
	plumes
		.map(([t, n]) => {
			const l = Math.hypot(n[0] - t[0], n[1] - t[1]) || 1, w = Math.min(1.5, l * 0.13), nx = ((n[1] - t[1]) / l) * w, ny = (-(n[0] - t[0]) / l) * w;
			const m: Pt = [t[0] + (n[0] - t[0]) * 0.55, t[1] + (n[1] - t[1]) * 0.55], f: Pt = [foot[0] + (n[0] - foot[0]) * spread, foot[1]];
			const p = (v: Pt) => `${v[0].toFixed(1)} ${v[1].toFixed(1)}`;
			// the stem leaves the neck the way the plume points, and stands upright at the ground
			const c: Pt = [n[0] + ((n[0] - t[0]) / l) * (foot[1] - n[1]) * 0.42, n[1] + ((n[1] - t[1]) / l) * (foot[1] - n[1]) * 0.42];
			return `M${p(t)} Q${p([m[0] + nx, m[1] + ny])} ${p(n)} M${p(t)} Q${p([m[0] - nx, m[1] - ny])} ${p(n)} M${p(n)} Q${p(c)} ${p(f)}`;
		})
		.join(' ');
const slats = (a: [Pt, Pt], b: [Pt, Pt], ts: number[]): string => ts.map((t) => line(along(a[0], b[0], t), along(a[1], b[1], t))).join(' ');

/** The posts of the frame, and what runs behind them. */
const POSTS = [[512.1, 522.4], P2, [685.1, 694], [815.6, 823.4], P5, [969.3, 979]] as const;
const past = (...d: string[]): string => POSTS.reduce((s, [a, b]) => behind(s, a, b), all(...d));
/** The railing: a rail of square tube on posts of the same, seen along its length on the left and level behind. */
const RAIL_FAR: Pt[] = [[84, 477.9], [330, 470], [640, 459.4], [812, 452.1], [949.8, 447.3], [984, 447.6], [1360, 457.1]];
const RAIL_FAR_FOOT: Pt[] = [[87, 480.4], [330, 472.2], [640, 461.9], [812, 454.3], [949.2, 448.8], [984, 449.4], [1360, 459.1]];
const upright = (a: number, b: number, head: number, foot: number): string => all(line([a, head], [a, foot]), line([b, head], [b, foot]));
/** The underside of the rail along the left, and a post standing under it. */
const under = (x: number): number => 486.9 + (x - 78) * 0.4851;
const held = (a: number, b: number, foot: number): string => all(line([a, under(a)], [a, foot]), line([b, under(b)], [b, foot]));

export const roof: Plan = {
	new: [
		add(run([[353.9, 611.6], [353.9, 605.6], [72.4, 478.8], [65, 478.6], [65, 481.2], [78, 486.9], [323.3, 605.9], [180, 625.6], [0, 649.5]]), line([0, 660.4], [353.9, 611.6])),
		add(line([64.8, 481.4], [64.8, 512.4]), line([71.7, 484.2], [71.7, 512.2]), held(78.5, 81.9, 511.4), held(92.6, 99.5, 532.2), held(133.3, 141.6, 562.4), held(203.1, 213.7, 613.8), line([331.3, 614.8], [331.3, 712]), line([347.9, 612.5], [347.9, 711])),
		add(line([90.6, 531.6], [102.4, 532.8]), run([[130.4, 561.4], [131.6, 564], [143.6, 564], [145, 561.4]]), run([[199.2, 612], [201.2, 616.2], [216.6, 615.6], [219.4, 611.4]]), run([[326, 709.6], [331, 714.6], [351, 712.4], [359, 706.4]])),
		add(past(run(RAIL_FAR)), past(run(RAIL_FAR_FOOT))),
		thin(...([[313.9, 316.6, 472.6, 499], [474.6, 477, 467.4, 490.8], [603.5, 606.2, 463.2, 483.4], [711.6, 714.3, 458.6, 477.2], [802.6, 805.5, 454.8, 472.4], [878.9, 881.6, 451.6, 468], [947.6, 950.4, 449, 463.4], [1064.6, 1067, 451.8, 466.8], [1178.9, 1181.3, 454.8, 472.4], [1324.8, 1327.4, 458.6, 477.6]] as const).map(([a, b, head, foot]) => upright(a, b, head, foot))),
		add(run(BACK), run([[478.3, 301], [660.4, 353.4], [830, 362.2], [997.4, 376], [1022.9, 374]]), run([[478.6, 304.9], [660.4, 358.6], [830, 367], [997.4, 380.4], [1022.4, 377]]), line([660.4, 353.4], [660.4, 363.6])),
		add(...JOINTS.map(([a, b]) => line(a, b))),
		add(run([[488.2, 304.6], [488.2, 317.1], [514.2, 321.4]]), run([[534.7, 320], [534.7, 331.5], [566, 336.4]]), run([[566.9, 330.6], [566.9, 342.4], [600.7, 346]])),
		add(line([518.3, 325.8], [646, 364.6]), line([518.3, 330.1], [646, 371.3]), line([522.4, 377.8], [646, 367.3]), line([522.4, 384], [646, 374.4])),
		add(post(512.1, 522.4, 321, 590), post(646.4, 659.3, 366.6, 640, 7)),
		add(line([659.4, 363.6], [997.2, 380.4]), line([663.9, 368.2], [838, 376.7]), line([663.9, 376.8], [838, 382.4]), line([849, 376.9], [976.1, 382.5]), line([849, 385.2], [969, 389.4])),
		add(line([694, 384.4], [816, 387.4]), line([694, 390], [816, 393.6]), post(685.1, 694, 383, 561, 3), post(815.6, 823.4, 384, 545, 3)),
		add(post(838.1, 848.9, 376.6, 597, 6), post(969.3, 979, 381.5, 571, 5)),
		// the bench in front, seen from behind
		add(behind(all(run([[563.2, 517.5], [661.9, 531.5], [667.2, 564.4], [571, 545]], true), slats([[563.2, 517.5], [661.9, 531.5]], [[571, 545], [667.2, 564.4]], [0.27, 0.51, 0.76])), ...P2), line([608.2, 524], [614.6, 554])),
		add(behind(run([[574.8, 552.1], [667.7, 575.6], [704.3, 566.9], [664.4, 559.4]]), ...P2), line([574.8, 552.1], [571.4, 546]), run([[574.8, 555.8], [566.9, 593], [608.2, 586.7], [608.2, 562]]), run([[667.7, 575.6], [662.4, 619.4], [704.3, 611.4], [704.3, 567]])),
		// the one further back
		add(behind(all(run([[821.4, 495.2], [928.4, 505.2], [924, 531], [818.6, 518.7]], true), slats([[821.4, 495.2], [928.4, 505.2]], [[818.6, 518.7], [924, 531]], [0.27, 0.51, 0.76])), ...P5)),
		add(behind(run([[819, 523], [795.4, 525.7], [900.5, 540.8], [925, 537.5]]), ...P5), run([[795.6, 528.7], [797.6, 558.3], [824.3, 554.6], [821.4, 531]]), run([[900.5, 540.8], [900.5, 575], [927.7, 570.5], [924, 540]])),
		// the deck, the gravel beside it and the steel edges of the beds
		add(run([[486, 588], [655, 642.4], [786, 612.8]]), run([[872.5, 765], [1087.7, 681.5], [862, 627.2]]), run([[856, 598.4], [881, 598.2], [1000.6, 572.5]]), run([[881, 598.2], [1000.3, 621.8], [1161, 653.4], [1360, 578.2]])),
		add(run([[747, 764], [1017.7, 672.4], [1017.7, 679.7], [776, 765]]), line([1017.7, 672.4], [941, 653.2]), line([393.2, 737.3], [432, 764.7]), line([393, 744], [420.4, 765])),
		add(run([[958, 588], [926.2, 595.1], [1004, 609.3], [1134.5, 633.6], [1338, 565.6], [1338, 569.2], [1134.5, 639.8], [1004, 615.3], [931, 601.4]]), line([1134.5, 633.6], [1134.5, 639.8]), line([851, 542.4], [1042, 569]), line([851, 547.2], [1040, 573.6])),
		// what grows in them, from the ground up
		thin(stems(BED_LEFT.plumes), stems(BED_LEFT.nandinaL)),
		thin(stems(BED_LEFT.tuftL), stems(BED_LEFT.tuftS), stems(BED_LEFT.nandinaC)),
		thin(
			stems(BED_IN_FRONT.big), stems(BED_IN_FRONT.tuftH1), stems(BED_IN_FRONT.tuftH2),
			grass([813, 662], 0.28, [
				[[765.6, 564], [770.8, 574.6]], [[749.4, 585.4], [758.4, 593.6]], [[768, 592], [774.4, 601.4]], [[785.6, 576.6], [787.2, 587.6]], [[805.2, 568], [801.8, 582]], [[814.4, 575.4], [810.4, 590.6]],
				[[825.4, 571.2], [822, 587.2]], [[829.2, 589.4], [826.8, 604]], [[817.6, 594.4], [813, 605]], [[834.4, 601], [832.2, 607]], [[859.8, 605], [851.6, 613.6]], [[869.6, 610], [858.4, 615.2]], [[868, 618.4], [855.8, 621.6]]
			])
		),
		thin(stems(BED_IN_FRONT.bushJ), stems(BED_BEHIND.F1), stems(BED_BEHIND.F2), stems(BED_BEHIND.tuftR)),
		thin(...[BED_BEHIND.farD1, BED_BEHIND.farD2, BED_BEHIND.bushE1, BED_BEHIND.bushE2].map(stems))
	],
	gone: [
		// the tank: lid, neck, lugs, shoulders and body
		off(run([[929.7, 395.5], [973.8, 395.5], [973.8, 398.7], [929.7, 398.7]], true), 'M931.6 395.2 Q951.7 385.6 971.8 395.2', 'M931.2 398.9 V403.7 M973.2 398.9 V403'),
		off('M900.8 509 L900.2 415.8 Q901 409 909 407.4 Q926 402.6 951 402.4 Q980 402.6 993 407.4 Q1003 410 1003.9 416 L1005.3 512 Q990 518.4 951 518.7 Q912 518.6 900.8 509', line([900.2, 419.4], [1004.2, 419.2])),
		off(run([[918.7, 404.4], [918.7, 411.7], [932.5, 412], [943.3, 404.7]]), run([[974.6, 404.7], [988, 411.7], [995.5, 411.7], [995.5, 404.7]]), 'M902 414 V403.7 L924.2 402', 'M998.3 508.3 L1012.5 512.5 L1013.8 516.7'),
		// the blocks under it
		off(run([[877.5, 514.2], [906.7, 516.7], [906.7, 547], [877.5, 540.8]], true), run([[906.7, 516.7], [920, 517.5], [920, 544.2], [906.7, 547]]), run([[877.5, 528.7], [905.8, 532.2], [920, 530.8]]), ...[884.2, 892, 900].flatMap((x) => [521.8, 537].map((y) => run([[x - 2.7, y - 4], [x + 2.7, y - 3.4], [x + 2.7, y + 4.4], [x - 2.7, y + 3.6]], true)))),
		off(run([[938.8, 520.3], [989.2, 519.2], [990.8, 550.8], [974.2, 554.7], [939.2, 549.2]], true), run([[939.2, 535.8], [970.8, 539.2], [990.4, 536.2]]), line([970.8, 525], [974.2, 554.7]), ...[946.6, 955.6, 964.6].map((x) => run([[x - 3, 539.6], [x + 3, 540.4], [x + 3, 549.8], [x - 3, 548.6]], true))),
		off(run([[1006, 518.4], [1027.5, 515], [1028, 540.8], [1007.5, 547.5], [991, 543.4]]), line([1008, 533.4], [1027.6, 528.6])),
		off(ring(611, 667.5, 28, 9.5), line([588, 663], [602, 674]), line([594, 660.6], [610, 675])),
		// where the water stood on the old floor, and the spout it should have left by
		off('M497.6 678 Q499 667 526 661.6 Q556 658.6 584 662 M622.4 688 Q610 699.6 574 700.8 Q532 700.6 506 692 Q497 686 497.6 678', 'M441.4 603 Q452 592.6 470 588 Q506 584.4 534 589 Q566 594.6 569 600 Q562 611 536 615 Q504 612.6 480 608.6 Q458 603.4 441.4 603', ring(452.6, 577, 6.2, 6.2)),
		// its hoses and the cables along the wall
		off('M898.6 450.4 Q898.8 472 894 484 Q889 496 887.2 511.6', 'M876.6 523.4 Q858 535.6 836 537.4 Q808 538.6 789 536', 'M79.6 489 Q77 498 66 504 Q54 511 51 521 Q46 540 45 560 Q42.6 590 47.6 636', 'M1179.6 471 Q1214 483 1240 491 Q1270 498 1294 497.8 Q1330 494 1360 481')
	]
};
