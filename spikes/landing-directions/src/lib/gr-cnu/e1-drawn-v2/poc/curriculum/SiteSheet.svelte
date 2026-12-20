<script lang="ts">
	// One site, the house the landing opens on, with sheets of tracing paper laid over it stage by stage:
	// at the foundation the paper is laid and the house as it stands is read (its windows, its slab,
	// the heat leaking at the slab's edge); in the advanced stage each major's answer is drawn on it
	// (the insulation round the slab and up the wall, the windows set deeper in the thicker wall); at the
	// capstone the house as the work leaves it comes up under the paper. The lines are in the picture's
	// own units (1360 × 765), as the landing's are; the box shows a 4:3 part of the picture.
	import { SCENES } from '../../walk/copy.js';
	import { rect, wave, zig } from './pencil.js';

	let {
		level,
		before,
		after
	}: {
		/** how far the stages have come: 0 the house alone, 1 read, 2 answered, 3 the work done */
		level: number;
		before: string;
		after: string;
	} = $props();

	/** The part of the picture the 4:3 box shows: the right of it, where the sheet lies. */
	const PART = { x: 306, y: 0, w: 1020, h: 765 };
	const PAPER = { x: 676, y: 262, w: 640, h: 372, rot: -0.6 };
	const TAPE = (x: number, y: number, r: number) => `translate(${x} ${y}) rotate(${r})`;

	type Line = { d: string; dash?: boolean };
	/** What is there: the windows, the slab's two edges, the guide lines, the heat at the slab's edge. */
	const READ: Line[] = [
		{ d: `M690 332 H1300 M690 460 H1300`, dash: true },
		{ d: rect(700, 322, 280, 175) },
		{ d: rect(1052, 327, 158, 143) },
		{ d: `M700 543 H1302 M700 594 H1302` },
		{ d: `${wave(770, 600, 0, 30, 3, 5)} ${wave(900, 600, 0, 30, 3, 5)} ${wave(1040, 600, 0, 30, 3, 5)} ${wave(1170, 600, 0, 30, 3, 5)}`, dash: true }
	];
	/** The two answers: the technical one (the insulation) and the spatial one (the windows set deep). */
	const ANSWER: Line[] = [
		{ d: zig(702, 568, 1300, 568, 18, 16) },
		{ d: `M1236 300 V543 M1250 300 V594 ${zig(1243, 302, 1243, 590, 5, 12)}` },
		{ d: `M700 322 L712 332 M980 322 L968 332 M712 332 H968 V487 H712 Z` },
		{ d: `M1052 327 L1062 337 M1210 327 L1200 337 M1062 337 H1200 V460 H1062 Z` }
	];
	const pos = `${((PART.x / (1360 - PART.w)) * 100).toFixed(1)}% 50%`;
</script>

<figure class="site" class:done={level >= 3}>
	<img class="before" src={before} alt={SCENES[0].alt} style:object-position={pos} decoding="async" />
	<img class="after" class:on={level >= 3} src={after} alt={level >= 3 ? SCENES[0].altAfter : ''} aria-hidden={level >= 3 ? undefined : 'true'} style:object-position={pos} decoding="async" />
	<svg viewBox="{PART.x} {PART.y} {PART.w} {PART.h}" preserveAspectRatio="none" aria-hidden="true" focusable="false">
		<g class="paper" class:on={level >= 1} transform="rotate({PAPER.rot} {PAPER.x + PAPER.w / 2} {PAPER.y + PAPER.h / 2})">
			<rect class="sheet" x={PAPER.x} y={PAPER.y} width={PAPER.w} height={PAPER.h} />
			<rect class="tape" x="-26" y="-7" width="52" height="14" transform={TAPE(PAPER.x + 8, PAPER.y + 6, -38)} />
			<rect class="tape" x="-26" y="-7" width="52" height="14" transform={TAPE(PAPER.x + PAPER.w - 8, PAPER.y + 6, 38)} />
			<rect class="tape" x="-26" y="-7" width="52" height="14" transform={TAPE(PAPER.x + 8, PAPER.y + PAPER.h - 6, 38)} />
			<rect class="tape" x="-26" y="-7" width="52" height="14" transform={TAPE(PAPER.x + PAPER.w - 8, PAPER.y + PAPER.h - 6, -38)} />
		</g>
		{#each [READ, ANSWER] as set, k (k)}
			<g class="lines" class:on={level >= k + 1}>
				{#each set as l, i (i)}
					{#if l.dash}
						<path d={l.d} class="dash" style:--d="{300 + i * 160}ms" />
					{:else}
						<path d={l.d} pathLength="1" style:--d="{300 + i * 160}ms" />
					{/if}
				{/each}
			</g>
		{/each}
	</svg>
</figure>

<style>
	.site {
		position: relative;
		margin: 0;
		aspect-ratio: 4 / 3;
		overflow: hidden;
		background: var(--ground-2);
	}
	img {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.after {
		opacity: 0;
		transition: opacity 900ms ease;
	}
	.after.on {
		opacity: 1;
	}
	svg {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}
	.paper {
		opacity: 0;
		transition: opacity 600ms ease;
	}
	.paper.on {
		opacity: 1;
	}
	.done .paper.on {
		opacity: 0.55;
	}
	.sheet {
		fill: rgb(240 237 230 / 0.6);
		stroke: rgb(255 255 255 / 0.55);
		stroke-width: 1;
		vector-effect: non-scaling-stroke;
	}
	.tape {
		fill: rgb(214 201 166 / 0.78);
	}
	.lines path {
		fill: none;
		stroke: #262b31;
		stroke-opacity: 0.86;
		stroke-width: 1.7;
		vector-effect: non-scaling-stroke;
		stroke-linecap: round;
		stroke-linejoin: round;
		stroke-dasharray: 1 1;
		stroke-dashoffset: 1;
		transition: stroke-dashoffset 900ms cubic-bezier(0.4, 0.1, 0.2, 1) var(--d);
	}
	.lines path.dash {
		stroke-dasharray: 7 6;
		stroke-dashoffset: 0;
		opacity: 0;
		transition: opacity 600ms ease var(--d);
	}
	.lines.on path {
		stroke-dashoffset: 0;
	}
	.lines.on path.dash {
		opacity: 1;
	}
	@media (max-width: 720px) {
		.lines path {
			stroke-width: 1.4;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.after,
		.paper,
		.lines path,
		.lines path.dash {
			transition: none;
		}
	}
</style>
