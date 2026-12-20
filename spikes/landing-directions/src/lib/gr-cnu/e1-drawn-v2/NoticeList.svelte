<script lang="ts">
	// Notices as a list to scan: the kind, the title, the date — one row each, across the page.
	import type { Notice } from './content.js';
	import { iso, to } from './site.js';

	let { items }: { items: Notice[] } = $props();
</script>

<ul class="notices">
	{#each items as n (n.id)}
		<li>
			<a href={to(`news/notices/${n.id}/`)}>
				<span class="kind">{n.kind}</span>
				<span class="t">{n.title}</span>
				<time class="num" datetime={iso(n.date)}>{n.date}</time>
			</a>
		</li>
	{/each}
</ul>

<style>
	ul {
		list-style: none;
		margin: 0;
		padding: 0;
		border-top: 1px solid var(--paper-ink-3);
	}
	a {
		display: grid;
		grid-template-columns: 120px minmax(0, 1fr) auto;
		gap: clamp(20px, 3vw, 40px);
		align-items: baseline;
		padding: 18px 0;
		border-bottom: 1px solid var(--paper-rule);
		text-decoration: none;
		font-size: var(--fs-small);
	}
	.kind {
		color: var(--lamp-deep);
		font-weight: var(--fw-ui);
	}
	.t {
		font-size: var(--fs-body);
		font-weight: var(--fw-item);
		line-height: 1.5;
		text-wrap: balance;
	}
	a:hover .t {
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.3em;
		text-decoration-color: var(--lamp-deep);
	}
	time {
		color: var(--paper-ink-3);
		white-space: nowrap;
	}
	@media (max-width: 720px) {
		a {
			grid-template-columns: minmax(0, 1fr) auto;
			gap: 4px 16px;
		}
		.kind {
			grid-column: 1 / -1;
		}
	}
</style>
