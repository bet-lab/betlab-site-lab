<script lang="ts">
	// News and blog in one list, newest first, by year. News is what the lab did (conferences,
	// visits and joint work, awards); a blog post is a piece of writing with a page of its own.
	// One choice narrows the list: All, News, Blog.
	import Band from '../Band.svelte';
	import { getSite } from '../context.js';
	import { say } from '../lines.js';
	import { kindOf, posts, t } from '#lib/site/copy.js';
	import { day, yearOf } from '#lib/site/dates.js';
	import { news } from '#lib/site/facts.js';

	const site = getSite();
	const lang = $derived(site.lang);

	type Row = { date: string; until?: string; title: string; kind: keyof typeof t.newsKinds; about?: string; slug?: string };
	const all: Row[] = [
		...news.map((n) => ({ ...n, kind: kindOf(n.title) })),
		...posts.map((p) => ({ date: p.date, title: p.title, kind: 'blog' as const, about: p.about, slug: p.slug }))
	].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));

	const kinds = ['all', 'news', 'blog'] as const;
	let kind = $state<(typeof kinds)[number]>('all');

	const shown = $derived(all.filter((r) => kind === 'all' || (kind === 'blog') === (r.kind === 'blog')));
	const years = $derived.by(() => {
		const by: { year: number; items: Row[] }[] = [];
		for (const r of shown) {
			const last = by.at(-1);
			if (last && last.year === yearOf(r.date)) last.items.push(r);
			else by.push({ year: yearOf(r.date), items: [r] });
		}
		return by;
	});
</script>

<svelte:head>
	<title>News &amp; Blog · betlab</title>
</svelte:head>

<section class="pad pg-top">
	<h1 class="page-h hg" lang="en">News &amp; Blog</h1>
	<p class="lead hg">{say(t.newsLead, lang)}</p>
</section>

<div class="pad">
	<Band id="renew" eager class="strip" sizes="100vw" />
</div>

<div class="pad bar">
	<div class="pick" role="group" aria-label={t.show[lang]}>
		{#each kinds as k (k)}
			<button type="button" aria-pressed={kind === k} onclick={() => (kind = k)}>{t.kinds[k][lang]}</button>
		{/each}
	</div>
</div>

<div class="pad list">
	{#each years as group (group.year)}
		<section class="year">
			<h2 class="hg">{group.year}</h2>
			<ul class="ln">
				{#each group.items as r (r.date + r.title)}
					<li class="hg" class:post={!!r.slug}>
						<p class="when">{day(r.date, lang, r.until)}</p>
						<div class="what" lang="en">
							{#if r.slug}
								<a class="title" href={site.to(`news/${r.slug}/`)}>{r.title}</a>
								<p class="about">{r.about}</p>
							{:else}
								<p class="title">{r.title}</p>
							{/if}
						</div>
						<p class="kind">{t.newsKinds[r.kind][lang]}</p>
					</li>
				{/each}
			</ul>
		</section>
	{/each}
</div>

<style>
	.pad > :global(.strip) {
		height: clamp(132px, 13vw, 210px);
		margin-top: clamp(40px, 4.4vw, 64px);
	}
	.bar {
		margin-top: clamp(28px, 3vw, 44px);
		border-bottom: 1px solid var(--line-2);
	}
	.list {
		padding-bottom: clamp(96px, 10vw, 160px);
	}
	.year {
		display: grid;
		grid-template-columns: minmax(0, 0.28fr) minmax(0, 1.6fr);
		gap: clamp(20px, 3vw, 48px);
		padding-top: clamp(40px, 4vw, 64px);
	}
	.year h2 {
		align-self: start;
		position: sticky;
		top: calc(var(--head) + 24px);
		padding-top: 18px;
		font-size: var(--t-2);
		line-height: 1;
	}
	li {
		display: grid;
		grid-template-columns: 8.6em minmax(0, 1fr) 7em;
		gap: 6px 28px;
		padding: 18px 0 20px;
	}
	.title {
		font-size: 16.5px;
		line-height: 1.45;
		font-weight: 600;
	}
	.post .title {
		font-size: var(--t-3);
		line-height: 1.3;
		font-weight: 500;
		letter-spacing: -0.012em;
	}
	a.title:hover {
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.2em;
	}
	.about {
		margin-top: 6px;
		max-width: 36em;
		font-size: 15px;
		line-height: 1.55;
		color: var(--ink-2);
	}
	.kind {
		justify-self: end;
		font-size: 14px;
		color: var(--ink-3);
	}
	@media (max-width: 900px) {
		.year {
			grid-template-columns: 1fr;
			gap: 0;
		}
		.year h2 {
			position: static;
		}
		li {
			grid-template-columns: minmax(0, 1fr) auto;
		}
		.what {
			grid-column: 1 / -1;
			grid-row: 2;
		}
	}
</style>
