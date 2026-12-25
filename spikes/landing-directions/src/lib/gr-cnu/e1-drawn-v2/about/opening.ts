// The sheet of the opening: tracing paper over the front of the old building, and on it what a hand draws to
// mend it. As on a drawing for alterations, a broken line is what is taken away — the tank on the roof, the
// condensers and their pipes, the thin concrete canopies, the barred windows — and a whole line is what is
// new. Every line is measured on the two pictures (the old front and the mended one, taken from one place).
import { atX, line, ring, run, sides, type Pt, type Quad, type Stroke } from './pencil.js';

/** The paper: its corners (top left first, clockwise) on the wide picture and on the upright cut of it. */
export const PAPER: { d: Quad; p: Quad } = {
	d: [
		[785, 60],
		[1265, 55],
		[1271, 674],
		[791, 679]
	],
	p: [
		[668, 98],
		[922, 95],
		[925, 678],
		[671, 681]
	]
};

/** A new window: its opening, where its frame meets the far reveal, its mullion, and the blind's lower bar. */
type Window = { q: Quad; reveal: number; mullion: number; blind?: [Pt, Pt] };

const UPPER: Window[] = [
	{ q: [[697.6, 207], [767, 219.3], [768, 292.6], [697, 283]], reveal: 762.6, mullion: 728 },
	{ q: [[844.6, 232.5], [905.8, 242.8], [906.4, 310.4], [844.6, 302.2]], reveal: 901.8, mullion: 869.5, blind: [[844.6, 271.2], [901.8, 279.3]] },
	{ q: [[982.7, 256.3], [1036.5, 265.3], [1037.5, 329.2], [983, 322]], reveal: 1032.5, mullion: 1003.7, blind: [[983, 292.4], [1032.6, 299.2]] },
	{ q: [[1102.9, 276.8], [1150.7, 285], [1151.7, 344], [1103.1, 339]], reveal: 1146.7, mullion: 1120.6, blind: [[1103, 311], [1147, 317.5]] },
	{ q: [[1211.2, 295.2], [1253.3, 302.6], [1254.4, 358.4], [1211.7, 353.8]], reveal: 1249, mullion: 1225.2, blind: [[1211.4, 327.6], [1249.2, 333]] }
];
const LOWER: Window[] = [
	{ q: [[697.4, 368.4], [767.4, 375.6], [768.4, 447.5], [697, 443]], reveal: 762.4, mullion: 728 },
	{ q: [[845.1, 383.5], [906.2, 389.4], [906.9, 457], [845.1, 453.3]], reveal: 899.7, mullion: 870.2 },
	{ q: [[983.9, 397.1], [1037.6, 402.7], [1038.3, 465.8], [984.2, 462.9]], reveal: 1030.6, mullion: 1004.7 },
	{ q: [[1104, 409.5], [1151.9, 414.3], [1152.7, 473.6], [1104.4, 471.2]], reveal: 1144.5, mullion: 1121.6 },
	{ q: [[1212.9, 420.2], [1255.1, 424.4], [1256, 480.6], [1213.5, 478.3]], reveal: 1247.7, mullion: 1226.9 }
];

const between = (q: Quad, x: number, over = 0) => line(atX(q[0], q[1], x), atX(q[3], q[2], x), over);
const pane = (w: Window) =>
	[sides(w.q, 4), between(w.q, w.reveal), between(w.q, w.mullion), w.blind ? line(...w.blind) : ''].filter(Boolean).join(' ');

/** An air grille: its frame and its blades. */
const GRILLES: Quad[] = [
	[[917.3, 244.5], [933, 247.1], [933, 266.8], [917.3, 264.4]],
	[[1190.2, 291.7], [1202.1, 293.3], [1202.1, 310.6], [1191, 308.8]],
	[[917.7, 389.9], [933.8, 391.4], [933.6, 410.8], [918.1, 409.6]],
	[[1191.8, 418], [1203.7, 419.4], [1203.5, 436.3], [1192.4, 435.2]]
];
const grille = (q: Quad) => {
	const blade = (t: number) => {
		const a: Pt = [q[0][0] + 2.6, q[0][1] + (q[3][1] - q[0][1]) * t + 0.4];
		const b: Pt = [q[1][0] - 2.6, q[1][1] + (q[2][1] - q[1][1]) * t - 0.4];
		return line(a, b);
	};
	return [run(q, true), blade(0.3), blade(0.5), blade(0.7)].join(' ');
};

/** The panels on the roof: their back edge, their ends, the joints between them and the posts they stand on. */
const BACK: [Pt, Pt] = [[917.7, 141.5], [1237.1, 211.8]];
const FRONT: [Pt, Pt] = [[871.6, 154.2], [1197.6, 222.3]];
const JOINTS = [951.6, 984.2, 1016.3, 1047.2, 1076.8, 1106, 1133.9, 1160.8, 1187.4, 1212.4];
const panels = [
	run([FRONT[0], BACK[0], BACK[1], FRONT[1]]),
	...JOINTS.map((x) => {
		const a = atX(...BACK, x);
		return run([a, [a[0] - 27, a[1] + 7.9]]);
	})
].join(' ');
const posts = ([[933.5, 159, 169], [999, 172.6, 183], [1059.5, 186, 195.4], [1117, 199, 207.4], [1170, 210, 218.6], [1218.5, 219.6, 228.8]] as const)
	.map(([x, a, b]) => line([x, a], [x, b]))
	.join(' ');

/** The long shop windows of the ground floor: the opening, its two mullions and the rail across the side lights. */
type Front = { q: Quad; m: [number, number][]; rail: [number, number] };
const FRONTS: Front[] = [
	{ q: [[816.6, 530.5], [928.4, 534.1], [928.4, 654.4], [817.2, 659]], m: [[840.2, 845.6], [893.8, 900.3]], rail: [611, 619] },
	{ q: [[957.8, 535.2], [1055.3, 537.7], [1055.8, 652], [958.1, 655.6]], m: [[976, 982], [1024.2, 1030.8]], rail: [610.6, 617.3] },
	{ q: [[1082.2, 538.9], [1167.8, 541.7], [1168.6, 652.7], [1082.5, 651.9]], m: [[1096.6, 1103.3], [1139.5, 1146.3]], rail: [610.5, 616.3] },
	{ q: [[1192, 542.5], [1265, 544.8], [1266.1, 646.7], [1192.8, 648]], m: [[1202.8, 1209.5], [1240, 1245.8]], rail: [609.7, 615.3] }
];
const front = ({ q, m, rail }: Front) =>
	[
		sides(q, 4),
		...m.flat().map((x) => between(q, x)),
		...rail.flatMap((y) => [line([q[0][0], y], [m[0][0], y]), line([m[1][1], y], [q[1][0], y])])
	].join(' ');

/** What is new, in the order it is drawn: the roof, the windows floor by floor, the eave and the ground floor. */
export const NEW: Stroke[] = [
	{ d: [line([760, 132.6], [1287, 241.9]), line([760, 138.2], [1287, 246.2])].join(' ') },
	{ d: run([[770, 134.6], [770, 113], [869.7, 134], [869.7, 155.8]]) },
	{ d: panels },
	{ d: posts },
	...UPPER.map((w) => ({ d: pane(w) })),
	{ d: [grille(GRILLES[0]), grille(GRILLES[1])].join(' ') },
	...LOWER.map((w) => ({ d: pane(w) })),
	{ d: [grille(GRILLES[2]), grille(GRILLES[3])].join(' ') },
	{
		d: [
			run([[1065.3, 234.8], [1072.3, 233.2], [1079.4, 234.5], [1079.4, 244.8], [1072.4, 246], [1065.3, 245.3]], true),
			line([1070.2, 246], [1072.5, 520]),
			line([1074.4, 246], [1077, 520.2])
		].join(' ')
	},
	{ d: [line([655, 503.8], [1312, 534.7]), line([655, 511], [1309.5, 535.8]), line([655, 517.2], [1309.5, 539.7]), line([1312, 534.7], [1309.5, 539.7])].join(' ') },
	...FRONTS.map((f) => ({ d: front(f) }))
];

/** A canopy over an old window: the face of the slab and the end that turns to the wall. */
const canopy = (q: Quad, end: [number, number, number]) => `${run(q, true)} ${run([q[0], [end[0], end[1]], [end[0], end[2]], q[3]])}`;
/** A condenser on its bracket: the case, its side, the fan. */
const condenser = (q: Quad, side: [number, number, number], fan: [number, number, number, number]) =>
	`${run(q, true)} ${run([q[0], [side[0], side[1]], [side[0], side[2]], q[3]])} ${ring(...fan)}`;

/** What is taken away. */
export const GONE: Stroke[] = [
	// the tank on the roof
	{ d: 'M804.3 141.4 V130 Q805.5 118.5 823.8 115 Q838 106.5 851 112.6 Q871.5 117.5 873.3 130 V156', dash: true },
	// the canopies over the windows
	{ d: canopy([[697.6, 196], [781, 210.7], [781, 216.7], [697.6, 203.8]], [687.6, 200.3, 208]), dash: true },
	{ d: canopy([[847.6, 222.8], [920.9, 235.3], [920.9, 241.2], [847.6, 228.4]], [836.2, 225.3, 233.1]), dash: true },
	{ d: canopy([[985.9, 246.7], [1050.7, 258.3], [1050.7, 263.7], [985.9, 251.9]], [973.3, 250.4, 256.9]), dash: true },
	{ d: canopy([[1108.5, 268.3], [1165, 278.1], [1165, 283.1], [1108.5, 273]], [1095.2, 270.2, 277.2]), dash: true },
	{ d: canopy([[1215.6, 286.9], [1266.1, 295.4], [1266.1, 300], [1215.6, 291.5]], [1202, 288.7, 295.4]), dash: true },
	{ d: canopy([[697.6, 358.3], [779.8, 366.6], [779.8, 373.1], [697.6, 364.8]], [688, 359.4, 367.4]), dash: true },
	{ d: canopy([[847.6, 374.3], [921.6, 381.7], [921.6, 387.8], [847.6, 379.8]], [836.2, 374.3, 383]), dash: true },
	{ d: canopy([[987.4, 388.5], [1052.6, 395.7], [1052.6, 401.3], [987.4, 394.4]], [974.8, 388.3, 397.2]), dash: true },
	{ d: canopy([[1110, 401.3], [1167, 407.8], [1167, 413], [1110, 407]], [1097.6, 401.5, 409.3]), dash: true },
	{ d: canopy([[1218, 412.6], [1268.3, 418.5], [1268.3, 422.8], [1218, 417.6]], [1204.8, 413, 419.4]), dash: true },
	// the condensers under them, with the pipes that hang from the holes in the wall
	{ d: condenser([[881.2, 305.5], [913.1, 310.2], [913.1, 334], [881.2, 330.5]], [870.9, 309, 335.7], [893.1, 320.2, 9.3, 11.2]), dash: true },
	{ d: 'M915.2 258.1 Q919.8 261 919.5 268 L917.8 302 Q916.8 314 912.9 324.5', dash: true },
	{ d: condenser([[1018.9, 325], [1045.2, 328.7], [1045.2, 352.2], [1018.9, 348.5]], [1005.9, 328.1, 354], [1028.5, 338.7, 8.3, 10.6]), dash: true },
	{ d: condenser([[828.6, 462.8], [861.2, 464.8], [861.2, 491.9], [828.6, 489.8]], [821.2, 463.6, 489.8], [841, 476.9, 9.7, 11.4]), dash: true },
	{ d: 'M814 393.3 Q818.4 395.5 818.3 401 L816 432 L815.7 457.9 Q817 468 821.2 475.2', dash: true },
	{ d: condenser([[1207.6, 487.4], [1228.9, 488.9], [1228.9, 511.7], [1207.6, 509.3]], [1198.5, 488, 508.9], [1215.6, 499, 6.9, 9.6]), dash: true },
	{ d: 'M1186.5 429.3 Q1190.6 432 1190.9 438.9 L1189.6 468.5 Q1191 486 1198.9 498.1', dash: true },
	// the barred windows of the ground floor
	{ d: run([[843.6, 530.5], [905.7, 531], [906, 600.5], [844, 600]], true), dash: true },
	{ d: run([[983.1, 533.9], [1037.4, 535.7], [1038.7, 600], [984.1, 599.6]], true), dash: true },
	{ d: run([[1104.1, 538], [1152, 540], [1153.1, 600.2], [1104.8, 600]], true), dash: true },
	{ d: run([[1213.1, 541.9], [1254.8, 543.5], [1256.3, 600], [1213.7, 600]], true), dash: true }
];
