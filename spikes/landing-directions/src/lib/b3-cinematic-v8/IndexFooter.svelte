<script lang="ts">
	// Closing index (round-1 B "indexed identity ending"): numbered mono entries on night, then the
	// wordmark. People, News and Blog have no material yet, so they are index entries here — this
	// also gives every remaining menu fragment (#people, #news, #blog, #ko) a real target.
	import Wordmark from '#lib/brand/Wordmark.svelte';
	import { lab, nav } from '#lib/content.js';

	const built = new Set(['research', 'projects', 'software', 'publications']);
</script>

<footer class="index" aria-label="Site index" data-tone="dark">
	<ol class="entries">
		{#each nav as item, i (item.id)}
			<li id={built.has(item.id) ? undefined : item.id}>
				<a href="#{item.id}"><span class="n">{String(i + 1).padStart(2, '0')}</span>{item.en}</a>
			</li>
		{/each}
		<li id="ko" lang="ko"><span class="n">KO</span>{lab.nameKo}</li>
	</ol>
	<div class="identity">
		<span class="mark"><Wordmark size={['4xl', '3xl']} /></span>
		<p class="rights">{lab.fullName} · {lab.school}, {lab.university} · {lab.city}</p>
	</div>
</footer>

<style>
	.index {
		background: var(--b-night);
		color: #fff;
		padding: 96px 120px 30px;
	}
	.entries {
		display: grid;
		grid-template-columns: repeat(4, max-content);
		gap: 10px 72px;
		margin: 0;
		padding: 0;
		list-style: none;
		font: 400 12px/1.3 var(--b-mono);
		letter-spacing: 0.01em;
		text-transform: uppercase;
	}
	.entries li {
		scroll-margin-top: 120px;
	}
	a {
		color: inherit;
		text-decoration: none;
	}
	a:hover {
		color: rgba(255, 255, 255, 0.7);
	}
	a:focus-visible {
		outline: 2px solid #fff;
		outline-offset: 3px;
	}
	.n {
		display: inline-block;
		min-width: 2.6em;
		color: rgba(255, 255, 255, 0.6);
	}
	.identity {
		display: flex;
		align-items: flex-end;
		justify-content: space-between;
		gap: 24px;
		margin-top: 180px;
	}
	/* The wordmark keeps the box and the baseline of the line of type it took the place of. */
	.mark {
		display: flex;
		align-items: flex-end;
		box-sizing: border-box;
		height: 0.8em;
		padding-bottom: 0.04em;
		font-size: 128px;
	}
	.rights {
		margin: 0;
		max-width: 360px;
		text-align: right;
		font: 400 12px/1.4 var(--b-mono);
		text-transform: uppercase;
		color: rgba(255, 255, 255, 0.7);
	}
	@media (max-width: 900px) {
		.index {
			padding: 56px 16px 64px;
		}
		.entries {
			grid-template-columns: repeat(2, max-content);
			gap: 10px 40px;
		}
		.identity {
			flex-direction: column;
			align-items: flex-start;
			margin-top: 96px;
		}
		.mark {
			font-size: 88px;
		}
		.mark :global(svg[data-size='4xl']) {
			display: none;
		}
		.mark :global(svg[data-size='3xl']) {
			display: block;
		}
		.rights {
			text-align: left;
		}
	}
</style>
