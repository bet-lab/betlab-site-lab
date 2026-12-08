<script lang="ts">
	// One research area's drawing: a few strokes in the colour of the text around it. The same
	// drawing serves the menu tile, the cards, the research page and the area's own opening.
	import type { TopicId } from './topics.js';

	let { id }: { id: TopicId } = $props();

	const gauss = (mu: number, s: number, a: number, base = 92) => {
		let d = '';
		for (let x = 8; x <= 112; x += 2) d += `${x === 8 ? 'M' : 'L'}${x} ${(base - a * Math.exp(-((x - mu) ** 2) / (2 * s * s))).toFixed(1)}`;
		return d;
	};
	const wave = (y: number, f: number, a: number, x0: number, x1: number) => {
		let d = '';
		for (let x = x0; x <= x1; x += 2) {
			const u = x - x0;
			d += `${x === x0 ? 'M' : 'L'}${x} ${(y + a * Math.sin(u / f) + a * 0.4 * Math.sin(u / (f * 0.41))).toFixed(1)}`;
		}
		return d;
	};
	const posterior = gauss(46, 13, 62);
	const prior = gauss(70, 21, 38);
	const history = wave(52, 7, 9, 8, 56);
	const samples = [30, 38, 42, 45, 48, 51, 55, 60, 68, 77, 90];
</script>

<svg viewBox="0 0 120 120" aria-hidden="true">
	{#if id === 'probabilistic'}
		<path class="a" d="{posterior}L112 92L8 92Z" />
		<path d={posterior} />
		<path class="q" d={prior} />
		<path class="q" d="M8 92H112" />
		{#each samples as x (x)}<circle class="f" cx={x} cy="103" r="1.7" />{/each}
	{:else if id === 'ai'}
		<path d={history} />
		<path class="q" d="M56 18V112" />
		<path class="a" d="M56 50C76 40 94 28 112 24V72C94 66 76 60 56 54Z" />
		<path class="d" d="M56 52C76 50 94 48 112 47" />
		<circle class="f" cx="56" cy="52" r="3" />
		<path d="M10 106H24V98H38V102H56V94H74V100H92V96H112" />
	{:else if id === 'exergy'}
		<rect x="12" y="12" width="96" height="96" rx="12" />
		<rect x="12" y="42" width="66" height="66" rx="10" />
		<rect class="a" x="12" y="72" width="36" height="36" rx="8" />
		<rect x="12" y="72" width="36" height="36" rx="8" />
		<path class="d q" d="M48 72L78 42M78 42L108 12" />
	{:else if id === 'renewable'}
		<path d="M8 50H112" />
		<circle cx="86" cy="26" r="11" />
		<path d="M26 50V98a6 6 0 0 0 12 0V50M52 50V98a6 6 0 0 0 12 0V50M78 50V98a6 6 0 0 0 12 0V50" />
		<path class="d q" d="M14 76H104" />
	{:else}
		<ellipse class="q" cx="60" cy="62" rx="50" ry="36" transform="rotate(-14 60 62)" />
		<ellipse cx="56" cy="60" rx="34" ry="23" transform="rotate(-14 56 60)" />
		<ellipse class="a" cx="52" cy="58" rx="17" ry="11" transform="rotate(-14 52 58)" />
		<ellipse cx="52" cy="58" rx="17" ry="11" transform="rotate(-14 52 58)" />
		<circle class="f" cx="52" cy="58" r="3" />
	{/if}
</svg>

<style>
	svg {
		display: block;
		width: 100%;
		height: 100%;
		overflow: visible;
	}
	svg :global(*) {
		vector-effect: non-scaling-stroke;
		fill: none;
		stroke: currentColor;
		stroke-width: var(--art-stroke, 1.5);
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	svg :global(.f) {
		fill: currentColor;
		stroke: none;
	}
	svg :global(.a) {
		fill: currentColor;
		fill-opacity: 0.16;
		stroke: none;
	}
	svg :global(.d) {
		stroke-dasharray: 3 4;
	}
	svg :global(.q) {
		opacity: 0.5;
	}
</style>
