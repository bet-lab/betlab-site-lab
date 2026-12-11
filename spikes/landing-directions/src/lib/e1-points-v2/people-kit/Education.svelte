<script lang="ts">
	// The group leader's degrees, newest first, as the record words them: the year, then the degree
	// and the school, each kept whole on a line.
	import { leader } from '#lib/site/facts.js';
	import { degreeParts } from './words.js';
</script>

<dl class="rows" lang="en">
	{#each leader.education as [year, what] (year)}
		<div>
			<dt>{year}</dt>
			<dd>
				{#each degreeParts(what) as part, i (i)}{i ? ', ' : ''}<span class="unit">{part}</span>{/each}
			</dd>
		</div>
	{/each}
</dl>

<style>
	dl div {
		display: grid;
		grid-template-columns: 64px minmax(0, 1fr);
		gap: 20px;
		padding: 13px 0;
	}
	dt {
		color: var(--ink-3);
		font-variant-numeric: tabular-nums;
	}
	.unit {
		display: inline-block;
	}
</style>
