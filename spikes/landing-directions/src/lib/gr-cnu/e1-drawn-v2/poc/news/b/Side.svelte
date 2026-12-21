<script lang="ts">
	// The blog's side column: its branches, and the months it has written in. It stays in view while the
	// posts go by. On a narrow screen the branches become one row over the posts and the months step aside.
	// Where the part can be seen two ways, the side also holds the switch between the list and the album.
	import { KINDS, type Kind } from '../../../content.js';
	import { to } from '../../../site.js';
	import { LABEL, TABS, VIEW_LABEL, keepView, routes, type On, type View, type Way } from '../feed.js';

	let {
		on,
		kind = null,
		kinds = false,
		months = [],
		page,
		listing = true,
		way = 'b',
		view = 'list',
		views = false
	}: {
		/** the branch open, or the branch of the post open */
		on: On;
		kind?: Kind | null;
		/** list the notices' kinds under the notices */
		kinds?: boolean;
		months?: { id: string; label: string }[];
		/** where the months are: this page, or the list of the post's branch */
		page: string;
		/** a list of the branch is open, not one post of it */
		listing?: boolean;
		way?: Way;
		/** the layout of the lists the branches lead to */
		view?: View;
		/** show the switch between the list and the album */
		views?: boolean;
	} = $props();

	const at = $derived(routes(way, view));
	const VIEWS: View[] = ['list', 'album'];
	/** the same branch (and kind) in the other layout */
	const other = (v: View) => {
		const r = routes(way, v);
		return on === 'notices' ? r.kind(kind) : r[on];
	};
</script>

<aside class="side">
	<nav aria-labelledby="side-parts">
		<h2 class="rule-head" id="side-parts">갈래</h2>
		<ul class="parts">
			{#each TABS as t (t)}
				<li>
					<a href={to(at[t])} aria-current={listing && t === on && !kind ? 'page' : undefined} class:in={t === on}>{LABEL[t]}</a>
					{#if t === 'notices' && kinds}
						<ul class="sub">
							{#each KINDS as k (k)}
								<li>
									<a data-sveltekit-noscroll href={to(at.kind(k))} aria-current={kind === k ? 'page' : undefined}>{k}</a>
								</li>
							{/each}
						</ul>
					{/if}
				</li>
			{/each}
		</ul>
	</nav>
	{#if views}
		<nav class="views" aria-labelledby="side-views">
			<h2 class="rule-head" id="side-views">보기</h2>
			<ul>
				{#each VIEWS as v (v)}
					<li>
						<a
							data-sveltekit-noscroll
							href={to(other(v))}
							aria-current={listing && v === view ? 'true' : undefined}
							onclick={() => keepView(v)}>{VIEW_LABEL[v]}</a
						>
					</li>
				{/each}
			</ul>
		</nav>
	{/if}
	{#if months.length}
		<nav class="months" aria-labelledby="side-months">
			<h2 class="rule-head" id="side-months">보관함</h2>
			<ul>
				{#each months as m (m.id)}
					<li><a href="{to(page)}#{m.id}">{m.label}</a></li>
				{/each}
			</ul>
		</nav>
	{/if}
</aside>

<style>
	.side {
		position: sticky;
		top: calc(var(--head-h) + 28px);
		align-self: start;
		display: grid;
		gap: clamp(32px, 3.4vw, 48px);
	}
	ul {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.parts,
	.views ul,
	.months ul {
		margin-top: 8px;
	}
	a {
		display: flex;
		align-items: center;
		min-height: 40px;
		color: var(--paper-ink-2);
		text-decoration: none;
		font-size: var(--fs-menu);
		transition: color 160ms ease;
	}
	a:hover {
		color: var(--paper-ink);
	}
	a.in,
	a[aria-current] {
		color: var(--paper-ink);
		font-weight: var(--fw-item);
	}
	a[aria-current] {
		text-decoration: underline 1px var(--lamp-deep);
		text-underline-offset: 0.34em;
	}
	.sub {
		padding-left: 14px;
		margin-bottom: 4px;
		border-left: 1px solid var(--paper-rule);
	}
	.sub a {
		min-height: 36px;
		font-size: var(--fs-small);
	}
	.months a {
		font-size: var(--fs-small);
		font-variant-numeric: tabular-nums;
	}
	@media (max-width: 860px) {
		/* the branches on one row, the switch at the end of it; the notices' kinds on a row of their own below */
		.side {
			position: static;
			grid-template-columns: minmax(0, 1fr) auto;
			align-items: start;
			gap: 0 clamp(16px, 4vw, 32px);
			border-bottom: 1px solid var(--paper-rule);
		}
		.views {
			grid-column: 2;
			grid-row: 1;
		}
		.views ul {
			display: flex;
			gap: 16px;
			margin: 0;
		}
		.views a {
			min-height: 48px;
			font-size: var(--fs-small);
			white-space: nowrap;
		}
		.side .rule-head,
		.months {
			display: none;
		}
		.parts {
			display: flex;
			flex-wrap: wrap;
			gap: 0 clamp(20px, 5vw, 32px);
			margin: 0;
		}
		.parts > li {
			display: contents;
		}
		.parts a {
			min-height: 48px;
			white-space: nowrap;
		}
		.sub {
			order: 1;
			display: flex;
			flex-wrap: wrap;
			gap: 0 18px;
			flex-basis: 100%;
			padding: 0;
			margin: 0;
			border: 0;
		}
		.sub a {
			min-height: 40px;
		}
	}
</style>
