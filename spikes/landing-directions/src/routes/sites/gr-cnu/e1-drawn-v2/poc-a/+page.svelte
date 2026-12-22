<script lang="ts">
	// The landing: the walk, and under it what the programme is and its news. The sheets of tracing paper are measured
	// on the photographs, and the mended building comes up inside the paper beside the rest of it as it stands.
	import { page } from '$app/state';
	import LandNews from '#lib/gr-cnu/e1-drawn-v2/LandNews.svelte';
	import About from '#lib/gr-cnu/e1-drawn-v2/poc/land/About.svelte';
	import Stage from '#lib/gr-cnu/e1-drawn-v2/poc/land/Stage.svelte';
	import Still from '#lib/gr-cnu/e1-drawn-v2/poc/land/Still.svelte';
	import { media } from '#lib/gr-cnu/e1-drawn-v2/poc/land/media.js';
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
		<Stage onfail={() => (failed = true)} />
	{/if}
	{#if page.state.grWalk}
		<div class="return">
			<button type="button" onclick={() => history.back()}>장면 목록으로 돌아가기</button>
		</div>
	{/if}
</div>
<About />
<LandNews thumbs={{ 'section-first': media('n1.webp') }} />

<style>
	[data-stage-end] {
		position: relative;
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
