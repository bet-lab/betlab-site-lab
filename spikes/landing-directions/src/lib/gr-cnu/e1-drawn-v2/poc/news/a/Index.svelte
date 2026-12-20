<script lang="ts">
	// The feed: every post of the part as a square, newest first, three to a row and close together, the
	// way a feed of pictures is read. The part's pages are the feed's tabs: all of it, or one branch.
	// The notices can be narrowed again by kind, in the address (?kind=…).
	import { page } from '$app/state';
	import { KINDS, type Kind } from '../../../content.js';
	import { noticeKind } from '../../../press/notices.js';
	import { SITE, to } from '../../../site.js';
	import Band from '../Band.svelte';
	import { HEAD, LABEL, TABS, itemsOf, routes, type On } from '../feed.js';
	import Tile from './Tile.svelte';

	let { on }: { on: On } = $props();

	const at = routes('a');
	const head = $derived(HEAD[on]);
	let kind = $state<Kind | null>(null);
	$effect(() => {
		kind = on === 'notices' ? noticeKind(page.url.search) : null;
	});
	const items = $derived(itemsOf(on).filter((i) => !kind || i.kind === kind));
</script>

<svelte:head>
	<title>{head.title} — {SITE.name}</title>
	<meta name="description" content={head.description} />
</svelte:head>

<div class="a" style:--col="1040px">
	<Band title={head.title} lead={head.lead} narrow />

	<div class="col">
		<nav class="tabs" aria-label="소식 쪽">
			{#each TABS as t (t)}
				<a href={to(at[t])} aria-current={t === on ? 'page' : undefined}>{LABEL[t]}</a>
			{/each}
		</nav>
		{#if on === 'notices'}
			<nav class="kinds" aria-label="공지 분류">
				<a data-sveltekit-noscroll href={to(at.kind(null))} aria-current={kind === null ? 'true' : undefined}>전체</a>
				{#each KINDS as k (k)}
					<a data-sveltekit-noscroll href={to(at.kind(k))} aria-current={kind === k ? 'true' : undefined}>{k}</a>
				{/each}
			</nav>
		{/if}
		<h2 class="sr">{kind ?? LABEL[on]} 게시물, 최신순</h2>
		<ul class="grid">
			{#each items as item, i (item.id)}
				<li><Tile {item} href={at.item(item.id)} eager={i < 6} /></li>
			{/each}
		</ul>
	</div>
</div>

<style>
	.col {
		box-sizing: border-box;
		max-width: calc(var(--col) + 2 * var(--pad));
		margin: 0 auto;
		padding: clamp(20px, 2.4vw, 32px) var(--pad) var(--gap-sec);
	}
	/* the tabs of a feed: centred, the one open marked by a pencil line drawn over it */
	.tabs {
		display: flex;
		justify-content: center;
		gap: clamp(28px, 4.4vw, 60px);
		border-top: 1px solid var(--paper-rule);
	}
	.tabs a {
		position: relative;
		display: inline-flex;
		align-items: center;
		min-height: 52px;
		font-size: var(--fs-menu);
		font-weight: var(--fw-ui);
		color: var(--paper-ink-3);
		text-decoration: none;
		white-space: nowrap;
		transition: color 160ms ease;
	}
	.tabs a:hover,
	.tabs a[aria-current] {
		color: var(--paper-ink);
	}
	.tabs a[aria-current]::before {
		content: '';
		position: absolute;
		inset: -1px 0 auto;
		height: 1px;
		background: var(--paper-ink);
	}
	.kinds {
		display: flex;
		justify-content: center;
		flex-wrap: wrap;
		gap: 0 clamp(18px, 2.4vw, 28px);
		margin: -6px 0 8px;
	}
	.kinds a {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		font-size: var(--fs-small);
		color: var(--paper-ink-3);
		text-decoration: none;
	}
	.kinds a:hover {
		color: var(--paper-ink);
	}
	.kinds a[aria-current] {
		color: var(--paper-ink);
		text-decoration: underline 1px var(--lamp-deep);
		text-underline-offset: 0.34em;
	}
	.grid {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 4px;
	}
	/* on a phone the feed runs to the screen's edges, three to a row as ever */
	@media (max-width: 600px) {
		.col {
			padding-inline: 0;
		}
		.tabs {
			gap: 0;
			justify-content: space-around;
		}
		.grid {
			gap: 2px;
		}
	}
</style>
