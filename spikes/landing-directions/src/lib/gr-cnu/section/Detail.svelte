<script lang="ts">
	// A part of the mended building, drawn again where a later section needs it. It takes no paths of
	// its own: each <use> points at a group of the drawing on the stage, here in its place.
	const MENDED = ['ground', 'shell', 'poche', 'sys', 'up', 'r-ins', 'r-wp', 'r-hp', 'r-pv', 'up-skin', 'f-air', 'f-ins', 'f-win', 'f-wrb', 'f-fin', 'f-bl', 'e-ins', 'e-win', 'e-fin'];

	let { at, span, ratio = 1, label, framed = true }: { at: [number, number]; span: number; ratio?: number; label: string; framed?: boolean } = $props();

	const n = (v: number) => Math.round(v * 100) / 100;
	const box = $derived(`${n(at[0] - span / 2)} ${n(at[1] - span / ratio / 2)} ${n(span)} ${n(span / ratio)}`);
</script>

<svg viewBox={box} role="img" aria-label={label} style:aspect-ratio={ratio} class:framed>
	{#each MENDED as id (id)}
		<use href="#sx-{id}" />
	{/each}
</svg>

<style>
	svg {
		display: block;
		width: 100%;
		overflow: hidden;
		background: var(--sx-paper);
	}
	.framed {
		outline: 1px solid var(--sx-ink);
		outline-offset: -1px;
	}
</style>
