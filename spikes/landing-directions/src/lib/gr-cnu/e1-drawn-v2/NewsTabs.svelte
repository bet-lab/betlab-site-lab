<script lang="ts">
	/** The featured notice shares the tab row on wide screens, above the lead story. */
	import { admissions, noticePath } from './press/notices.js';
	import { to } from './site.js';

	let { here }: { here: 'all' | 'notices' | 'stories' } = $props();

	const TABS = [
		{ id: 'all', label: '전체', path: 'news/' },
		{ id: 'notices', label: '공지', path: 'news/notices/' },
		{ id: 'stories', label: '뉴스', path: 'news/stories/' }
	] as const;
</script>

<div class="strip">
	<nav class="tabs" aria-label="소식 보기">
		{#each TABS as t (t.id)}
			<a href={to(t.path)} aria-current={t.id === here ? 'page' : undefined}>{t.label}</a>
		{/each}
	</nav>
	{#if here === 'all' && admissions}
		<a class="call" href={to(noticePath(null, admissions))}>
			<span>{admissions.kind}</span>
			<strong>{admissions.title}</strong>
		</a>
	{/if}
</div>

<style>
	.strip {
		display: flex;
		justify-content: space-between;
		border-bottom: 1px solid var(--paper-rule);
		margin-bottom: var(--gap-intro);
	}
	.tabs {
		display: flex;
		gap: clamp(22px, 2.6vw, 40px);
	}
	a {
		display: flex;
		align-items: center;
		text-decoration: none;
		font-weight: var(--fw-ui);
	}
	.tabs a {
		position: relative;
		justify-content: center;
		min-width: 44px;
		padding-block: clamp(14px, 1.45vw, 22px);
		color: var(--paper-ink-3);
		font-size: clamp(16px, 1.25vw, 18px);
	}
	.tabs a:hover,
	.tabs a[aria-current] {
		color: var(--paper-ink);
	}
	.tabs a[aria-current]::after {
		content: '';
		position: absolute;
		inset: auto 0 -1px;
		height: 2px;
		background: var(--lamp-deep);
	}
	.call {
		gap: 14px;
		padding-block: 12px;
	}
	.call span {
		color: var(--lamp-deep);
		font-size: var(--fs-small);
		white-space: nowrap;
	}
	.call strong {
		font-weight: var(--fw-item);
	}
	.call:is(:hover, :focus-visible) strong {
		text-decoration: underline 1px var(--lamp-deep);
		text-underline-offset: 0.3em;
	}
	@media (max-width: 720px) {
		.strip {
			flex-direction: column;
		}
		.call {
			border-top: 1px solid var(--paper-rule);
		}
	}
</style>
