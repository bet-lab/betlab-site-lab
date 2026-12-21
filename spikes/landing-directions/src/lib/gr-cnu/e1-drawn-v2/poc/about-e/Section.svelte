<script module lang="ts">
	// The building, drawn in pencil in the photograph's own space (see building.ts). It is drawn in layers that
	// the page turns on one after another as it is read:
	//   0  the lines traced over the photograph (the elevation)
	//   1  the cut: the facade is lifted off and the building is seen in section — its walls and slabs cut and
	//      hatched, its rooms, its stair, the ground under it — and the heat leaving it through roof, walls,
	//      window gaps, floor and slab edges
	//   3  the two majors' readings: the technology in blue pencil, the space in sepia
	//   4  the first repairs: insulation round the walls and roof, new windows, the scaffold, the survey scanner
	//   5  the systems: ventilation with heat recovery, the heat pump, floor heating, the sound of a room
	//   6  the sun: solar panels on the roof, daylight, a garden on the stair house
	//   7  every part named, and each part pressable: the parts the faculty's fields take on
	import { B, CANOPY, DOOR, PH, PW, STAIR, WIN1, WIN1Y, WIN2, WIN2Y, ZONES, type ZoneKey } from './building.js';
	import { arrow, box, hatch, rect, ring, stroke, strokes, wave, zig } from './pencil.js';

	const { l: L, r: R, top: TOP, cap: CAP, roof: ROOF, f2: F2, f2b: F2B, g: G, base: BASE, wall: WL } = B;
	const GROUND = BASE + 2;

	/* ---------- the elevation, traced over the photograph ---------- */
	const windows = [
		...WIN2.map(([a, b], i) => box(a, WIN2Y[0], b - a, WIN2Y[1] - WIN2Y[0], 10 + i) + stroke((a + b) / 2, WIN2Y[0], (a + b) / 2, WIN2Y[1], 20 + i, 0.5)),
		...WIN1.map(([a, b], i) => box(a, WIN1Y[0], b - a, WIN1Y[1] - WIN1Y[0], 30 + i) + stroke((a + b) / 2, WIN1Y[0], (a + b) / 2, WIN1Y[1], 40 + i, 0.5))
	].join('');
	const shell =
		strokes(
			[
				[L, BASE],
				[L, TOP],
				[R, TOP],
				[R, BASE]
			],
			2
		) + stroke(L, CAP, R, CAP, 3);
	const stairHouse =
		strokes(
			[
				[STAIR.l, TOP],
				[STAIR.l, 102],
				[STAIR.r, 102],
				[STAIR.r, TOP]
			],
			4
		) +
		strokes(
			[
				[STAIR.eaveL, STAIR.roofTop],
				[STAIR.eaveL + 30, STAIR.eaveY],
				[STAIR.eaveR - 10, STAIR.eaveY],
				[STAIR.eaveR, STAIR.roofTop],
				[STAIR.eaveL, STAIR.roofTop]
			],
			5
		);
	const entrance = box(DOOR.l, DOOR.t, DOOR.r - DOOR.l, DOOR.b - DOOR.t, 6);
	const canopy = box(CANOPY.l, CANOPY.t, CANOPY.r - CANOPY.l, CANOPY.b - CANOPY.t, 7);
	const ground = stroke(200, GROUND, PW, GROUND, 8, 1.4);
	/* the neighbourhood: the pole and its wires, the old tiled roof, the tree, the neighbour on the right */
	const pole =
		stroke(386, 252, 384, 680, 50) +
		stroke(400, 252, 404, 680, 51) +
		stroke(366, 298, 424, 296, 52) +
		'M393 282 Q300 262 200 232 M393 290 Q300 300 200 318 M398 268 Q450 200 492 160 M404 300 Q450 330 492 404';
	const tree =
		'M300 548 C 298 500, 290 470, 262 420 M291 470 C 310 440, 330 410, 352 382 M276 446 C 250 420, 230 392, 214 360 M262 420 C 266 380, 280 350, 300 318 M322 420 C 340 400, 372 392, 388 372 M244 404 C 226 396, 212 380, 204 372';
	const hanok =
		'M200 403 L268 404 Q 320 432, 372 474 Q 388 486, 398 478 M200 486 L384 490 M224 492 L224 548 M356 492 L356 548' +
		stroke(200, 548, 490, 548, 53) +
		stroke(490, 548, 490, 650, 54);
	const neighbour = strokes(
		[
			[R + 2, 384],
			[PW, 384]
		],
		55
	) + strokes(
		[
			[R + 2, 520],
			[PW, 520]
		],
		56
	);
	/* only in the elevation: what the cut lifts away */
	const elevationOnly =
		canopy +
		box(932, 360, 71, 45, 60) +
		ring(967, 382, 14, 61) +
		stroke(1243, 205, 1243, 648, 62) +
		stroke(1258, 205, 1258, 648, 63) +
		strokes(
			[
				[638, 600],
				[782, 588],
				[782, 665]
			],
			64
		) +
		stroke(658, 598, 658, 665, 65) +
		stroke(780, 648, 1055, 648, 66) +
		stroke(790, 632, 1045, 632, 67) +
		stroke(L, B.tiles, R, B.tiles, 68) +
		stroke(200, 690, PW, 690, 69, 1.4);

	/* ---------- the cut ---------- */
	const leftWall = rect(L, TOP, WL, BASE - TOP);
	const rightWall = rect(R - WL, TOP, WL, BASE - TOP);
	const walls = box(L, TOP, WL, BASE - TOP, 100) + box(R - WL, TOP, WL, BASE - TOP, 101);
	const wallHatch = hatch(L, TOP, WL, BASE - TOP, 9, 102) + hatch(R - WL, TOP, WL, BASE - TOP, 9, 103);
	const slabs =
		box(L, CAP, R - L, ROOF - CAP, 104) +
		box(L + WL, F2, R - L - 2 * WL, F2B - F2, 105) +
		box(L, G, R - L, BASE - G, 106) +
		box(STAIR.l, 95, STAIR.r - STAIR.l, 10, 107) +
		box(STAIR.l, 102, 16, TOP - 102, 108) +
		box(STAIR.r - 16, 102, 16, TOP - 102, 109);
	const slabHatch =
		hatch(L, CAP, R - L, ROOF - CAP, 9, 110) +
		hatch(L + WL, F2, R - L - 2 * WL, F2B - F2, 9, 111) +
		hatch(L, G, R - L, BASE - G, 9, 112);
	const footings =
		box(470, BASE, 62, 40, 113) +
		box(1248, BASE, 62, 40, 114) +
		box(742, BASE, 40, 28, 115) +
		box(1000, BASE, 40, 28, 116);
	const footHatch = hatch(470, BASE, 62, 40, 8, 117) + hatch(1248, BASE, 62, 40, 8, 118);
	/* the stair, flight by flight, up to the stair house */
	function flight(x1: number, y1: number, x2: number, y2: number, n: number, seed: number) {
		const pts: [number, number][] = [];
		for (let i = 0; i <= n; i++) {
			const x = x1 + ((x2 - x1) * i) / n;
			const y = y1 + ((y2 - y1) * i) / n;
			pts.push([x, y]);
			if (i < n) pts.push([x, y + (y2 - y1) / n]);
		}
		return strokes(pts, seed, false, 0.4) + stroke(x1, y1 + 14, x2, y2 + 14, seed + 1, 0.6);
	}
	const stair =
		flight(1012, G, 1134, 521, 8, 120) +
		flight(1134, 521, 1012, F2, 8, 122) +
		flight(1012, F2, 1134, 294, 8, 124) +
		flight(1134, 294, 1000, CAP, 9, 126);
	/* the rooms: partitions, and what each room holds */
	const partitions =
		stroke(760, ROOF, 760, 300, 130) +
		stroke(768, ROOF, 768, 300, 131) +
		stroke(760, 300, 768, 300, 132) +
		stroke(1004, ROOF, 1004, F2, 133) +
		stroke(760, F2B, 760, 520, 134) +
		stroke(768, F2B, 768, 520, 135) +
		stroke(760, 520, 768, 520, 136) +
		stroke(1000, F2B, 1000, G, 137);
	const furniture =
		/* upstairs, the hall: a long table and its chairs */
		stroke(548, 366, 724, 366, 140) +
		stroke(556, 366, 556, F2, 141) +
		stroke(716, 366, 716, F2, 142) +
		[566, 616, 666].map((x, i) => strokes([[x, 344], [x, 384], [x + 22, 384], [x + 22, F2]], 143 + i, false, 0.5)).join('') +
		/* upstairs, the office: a desk, its lamp, a shelf */
		stroke(796, 372, 904, 372, 150) +
		stroke(804, 372, 804, F2, 151) +
		stroke(896, 372, 896, F2, 152) +
		strokes([[878, 372], [890, 340], [872, 326]], 153, false, 0.4) +
		'M860 322 L884 330 L878 340 L856 333 Z' +
		box(928, 296, 62, F2 - 296, 154) +
		stroke(928, 332, 990, 332, 155) +
		stroke(928, 368, 990, 368, 156) +
		/* upstairs, the small room: a bed */
		box(1166, 376, 92, 12, 157) +
		stroke(1170, 388, 1170, F2, 158) +
		stroke(1254, 388, 1254, F2, 159) +
		box(1170, 366, 22, 10, 160) +
		/* downstairs, the children's room: low tables, small chairs, a bookshelf */
		stroke(560, 600, 652, 600, 161) +
		stroke(566, 600, 566, G, 162) +
		stroke(646, 600, 646, G, 163) +
		[540, 662].map((x, i) => strokes([[x, 594], [x, 614], [x + 14, 614], [x + 14, G]], 164 + i, false, 0.5)).join('') +
		box(694, 530, 54, G - 530, 166) +
		stroke(694, 564, 748, 564, 167) +
		stroke(694, 598, 748, 598, 168) +
		/* downstairs, the lobby: a bench, the counter */
		stroke(796, 604, 884, 604, 169) +
		stroke(802, 604, 802, G, 170) +
		stroke(878, 604, 878, G, 171) +
		box(924, 584, 70, G - 584, 172) +
		/* downstairs, the treatment room: a bed and a screen */
		box(1166, 590, 92, 12, 173) +
		stroke(1170, 602, 1170, G, 174) +
		stroke(1254, 602, 1254, G, 175) +
		stroke(1146, 470, 1146, 560, 176, 0.5);
	/* two people at a small scale: one at the hall table, one at the counter */
	const people =
		ring(626, 330, 8, 180) +
		strokes([[626, 338], [628, 366], [644, 372]], 181, false, 0.4) +
		stroke(628, 350, 650, 360, 182, 0.4) +
		ring(950, 552, 8, 183) +
		strokes([[950, 560], [950, 600], [946, G]], 184, false, 0.4) +
		stroke(950, 600, 956, G, 185, 0.4) +
		stroke(950, 572, 934, 586, 186, 0.4);
	/* the ground the building stands in, in layers */
	const earth =
		hatch(200, GROUND + 4, 270, 46, 13, 190, -1) +
		hatch(532, GROUND + 4, 210, 46, 13, 191, -1) +
		hatch(782, GROUND + 4, 218, 46, 13, 192, -1) +
		hatch(1040, GROUND + 4, 208, 46, 13, 193, -1) +
		hatch(1310, GROUND + 4, 34, 46, 13, 194, -1);
	const strata =
		'M200 724 C 380 716, 560 732, 760 722 S 1140 716, 1344 726' +
		'M200 784 C 420 792, 640 776, 860 786 S 1180 792, 1344 780' +
		'M200 846 C 360 838, 620 852, 900 842 S 1220 850, 1344 844';

	/* ---------- the heat that leaves it ---------- */
	const HEAT = [
		arrow(620, CAP - 6, 620, 96, 10, 200),
		arrow(840, CAP - 6, 840, 96, 10, 201),
		arrow(1240, CAP - 6, 1240, 104, 10, 202),
		arrow(L - 4, 300, 430, 300, 10, 203),
		arrow(L - 4, 560, 430, 560, 10, 204),
		arrow(R + 4, 300, 1338, 300, 10, 205),
		arrow(R + 4, 560, 1338, 560, 10, 206),
		arrow(L - 4, 419, 430, 419, 10, 207),
		arrow(R + 4, 419, 1338, 419, 10, 208),
		arrow(700, BASE + 4, 700, 712, 10, 209),
		arrow(1120, BASE + 4, 1120, 712, 10, 210)
	];
	const leaks = [wave(996, 258, 1030, 4, 8), wave(996, 270, 1036, 4, 8), wave(622, 470, 652, 4, 8), wave(622, 482, 656, 4, 8)].join('');
	const heatWords = [
		{ k: 'roof', x: 640, y: 92, a: 'start' },
		{ k: 'wall', x: 426, y: 288, a: 'end' },
		{ k: 'bridge', x: 426, y: 410, a: 'end' },
		{ k: 'gap', x: 1036, y: 246, a: 'start' },
		{ k: 'floor', x: 716, y: 728, a: 'start' }
	] as const;

	/* ---------- the repairs ---------- */
	const insulation =
		zig(L - 10, TOP - 14, L - 10, BASE, 7, 12) +
		stroke(L - 20, TOP - 20, L - 20, BASE, 300) +
		zig(R + 10, TOP - 14, R + 10, BASE, 7, 12) +
		stroke(R + 20, TOP - 20, R + 20, BASE, 301) +
		zig(L - 10, TOP - 10, STAIR.l, TOP - 10, 7, 12) +
		zig(STAIR.r, TOP - 10, R + 10, TOP - 10, 7, 12) +
		stroke(L - 20, TOP - 20, STAIR.l, TOP - 20, 302) +
		stroke(STAIR.r, TOP - 20, R + 20, TOP - 20, 303);
	const newWindows = [
		...WIN2.map(([a, b], i) => box(a + 6, WIN2Y[0] + 6, b - a - 12, WIN2Y[1] - WIN2Y[0] - 12, 310 + i, 0.5)),
		...WIN1.map(([a, b], i) => box(a + 6, WIN1Y[0] + 6, b - a - 12, WIN1Y[1] - WIN1Y[0] - 12, 320 + i, 0.5))
	].join('');
	/* the scaffold the work goes up on, against the right wall */
	const scaffold = (() => {
		const xs = [1312, 1338];
		let d = xs.map((x, i) => stroke(x, 118, x, BASE, 330 + i)).join('');
		const ys = [150, 238, 326, 414, 502, 590];
		ys.forEach((y, i) => {
			d += stroke(1306, y, 1344, y, 340 + i, 0.5);
			if (i < ys.length - 1) d += stroke(i % 2 ? 1312 : 1338, y, i % 2 ? 1338 : 1312, ys[i + 1], 350 + i, 0.5);
		});
		return d;
	})();
	/* the survey: a scanner on its tripod reading the building, and the dimensions it takes */
	const scanner =
		box(430, 598, 18, 14, 360) +
		strokes([[439, 612], [424, GROUND]], 361, false, 0.4) +
		strokes([[439, 612], [454, GROUND]], 362, false, 0.4) +
		strokes([[439, 612], [439, GROUND]], 363, false, 0.4);
	const rays = 'M448 600 L492 145 M448 602 L1288 145 M448 604 L1288 650 M448 606 L760 410';
	const dims =
		stroke(L, 34, R, 34, 370) +
		[L, 760, 1004, R].map((x, i) => stroke(x, 24, x, 44, 371 + i, 0.3) + stroke(x - 6, 40, x + 6, 28, 375 + i, 0.3)).join('');

	/* ---------- the systems ---------- */
	const ducts =
		stroke(520, ROOF + 10, 1150, ROOF + 10, 400) +
		stroke(520, ROOF + 22, 1150, ROOF + 22, 401) +
		[600, 700, 860].map((x, i) => stroke(x, ROOF + 22, x, ROOF + 32, 402 + i, 0.3) + stroke(x - 10, ROOF + 32, x + 10, ROOF + 32, 405 + i, 0.3)).join('') +
		stroke(520, F2B + 8, 1000, F2B + 8, 408) +
		stroke(520, F2B + 20, 1000, F2B + 20, 409) +
		[600, 880].map((x, i) => stroke(x, F2B + 20, x, F2B + 30, 410 + i, 0.3) + stroke(x - 10, F2B + 30, x + 10, F2B + 30, 412 + i, 0.3)).join('');
	const hrv = box(1150, ROOF + 4, 96, 30, 420) + stroke(1150, ROOF + 4, 1246, ROOF + 34, 421, 0.3) + stroke(1150, ROOF + 34, 1246, ROOF + 4, 422, 0.3);
	const sound = 'M700 250 A 24 24 0 0 1 700 298 M690 238 A 40 40 0 0 1 690 310 M680 226 A 56 56 0 0 1 680 322';
	const heatPump = box(1188, 108, 70, 36, 430) + ring(1223, 126, 11, 431) + stroke(1188, 140, 1150, 140, 432, 0.3);
	const floorHeat = 'M520 404 H1000 M520 626 H990';

	/* ---------- the sun ---------- */
	const panels = [0, 1, 2, 3, 4]
		.map((i) => {
			const x = 548 + i * 80;
			return stroke(x, TOP - 22, x + 58, TOP - 52, 440 + i, 0.4) + stroke(x + 4, TOP - 18, x + 62, TOP - 48, 450 + i, 0.3) + stroke(x + 50, TOP - 48, x + 50, TOP - 22, 460 + i, 0.3);
		})
		.join('');
	const sun = ring(268, 92, 20, 470) + [0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
		const a = (i / 8) * Math.PI * 2;
		return stroke(268 + Math.cos(a) * 28, 92 + Math.sin(a) * 28, 268 + Math.cos(a) * 38, 92 + Math.sin(a) * 38, 471 + i, 0.3);
	}).join('');
	const daylight = 'M300 120 L560 92 M300 124 L620 300 M300 128 L640 336 M300 132 L560 380';
	const garden = Array.from({ length: 12 }, (_, i) => {
		const x = 936 + i * 22;
		return `M${x} ${STAIR.eaveY} l4 -12 M${x + 5} ${STAIR.eaveY} l-2 -14 M${x + 9} ${STAIR.eaveY} l5 -9`;
	}).join('');

	/* ---------- where a pointer can press each part ---------- */
	const HITS: Record<ZoneKey, string> = {
		structure: rect(460, BASE - 2, 860, 46) + rect(L, CAP, R - L, ROOF - CAP),
		material: rect(L - 6, ROOF, WL + 12, G - ROOF) + rect(R - WL - 6, ROOF, WL + 12, G - ROOF),
		build: rect(1300, 112, 44, BASE - 112),
		services: rect(L + WL, ROOF, 1250 - L, 42) + rect(L + WL, F2B, 1000 - L - WL, 34) + rect(670, 220, 70, 110),
		energy: rect(L, 90, STAIR.l - L - 40, TOP - 90) + rect(1180, 100, 90, 46),
		digital: rect(416, 590, 46, GROUND - 590) + rect(L, 18, R - L, 34),
		space: rect(L + WL, ROOF + 44, 1150 - L - WL, F2 - ROOF - 44) + rect(L + WL, F2B + 36, 1250 - L - WL, G - F2B - 36),
		green: rect(STAIR.eaveL, 60, STAIR.eaveR - STAIR.eaveL, 26) + rect(240, 64, 60, 60),
		city: rect(370, 248, 46, 432) + rect(200, GROUND + 4, PW - 200, 50) + rect(R + 2, 384, PW - R - 2, 136),
		history: rect(200, 396, 190, 150)
	};
	/** the large areas first, so the small parts lying on them stay pressable */
	const HIT_ORDER = (['space', 'structure', 'city', 'material', 'energy', 'services', 'history', 'digital', 'build', 'green'] as ZoneKey[]).map(
		(k) => ZONES.find((z) => z.key === k)!
	);
</script>

<script lang="ts">
	import { E } from './copy.js';

	let {
		step = 0,
		lit = [],
		labels = false,
		onpick,
		onpoint
	}: {
		step?: number;
		/** the parts lit by the faculty list or a press on the drawing */
		lit?: ZoneKey[];
		/** name the parts on the drawing (wide screens) */
		labels?: boolean;
		onpick?: (z: ZoneKey) => void;
		onpoint?: (z: ZoneKey | null) => void;
	} = $props();

	const cut = $derived(step >= 1);
	const heat = $derived(step === 1 || step === 2);
	const two = $derived(step >= 3);
	const edu = $derived(step >= 4);
	const ind = $derived(step >= 5);
	const glob = $derived(step >= 6);
	const fac = $derived(step >= 7);
	const any = $derived(fac && lit.length > 0);
	const on = (k: ZoneKey) => lit.includes(k);
	const zoneClass = (k: ZoneKey) => `z ${ZONES.find((z) => z.key === k)!.reading}`;
</script>

<svg
	class="sec"
	class:cut
	class:two
	class:fac
	class:any
	viewBox="0 0 {PW} {PH}"
	role="img"
	aria-label={E.drawingLabel}
>
	<!-- the warmth inside the rooms, while the heat is shown leaving them -->
	<g class="warm" class:on={heat}>
		<rect x={L + WL} y={ROOF} width={R - L - 2 * WL} height={F2 - ROOF} />
		<rect x={L + WL} y={F2B} width={R - L - 2 * WL} height={G - F2B} />
	</g>
	<!-- the lamp on the office desk, lit -->
	<circle class="lamp" class:on={cut} cx="868" cy="342" r="26" />

	<!-- the elevation: what was traced over the photograph -->
	<g class="outline">
		<g class={zoneClass('structure')} data-z="structure" class:lit={on('structure')}>
			<path class="l cut-l" pathLength="1" d={shell} />
			<path class="l" pathLength="1" d={stairHouse} />
		</g>
		<g class={zoneClass('energy')} data-z="energy" class:lit={on('energy')}>
			<path class="l beyond" pathLength="1" d={windows} />
		</g>
		<g class={zoneClass('space')} data-z="space" class:lit={on('space')}>
			<path class="l beyond" pathLength="1" d={entrance} />
		</g>
		<g class={zoneClass('city')} data-z="city" class:lit={on('city')}>
			<path class="l" pathLength="1" d={ground} />
			<path class="l thin" pathLength="1" d={pole} />
			<path class="l thin" pathLength="1" d={tree} />
			<path class="l thin" pathLength="1" d={neighbour} />
		</g>
		<g class={zoneClass('history')} data-z="history" class:lit={on('history')}>
			<path class="l" pathLength="1" d={hanok} />
		</g>
		<path class="l thin elev" class:gone={cut} pathLength="1" d={elevationOnly} />
	</g>

	<!-- the cut -->
	<g class="layer" class:on={cut}>
		<g class={zoneClass('material')} data-z="material" class:lit={on('material')}>
			<path class="fill" d={leftWall + rightWall} />
			<path class="l hatch" pathLength="1" d={wallHatch + slabHatch + footHatch} />
		</g>
		<g class={zoneClass('structure')} data-z="structure" class:lit={on('structure')}>
			<path class="l cut-l" pathLength="1" d={walls + slabs} />
			<path class="l" pathLength="1" d={footings} />
			<path class="l thin" pathLength="1" d={stair} />
		</g>
		<g class={zoneClass('space')} data-z="space" class:lit={on('space')}>
			<path class="l" pathLength="1" d={partitions} />
			<path class="l thin" pathLength="1" d={furniture} />
			<path class="l thin" pathLength="1" d={people} />
		</g>
		<g class="ground">
			<path class="l hatch" pathLength="1" d={earth} />
			<path class="l thin" pathLength="1" d={strata} />
		</g>
	</g>

	<!-- the heat leaving it -->
	<g class="layer heat" class:on={heat}>
		{#each HEAT as d, i (i)}<path class="flow" d={d} style:--i={i} />{/each}
		<path class="flow" d={leaks} />
		{#each heatWords as w (w.k)}<text x={w.x} y={w.y} text-anchor={w.a}>{E.heat[w.k]}</text>{/each}
	</g>

	<!-- the first repairs -->
	<g class="layer" class:on={edu} class:new={step === 4}>
		<g class={zoneClass('energy')} data-z="energy" class:lit={on('energy')}>
			<path class="l" pathLength="1" d={insulation} />
			<path class="l thin" pathLength="1" d={newWindows} />
		</g>
		<g class={zoneClass('build')} data-z="build" class:lit={on('build')}>
			<path class="l thin" pathLength="1" d={scaffold} />
		</g>
		<g class={zoneClass('digital')} data-z="digital" class:lit={on('digital')}>
			<path class="l thin" pathLength="1" d={scanner + dims} />
			<path class="ray" d={rays} />
		</g>
	</g>

	<!-- the systems -->
	<g class="layer" class:on={ind} class:new={step === 5}>
		<g class={zoneClass('services')} data-z="services" class:lit={on('services')}>
			<path class="l thin" pathLength="1" d={ducts + hrv} />
			<path class="l thin" pathLength="1" d={sound} />
		</g>
		<g class={zoneClass('energy')} data-z="energy" class:lit={on('energy')}>
			<path class="l thin" pathLength="1" d={heatPump} />
			<path class="ray" d={floorHeat} />
		</g>
	</g>

	<!-- the sun -->
	<g class="layer" class:on={glob} class:new={step === 6}>
		<g class={zoneClass('energy')} data-z="energy" class:lit={on('energy')}>
			<path class="l" pathLength="1" d={panels} />
		</g>
		<g class={zoneClass('green')} data-z="green" class:lit={on('green')}>
			<path class="l thin" pathLength="1" d={sun + garden} />
			<path class="ray" d={daylight} />
		</g>
	</g>

	<!-- the parts, named and pressable -->
	{#if fac}
		{#if labels}
			<g class="names">
				{#each ZONES as z (z.key)}
					<g class="name {z.reading}" class:lit={on(z.key)}>
						<path class="lead" d="M{z.at.x} {z.at.y + 6} L{z.at.to[0]} {z.at.to[1]}" />
						<text x={z.at.x} y={z.at.y} text-anchor={z.at.anchor ?? 'start'}>{z.label}</text>
					</g>
				{/each}
			</g>
		{/if}
		<g class="hits">
			{#each HIT_ORDER as z (z.key)}
				<path
					class="hit {z.reading}"
					class:lit={on(z.key)}
					d={HITS[z.key]}
					role="button"
					tabindex="-1"
					aria-label={z.label}
					onpointerenter={(e) => e.pointerType === 'mouse' && onpoint?.(z.key)}
					onpointerleave={(e) => e.pointerType === 'mouse' && onpoint?.(null)}
					onclick={() => onpick?.(z.key)}
					onkeydown={(e) => (e.key === 'Enter' || e.key === ' ') && onpick?.(z.key)}
				/>
			{/each}
		</g>
	{/if}
</svg>

<style>
	.sec {
		display: block;
		width: 100%;
		height: 100%;
		overflow: visible;
		--pen: #2b3037;
		--c-tech: #2d4b70;
		--c-space: #8d4f27;
		--c-new: #b35a1f;
		--c-heat: #c2551c;
		font-family: var(--font);
	}
	.l {
		fill: none;
		stroke: var(--pen);
		stroke-width: var(--sw, 1.4);
		stroke-linecap: round;
		stroke-linejoin: round;
		stroke-dasharray: 1;
		stroke-dashoffset: 0;
	}
	.thin {
		stroke-width: calc(var(--sw, 1.4) * 0.72);
	}
	.cut-l {
		stroke-width: calc(var(--sw, 1.4) * 1.7);
	}
	.hatch {
		stroke-width: calc(var(--sw, 1.4) * 0.5);
	}
	.fill {
		fill: rgb(43 48 55 / 0.06);
		stroke: none;
	}

	/* the elevation is drawn over the photograph as the page is scrolled: --draw runs 0 to 1, each line set
	   a little after the last; over the photograph the lines are the lamp's light, and they darken to pencil
	   as the paper is laid over it (--pp, 0 to 1) */
	.outline .l {
		stroke-dashoffset: calc(1 - var(--draw, 1));
		stroke: color-mix(in srgb, var(--pen) calc(var(--pp, 1) * 100%), #f6e3c8);
	}
	.cut .outline .l {
		stroke: var(--pen);
	}
	.cut .outline .beyond {
		opacity: 0.45;
	}
	.elev {
		transition: opacity 500ms ease;
	}
	.elev.gone {
		opacity: 0;
	}

	/* a layer draws itself in when it is turned on, and fades when it is turned off */
	.layer {
		opacity: 0;
		transition: opacity 500ms ease;
	}
	.layer.on {
		opacity: 1;
	}
	.layer .l {
		stroke-dashoffset: 1;
		transition: stroke-dashoffset 1500ms cubic-bezier(0.4, 0.1, 0.2, 1);
	}
	.layer.on .l {
		stroke-dashoffset: 0;
	}

	/* the two readings: the technology in blue pencil, the space in sepia; what the current step adds in the
	   lamp's orange */
	.two .tech .l {
		stroke: var(--c-tech);
	}
	.two .space .l {
		stroke: var(--c-space);
	}
	.two .tech .fill {
		fill: rgb(45 75 112 / 0.07);
	}
	.layer.new .l {
		stroke: var(--c-new);
	}

	.warm rect {
		fill: #e2a46e;
		opacity: 0;
		transition: opacity 700ms ease;
	}
	.warm.on rect {
		opacity: 0.16;
	}
	.lamp {
		fill: #e2a46e;
		opacity: 0;
		transition: opacity 900ms ease;
		filter: blur(6px);
	}
	.lamp.on {
		opacity: 0.55;
	}

	/* heat leaving: dashes running outward along each arrow */
	.flow {
		fill: none;
		stroke: var(--c-heat);
		stroke-width: calc(var(--sw, 1.4) * 1.3);
		stroke-linecap: round;
		stroke-dasharray: 10 8;
		animation: run 1.6s linear infinite;
	}
	@keyframes run {
		to {
			stroke-dashoffset: -36;
		}
	}
	.heat text,
	.names text {
		font-size: calc(var(--fs, 14px) * var(--k, 1));
		font-weight: 500;
		letter-spacing: 0;
		paint-order: stroke;
		stroke: var(--paper, #efece5);
		stroke-width: calc(4px * var(--k, 1));
		stroke-linejoin: round;
	}
	.heat text {
		fill: var(--c-heat);
	}
	.ray {
		fill: none;
		stroke: var(--pen);
		stroke-width: calc(var(--sw, 1.4) * 0.6);
		stroke-dasharray: calc(4px * var(--k, 1)) calc(5px * var(--k, 1));
		opacity: 0.7;
	}
	.two .tech .ray {
		stroke: var(--c-tech);
	}
	.two .space .ray {
		stroke: var(--c-space);
	}
	.layer.new .ray {
		stroke: var(--c-new);
	}

	/* the parts: when one is lit, the rest step back */
	.z {
		transition: opacity 300ms ease;
	}
	.any .z:not(.lit) {
		opacity: 0.22;
	}
	.any .z.lit .l {
		stroke-width: calc(var(--sw, 1.4) * 1.5);
	}
	.any .z.lit .l.cut-l {
		stroke-width: calc(var(--sw, 1.4) * 2.2);
	}
	.names .lead {
		fill: none;
		stroke: var(--pen);
		stroke-width: calc(var(--sw, 1.4) * 0.5);
		opacity: 0.6;
	}
	.names .tech text {
		fill: var(--c-tech);
	}
	.names .space text {
		fill: var(--c-space);
	}
	.any .names .name:not(.lit) {
		opacity: 0.3;
	}
	.names .name.lit text {
		font-weight: 700;
	}
	.hit {
		fill: transparent;
		stroke: none;
		cursor: pointer;
		outline: none;
	}
	.hit.lit.tech {
		fill: rgb(45 75 112 / 0.08);
	}
	.hit.lit.space {
		fill: rgb(141 79 39 / 0.08);
	}
	@media (prefers-reduced-motion: reduce) {
		.flow {
			animation: none;
		}
		.layer,
		.layer .l,
		.elev,
		.warm rect,
		.lamp,
		.z {
			transition: none;
		}
	}
</style>
