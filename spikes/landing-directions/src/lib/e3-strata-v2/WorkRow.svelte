<script lang="ts">
	// One publication in a list: its title (a link to the paper where there is a DOI), its authors,
	// and where it appeared, as the lab's record words it.
	import type { Work } from '#lib/site/works.js';

	let { work }: { work: Work } = $props();
</script>

<li class="hg" lang="en">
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
		gap: 6px 48px;
		padding: 20px 0 21px;
	}
	.title {
		display: block;
		max-width: 40em;
		font-size: 17px;
		line-height: 1.4;
		font-weight: 600;
		letter-spacing: -0.006em;
		text-wrap: pretty;
	}
	a.title:hover {
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.2em;
	}
	.by {
		margin-top: 6px;
		font-size: 14px;
		line-height: 1.5;
		color: var(--ink-3);
	}
	.in {
		font-size: 14px;
		line-height: 1.5;
		color: var(--ink-2);
	}
	@media (max-width: 900px) {
		li {
			grid-template-columns: 1fr;
		}
	}
</style>
