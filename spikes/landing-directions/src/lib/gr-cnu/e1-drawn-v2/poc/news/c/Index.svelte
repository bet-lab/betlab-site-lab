<script lang="ts">
	// The catalogue: every post of the part on a shelf of like cards, four to a row. A bar that stays
	// under the header holds the branches (each a page) and the order, newest or oldest first, kept in
	// the address (?sort=old). The notices, all words, stand as a list with their kind on the dusk ground.
	import { page } from '$app/state';
	import { replaceState } from '$app/navigation';
	import { KINDS, type Kind } from '../../../content.js';
	import { noticeKind } from '../../../press/notices.js';
	import { SITE, iso, to } from '../../../site.js';
	import Band from '../Band.svelte';
	import { HEAD, LABEL, TABS, ends, itemsOf, routes, type On } from '../feed.js';
	import Card from './Card.svelte';

	let { on }: { on: On } = $props();

	const at = routes('c');
	const head = $derived(HEAD[on]);
	let kind = $state<Kind | null>(null);
	let old = $state(false);
	$effect(() => {
		kind = on === 'notices' ? noticeKind(page.url.search) : null;
		old = page.url.searchParams.get('sort') === 'old';
	});
	const listed = $derived(itemsOf(on).filter((i) => !kind || i.kind === kind));
	const items = $derived(old ? [...listed].reverse() : listed);

	function sort(oldest: boolean) {
		old = oldest;
		const url = new URL(page.url.href);
		if (oldest) url.searchParams.set('sort', 'old');
		else url.searchParams.delete('sort');
		replaceState(url, page.state);
	}
</script>

<svelte:head>
	<title>{head.title} — {SITE.name}</title>
	<meta name="description" content={head.description} />
</svelte:head>

<Band title={head.title} lead={head.lead} />

<div class="bar">
	<div class="in">
		<nav class="chips" aria-label="소식 쪽">
			{#each TABS as t (t)}
				<a href={to(at[t])} aria-current={t === on ? 'page' : undefined}>{LABEL[t]}</a>
			{/each}
		</nav>
		<div class="tools">
			<p class="count" aria-live="polite">총 <span class="num">{items.length}</span>건</p>
			<div class="sort" role="group" aria-label="정렬">
				<button type="button" aria-pressed={!old} onclick={() => sort(false)}>최신순</button>
				<button type="button" aria-pressed={old} onclick={() => sort(true)}>오래된 순</button>
			</div>
		</div>
	</div>
</div>

<div class="body shelf">
	{#if on === 'notices'}
		<nav class="kinds" aria-label="공지 분류">
			<a data-sveltekit-noscroll href={to(at.kind(null))} aria-current={kind === null ? 'true' : undefined}>전체</a>
			{#each KINDS as k (k)}
				<a data-sveltekit-noscroll href={to(at.kind(k))} aria-current={kind === k ? 'true' : undefined}>{k}</a>
			{/each}
		</nav>
	{/if}
	<h2 class="sr">{kind ?? LABEL[on]} 게시물, {old ? '오래된 순' : '최신순'}</h2>
	{#if on === 'notices'}
		<ol class="list">
			{#each items as item (item.id)}
				<li>
					<a class="item" href={to(at.item(item.id))}>
						<span class="sw">{item.kind}</span>
						<span class="tx">
							<span class="name">{item.title}</span>
							<span class="ld">{ends(item.lead)[0]}<span class="nw">{ends(item.lead)[1]}</span></span>
						</span>
						<time class="num" datetime={iso(item.date)}>{item.date}</time>
					</a>
				</li>
			{/each}
		</ol>
	{:else}
		<ul class="grid">
			{#each items as item, i (item.id)}
				<li><Card {item} href={at.item(item.id)} eager={i < 8} /></li>
			{/each}
		</ul>
	{/if}
</div>

<style>
	/* the shelf's bar: under the header as the shelf goes by */
	.bar {
		position: sticky;
		top: var(--head-h);
		z-index: 5;
		background: var(--paper);
		border-bottom: 1px solid var(--paper-rule);
	}
	.in {
		box-sizing: border-box;
		max-width: var(--max);
		margin: 0 auto;
		padding: 12px var(--pad);
		display: flex;
		justify-content: space-between;
		align-items: center;
		flex-wrap: wrap;
		gap: 10px 24px;
	}
	.chips {
		display: flex;
		gap: 8px;
	}
	.chips a,
	.kinds a {
		display: inline-flex;
		align-items: center;
		min-height: 40px;
		padding: 0 16px;
		border: 1px solid var(--paper-rule);
		background: rgb(255 255 255 / 0.4);
		color: var(--paper-ink-2);
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		text-decoration: none;
		white-space: nowrap;
		transition: border-color 160ms ease, color 160ms ease;
	}
	.chips a:hover,
	.kinds a:hover {
		border-color: var(--paper-ink-3);
		color: var(--paper-ink);
	}
	.chips a[aria-current],
	.kinds a[aria-current] {
		background: var(--paper-ink);
		border-color: var(--paper-ink);
		color: var(--paper);
	}
	.tools {
		display: flex;
		align-items: center;
		gap: 20px;
		font-size: var(--fs-small);
	}
	.count {
		color: var(--paper-ink-3);
	}
	.count .num {
		color: var(--paper-ink);
		font-weight: var(--fw-item);
	}
	.sort {
		display: flex;
		align-items: center;
	}
	.sort button {
		min-height: 40px;
		padding: 0 12px;
		border: 0;
		background: none;
		font: inherit;
		color: var(--paper-ink-3);
		cursor: pointer;
	}
	.sort button + button {
		border-left: 1px solid var(--paper-rule);
	}
	.sort button:last-child {
		padding-right: 0;
	}
	.sort button:hover {
		color: var(--paper-ink);
	}
	.sort button[aria-pressed='true'] {
		color: var(--paper-ink);
		font-weight: var(--fw-item);
	}
	.shelf {
		padding-top: clamp(28px, 3vw, 44px);
	}
	.kinds {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
		margin-bottom: clamp(20px, 2.4vw, 32px);
	}
	.kinds a {
		min-height: 36px;
		padding: 0 14px;
		background: none;
	}
	.grid {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: clamp(36px, 3.6vw, 52px) clamp(12px, 1.6vw, 24px);
	}
	/* the notices: a list, each with its kind on a square of the dusk */
	.list {
		list-style: none;
		margin: 0;
		padding: 0;
		border-top: 1px solid var(--paper-ink-3);
	}
	.item {
		display: grid;
		grid-template-columns: 76px minmax(0, 1fr) auto;
		align-items: center;
		gap: clamp(16px, 2.4vw, 32px);
		padding: 14px 0;
		border-bottom: 1px solid var(--paper-rule);
		text-decoration: none;
		color: var(--paper-ink);
	}
	.sw {
		display: grid;
		place-items: center;
		aspect-ratio: 1;
		background: var(--ground);
		color: var(--ink);
		font-size: var(--fs-menu);
	}
	.tx {
		display: grid;
		gap: 4px;
	}
	.tx .name {
		font-size: clamp(16px, 1.3vw, 19px);
		font-weight: var(--fw-item);
		line-height: 1.5;
		text-wrap: balance;
	}
	.ld {
		font-size: var(--fs-small);
		color: var(--paper-ink-2);
		line-height: 1.6;
		text-wrap: balance;
	}
	.nw {
		white-space: nowrap;
	}
	.item time {
		font-weight: var(--fw-item);
		white-space: nowrap;
	}
	.item:is(:hover, :focus-visible) .name {
		text-decoration: underline 1px var(--lamp-deep);
		text-underline-offset: 0.3em;
	}
	@media (max-width: 1100px) {
		.grid {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
	}
	@media (max-width: 720px) {
		.in {
			padding-block: 8px 4px;
		}
		.chips {
			width: 100%;
			overflow-x: auto;
			scrollbar-width: none;
		}
		.tools {
			width: 100%;
			justify-content: space-between;
		}
		.grid {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			gap: 28px 10px;
		}
		.item {
			grid-template-columns: 56px minmax(0, 1fr);
			align-items: start;
		}
		.item time {
			grid-column: 2;
			font-size: var(--fs-small);
		}
	}
</style>
