<script lang="ts">
	// 뉴스: the newest story large, the rest two to a row.
	import NewsTabs from '#lib/gr-cnu/e1-drawn-v2/NewsTabs.svelte';
	import PageHead from '#lib/gr-cnu/e1-drawn-v2/PageHead.svelte';
	import StoryCard from '#lib/gr-cnu/e1-drawn-v2/StoryCard.svelte';
	import { STORIES } from '#lib/gr-cnu/e1-drawn-v2/content.js';
	import { SITE } from '#lib/gr-cnu/e1-drawn-v2/site.js';

	const [first, ...rest] = STORIES;
</script>

<svelte:head>
	<title>뉴스 — {SITE.name}</title>
	<meta name="description" content="그린리모델링 인재양성 사업단 과정생들이 한 건물을 두고 함께 일한 기록." />
</svelte:head>

<PageHead
	title={{ d: ['뉴스'], p: ['뉴스'] }}
	crumb={{ label: '소식', path: 'news/' }}
	lead="한 건물을 두고 공간과 에너지를 함께 들여다본 날들의 기록입니다."
/>

<div class="body">
	<NewsTabs here="stories" />
	<StoryCard story={first} big lazy={false} />
	<ul class="grid">
		{#each rest as s (s.id)}<li><StoryCard story={s} /></li>{/each}
	</ul>
</div>

<style>
	.grid {
		list-style: none;
		margin: clamp(56px, 7vw, 96px) 0 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: clamp(48px, 5vw, 72px) clamp(24px, 3vw, 48px);
	}
	@media (min-width: 1200px) {
		.grid {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
	}
	@media (max-width: 640px) {
		.grid {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
