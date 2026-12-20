<script lang="ts">
	// Notices as a list to scan: the kind, the title, the date — one row each, across the page.
	import { admissions, noticePath } from './press/notices.js';
	import type { Kind, Notice } from './content.js';
	import { iso, to } from './site.js';

	let { items, kind = null }: { items: Notice[]; kind?: Kind | null } = $props();
</script>

<ul class="notices">
	{#each items as n (n.id)}
		<li>
			<a class:featured={n === admissions} href={to(noticePath(kind, n))}>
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
		grid-template-columns: clamp(60px, 8vw, 112px) minmax(0, 1fr) auto;
		gap: clamp(20px, 3vw, 40px);
		align-items: baseline;
		padding: clamp(18px, 1.75vw, 26px) 0;
		border-bottom: 1px solid var(--paper-rule);
		text-decoration: none;
		font-size: var(--fs-small);
	}
	.kind {
		color: var(--lamp-deep);
		font-weight: var(--fw-ui);
	}
	.t {
		font-size: clamp(16px, 1.3vw, 19px);
		font-weight: var(--fw-item);
		line-height: 1.5;
		text-wrap: balance;
	}
	.featured .t {
		color: var(--lamp-deep);
		font-size: clamp(20px, 1.85vw, 27px);
		letter-spacing: -0.02em;
	}
	a:is(:hover, :focus-visible) .t {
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
		time {
			grid-column: 2;
			grid-row: 1;
		}
		.t {
			grid-column: 1 / -1;
		}
	}
</style>
