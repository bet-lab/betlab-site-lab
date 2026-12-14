<script lang="ts">
	// The head of the list of members: the title on the left and the lab's own statement beside it, kept
	// short so the members come into the first screen. The university's name stays on one line.
	import { lab } from '#lib/site/facts.js';
	import { statementParts } from '#lib/people-kit/roster.js';
</script>

<header class="wrap head">
	<h1 class="t-page" lang="en">People</h1>
	<div class="statement" lang="en">
		{#each lab.statement as p (p)}
			<p>{#each statementParts(p) as part, i (i)}{#if part.keep}<span class="nw">{part.text}</span>{:else}{part.text}{/if}{/each}</p>
		{/each}
	</div>
</header>

<style>
	.head {
		display: grid;
		grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
		align-items: start;
		gap: 20px clamp(32px, 5vw, 96px);
		margin-bottom: clamp(44px, 5vw, 64px);
	}
	.statement {
		display: grid;
		gap: 14px;
		max-width: 60ch;
		padding-top: clamp(6px, 0.9vw, 14px);
		font-size: clamp(17px, 1.3vw, 19px);
		line-height: 1.55;
		color: var(--ink-2);
		text-wrap: pretty;
	}
	.statement p:first-child {
		color: var(--ink);
	}
	.nw {
		white-space: nowrap;
	}
	@media (max-width: 900px) {
		.head {
			grid-template-columns: 1fr;
		}
		.statement {
			padding-top: 0;
		}
	}
</style>
