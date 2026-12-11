<script lang="ts">
	// The group leader's degrees, newest first, as the record words them: the year, then the degree
	// and, under it, the school. A line ends only where the meaning does: the field of a degree and
	// the school stay whole, and where the column is narrow the year goes above.
	import { leader } from '#lib/site/facts.js';
	import { degreeParts, tie } from './words.js';
</script>

<div class="frame">
	<dl class="rows" lang="en">
		{#each leader.education as [year, what] (year)}
			{@const [degree, school] = degreeParts(what)}
			{@const [head, end] = tie(degree)}
			<div>
				<dt>{year}</dt>
				<dd>
					<span class="degree">{head}<span class="nw">{end}</span></span>
					{#if school}<span class="school nw">{school}</span>{/if}
				</dd>
			</div>
		{/each}
	</dl>
</div>

<style>
	.frame {
		container-type: inline-size;
	}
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
	dd > span {
		display: block;
	}
	.school {
		margin-top: 2px;
		color: var(--ink-2);
	}
	.nw {
		white-space: nowrap;
	}
	@container (max-width: 360px) {
		dl div {
			grid-template-columns: 1fr;
			gap: 2px;
		}
	}
</style>
