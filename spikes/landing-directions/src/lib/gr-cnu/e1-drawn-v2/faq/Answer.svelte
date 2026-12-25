<script lang="ts">
	// An answer, and the page that says more of it.
	import { to } from '../site.js';
	import type { Asked } from './copy.js';

	let { of }: { of: Asked } = $props();
</script>

<div class="answer">
	<p class="a">{of.a}</p>
	{#if of.more}<a class="under" href={to(of.more.path)}>{of.more.label}</a>{/if}
</div>

<style>
	.answer {
		color: var(--paper-ink-2);
	}
	/* an answer fills its column, where the pages' short paragraphs are evened out */
	.answer .a {
		text-wrap: pretty;
	}
	a {
		display: inline-flex;
		align-items: center;
		min-height: 36px;
		margin-top: 2px;
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: var(--paper-ink);
	}
	@media (pointer: coarse) {
		a {
			min-height: 44px;
			margin-top: 0;
		}
	}
</style>
