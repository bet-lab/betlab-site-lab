// The parts of one building under repair, and who teaches each. The picture is the opening's building from the
// same place, half stripped and half mended, so every part is bare enough to be pointed at: the old streets
// beside it, the concrete frame, the insulation going on, the taped windows with the air grilles and the
// panels, and the ground floor opened up with its new eave. The pencil goes over each part where it stands in
// the picture, and one line of it runs on down to the names.
//
// Nobody is named here. A part takes its teachers by their place in the programme's list (PRIVATE.faculty),
// matched by the fields they work in; the names are read at build time from a file kept out of git.
import { PRIVATE, type Member } from '../../about/facts.js';
import { atX, line, run, sides, zig, type Pt, type Quad, type Stroke } from './pencil.js';

export type Layer = {
	name: string;
	/** the teachers' major, the same for everyone in a part */
	major: string;
	people: Member[];
	strokes: Stroke[];
	/** the line down to the names: it starts at a dot on the part, and may turn once before it runs down */
	lead: readonly [Pt, ...Pt[]];
	/** what a narrow screen's picture closes in on: the middle of the part, and the least it must show of the picture */
	look: { x: number; y: number; w: number; h: number };
};

const lines = (...d: string[]): Stroke => ({ d: d.join(' ') });
const quads = (...q: Quad[]): Stroke => ({ d: q.map((c) => sides(c, 4)).join(' ') });

/** The old streets: the roofs up the slope, the steps, and the lane down to the road. */
const town: Stroke[] = [
	lines(run([[1.4, 207.9], [59.7, 206.1], [104, 221.4], [104, 229.3], [59.7, 214.3], [1.4, 218.6]]), line([59.7, 206.1], [59.7, 214.3])),
	lines(run([[0, 233.6], [45.7, 233.1], [140.7, 260.7]]), run([[0, 247.9], [45.7, 246], [143.6, 272.9]])),
	lines(run([[0, 253.9], [40.7, 265.7], [166.4, 291.4], [173.6, 313.6]]), run([[0, 275], [40.7, 285], [173.6, 313.6]])),
	lines(run([[0, 275.7], [174.6, 315.7], [173.6, 322.6], [0, 283.6]]), line([137.4, 325], [137.4, 372])),
	lines(run([[461, 311.8], [412.5, 311.8], [401.8, 330], [401.8, 332.5], [461, 333.3]])),
	lines(run([[461, 427.5], [402.5, 423.8], [303.8, 452.9], [461, 455.7]])),
	lines(run([[461, 494.4], [283.7, 486.7], [321, 513.3]]), line([349, 516.7], [461, 520.7])),
	lines(
		...(
			[
				[291.7, 476, 305.7, 475.7],
				[285, 480, 307, 480.7],
				[281.7, 482.9, 307, 484.3],
				[274.3, 490.3, 285, 491.3],
				[270.3, 493.7, 284.3, 494.9],
				[267.9, 497.3, 282.3, 498.7],
				[263, 501.6, 280.3, 502.7],
				[261.7, 505.3, 279.7, 506.7],
				[241, 526, 251.7, 526.7],
				[233, 530.7, 251.7, 531.7],
				[227.7, 534.7, 251.7, 535.3]
			] as const
		).map(([a, b, c, d]) => line([a, b], [c, d]))
	),
	lines('M264.8 595.6 Q292 611 318.5 617.8 T374 632.6 Q420 648 463 658.5 T537 684.4 Q552 693 566.7 701')
];

/** The bare frame of the end wall: posts, beams and floor slabs, and the grid line through each post. */
const POSTS: [Pt, Pt][] = [
	[[466.5, 262], [464.6, 571]],
	[[545.8, 226], [545.8, 578]],
	[[634.4, 168], [635.6, 578]]
];
const frame: Stroke[] = [
	lines(run([[442, 272.5], [441, 234], [634.5, 110], [635, 160], [442, 272.5]]), line([442, 239.5], [635, 114.5])),
	lines(line([462, 275], [460.3, 571]), line([471.5, 284], [468.8, 571])),
	lines(line([539.3, 249], [540, 578.5]), line([552.3, 241], [551.5, 578.5])),
	lines(line([627.3, 202], [627.8, 578.5]), line([641, 170], [643, 578.5])),
	lines(line([462, 275], [641, 170]), line([471.5, 284], [538.5, 249]), line([552.6, 241], [626.8, 202])),
	lines(run([[440.5, 395.9], [440.5, 391.7], [635, 317.6], [635, 325.5], [440.5, 395.9]]), line([470.3, 410.8], [540, 387.6]), line([552, 383.8], [627, 360.3])),
	lines(run([[440.4, 518.3], [440.4, 511.8], [635.5, 482.3], [635.5, 490.6], [440.4, 518.3]]), line([470.3, 535.3], [540, 528]), line([552, 527], [627.6, 519])),
	{ d: POSTS.slice(1).map(([a, b]) => line(a, b, 22)).join(' '), dash: true }
];

/** The insulation going on: the stepped edge of the boards, their joints, and their thickness at the corner. */
const skin: Stroke[] = [
	{ d: zig([641.6, 174], [641.2, 316], 2.8, 6) },
	{ d: zig([641.4, 334], [641.2, 481], 2.8, 6) },
	lines(run([[644, 170.4], [798.5, 197], [798.5, 224.8], [814.2, 227.5], [814.2, 255.7], [830.3, 257.9], [830.3, 285], [814.2, 282.9], [814.2, 306]])),
	lines(run([[644, 330.2], [792.3, 352.5], [792.3, 377], [815.5, 380.2], [815.5, 412], [821.7, 414], [821.7, 436.4], [836.9, 437.9], [836.9, 465], [852, 465.9], [852, 491.8]])),
	quads([[697.6, 210.5], [765.8, 219.5], [765.8, 288.8], [697.6, 280.2]], [[697.6, 368.2], [766.7, 375.4], [766.7, 445.9], [697.6, 440.9]]),
	lines(
		line([644, 198.2], [697.6, 207.3]),
		line([644, 227.8], [697.6, 235.5]),
		line([644, 257.6], [697.6, 265.2]),
		line([697.8, 178.6], [697.8, 210]),
		line([749.6, 187.3], [749.6, 217.4]),
		line([765.8, 220.4], [798.5, 224.8]),
		line([765.8, 247.7], [814.2, 254.6]),
		line([765.8, 275.4], [814.2, 282.9]),
		line([782, 250], [782, 277.8])
	),
	lines(
		line([644, 362.2], [697.6, 368.2]),
		line([644, 423], [697.6, 426.8]),
		line([644, 453], [836.9, 465]),
		line([692.4, 426.6], [692.4, 455.8]),
		line([702.6, 456.6], [702.6, 484.6]),
		line([766.7, 432.6], [821.7, 436.4]),
		line([783.3, 434], [783.3, 461.6]),
		line([801.2, 435.2], [801.2, 462.8]),
		line([804.4, 463], [804.4, 489.6])
	)
];

/** What keeps the air in and changes it: the tape round the new windows, the grilles, the panels on the roof,
 * and the line that ties them from floor to floor. */
const BLADES = [0.3, 0.5, 0.7];
const grille = (q: Quad) =>
	[
		run(q, true),
		...BLADES.map((t) => line([q[0][0] + 2.6, q[0][1] + (q[3][1] - q[0][1]) * t + 0.4], [q[1][0] - 2.6, q[1][1] + (q[2][1] - q[1][1]) * t - 0.4]))
	].join(' ');
const PANEL: [Pt, Pt] = [[917.7, 141.5], [1237.1, 211.8]];
const air: Stroke[] = [
	lines(
		run([[871.6, 154.2], ...PANEL, [1197.6, 222.3]]),
		...[951.6, 984.2, 1016.3, 1047.2, 1076.8, 1106, 1133.9, 1160.8, 1187.4, 1212.4].map((x) => {
			const a = atX(...PANEL, x);
			return run([a, [a[0] - 27, a[1] + 7.9]]);
		})
	),
	quads([[840.9, 231.6], [905, 242.2], [905.2, 313.1], [841.1, 303.9]], [[979.3, 256.4], [1035.5, 265.6], [1035.9, 331], [979.6, 323.6]]),
	quads([[842, 381.7], [906.1, 388.6], [906.3, 459.5], [842.1, 455]], [[980.9, 395.7], [1037.9, 401.4], [1038, 467.8], [981, 464.2]]),
	lines(grille([[916.7, 247], [932.7, 250], [932.7, 269.2], [916.7, 266.7]]), grille([[917.4, 390.5], [933.5, 392], [933.5, 411], [917.4, 410.3]])),
	{ d: [line([925, 168], [925, 247]), line([925.2, 269.4], [925.4, 390])].join(' '), dash: true }
];

/** The ground floor opened to the street: the frames of the long windows, the eave over them, the floor carried
 * through level with the ground outside. */
const EAVE: { up: [Pt, Pt]; low: [Pt, Pt] } = { up: [[681.8, 507.3], [1307, 533.3]], low: [[659.8, 520.2], [1308, 540.4]] };
type Frame = { q: Quad; m: [number, number][]; rail: [number, number] };
const FRAMES: Frame[] = [
	{ q: [[812.1, 530.5], [929.5, 535], [929.5, 653.8], [812.1, 658.2]], m: [[837, 842], [897, 902.7]], rail: [571.6, 616.4] },
	{ q: [[955, 535.9], [1055, 539], [1055.8, 648.7], [955, 653]], m: [[974.4, 980.2], [1025.4, 1031]], rail: [572.9, 615] },
	{ q: [[1078.7, 540.4], [1166.7, 543], [1167.6, 645], [1078.7, 648]], m: [[1094, 1099.8], [1140.2, 1146.5]], rail: [574.6, 613.6] },
	{ q: [[1187.5, 543.8], [1262.6, 545.9], [1263.5, 643.6], [1187.5, 645.4]], m: [[1200.4, 1206], [1239.8, 1246]], rail: [576, 612.3] }
];
const frames = ({ q, m, rail }: Frame): Stroke => {
	const up = (x: number) => line(atX(q[0], q[1], x), atX(q[3], q[2], x));
	return lines(sides(q, 4), ...m.flat().map(up), ...rail.flatMap((y) => [line([q[0][0], y], [m[0][0], y]), line([m[1][1], y], [q[1][0], y])]));
};
const RAFTERS = [706.8, 732.5, 758.2, 782.9, 806.8, 831.3, 853.2, 876.8, 899.6, 922.9, 943.2, 965, 986, 1004.8, 1024, 1041.3, 1059.4, 1076.7, 1093.7, 1110.6, 1126.7, 1142.3, 1157.7, 1172.7, 1188.5, 1202.7, 1218, 1232, 1245.2, 1257.9, 1270.2, 1282.7, 1295];
const ground: Stroke[] = [
	lines(run([[659.8, 500.2], [659.8, 520.2], [1308, 540.4], [1307, 533.3], [681.8, 507.3], [659.8, 500.2]])),
	{ d: RAFTERS.map((x) => line(atX(...EAVE.up, x), atX(...EAVE.low, x))).join(' ') },
	...FRAMES.map(frames),
	{ d: line([668, 661.2], [1290, 642.6]), dash: true }
];

/** Who teaches which part, by place in the programme's list (the numbers go with that list's order), from the
 * streets on the left to the shop front. Three of the lines down run on the middle of the posts between the
 * ground-floor windows. */
const PARTS: { name: string; who: number[]; strokes: Stroke[]; lead: Layer['lead']; look: Layer['look'] }[] = [
	{ name: '도시와 역사', who: [12, 13, 15], strokes: town, lead: [[244.6, 528.6]], look: { x: 250, y: 396, w: 500, h: 330 } },
	{ name: '구조와 재료', who: [0, 1, 2, 7], strokes: frame, lead: [[465.4, 552]], look: { x: 545, y: 348, w: 500, h: 440 } },
	{ name: '시공', who: [3, 5], strokes: skin, lead: [[802.3, 474]], look: { x: 740, y: 330, w: 500, h: 350 } },
	{ name: '환경과 설비 · 에너지', who: [4, 6], strokes: air, lead: [[925.4, 400.5], [943, 402]], look: { x: 985, y: 306, w: 500, h: 360 } },
	{ name: '건축 계획과 설계', who: [8, 9, 10, 11, 14], strokes: ground, lead: [[1177, 552]], look: { x: 1040, y: 582, w: 520, h: 230 } }
];

export const LAYERS: Layer[] = PARTS.map(({ who, ...part }) => {
	const people = who.flatMap((i) => PRIVATE?.faculty[i] ?? []);
	return { ...part, people, major: people[0]?.major ?? '' };
}).filter((l) => l.people.length);

// A teacher added to the list stands in no part until PARTS says which, and would be missing from the page.
if (import.meta.env.SSR && PRIVATE) {
	const left = PRIVATE.faculty.length - LAYERS.reduce((n, l) => n + l.people.length, 0);
	if (left) console.warn(`about-j/layers.ts: ${left} on the programme's list stand in no part (see PARTS)`);
}
