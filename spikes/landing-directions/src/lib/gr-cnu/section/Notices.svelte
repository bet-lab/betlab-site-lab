<script lang="ts">
	// Notices: one heavy rule, then a table of three columns — kind, title, date.
	import Detail from './Detail.svelte';
	import { notices } from './copy.js';
	import { pr } from './kit.js';
	import { D } from './model.js';

	const door = pr([1.5, D + 0.6, 2.0]);
</script>

<section id="notice" aria-labelledby="sx-notice">
	<div class="head">
		<h2 id="sx-notice">{notices.h2}</h2>
		<div class="detail"><Detail at={[door[0], door[1]]} span={66} ratio={1} label="고친 건물의 출입구와 새 캐노피" /></div>
	</div>
	<div class="body">
		<ul>
			{#each notices.rows as r (r.title)}
				<li>
					<a href="#notice">
						<span class="kind">{r.kind}</span>
						<span class="title">{r.title}</span>
						<time datetime={r.date.replaceAll('.', '-')}>{r.date}</time>
					</a>
				</li>
			{/each}
		</ul>
		<a class="more" href="#notice">{notices.more}</a>
	</div>
</section>

<style>
	section {
		display: grid;
		grid-template-columns: minmax(0, 4fr) minmax(0, 8fr);
		gap: 0 48px;
		padding: 128px var(--sx-edge) 112px;
		scroll-margin-top: var(--sx-bar);
	}
	h2 {
		margin: 0;
		font-size: clamp(30px, 2.6vw, 40px);
		font-weight: 600;
		line-height: 1.25;
		letter-spacing: -0.02em;
	}
	.head {
		position: sticky;
		top: calc(var(--sx-bar) + 40px);
		align-self: start;
	}
	.detail {
		width: min(100%, 300px);
		margin-top: 40px;
	}

	ul {
		margin: 0;
		padding: 0;
		list-style: none;
		border-top: 2px solid var(--sx-ink);
	}
	li {
		border-bottom: 1px solid var(--sx-line);
	}
	li a {
		display: grid;
		grid-template-columns: 96px minmax(0, 1fr) auto;
		align-items: baseline;
		gap: 0 24px;
		padding: 19px 0 20px;
		color: var(--sx-ink);
		text-decoration: none;
	}
	.kind {
		font-size: 15px;
		font-weight: 600;
	}
	.title {
		font-size: 19px;
		line-height: 1.5;
		word-break: keep-all;
		text-decoration: underline;
		text-decoration-color: transparent;
		text-decoration-thickness: 1px;
		text-underline-offset: 6px;
		transition: text-decoration-color 0.15s linear;
	}
	li a:hover .title {
		text-decoration-color: currentColor;
	}
	time {
		font-size: 15px;
		font-variant-numeric: tabular-nums;
		color: var(--sx-soft);
	}
	.more {
		display: inline-flex;
		align-items: center;
		min-height: 48px;
		margin-top: 20px;
		font-size: 16px;
		font-weight: 600;
		color: var(--sx-ink);
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 6px;
	}
	.more:hover {
		text-decoration-thickness: 2px;
	}

	@media (max-width: 899px) {
		section {
			display: block;
			padding: 72px var(--sx-edge) 64px;
		}
		.head {
			position: static;
			display: flex;
			align-items: flex-end;
			justify-content: space-between;
			margin-bottom: 20px;
		}
		.detail {
			width: 112px;
			margin: 0;
		}
		li a {
			grid-template-columns: minmax(0, 1fr) auto;
			gap: 4px 16px;
			min-height: 0;
			padding: 16px 0 18px;
		}
		.kind {
			grid-row: 1;
			font-size: 13px;
		}
		time {
			grid-row: 1;
			grid-column: 2;
			font-size: 13px;
		}
		.title {
			grid-row: 2;
			grid-column: 1 / -1;
			font-size: 17px;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.title {
			transition: none;
		}
	}
</style>
