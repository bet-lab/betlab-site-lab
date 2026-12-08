<script lang="ts">
	// The foot of every page: the same menu in the same order, with the research areas and the two
	// ways to write to the lab under their names.
	import Wordmark from '#lib/brand/Wordmark.svelte';
	import { addressOf, getSite } from './context.js';
	import { menu, t, ways } from './copy.js';
	import { contact } from './facts.js';
	import { topics } from './topics.js';

	const site = getSite();
	const lang = $derived(site.lang);
</script>

<footer>
	<div class="wrap grid">
		<div class="lab">
			<a class="mark" href={site.to()} aria-label={t.home[lang]}><Wordmark size="xl" /></a>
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
		margin-top: clamp(88px, 9vw, 144px);
		padding: 64px 0 28px;
		background: #101114;
		color: #fff;
	}
	.grid {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1.5fr);
		gap: 64px;
	}
	.mark {
		display: inline-flex;
		margin-bottom: 22px;
	}
	.lab p {
		font-size: 15px;
		line-height: 1.6;
		color: rgb(255 255 255 / 0.74);
	}
	.lab .addr {
		max-width: 26em;
		color: rgb(255 255 255 / 0.56);
	}
	.cols {
		display: grid;
		grid-template-columns: 1.5fr 1fr 1fr;
		gap: 40px;
	}
	.name {
		display: block;
		margin-bottom: 12px;
		font-size: 16px;
		font-weight: 560;
	}
	.cols > div:nth-child(2) .name {
		margin-bottom: 10px;
	}
	li a {
		display: block;
		padding: 5px 0;
		font-size: 15px;
		line-height: 1.4;
		color: rgb(255 255 255 / 0.66);
		transition: color 0.18s var(--ease);
	}
	a.name:hover,
	li a:hover {
		color: #fff;
		text-decoration: underline;
		text-underline-offset: 0.22em;
		text-decoration-thickness: 1px;
	}
	.base {
		display: flex;
		justify-content: space-between;
		gap: 24px;
		margin-top: 64px;
		padding-top: 22px;
		border-top: 1px solid rgb(255 255 255 / 0.14);
		font-size: 14px;
		color: rgb(255 255 255 / 0.56);
	}
	.lang {
		display: flex;
		gap: 16px;
	}
	.lang b {
		font-weight: 560;
		color: #fff;
	}
	.lang a:hover {
		color: #fff;
	}

	@media (max-width: 900px) {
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
	}
</style>
