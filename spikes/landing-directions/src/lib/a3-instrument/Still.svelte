<script lang="ts">
	// Reduced motion: one rendered still of a chapter's drawing, with its labels as real text.
	import type { Snapshot } from './stage.js';
	let { snap, alt }: { snap: Snapshot | null | undefined; alt: string } = $props();
</script>

{#if snap}
	<figure class="still">
		<img src={snap.url} {alt} />
		{#each snap.labels as l (l.text)}
			<span class="tag dir-{l.dir}" class:heat={l.tone === 'heat'} style:left="{l.x * 100}%" style:top="{l.y * 100}%"
				>{l.text}</span
			>
		{/each}
		<figcaption>Synthetic drawing · illustrative values</figcaption>
	</figure>
{/if}

<style>
	.still {
		position: relative;
		margin: 32px 0 0;
		border: 1px solid var(--a-rule);
		border-radius: 7px;
		overflow: hidden;
		background: var(--a-canvas);
	}
	img {
		display: block;
		width: 100%;
		height: auto;
	}
	.tag {
		position: absolute;
		padding: 2px 6px;
		font: 400 10.5px/16px var(--a-mono);
		letter-spacing: 0.06em;
		text-transform: uppercase;
		white-space: nowrap;
		color: var(--a-text);
		background: rgba(5, 8, 11, 0.82);
		border: 1px solid rgba(255, 255, 255, 0.14);
		border-radius: 4px;
		transform: translate(-50%, -150%);
	}
	.tag.dir-d {
		transform: translate(-50%, 60%);
	}
	.tag.dir-l {
		transform: translate(-108%, -50%);
	}
	.tag.dir-r {
		transform: translate(8%, -50%);
	}
	.tag.heat {
		color: var(--a-heat);
	}
	figcaption {
		position: absolute;
		right: 12px;
		bottom: 8px;
		font: 400 11px/16px var(--a-mono);
		letter-spacing: 0.04em;
		color: var(--a-muted);
	}
</style>
