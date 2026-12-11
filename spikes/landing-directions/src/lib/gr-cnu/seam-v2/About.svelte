<script lang="ts">
	// Under the scenes, on the same paper: what the programme is, in two short paragraphs, and the one
	// door to the course.
	import Lines from './Lines.svelte';
	import { ABOUT, SITE } from './copy.js';

	// the names never break across a line: each is cut out of the paragraph and kept whole
	const NAMES = [SITE.name, SITE.house];
	const parts = (p: string) => p.split(new RegExp(`(${NAMES.join('|')})`)).filter(Boolean);
</script>

<section class="about" id="about" aria-labelledby="about-title">
	<div class="in">
		<h2 id="about-title"><Lines lines={ABOUT.title} /></h2>
		<div class="body">
			{#each ABOUT.body as p (p)}
				<p>{#each parts(p) as t, i (i)}{#if NAMES.includes(t)}<span class="nw">{t}</span>{:else}{t}{/if}{/each}</p>
			{/each}
			<a class="door under" href={ABOUT.door.href}>{ABOUT.door.label}</a>
		</div>
	</div>
</section>

<style>
	.about {
		max-width: var(--max);
		margin: 0 auto;
		padding: clamp(96px, 12vw, 176px) var(--pad) clamp(72px, 9vw, 128px);
	}
	.in {
		display: grid;
		grid-template-columns: minmax(0, 5fr) minmax(0, 6fr);
		gap: clamp(32px, 5vw, 96px);
		align-items: start;
		padding-top: clamp(28px, 3vw, 40px);
		border-top: 1px solid var(--rule);
	}
	h2 {
		font-size: var(--fs-head);
	}
	.body {
		display: flex;
		flex-direction: column;
		gap: 18px;
		max-width: 36em;
		color: var(--ink-2);
	}
	.nw {
		white-space: nowrap;
	}
	.door {
		align-self: flex-start;
		margin-top: 8px;
		padding: 6px 0;
		color: var(--ink);
		font-weight: var(--fw-item);
	}
	@media (max-width: 860px) {
		.in {
			grid-template-columns: minmax(0, 1fr);
			gap: 24px;
		}
	}
</style>
