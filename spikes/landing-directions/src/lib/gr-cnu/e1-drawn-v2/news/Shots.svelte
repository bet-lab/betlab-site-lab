<script lang="ts">
	// More pictures of one post, in rows as wide as its column: a row takes pictures until they fill it, and those
	// in a row stand at one height, each in its own shape. On a phone each has the width to itself.
	import Pic from './Pic.svelte';
	import type { Photo } from './pictures.js';

	let { photos }: { photos: Photo[] } = $props();

	/** a row is full when its pictures side by side are this many times as wide as they are high */
	const FULL = 2.2;
	const wide = (row: Photo[]) => row.reduce((sum, p) => sum + p.ratio, 0);
	const rows = $derived.by(() => {
		const out: Photo[][] = [];
		for (const p of photos) {
			const last = out.at(-1);
			if (last && wide(last) < FULL) last.push(p);
			else out.push([p]);
		}
		return out;
	});
</script>

<div class="shots">
	{#each rows as row (row[0].name)}
		<div class="row" style:--sum={wide(row)}>
			{#each row as p (p.name)}
				<figure style:--r={p.ratio}>
					<Pic photo={p} natural sizes="(max-width: 560px) 92vw, {Math.ceil((736 * p.ratio) / wide(row))}px" />
					{#if p.caption}<figcaption>{p.caption}</figcaption>{/if}
				</figure>
			{/each}
		</div>
	{/each}
</div>

<style>
	.shots {
		display: grid;
		gap: 28px;
		margin: clamp(36px, 4.4vw, 60px) 0;
	}
	/* as wide as the column, but no taller than the screen */
	.row {
		display: flex;
		gap: 16px;
		width: min(100%, calc(76vh * var(--sum)));
	}
	figure {
		flex: var(--r) 1 0;
		min-width: 0;
		margin: 0;
	}
	figcaption {
		padding-top: 10px;
		font-size: var(--fs-small);
		line-height: 1.6;
		color: var(--paper-ink-3);
		text-wrap: balance;
	}
	@media (max-width: 560px) {
		.row {
			display: grid;
			gap: 28px;
			width: 100%;
		}
		figure {
			width: min(100%, calc(76vh * var(--r)));
		}
	}
</style>
