<script lang="ts">
	// One building cut through, drawn in pencil on a sheet of tracing paper: three floors under a roof,
	// the walls wrapped outside in insulation with the windows set into it, the air a heat-recovery unit
	// moves through a floor, the heat pump in the lane, the shade of solar panels and a garden on the
	// roof, and beside it the lane, its tree and the neighbours. Numbered marks sit on the parts the two
	// majors read; the list under the drawing says what each reading is. The drawing is 1200 × 520 units.
	import type { Reading } from './copy.js';

	let { readings }: { readings: Reading[] } = $props();

	const W = 1200;
	const H = 520;
	const f = (n: number) => Math.round(n * 10) / 10;

	/** A zig-zag between two points, the way insulation is hatched in a section. */
	function zig(x1: number, y1: number, x2: number, y2: number, amp: number, step: number) {
		const len = Math.hypot(x2 - x1, y2 - y1);
		const ux = (x2 - x1) / len;
		const uy = (y2 - y1) / len;
		const n = Math.max(2, Math.round(len / step));
		let d = `M${f(x1)} ${f(y1)}`;
		for (let i = 1; i <= n; i++) {
			const t = (i / n) * len;
			const side = i === n ? 0 : i % 2 ? 1 : -1;
			d += ` L${f(x1 + ux * t - uy * amp * side)} ${f(y1 + uy * t + ux * amp * side)}`;
		}
		return d;
	}
	const box = (x: number, y: number, w: number, h: number) => `M${x} ${y} H${x + w} V${y + h} H${x} Z`;
	/** A crown of leaves: bumps around a circle. */
	function crown(cx: number, cy: number, r: number, n: number) {
		let d = '';
		for (let i = 0; i <= n; i++) {
			const a = (i / n) * Math.PI * 2 - Math.PI / 2;
			const x = cx + Math.cos(a) * r;
			const y = cy + Math.sin(a) * r * 0.86;
			if (i === 0) d = `M${f(x)} ${f(y)}`;
			else {
				const m = a - Math.PI / n;
				d += ` Q${f(cx + Math.cos(m) * r * 1.22)} ${f(cy + Math.sin(m) * r * 1.05)} ${f(x)} ${f(y)}`;
			}
		}
		return d;
	}

	// the walls stand between the windows; the windows sit in the insulation, outside the structure
	const solid: [number, number][] = [
		[110, 136],
		[196, 248],
		[316, 368],
		[436, 470]
	];
	const openings: [number, number][] = [
		[136, 196],
		[248, 316],
		[368, 436]
	];

	const structure = [
		// walls
		...solid.flatMap(([a, b]) => [`M330 ${a} V${b}`, `M342 ${a} V${b}`, `M758 ${a} V${b}`, `M770 ${a} V${b}`]),
		// roof slab, floor slabs, ground slab
		'M330 110 H770',
		'M342 118 H758',
		'M342 222 H758',
		'M342 230 H758',
		'M342 342 H758',
		'M342 350 H758',
		'M342 462 H758',
		// roof finish and the low parapets
		'M312 98 H788',
		'M312 98 V84 H322 V98',
		'M778 98 V84 H788 V98',
		// the ground
		'M20 470 H1180'
	].join(' ');

	const insulation = [
		zig(322, 100, 322, 136, 5, 9),
		...solid.slice(1).map(([a, b]) => zig(322, a, 322, b, 5, 9)),
		zig(778, 100, 778, 136, 5, 9),
		...solid.slice(1).map(([a, b]) => zig(778, a, 778, b, 5, 9)),
		zig(316, 104, 784, 104, 4, 9)
	].join(' ');

	const windows = openings
		.flatMap(([a, b]) => [
			box(317, a, 12, b - a),
			`M323 ${a} V${b}`,
			`M316 ${a} H342 M316 ${b} H342`,
			box(771, a, 12, b - a),
			`M777 ${a} V${b}`,
			`M758 ${a} H784 M758 ${b} H784`
		])
		.join(' ');

	// what the floors hold: desks, a long table and shelves, a low bench and a table
	const furniture = [
		'M398 196 H520 M408 196 V222 M510 196 V222',
		'M540 222 V198 M540 208 H558 V222',
		'M600 196 H706 M610 196 V222 M696 196 V222',
		'M420 316 H640 M432 316 V342 M628 316 V342',
		box(694, 260, 44, 82),
		'M694 288 H738 M694 314 H738',
		'M392 462 V438 H484 V462 M392 448 H484',
		'M520 444 H592 M530 444 V462 M582 444 V462',
		// the lights under each ceiling
		'M460 118 V126 M446 126 H474 M640 118 V126 M626 126 H654',
		'M520 230 V238 M506 238 H534',
		'M560 350 V358 M546 358 H574'
	].join(' ');

	// the roof: a frame of posts and a tilted run of solar panels over a bench, planting at the edges
	const roof = [
		'M440 98 V48 M680 98 V30',
		'M424 54 L698 28 L700 37 L426 63 Z',
		...[0.2, 0.4, 0.6, 0.8].map((t) => {
			const x1 = 424 + 274 * t;
			const y1 = 54 - 26 * t;
			return `M${f(x1)} ${f(y1)} L${f(x1 + 2)} ${f(y1 + 9)}`;
		}),
		'M520 98 V86 H604 V98',
		'M330 98 Q340 86 351 98 Q361 82 373 98 Q384 88 396 98',
		'M704 98 Q714 86 726 98 Q737 82 749 98 Q760 88 770 98'
	].join(' ');

	// the heat pump in the lane, and its pipe into the floor
	const plant = [box(800, 426, 64, 44), 'M818 448 a14 14 0 1 0 28 0 a14 14 0 1 0 -28 0', 'M832 434 V462 M818 448 H846', 'M800 444 H784', 'M350 466 Q362 460 374 466 T398 466 T422 466 T446 466 T470 466 T494 466 T518 466 T542 466 T566 466 T590 466 T614 466 T638 466 T662 466 T686 466 T710 466 T734 466 T752 466'].join(
		' '
	);

	// the neighbours, the lane and its tree: drawn lighter, as the setting
	const setting = [
		'M60 470 V332 L150 284 L240 332 V470',
		'M48 338 L150 280 L252 338',
		box(88, 360, 36, 40),
		box(176, 360, 36, 40),
		box(132, 412, 30, 58),
		'M960 470 V300 H1160 V470',
		'M954 300 H1166 M960 384 H1160',
		box(990, 324, 40, 44),
		box(1064, 324, 40, 44),
		box(990, 406, 40, 44),
		box(1112, 406, 28, 64),
		'M900 470 V394 M900 424 L882 404 M900 412 L920 396',
		crown(900, 352, 50, 9)
	].join(' ');

	// the sun's low ray to the top floor, and the air the unit moves through the middle floor
	const dashed = ['M86 48 L316 166', 'M628 262 C 580 292, 500 292, 432 264', 'M444 304 C 520 324, 598 322, 660 296'].join(' ');
	const arrows = ['M444 256 L432 264 L445 270', 'M648 292 L660 296 L652 306'].join(' ');
	const unit = [box(640, 232, 72, 16), 'M712 240 H758', 'M760 236 V246 M764 236 V246 M768 236 V246'].join(' ');
	const sun = 'M58 40 a12 12 0 1 0 24 0 a12 12 0 1 0 -24 0';

	const soil = Array.from({ length: 72 }, (_, i) => 24 + i * 16)
		.map((x) => `M${x} 486 L${x + 10} 473`)
		.join(' ');
</script>

<div class="fig">
	<div class="art">
		<svg viewBox="0 0 {W} {H}" aria-hidden="true" focusable="false">
			<g class="light">
				<path d={setting} />
				<path d={soil} />
			</g>
			<g class="dash">
				<path d={dashed} />
				<path d={sun} />
			</g>
			<g class="ink">
				<path d={structure} />
				<path d={insulation} class="thin" />
				<path d={windows} />
				<path d={furniture} class="thin" />
				<path d={roof} />
				<path d={plant} />
				<path d={unit} class="thin" />
				<path d={arrows} class="thin" />
			</g>
		</svg>
		{#each readings as r, i (r.part)}
			<span class="mark" style:left="{(r.at[0] / W) * 100}%" style:top="{(r.at[1] / H) * 100}%" aria-hidden="true"
				><span class="num">{i + 1}</span></span
			>
		{/each}
	</div>
</div>

<style>
	/* the sheet the section is drawn on; on a narrow screen it shows the building and lets the setting go */
	.fig {
		background: rgb(255 255 255 / 0.42);
		border: 1px solid var(--paper-rule);
		overflow: hidden;
		padding: clamp(20px, 3vw, 44px) clamp(12px, 2.4vw, 36px) clamp(12px, 1.6vw, 24px);
	}
	.art {
		position: relative;
	}
	svg {
		display: block;
		width: 100%;
		height: auto;
		overflow: visible;
	}
	path {
		fill: none;
		stroke-linecap: round;
		stroke-linejoin: round;
		vector-effect: non-scaling-stroke;
	}
	.ink path {
		stroke: var(--pencil);
		stroke-width: 1.3;
		stroke-opacity: 0.9;
	}
	.ink path.thin {
		stroke-width: 1;
		stroke-opacity: 0.75;
	}
	.light path {
		stroke: var(--pencil);
		stroke-width: 1;
		stroke-opacity: 0.42;
	}
	.dash path {
		stroke: var(--pencil);
		stroke-width: 1;
		stroke-opacity: 0.55;
		stroke-dasharray: 6 5;
	}
	/* a reading's mark: a small ring on the part, its number beside it */
	.mark {
		position: absolute;
		width: 9px;
		height: 9px;
		margin: -5px 0 0 -5px;
		border: 1.5px solid var(--lamp-deep);
		border-radius: 50%;
		background: var(--paper);
		box-sizing: border-box;
	}
	.mark .num {
		position: absolute;
		left: 12px;
		top: -12px;
		font-size: var(--fs-small);
		font-weight: var(--fw-item);
		color: var(--lamp-deep);
		line-height: 1;
	}
	@media (max-width: 720px) {
		.art {
			width: 158%;
			margin-left: -27%;
		}
		.mark {
			width: 8px;
			height: 8px;
			margin: -4px 0 0 -4px;
		}
		.mark .num {
			left: 9px;
			top: -13px;
			font-size: 13px;
		}
	}
</style>
