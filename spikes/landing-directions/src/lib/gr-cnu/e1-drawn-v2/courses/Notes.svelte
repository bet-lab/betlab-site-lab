<script lang="ts">
	// What else a student needs to know about the courses: which are given this term, and what they count towards.
	import Phrases from '../Phrases.svelte';
	import { to } from '../site.js';
	import { NOTES } from './copy.js';
</script>

<section class="notes" aria-label="과목 안내">
	{#each NOTES as n (n.title)}
		<div>
			<h2>{n.title}</h2>
			<p><Phrases of={n.line} /></p>
			<a class="more under" href={to(n.link.path)}>{n.link.label}</a>
		</div>
	{/each}
</section>

<style>
	.notes {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 36px clamp(16px, 2vw, 32px);
		padding: 0 max(var(--pad), calc((100% - var(--max)) / 2 + var(--pad))) clamp(64px, 7.4vw, 112px);
		background: var(--paper);
		color: var(--paper-ink);
	}
	.notes > div {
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
	@media (max-width: 620px) {
		.notes {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
