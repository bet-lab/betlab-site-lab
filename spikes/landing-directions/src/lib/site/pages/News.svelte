<script lang="ts">
	// News and blog in one list, newest first, by year. News is what the lab did (conferences,
	// visits and joint work, awards); a blog post is a piece of writing with a page of its own.
	// One choice narrows the list: All, News, Blog.
	import { getSite } from '../context.js';
	import { kindOf, posts, t } from '../copy.js';
	import { day, yearOf } from '../dates.js';
	import { news } from '../facts.js';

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

<section class="wrap opening">
	<h1 class="h-page" lang="en">News &amp; Blog</h1>
	<p class="lead">{t.newsLead[lang]}</p>
</section>

<div class="wrap bar">
	<div class="seg" role="group" aria-label={t.show[lang]}>
		{#each kinds as k (k)}
			<button type="button" aria-pressed={kind === k} onclick={() => (kind = k)}>{t.kinds[k][lang]}</button>
		{/each}
	</div>
</div>

<div class="wrap list">
	{#each years as group (group.year)}
		<section class="year">
			<h2>{group.year}</h2>
			<ul class="rows">
				{#each group.items as r (r.date + r.title)}
					<li>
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
	.bar {
		padding-bottom: 28px;
	}
	.year {
		display: grid;
		grid-template-columns: 132px minmax(0, 1fr);
		gap: 0 40px;
		margin-top: 28px;
	}
	.year h2 {
		position: sticky;
		top: calc(var(--head) + 20px);
		align-self: start;
		padding-top: 16px;
		font-size: 26px;
		font-weight: 560;
		letter-spacing: -0.02em;
		font-variant-numeric: tabular-nums;
	}
	.year li:last-child {
		border-bottom: 0;
	}
	li {
		display: grid;
		grid-template-columns: 176px minmax(0, 1fr) 112px;
		align-items: baseline;
		gap: 8px 32px;
		padding: 20px 0;
	}
	.when {
		font-size: 15px;
		color: var(--ink-3);
		font-variant-numeric: tabular-nums;
	}
	.title {
		display: block;
		font-size: 18px;
		line-height: 1.36;
		font-weight: 520;
		letter-spacing: -0.008em;
		text-wrap: pretty;
	}
	a.title {
		text-decoration: underline;
		text-decoration-color: rgb(23 24 27 / 0.28);
		text-decoration-thickness: 1px;
		text-underline-offset: 0.22em;
		transition: text-decoration-color 0.18s var(--ease);
	}
	a.title:hover {
		text-decoration-color: currentColor;
	}
	.about {
		margin-top: 6px;
		font-size: 15.5px;
		color: var(--ink-2);
	}
	.kind {
		justify-self: end;
		font-size: 14.5px;
		color: var(--ink-3);
	}
	@media (max-width: 900px) {
		.year {
			grid-template-columns: 1fr;
		}
		.year h2 {
			position: static;
			padding-bottom: 8px;
		}
		li {
			grid-template-columns: 1fr;
			gap: 4px;
		}
		.kind {
			justify-self: start;
		}
	}
</style>
