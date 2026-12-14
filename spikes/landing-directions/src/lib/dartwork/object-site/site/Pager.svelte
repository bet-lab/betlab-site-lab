<script lang="ts">
	// The foot of a page on a list: the way back to the list, and the items before and after it in
	// the list's order.
	import { title } from './wrap.js';

	type Step = { title: string; href: string } | undefined;

	let { all, prev, next }: { all: { label: string; href: string }; prev?: Step; next?: Step } = $props();
</script>

<nav class="pager" aria-label="More">
	<a class="all" href={all.href}>{all.label}</a>
	<div class="steps">
		{#if prev}
			<a class="step" href={prev.href}><span class="which">Previous</span><span class="t">{title(prev.title)}</span></a>
		{/if}
		{#if next}
			<a class="step next" href={next.href}><span class="which">Next</span><span class="t">{title(next.title)}</span></a>
		{/if}
	</div>
</nav>

<style>
	.pager {
		display: grid;
		grid-template-columns: minmax(0, 4fr) minmax(0, 8fr);
		gap: 24px clamp(32px, 5vw, 80px);
		padding: clamp(32px, 4vw, 48px) var(--gutter) clamp(64px, 8vw, 112px);
		border-top: 1px solid var(--line);
	}
	.all {
		align-self: start;
		color: var(--text);
		font-size: 16px;
		font-weight: 500;
		text-decoration: underline;
		text-decoration-color: rgb(255 244 230 / 0.42);
		text-decoration-thickness: 1px;
		text-underline-offset: 0.25em;
	}
	.all:hover {
		text-decoration-color: #fff;
	}
	.steps {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		gap: 24px clamp(24px, 3vw, 48px);
	}
	.step {
		display: grid;
		gap: 6px;
		color: var(--text);
		text-decoration: none;
	}
	.next {
		grid-column: 2;
	}
	.which {
		color: var(--text-3);
		font-size: 14px;
		font-weight: 500;
	}
	.t {
		font-size: 16px;
		line-height: 1.4;
		text-wrap: pretty;
		text-decoration: underline;
		text-decoration-color: transparent;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.22em;
		transition: text-decoration-color 0.2s ease;
	}
	.step:hover .t {
		text-decoration-color: rgb(255 244 230 / 0.6);
	}
	a:focus-visible {
		outline: 2px solid #fff;
		outline-offset: 4px;
		border-radius: 2px;
	}
	@media (max-width: 859.98px) {
		.pager,
		.steps {
			grid-template-columns: minmax(0, 1fr);
		}
		.next {
			grid-column: 1;
		}
	}
</style>
