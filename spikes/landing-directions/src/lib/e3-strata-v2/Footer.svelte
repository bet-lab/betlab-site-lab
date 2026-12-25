<script lang="ts">
	// The foot of every page, the landing's included: the site map across the window's full width —
	// the lab and its address, the research areas, the menu, the two ways to write, the language.
	import Wordmark from '#lib/brand/Wordmark.svelte';
	import { addressOf, getSite } from './context.js';
	import { menu, t, ways } from '#lib/site/copy.js';
	import { contact } from '#lib/site/facts.js';
	import { topics } from '#lib/site/topics.js';

	const site = getSite();
	const lang = $derived(site.lang);
</script>

<footer>
	<div class="grid">
		<div class="lab">
			<a class="mark" href={site.to()} aria-label={t.home[lang]}><Wordmark size="l" /></a>
			<!-- lines break only between the parts of a name or an address, never inside one -->
			{#if lang === 'en'}
				<p>{#each contact.placeParts as part, i (part)}{i ? ' ' : ''}<span class="unit">{part}</span>{/each}</p>
			{:else}
				<p>{t.footLine[lang]}</p>
			{/if}
			<p class="addr" lang="en">{#each contact.addressParts as part, i (part)}{i ? ' ' : ''}<span class="unit">{part}</span>{/each}</p>
		</div>
		<nav class="cols" aria-label="Site" lang="en">
			<div class="wide">
				<a class="name" href={site.to('research/')}>Research</a>
				<ul>
					{#each topics as topic (topic.id)}
						<li><a href={site.toArea(topic.slug)}>{topic.name}</a></li>
					{/each}
				</ul>
			</div>
			<div>
				<span class="name" aria-hidden="true">&nbsp;</span>
				<ul>
					{#each menu.slice(1) as m (m.id)}
						<li><a href={site.to(m.path)}>{m.name}</a></li>
					{/each}
				</ul>
			</div>
			<div>
				<span class="name when-now">Contact</span>
				<a class="name when-b" href={site.to('contact/')}>Contact</a>
				<ul>
					{#each ways as w (w.id)}
						<li><a href={site.to(w.path)}>{w.name}</a></li>
					{/each}
				</ul>
			</div>
		</nav>
	</div>
	<div class="base">
		<p>{t.rights[lang]}</p>
		<p class="lang">
			{#each ['en', 'ko'] as const as l (l)}
				{#if l === lang}
					<b aria-current="true">{l === 'ko' ? '한국어' : 'English'}</b>
				{:else}
					<a href={addressOf(l, site.path) + site.search} hreflang={l} lang={l} data-sveltekit-reset="false">{l === 'ko' ? '한국어' : 'English'}</a>
				{/if}
			{/each}
		</p>
	</div>
</footer>

<style>
	footer {
		padding: 72px var(--gut) 28px;
		background: var(--paper-2);
		color: var(--ink);
	}
	.grid {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1.6fr);
		gap: 64px;
	}
	.mark {
		display: inline-flex;
		margin-bottom: 22px;
	}
	.lab p {
		max-width: 30em;
		font-size: 15px;
		line-height: 1.6;
		color: var(--ink-2);
	}
	.lab .addr {
		margin-top: 10px;
		max-width: 24em;
		color: var(--ink-3);
	}
	.cols {
		display: grid;
		grid-template-columns: 1.5fr 1fr 1fr;
		gap: 40px;
	}
	.name {
		display: block;
		margin-bottom: 10px;
		font-size: 15px;
		font-weight: 600;
	}
	li a {
		display: block;
		padding: 5px 0;
		font-size: 15px;
		line-height: 1.4;
		color: var(--ink-2);
		transition: color 0.18s var(--ease);
	}
	a.name:hover,
	li a:hover {
		color: var(--ink);
		text-decoration: underline;
		text-underline-offset: 0.24em;
		text-decoration-thickness: 1px;
	}
	.base {
		display: flex;
		justify-content: space-between;
		gap: 24px;
		margin-top: 72px;
		padding-top: 20px;
		border-top: 1px solid var(--line);
		font-size: 13.5px;
		color: var(--ink-3);
	}
	.lang {
		display: flex;
		gap: 16px;
	}
	.lang b {
		font-weight: 600;
		color: var(--ink);
	}
	.lang a:hover {
		color: var(--ink);
	}

	@media (max-width: 900px) {
		footer {
			padding-top: 56px;
		}
		.grid {
			grid-template-columns: 1fr;
			gap: 44px;
		}
		.cols {
			grid-template-columns: 1fr 1fr;
		}
		.cols .wide {
			grid-column: 1 / -1;
		}
		.cols > div:nth-child(2) .name {
			display: none;
		}
		.base {
			flex-direction: column;
			gap: 10px;
		}
	}
</style>
