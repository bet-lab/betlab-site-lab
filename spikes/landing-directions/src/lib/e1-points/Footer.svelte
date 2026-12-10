<script lang="ts">
	// The foot of every page: the same menu in the same order, with the research areas and the two
	// ways to write to the lab under their names. `slim` is the one line that closes the landing,
	// where the five doors above it already are the menu.
	import Wordmark from '#lib/brand/Wordmark.svelte';
	import { menu, t, ways } from '#lib/site/copy.js';
	import { contact } from '#lib/site/facts.js';
	import { topics } from '#lib/site/topics.js';
	import { addressOf, getSite } from './context.js';

	let { slim = false }: { slim?: boolean } = $props();

	const site = getSite();
	const lang = $derived(site.lang);
</script>

<footer class:slim>
	{#if !slim}
	<div class="wrap grid">
		<div class="lab">
			<a class="mark" href={site.to()} aria-label={t.home[lang]}><Wordmark size="l" /></a>
			<p>{t.footLine[lang]}</p>
			<p class="addr" lang="en">{contact.address}</p>
		</div>
		<nav class="cols" aria-label="Site" lang="en">
			<div class="wide">
				<a class="name" href={site.to('research/')}>Research</a>
				<ul>
					{#each topics as topic (topic.id)}
						<li><a href={site.to(`research/${topic.slug}/`)}>{topic.name}</a></li>
					{/each}
				</ul>
			</div>
			<div>
				{#each menu.slice(1) as m (m.id)}
					<a class="name" href={site.to(m.path)}>{m.name}</a>
				{/each}
			</div>
			<div>
				<span class="name">Contact</span>
				<ul>
					{#each ways as w (w.id)}
						<li><a href={site.to(w.path)}>{w.name}</a></li>
					{/each}
				</ul>
			</div>
		</nav>
	</div>
	{/if}
	<div class="wrap base">
		<p>{t.rights[lang]}</p>
		{#if slim}<p class="where">{t.footLine[lang]}</p>{/if}
		<p class="lang">
			{#each ['en', 'ko'] as const as l (l)}
				{#if l === lang}
					<b aria-current="true">{l === 'ko' ? '한국어' : 'English'}</b>
				{:else}
					<a href={addressOf(l, site.path) + site.search} hreflang={l} lang={l}>{l === 'ko' ? '한국어' : 'English'}</a>
				{/if}
			{/each}
		</p>
	</div>
</footer>

<style>
	footer {
		margin-top: clamp(72px, 10vw, 144px);
		border-top: 1px dotted var(--rule);
		background: var(--bg);
		color: var(--ink-2);
		font-size: 15px;
	}
	.grid {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1.5fr);
		gap: 40px clamp(32px, 6vw, 96px);
		padding-block: 56px 48px;
	}
	.mark {
		display: inline-flex;
		color: var(--ink);
		margin-bottom: 20px;
	}
	.lab p {
		max-width: 36ch;
	}
	.addr {
		margin-top: 6px;
		color: var(--ink-3);
		font-size: 14.5px;
	}
	.cols {
		display: grid;
		grid-template-columns: 1.6fr 1fr 1fr;
		gap: 28px 32px;
	}
	.name {
		display: block;
		padding-block: 5px;
		font-weight: 560;
		color: var(--ink);
	}
	a.name:hover,
	li a:hover,
	.lang a:hover {
		color: var(--amber);
	}
	ul {
		margin-top: 2px;
	}
	li a {
		display: block;
		padding-block: 5px;
		transition: color 0.2s;
	}
	.base {
		display: flex;
		justify-content: space-between;
		gap: 16px;
		padding-block: 18px 28px;
		border-top: 1px dotted var(--rule-2);
		color: var(--ink-3);
		font-size: 14px;
	}
	.lang {
		display: flex;
		gap: 18px;
	}
	.slim {
		margin-top: 0;
		border-top: 0;
		background: none;
	}
	.slim .base {
		flex-wrap: wrap;
		padding-block: 17px 21px;
	}
	.where {
		margin-right: auto;
		padding-left: 12px;
	}
	@media (max-width: 760px) {
		.where {
			order: 3;
			flex-basis: 100%;
			padding-left: 0;
		}
	}
	@media (max-width: 900px) {
		.grid {
			grid-template-columns: 1fr;
			padding-block: 44px 36px;
		}
		.cols {
			grid-template-columns: 1fr 1fr;
		}
		.wide {
			grid-column: 1 / -1;
		}
		li a,
		.name {
			padding-block: 9px;
		}
	}
</style>
