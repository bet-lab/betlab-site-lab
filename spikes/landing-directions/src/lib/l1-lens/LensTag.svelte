<script lang="ts">
	// A short leader from a lens rim to two lines of mono text: what the lens reads. Flips to the
	// other side when the lens is near the pane edge. SVG, pane px.
	import type { LensView } from './types.js';

	let {
		lens,
		w,
		lines,
		angle = -38,
		prefer = 'right'
	}: { lens: LensView; w: number; lines: string[]; angle?: number; prefer?: 'left' | 'right' } = $props();

	const R = $derived(lens.r * lens.open + 4);
	// a quiet plate keeps the mono text legible over any photo (mono advance ≈ 0.6 em + tracking)
	const pw = $derived(Math.max(...lines.map((l) => l.length)) * 6.95 + 20);
	const flip = $derived(
		prefer === 'left' ? lens.x - R - 70 - pw > 0 : lens.x + R + 70 + pw > w
	);
	const a = $derived((angle * Math.PI) / 180);
	const sx = $derived(lens.x + (flip ? -1 : 1) * Math.cos(a) * R);
	const sy = $derived(lens.y + Math.sin(a) * R);
	const ex = $derived(sx + (flip ? -1 : 1) * 22);
	const ey = $derived(sy - 18);
	const tx = $derived(ex + (flip ? -1 : 1) * 30);
	const ph = $derived(lines.length * 15 + 11);
	const px = $derived(flip ? tx - pw : tx);
</script>

{#if w >= 600 && lens.open > 0.05 && R > 30}
	<g class="tag" style:opacity={Math.min(1, (lens.open - 0.05) * 1.6)}>
		<path d="M{sx} {sy}L{ex} {ey}H{tx}" />
		<rect x={px} y={ey - 12} width={pw} height={ph} />
		<circle cx={sx} cy={sy} r="1.6" />
		{#each lines as line, i (i)}
			<text x={tx + (flip ? -10 : 10)} y={ey + 3 + i * 15} text-anchor={flip ? 'end' : 'start'} class:dim={i > 0}
				>{line}</text
			>
		{/each}
	</g>
{/if}

<style>
	.tag path {
		fill: none;
		stroke: rgba(240, 238, 232, 0.7);
		stroke-width: 1;
	}
	.tag rect {
		fill: rgba(10, 11, 12, 0.78);
	}
	.tag circle {
		fill: rgba(240, 238, 232, 0.9);
	}
	.tag text {
		font: 400 11px/1 var(--mono);
		letter-spacing: 0.03em;
		fill: rgba(242, 240, 235, 0.95);
	}
	.tag text.dim {
		fill: rgba(242, 240, 235, 0.7);
	}
</style>
