<script lang="ts">
	// One story: its title and date on the dusk ground, then its picture across the paper with what it
	// shows beneath, the words in one column, and two more stories.
	import { afterNavigate } from '$app/navigation';
	import PageHead from '#lib/gr-cnu/e1-drawn-v2/PageHead.svelte';
	import StoryCard from '#lib/gr-cnu/e1-drawn-v2/StoryCard.svelte';
	import { STORIES } from '#lib/gr-cnu/e1-drawn-v2/content.js';
	import { SITE, iso, own, to, walk } from '#lib/gr-cnu/e1-drawn-v2/site.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const s = $derived(STORIES[data.at]);
	const src = $derived(s.photo.from === 'walk' ? walk(s.photo.name) : own(s.photo.name));
	const others = $derived(STORIES.filter((_, i) => i !== data.at).slice(0, 2));
	/** the title in its own lines: by hand where given, else broken after its comma */
	const head = $derived(s.lines ?? s.title.split(/(?<=,) /));
	/** the picture that would not load; only this story's own picture hides it */
	let failed = $state('');
	const lost = $derived(failed === src);
	// each visit to a story tries its picture again
	afterNavigate(() => {
		failed = '';
	});
</script>

<svelte:head>
	<title>{s.title} — {SITE.name}</title>
	<meta name="description" content={s.excerpt} />
</svelte:head>

<PageHead title={{ d: head, p: [s.title] }} lead={s.excerpt} crumb={{ label: '뉴스', path: 'news/stories/' }}>
	<time class="date num" datetime={iso(s.date)}>{s.date}</time>
</PageHead>

<article class="body">
	{#if !lost}
		<figure>
			{#key src}<img {src} alt={s.alt} width="1200" height="800" decoding="async" onerror={(e) => (failed = (e.currentTarget as HTMLImageElement).getAttribute('src') ?? '')} />{/key}
			<figcaption>{s.caption}</figcaption>
		</figure>
	{/if}
	<div class="text">
		{#each s.body as p (p)}<p>{p}</p>{/each}
	</div>
</article>

<section class="body others" aria-labelledby="others-head">
	<h2 class="rule-head" id="others-head">다른 뉴스</h2>
	<ul>
		{#each others as o (o.id)}<li><StoryCard story={o} /></li>{/each}
	</ul>
	<a class="more under" href={to('news/stories/')}>뉴스 전체 보기</a>
</section>

<style>
	article.body {
		padding-top: var(--gap-intro);
	}
	.date {
		margin-top: 18px;
		font-size: var(--fs-small);
		color: var(--ink-2);
	}
	figure {
		margin: 0 0 clamp(48px, 6vw, 80px);
	}
	img {
		display: block;
		width: 100%;
		max-height: 78vh;
		object-fit: cover;
		aspect-ratio: 3 / 2;
		height: auto;
		background: var(--paper-rule);
	}
	figcaption {
		margin-top: 12px;
		text-wrap: balance;
		font-size: var(--fs-small);
		color: var(--paper-ink-3);
		max-width: var(--measure);
	}
	.text {
		max-width: var(--measure);
		margin-inline: auto;
		display: flex;
		flex-direction: column;
		gap: 20px;
		font-size: clamp(17px, 1.4vw, 20px);
		line-height: 1.85;
	}
	.others ul {
		list-style: none;
		margin: 32px 0 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: clamp(24px, 3vw, 48px);
	}
	@media (max-width: 640px) {
		.others ul {
			grid-template-columns: minmax(0, 1fr);
			gap: 48px;
		}
	}
</style>
