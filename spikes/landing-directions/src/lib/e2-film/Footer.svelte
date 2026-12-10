<script lang="ts">
	// The foot of every page, on the film's own slate: where the lab is, the menu in the head line's
	// order, and how to reach it.
	import Wordmark from '#lib/brand/Wordmark.svelte';
	import { menu, t, ways } from '#lib/site/copy.js';
	import { contact } from '#lib/site/facts.js';
	import { addressOf, getSite } from './context.js';

	const site = getSite();
	const lang = $derived(site.lang);
</script>

<footer data-film="slate">
	<div class="wrap grid">
		<div class="lab">
			<a class="mark" href={site.to()} aria-label={t.home[lang]}><Wordmark size="l" /></a>
			<p>{t.footLine[lang]}</p>
			<p class="addr" lang="en">{contact.address}</p>
		</div>
		<nav aria-label="Site" lang="en">
			<ul>
				{#each menu as m (m.id)}
					<li><a href={site.to(m.path)}>{m.name}</a></li>
				{/each}
			</ul>
			<ul>
				{#each ways as w (w.id)}
					<li><a href={site.to(w.path)}>{w.name}</a></li>
				{/each}
				<li><a href="mailto:{contact.email}">{contact.email}</a></li>
				<li><a href="tel:{contact.phone}">{contact.phone}</a></li>
			</ul>
		</nav>
	</div>
	<div class="wrap base">
		<p>{t.rights[lang]}</p>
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
		background: var(--film);
		color: #fff;
		padding: 44px 0 22px;
	}
	.grid {
		display: grid;
		grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr);
		gap: 56px;
		align-items: start;
	}
	.mark {
		display: inline-flex;
		margin-bottom: 20px;
	}
	.lab p {
		font-size: 15px;
		line-height: 1.6;
		color: rgb(255 255 255 / 0.8);
	}
	.lab .addr {
		max-width: 27em;
		color: rgb(255 255 255 / 0.62);
	}
	nav {
		display: grid;
		grid-template-columns: 1fr 1.25fr;
		gap: 40px;
	}
	li a {
		display: inline-block;
		padding: 3px 0;
		font-size: 15.5px;
		line-height: 1.4;
		color: rgb(255 255 255 / 0.84);
		text-decoration: underline transparent;
		text-underline-offset: 0.22em;
		text-decoration-thickness: 1px;
		transition:
			color 0.18s var(--ease),
			text-decoration-color 0.18s var(--ease);
	}
	li a:hover,
	li a:focus-visible {
		color: #fff;
		text-decoration-color: currentColor;
	}
	.base {
		display: flex;
		justify-content: space-between;
		gap: 24px;
		margin-top: 36px;
		padding-top: 16px;
		border-top: 1px solid rgb(255 255 255 / 0.14);
		font-size: 14px;
		color: rgb(255 255 255 / 0.62);
	}
	.lang {
		display: flex;
		gap: 16px;
	}
	.lang b {
		font-weight: 500;
		color: #fff;
	}
	.lang a:hover,
	.lang a:focus-visible {
		color: #fff;
	}
	@media (max-width: 900px) {
		footer {
			padding: 44px 0 22px;
		}
		.grid {
			grid-template-columns: 1fr;
			gap: 36px;
		}
		nav {
			gap: 24px;
		}
		li a {
			padding: 6px 0;
		}
		.base {
			margin-top: 40px;
		}
	}
</style>
