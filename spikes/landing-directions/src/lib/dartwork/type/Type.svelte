<script lang="ts">
	// A sentence set letter by letter. Assistive technology gets the sentence as one string; what
	// is seen is one element per letter, so that a letter can be marked and moved on its own.
	import type { Sentence } from './content.js';

	let { s, marked = false }: { s: Sentence; marked?: boolean } = $props();
</script>

<span class="sr">{s.text}</span>
<span class="set" class:marked aria-hidden="true">
	{#each s.lines as line, li (li)}
		{#if li}<br />{/if}
		{#each line as word, wi (wi)}{#if wi}{' '}{/if}<span class="w"
				>{#each word as g, gi (gi)}<span
						class="g"
						class:t={g.t >= 0}
						data-ch={g.ch}
						data-t={g.t >= 0 ? g.t : undefined}
						style:--t={g.t >= 0 ? g.t : undefined}><span class="i">{g.ch}</span></span
					>{/each}</span
			>{/each}
	{/each}
</span>

<style>
	.sr {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
	.w {
		white-space: nowrap;
	}
	.g {
		position: relative;
		isolation: isolate;
		display: inline-block;
		line-height: 1;
	}
	.i {
		display: inline-block;
	}
	/* the mark on a letter the sentence hides */
	.g.t::before {
		content: '';
		position: absolute;
		z-index: -1;
		inset: -0.04em -0.035em -0.17em;
		background: var(--mark);
		opacity: var(--m, 0);
		transform: scale(calc(0.55 + 0.45 * var(--m, 0)));
	}
	.marked .g.t::before {
		opacity: 1;
		transform: none;
		transition:
			opacity 0.3s ease,
			transform 0.3s ease;
		transition-delay: calc(var(--t) * 90ms + 200ms);
	}
	@media (prefers-reduced-motion: reduce) {
		.g.t::before {
			opacity: 1;
			transform: none;
			transition: none;
		}
	}
</style>
