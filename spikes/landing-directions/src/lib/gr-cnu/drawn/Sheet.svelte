<script lang="ts">
	// One sheet of tracing paper and its pencil lines, laid over a picture in that picture's own
	// coordinates. On the walk the stage moves it every frame (`set`): which part of the picture is on
	// the screen, how far the hand has drawn, how much of the sheet is there. Standing still (less
	// motion, or the pictures did not come) it is drawn whole over a picture of a known part.
	import { H, W, type Rect } from './media.js';
	import type { Sheet } from './sketch.js';

	let {
		sheet,
		ink = 'graphite',
		still = false,
		part = { x: 0, y: 0, w: W, h: H },
		px = 1440,
		quiet = 1
	}: {
		sheet: Sheet;
		/** graphite on a light sheet; chalk — a pale pencil catching the lamp — on the dusk paper */
		ink?: 'graphite' | 'chalk';
		/** standing still, drawn whole: not moved by the walk */
		still?: boolean;
		/** standing still: the part of the picture the box shows */
		part?: Rect;
		/** standing still: how wide the box is on the screen, in px */
		px?: number;
		/** standing still: how much of the sheet is there */
		quiet?: number;
	} = $props();

	/** Standing still, the pencil's weight in the picture's units. */
	const weight = $derived(((px < 720 ? 1.5 : 1.8) * part.w) / Math.max(1, px));

	let svg = $state<SVGSVGElement>();
	let strokes = $state<SVGGElement>();
	let last = '';

	const TAPE = (x: number, y: number, r: number) => `translate(${x} ${y}) rotate(${r})`;

	/**
	 * Lay the sheet over the part `rect` of the picture now on a box `width` px wide: `shown` is how
	 * much of the sheet is there (0 – 1), `drawn` how far the hand has come along its lines (0 – 1).
	 */
	export function set(rect: Rect, width: number, shown: number, drawn: number) {
		if (!svg || !strokes) return;
		svg.style.opacity = shown.toFixed(3);
		if (shown <= 0) return;
		const box = `${rect.x.toFixed(2)} ${rect.y.toFixed(2)} ${rect.w.toFixed(2)} ${rect.h.toFixed(2)}`;
		if (box !== last) {
			svg.setAttribute('viewBox', box);
			last = box;
		}
		// the pencil keeps its weight on the screen however near the camera is
		const u = rect.w / Math.max(1, width);
		const narrow = width < 720;
		strokes.setAttribute('stroke-width', ((narrow ? 1.5 : 1.8) * u).toFixed(3));
		const paths = strokes.children;
		const n = paths.length;
		for (let i = 0; i < n; i++) {
			const p = paths[i] as SVGPathElement;
			// each line starts when the one before it is well under way
			const own = Math.min(1, Math.max(0, (drawn * (n * 0.55 + 1) - i * 0.55) / 1));
			if (p.dataset.dash) {
				p.style.opacity = own.toFixed(3);
				p.setAttribute('stroke-dasharray', `${(7 * u).toFixed(2)} ${(6 * u).toFixed(2)}`);
			} else {
				p.style.strokeDashoffset = (1 - own).toFixed(4);
			}
		}
	}
</script>

<svg
	bind:this={svg}
	class="sheet {ink}"
	viewBox="{part.x} {part.y} {part.w} {part.h}"
	preserveAspectRatio="none"
	aria-hidden="true"
	focusable="false"
	style:opacity={still ? quiet : 0}
>
	{#if sheet.paper}
		{@const pa = sheet.paper}
		<g transform="rotate({pa.rot} {pa.x + pa.w / 2} {pa.y + pa.h / 2})">
			<rect class="paper" x={pa.x} y={pa.y} width={pa.w} height={pa.h} />
			<rect class="tape" x="-26" y="-7" width="52" height="14" transform={TAPE(pa.x + 8, pa.y + 6, -38)} />
			<rect class="tape" x="-26" y="-7" width="52" height="14" transform={TAPE(pa.x + pa.w - 8, pa.y + 6, 38)} />
			<rect class="tape" x="-26" y="-7" width="52" height="14" transform={TAPE(pa.x + 8, pa.y + pa.h - 6, 38)} />
			<rect class="tape" x="-26" y="-7" width="52" height="14" transform={TAPE(pa.x + pa.w - 8, pa.y + pa.h - 6, -38)} />
		</g>
	{/if}
	<g bind:this={strokes} class="strokes" stroke-width={still ? weight : 2.4}>
		{#each sheet.strokes as s, i (i)}
			{#if s.dash}
				<path d={s.d} data-dash="1" stroke-dasharray={still ? `${7 * (weight / 1.8)} ${6 * (weight / 1.8)}` : '10 8'} />
			{:else}
				<path d={s.d} pathLength="1" />
			{/if}
		{/each}
	</g>
</svg>

<style>
	.sheet {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		pointer-events: none;
		overflow: hidden;
	}
	.paper {
		fill: rgb(240 237 230 / 0.6);
		stroke: rgb(255 255 255 / 0.55);
		stroke-width: 1;
	}
	.tape {
		fill: rgb(214 201 166 / 0.78);
	}
	.strokes {
		fill: none;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	.graphite .strokes {
		stroke: #262b31;
		stroke-opacity: 0.86;
	}
	.chalk .strokes {
		stroke: #ece5d6;
		stroke-opacity: 0.72;
	}
	.strokes path[pathLength] {
		stroke-dasharray: 1 1;
	}
</style>
