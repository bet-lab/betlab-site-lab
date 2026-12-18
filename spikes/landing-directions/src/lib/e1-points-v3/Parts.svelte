<script lang="ts">
	// A paper's title or the name of where it appeared, drawn in its parts (see paper): a part kept whole
	// never breaks. A longer phrase moves to the next line whole (an inline-block) where the column holds
	// it, and elsewhere runs on with the rest, breaking only between its clusters: the column is the
	// nearest query container (the element the parts are in sets `container-type: inline-size`), and the
	// phrase's class names its width in em, rounded up (`w24`: up to 24em wide; a phrase over 48em always
	// runs on). Inside a link, a phrase moved whole draws the link's underline itself: an underline does not
	// reach into an inline-block.
	import type { Part } from './paper.js';

	let { parts }: { parts: Part[] } = $props();

	// (no class past 48em: such a phrase always runs on)
	const wide = (p: Part) => (Math.ceil(p.em ?? 0) > 48 ? '' : ` w${Math.max(10, Math.ceil(p.em ?? 0))}`);
</script>

{#each parts as p, i (i)}{i ? ' ' : ''}{#if p.inner}<span class="soft{wide(p)}">{#each p.inner as q, j (j)}{j ? ' ' : ''}{#if q.keep}<span class="nw">{q.text}</span>{:else}{q.text}{/if}{/each}</span>{:else if p.keep}<span class="nw">{p.text}</span>{:else}{p.text}{/if}{/each}

<style>
	.nw {
		white-space: nowrap;
	}
	.soft {
		max-width: 100%;
	}
	:global(a) > .soft {
		text-decoration-line: var(--line, none);
		text-decoration-color: inherit;
		text-decoration-thickness: inherit;
	}
	@container (width >= 10em) {
		.w10 {
			display: inline-block;
			--line: underline;
		}
	}
	@container (width >= 11em) {
		.w11 {
			display: inline-block;
			--line: underline;
		}
	}
	@container (width >= 12em) {
		.w12 {
			display: inline-block;
			--line: underline;
		}
	}
	@container (width >= 13em) {
		.w13 {
			display: inline-block;
			--line: underline;
		}
	}
	@container (width >= 14em) {
		.w14 {
			display: inline-block;
			--line: underline;
		}
	}
	@container (width >= 15em) {
		.w15 {
			display: inline-block;
			--line: underline;
		}
	}
	@container (width >= 16em) {
		.w16 {
			display: inline-block;
			--line: underline;
		}
	}
	@container (width >= 17em) {
		.w17 {
			display: inline-block;
			--line: underline;
		}
	}
	@container (width >= 18em) {
		.w18 {
			display: inline-block;
			--line: underline;
		}
	}
	@container (width >= 19em) {
		.w19 {
			display: inline-block;
			--line: underline;
		}
	}
	@container (width >= 20em) {
		.w20 {
			display: inline-block;
			--line: underline;
		}
	}
	@container (width >= 21em) {
		.w21 {
			display: inline-block;
			--line: underline;
		}
	}
	@container (width >= 22em) {
		.w22 {
			display: inline-block;
			--line: underline;
		}
	}
	@container (width >= 23em) {
		.w23 {
			display: inline-block;
			--line: underline;
		}
	}
	@container (width >= 24em) {
		.w24 {
			display: inline-block;
			--line: underline;
		}
	}
	@container (width >= 25em) {
		.w25 {
			display: inline-block;
			--line: underline;
		}
	}
	@container (width >= 26em) {
		.w26 {
			display: inline-block;
			--line: underline;
		}
	}
	@container (width >= 27em) {
		.w27 {
			display: inline-block;
			--line: underline;
		}
	}
	@container (width >= 28em) {
		.w28 {
			display: inline-block;
			--line: underline;
		}
	}
	@container (width >= 29em) {
		.w29 {
			display: inline-block;
			--line: underline;
		}
	}
	@container (width >= 30em) {
		.w30 {
			display: inline-block;
			--line: underline;
		}
	}
	@container (width >= 31em) {
		.w31 {
			display: inline-block;
			--line: underline;
		}
	}
	@container (width >= 32em) {
		.w32 {
			display: inline-block;
			--line: underline;
		}
	}
	@container (width >= 33em) {
		.w33 {
			display: inline-block;
			--line: underline;
		}
	}
	@container (width >= 34em) {
		.w34 {
			display: inline-block;
			--line: underline;
		}
	}
	@container (width >= 35em) {
		.w35 {
			display: inline-block;
			--line: underline;
		}
	}
	@container (width >= 36em) {
		.w36 {
			display: inline-block;
			--line: underline;
		}
	}
	@container (width >= 37em) {
		.w37 {
			display: inline-block;
			--line: underline;
		}
	}
	@container (width >= 38em) {
		.w38 {
			display: inline-block;
			--line: underline;
		}
	}
	@container (width >= 39em) {
		.w39 {
			display: inline-block;
			--line: underline;
		}
	}
	@container (width >= 40em) {
		.w40 {
			display: inline-block;
			--line: underline;
		}
	}
	@container (width >= 41em) {
		.w41 {
			display: inline-block;
			--line: underline;
		}
	}
	@container (width >= 42em) {
		.w42 {
			display: inline-block;
			--line: underline;
		}
	}
	@container (width >= 43em) {
		.w43 {
			display: inline-block;
			--line: underline;
		}
	}
	@container (width >= 44em) {
		.w44 {
			display: inline-block;
			--line: underline;
		}
	}
	@container (width >= 45em) {
		.w45 {
			display: inline-block;
			--line: underline;
		}
	}
	@container (width >= 46em) {
		.w46 {
			display: inline-block;
			--line: underline;
		}
	}
	@container (width >= 47em) {
		.w47 {
			display: inline-block;
			--line: underline;
		}
	}
	@container (width >= 48em) {
		.w48 {
			display: inline-block;
			--line: underline;
		}
	}
</style>
