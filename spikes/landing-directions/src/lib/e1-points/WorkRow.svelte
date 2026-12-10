<script lang="ts">
	// One publication in a list: its title (a link to the paper where there is a DOI), its authors,
	// and where it appeared, as the lab's record words it.
	import type { Work } from '#lib/site/works.js';

	let { work }: { work: Work } = $props();
</script>

<li lang="en">
	<div>
		{#if work.doi}
			<a class="title" href="https://doi.org/{work.doi}" rel="external">{work.title}</a>
		{:else}
			<span class="title">{work.title}</span>
		{/if}
		<p class="by">{work.authors}</p>
	</div>
	<p class="in">{work.venue}</p>
</li>

<style>
	li {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 300px);
		gap: 8px 48px;
		padding: 20px 0;
	}
	.title {
		display: block;
		max-width: 62ch;
		font-size: 18px;
		line-height: 1.38;
		font-weight: 480;
		letter-spacing: -0.006em;
		text-wrap: pretty;
	}
	a.title {
		text-decoration: underline;
		text-decoration-color: var(--rule);
		text-decoration-thickness: 1px;
		text-underline-offset: 0.22em;
		transition:
			color 0.2s,
			text-decoration-color 0.2s;
	}
	a.title:hover {
		color: var(--amber);
		text-decoration-color: var(--amber);
	}
	.by {
		margin-top: 6px;
		font-size: 14.5px;
		color: var(--ink-3);
	}
	.in {
		font-size: 14.5px;
		line-height: 1.5;
		color: var(--ink-2);
	}
	@media (max-width: 900px) {
		li {
			grid-template-columns: 1fr;
		}
	}
</style>
