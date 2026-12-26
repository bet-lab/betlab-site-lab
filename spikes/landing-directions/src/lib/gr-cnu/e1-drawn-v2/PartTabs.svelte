<script lang="ts">
	/** The pages of the part of the menu this page is in, as a row of tabs at the top of the paper. (The
	 * news part has its own side column instead: news/Side.svelte.) */
	import { page } from '$app/state';
	import { MENU, leafOf, partOf, pathOf, to } from './site.js';

	const path = $derived(pathOf(page.url.pathname));
	const part = $derived(MENU[partOf(path)]);
	const leaf = $derived(leafOf(path));
	const tabs = $derived(part?.pages ?? []);
	const on = (p: string) => leaf?.path === p;
</script>

{#if part}
	<div class="strip">
		<nav class="tabs" aria-label="{part.label} 메뉴">
			{#each tabs as t (t.path)}
				<a href={to(t.path)} aria-current={on(t.path) ? 'page' : undefined}>{t.label}</a>
			{/each}
		</nav>
	</div>
{/if}

<style>
	.strip {
		display: flex;
		justify-content: space-between;
		border-bottom: 1px solid var(--paper-rule);
		margin-bottom: var(--gap-intro);
	}
	.tabs {
		display: flex;
		flex-wrap: wrap;
		column-gap: clamp(20px, 2.6vw, 40px);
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
		font-size: clamp(15px, 1.15vw, 17px);
		white-space: nowrap;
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
	@media (max-width: 720px) {
		.strip {
			flex-direction: column;
		}
		/* a part's pages wrap to a second row rather than run off the edge */
		.tabs a {
			padding-block: 12px;
		}
	}
</style>
