<script lang="ts">
	// Closing index (round-1 B "indexed identity ending"): numbered mono entries on night, then the
	// plain wordmark. People, News and Blog have no material yet, so they are index entries here — this
	// also gives every remaining menu fragment (#people, #news, #blog, #ko) a real target.
	import { lab, nav } from '#lib/content.js';

	const built = new Set(['research', 'projects', 'software', 'publications']);
</script>

<footer class="index" aria-label="Site index" data-tone="dark">
	<ol class="entries">
		{#each nav as item, i (item.id)}
			<li id={built.has(item.id) ? undefined : item.id}>
				<a href="#{item.id}"><span class="n">{String(i + 1).padStart(2, '0')}</span>{item.en}</a>
				{#if !built.has(item.id)}<span class="soon">to come</span>{/if}
			</li>
		{/each}
		<li id="ko" lang="ko"><span class="n">KO</span>{lab.nameKo}</li>
	</ol>
	<div class="identity">
		<span class="mark" aria-hidden="true">betlab</span>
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
	.soon {
		margin-left: 10px;
		color: rgba(255, 255, 255, 0.6);
	}
	.identity {
		display: flex;
		align-items: flex-end;
		justify-content: space-between;
		gap: 24px;
		margin-top: 180px;
	}
	.mark {
		font: 300 128px/0.8 var(--b-sans);
		letter-spacing: -0.045em;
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
		.rights {
			text-align: left;
		}
	}
</style>
