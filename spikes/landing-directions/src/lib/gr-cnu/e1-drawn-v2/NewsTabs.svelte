<script lang="ts">
	// The news's three views as links: everything, the notices, the stories.
	import { to } from './site.js';

	let { here }: { here: 'all' | 'notices' | 'stories' } = $props();

	const TABS = [
		{ id: 'all', label: '전체', path: 'news/' },
		{ id: 'notices', label: '공지', path: 'news/notices/' },
		{ id: 'stories', label: '뉴스', path: 'news/stories/' }
	] as const;
</script>

<nav class="tabs" aria-label="소식 보기">
	{#each TABS as t (t.id)}
		<a href={to(t.path)} aria-current={t.id === here ? 'page' : undefined}>{t.label}</a>
	{/each}
</nav>

<style>
	.tabs {
		display: flex;
		gap: 28px;
		border-bottom: 1px solid var(--paper-rule);
		margin-bottom: clamp(40px, 5vw, 64px);
	}
	a {
		position: relative;
		padding: 14px 0;
		font-size: var(--fs-menu);
		font-weight: var(--fw-ui);
		color: var(--paper-ink-3);
		text-decoration: none;
		transition: color 160ms ease;
	}
	a:hover {
		color: var(--paper-ink);
	}
	a[aria-current] {
		color: var(--paper-ink);
	}
	a[aria-current]::after {
		content: '';
		position: absolute;
		left: 0;
		right: 0;
		bottom: -1px;
		height: 2px;
		background: var(--paper-ink);
	}
</style>
