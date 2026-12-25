<script lang="ts">
	// The landing: the walk, and under it what the programme is and its news, each opening the site's own pages.
	import { page } from '$app/state';
	import LandAbout from '#lib/gr-cnu/e1-drawn-v2/LandAbout.svelte';
	import LandNews from '#lib/gr-cnu/e1-drawn-v2/LandNews.svelte';
	import Stage from '#lib/gr-cnu/e1-drawn-v2/walk/Stage.svelte';
	import Still from '#lib/gr-cnu/e1-drawn-v2/walk/Still.svelte';
	import { SITE } from '#lib/gr-cnu/e1-drawn-v2/walk/copy.js';
	import { view, watch } from '#lib/gr-cnu/e1-drawn-v2/walk/view.svelte.js';

	let failed = $state(false);

	$effect(() => watch());
</script>

<svelte:head>
	<title>{SITE.title}</title>
	<meta name="description" content={SITE.description} />
</svelte:head>

<div data-stage-end data-still={view.reduced || failed ? '' : undefined}>
	{#if view.reduced || failed}
		<Still />
	{:else}
		<!-- without a script nothing follows the scroll. It comes first: a link to one of the buildings goes to the first of its name -->
		<noscript><Still drawn={false} /></noscript>
		<div class="moves"><Stage onfail={() => (failed = true)} /></div>
	{/if}
	{#if page.state.grWalk}
		<div class="return">
			<button type="button" onclick={() => history.back()}>장면 목록으로 돌아가기</button>
		</div>
	{/if}
</div>
<LandAbout />
<LandNews />

<style>
	[data-stage-end] {
		position: relative;
	}
	@media (scripting: none) {
		.moves {
			display: none;
		}
	}
	.return {
		position: absolute;
		inset: 0 var(--pad);
		pointer-events: none;
	}
	.return button {
		position: sticky;
		top: calc(100svh - 56px);
		display: block;
		margin-left: auto;
		padding: 0 14px;
		min-height: 44px;
		background: var(--ground);
		border: 1px solid rgb(226 164 110 / 0.6);
		color: var(--ink);
		font: inherit;
		font-size: var(--fs-small);
		cursor: pointer;
		pointer-events: auto;
	}
	.return button:hover {
		color: var(--glow);
	}
	@media (max-aspect-ratio: 1/1) {
		/* The lower edge belongs to the caption on phones. */
		.return button {
			top: calc(var(--head-h) + 12px);
		}
		[data-still] :global(.row[id]) {
			scroll-margin-top: calc(var(--head-h) + 68px);
		}
	}
</style>
