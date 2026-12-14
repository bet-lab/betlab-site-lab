<script lang="ts" module>
	import { title, line } from './wrap.js';
	export type Row = {
		href: string;
		date?: string;
		title: string;
		line: string;
		/** Shown on the right: the journal, the kind, the author. */
		meta?: string[];
	};
</script>

<script lang="ts">
	// A list of things to read, one row each: its date, its title and line, and where it belongs (a
	// journal, a kind, topics). The whole row leads to its page.
	let { rows, level = 2 }: { rows: Row[]; level?: 2 | 3 } = $props();
</script>

<ul class="rows">
	{#each rows as row (row.href)}
		<li>
			<a href={row.href}>
				<span class="date">{row.date ?? ''}</span>
				<span class="main">
					<svelte:element this={`h${level}`} class="title">{title(row.title)}</svelte:element>
					<span class="line">{line(row.line)}</span>
				</span>
				{#if row.meta?.length}
					<span class="meta">
						{#each row.meta as m (m)}<span>{m}</span>{/each}
					</span>
				{/if}
			</a>
		</li>
	{/each}
</ul>

<style>
	ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}
	li {
		border-top: 1px solid var(--line);
	}
	li:last-child {
		border-bottom: 1px solid var(--line);
	}
	a {
		display: grid;
		grid-template-columns: minmax(0, 2fr) minmax(0, 7fr) minmax(0, 3fr);
		align-items: baseline;
		gap: 10px clamp(24px, 3vw, 48px);
		padding: clamp(24px, 2.6vw, 36px) 0;
		color: var(--text);
		text-decoration: none;
	}
	.date {
		color: var(--text-3);
		font-size: 14.5px;
		font-variant-numeric: tabular-nums;
	}
	.main {
		display: grid;
		gap: 10px;
	}
	.title {
		max-width: 30em;
		margin: 0;
		font-size: clamp(19px, 1.6vw, 23px);
		font-weight: 500;
		line-height: 1.28;
		letter-spacing: -0.012em;
		text-wrap: balance;
		text-decoration: underline;
		text-decoration-color: transparent;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.2em;
		transition: text-decoration-color 0.2s ease;
	}
	.line {
		max-width: 40em;
		color: var(--text-2);
		font-size: 16px;
		line-height: 1.5;
		text-wrap: pretty;
	}
	.meta {
		display: grid;
		gap: 4px;
		justify-items: end;
		color: var(--text-2);
		font-size: 14.5px;
		text-align: right;
	}
	.meta span + span {
		color: var(--text-3);
	}
	a:hover .title {
		text-decoration-color: rgb(255 244 230 / 0.6);
	}
	a:focus-visible {
		outline: 2px solid #fff;
		outline-offset: 4px;
		border-radius: 2px;
	}
	@media (max-width: 859.98px) {
		a {
			grid-template-columns: minmax(0, 1fr) auto;
			gap: 8px 16px;
		}
		.main {
			grid-column: 1 / -1;
			grid-row: 2;
		}
		.meta {
			grid-row: 1;
			grid-column: 2;
			display: flex;
			gap: 10px;
		}
		.meta span + span {
			display: none;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.title {
			transition: none;
		}
	}
</style>
