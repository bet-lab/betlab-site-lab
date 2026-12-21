<script lang="ts">
	// The blog: the newest post with a picture leads, large, over the rest; the rest follow by month, each
	// month under its own name, the newest first. A side column holds the branches and the months.
	// Seen as an album (the switch in the side column), the same posts are squares, three to a row, newest first.
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { type Kind } from '../../../content.js';
	import PageHead from '../../../PageHead.svelte';
	import Lines from '../../../walk/Lines.svelte';
	import { noticeKind } from '../../../press/notices.js';
	import { SITE, iso, to } from '../../../site.js';
	import Pic from '../Pic.svelte';
	import { HEAD, LABEL, itemsOf, keepView, months, routes, type On, type View, type Way } from '../feed.js';
	import Tile from '../a/Tile.svelte';
	import Row from './Row.svelte';
	import Side from './Side.svelte';

	let { on, way = 'b', view = 'list' }: { on: On; way?: Way; view?: View } = $props();

	const at = $derived(routes(way, view));
	/** the switch is there when the part can be seen both ways; the layout last seen is the one kept */
	const views = $derived(way === 'd');
	onMount(() => {
		if (views) keepView(view);
	});
	const head = $derived(HEAD[on]);
	let kind = $state<Kind | null>(null);
	$effect(() => {
		kind = on === 'notices' ? noticeKind(page.url.search) : null;
	});
	const items = $derived(itemsOf(on).filter((i) => !kind || i.kind === kind));
	/** the post that leads: the newest story on the whole part, else the newest of the list */
	const lead = $derived((on === 'all' ? items.find((i) => i.branch === 'stories') : undefined) ?? items[0]);
	const rest = $derived(items.filter((i) => i !== lead));
	const groups = $derived(months(rest).map((m) => ({ ...m, items: rest.filter((i) => i.date.startsWith(m.key)) })));
	/** the lead post holds its month's place when no other post of that month follows it */
	const leadMonth = $derived(lead ? months([lead])[0].id : '');
	const alone = $derived(!groups.some((g) => g.id === leadMonth));
	const titleLines = $derived(lead ? lead.lines ?? lead.title.split(/(?<=,) /) : []);
</script>

<svelte:head>
	<title>{head.title} — {SITE.name}</title>
	<meta name="description" content={head.description} />
</svelte:head>

<PageHead title={{ d: [head.title], p: [head.title] }} lead={head.lead} />

<div class="body blog">
	<Side {on} {kind} kinds={on === 'notices'} months={view === 'album' ? [] : months(items)} page={at[on]} {way} {view} {views} />

	<div class="main">
		{#if view === 'album'}
			<h2 class="sr">{kind ?? LABEL[on]} 게시물, 최신순</h2>
			<ul class="album">
				{#each items as item, i (item.id)}
					<li><Tile {item} href={at.item(item.id)} eager={i < 6} /></li>
				{/each}
			</ul>
		{:else if lead}
			<a class="lead-post" class:bare={!lead.photo} href={to(at.item(lead.id))} id={alone ? leadMonth : undefined}>
				<span class="when">
					<span class="branch">{lead.kind ? `${lead.kind} 공지` : LABEL[lead.branch]}</span>
					<time class="num" datetime={iso(lead.date)}>{lead.date}</time>
				</span>
				<h2 class="t"><Lines lines={{ d: titleLines, p: [lead.title] }} /></h2>
				<p class="ld">{lead.lead}</p>
				{#if lead.photo}
					<span class="pic"><Pic photo={lead.photo} eager /></span>
				{/if}
			</a>
		{/if}

		{#if view === 'list'}
			{#each groups as g (g.id)}
			<section id={g.id} aria-labelledby="{g.id}-head">
				<h2 class="rule-head" id="{g.id}-head">{g.label}</h2>
				<ol class="rows">
					{#each g.items as item (item.id)}<li><Row {item} href={at.item(item.id)} /></li>{/each}
				</ol>
			</section>
			{/each}
		{/if}
	</div>
</div>

<style>
	.blog {
		display: grid;
		grid-template-columns: 12.5rem minmax(0, 1fr);
		gap: clamp(40px, 5vw, 80px);
		padding-top: var(--gap-intro);
	}
	.main {
		min-width: 0;
	}
	.lead-post {
		display: grid;
		gap: 14px;
		color: var(--paper-ink);
		text-decoration: none;
		padding-bottom: var(--gap-sec);
	}
	.when {
		display: flex;
		gap: 16px;
		font-size: var(--fs-small);
	}
	.branch {
		color: var(--lamp-deep);
		font-weight: var(--fw-ui);
	}
	.when time {
		color: var(--paper-ink-3);
	}
	.lead-post .t {
		font-size: clamp(26px, calc(14px + 1.6vw), 38px);
		letter-spacing: -0.03em;
		line-height: 1.3;
	}
	.lead-post .ld {
		max-width: 34em;
		font-size: clamp(16px, 1.25vw, 18px);
		color: var(--paper-ink-2);
		line-height: 1.75;
	}
	.lead-post .pic {
		display: block;
		margin-top: clamp(14px, 1.6vw, 22px);
		aspect-ratio: 16 / 9;
		overflow: hidden;
		background: var(--paper-rule);
	}
	@media (prefers-reduced-motion: no-preference) {
		.lead-post .pic :global(img) {
			transition: transform 700ms cubic-bezier(0.2, 0.7, 0.2, 1);
		}
		.lead-post:hover .pic :global(img) {
			transform: scale(1.02);
		}
	}
	.lead-post:is(:hover, :focus-visible) .t {
		text-decoration: underline 1px var(--lamp-deep);
		text-underline-offset: 0.24em;
	}
	/* a notice that leads: the sheet of tracing paper, its words set large */
	.lead-post.bare {
		padding: clamp(24px, 3.4vw, 48px);
		margin-bottom: var(--gap-sec);
		background: rgb(255 255 255 / 0.42);
		border: 1px solid var(--paper-rule);
	}
	section + section {
		margin-top: clamp(40px, 4.4vw, 64px);
	}
	/* the album: the posts as squares, close together, the way a feed of pictures is read */
	.album {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 4px;
	}
	.rows {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	@media (max-width: 860px) {
		.blog {
			grid-template-columns: minmax(0, 1fr);
			gap: clamp(24px, 4vw, 40px);
		}
	}
	/* on a phone the album runs to the screen's edges, three to a row as ever */
	@media (max-width: 600px) {
		.album {
			gap: 2px;
			margin-inline: calc(-1 * var(--pad));
		}
	}
</style>
