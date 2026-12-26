<script lang="ts">
	// What else a student needs to know, under the page of the courses or of the work outside them: a word on each of two
	// things, or three, and where to read on about it.
	import Phrases from './Phrases.svelte';
	import { to } from './site.js';

	/** the words of a thing, or a line of them for each sentence */
	type Note = { title: string; line: readonly string[] | readonly (readonly string[])[]; link: { label: string; path: string } };
	let { of, label }: { of: readonly Note[]; label: string } = $props();

	const lines = (l: Note['line']) => (typeof l[0] === 'string' ? [l as readonly string[]] : (l as readonly (readonly string[])[]));
</script>

<section class="notes" class:three={of.length === 3} aria-label={label}>
	{#each of as n (n.title)}
		<div>
			<h2>{n.title}</h2>
			<p>{#each lines(n.line) as l, i (i)}{i ? ' ' : ''}<span class="ln"><Phrases of={l} /></span>{/each}</p>
			<a class="more under" href={to(n.link.path)}>{n.link.label}</a>
		</div>
	{/each}
</section>

<style>
	.notes {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		grid-template-rows: auto auto auto;
		column-gap: clamp(16px, 2vw, 32px);
		padding: 0 max(var(--pad), calc((100% - var(--max)) / 2 + var(--pad))) clamp(64px, 7.4vw, 112px);
		background: var(--paper);
		color: var(--paper-ink);
		--ring: var(--lamp-deep);
	}
	.three {
		grid-template-columns: repeat(3, minmax(0, 1fr));
	}
	/* the title, the words and the link of each on one line with the others', also where one has more to say */
	.notes > div {
		display: grid;
		grid-row: span 3;
		grid-template-rows: subgrid;
		justify-items: start;
		padding-top: 18px;
		border-top: 1px solid var(--paper-ink-3);
	}
	h2 {
		font-size: clamp(17px, calc(12px + 0.42vw), 20px);
		font-weight: var(--fw-item);
		letter-spacing: -0.012em;
		line-height: 1.5;
	}
	p {
		margin-top: 6px;
		color: var(--paper-ink-2);
	}
	.ln {
		display: block;
	}
	@media (max-width: 860px) {
		.three {
			display: block;
		}
		.three > div + div {
			margin-top: 36px;
		}
	}
	@media (max-width: 620px) {
		.notes {
			display: block;
		}
		.notes > div + div {
			margin-top: 36px;
		}
	}
</style>
