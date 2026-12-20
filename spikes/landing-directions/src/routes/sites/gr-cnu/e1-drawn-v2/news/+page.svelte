<script lang="ts">
	// 소식: the stories first, one large and the rest in a row that runs sideways, then the latest
	// notices as one list across the page.
	import NewsTabs from '#lib/gr-cnu/e1-drawn-v2/NewsTabs.svelte';
	import NoticeList from '#lib/gr-cnu/e1-drawn-v2/NoticeList.svelte';
	import PageHead from '#lib/gr-cnu/e1-drawn-v2/PageHead.svelte';
	import StoryCard from '#lib/gr-cnu/e1-drawn-v2/StoryCard.svelte';
	import { NOTICES, STORIES } from '#lib/gr-cnu/e1-drawn-v2/content.js';
	import { SITE, to } from '#lib/gr-cnu/e1-drawn-v2/site.js';

	const [first, ...rest] = STORIES;
</script>

<svelte:head>
	<title>소식 — {SITE.name}</title>
	<meta name="description" content="그린리모델링 인재양성 사업단의 공지와 뉴스." />
</svelte:head>

<PageHead title={{ d: ['소식'], p: ['소식'] }} lead="사업단의 공지와, 한 건물을 두고 함께 일한 날들의 기록입니다." />

<div class="body">
	<NewsTabs here="all" />
	<section aria-labelledby="stories-head">
		<h2 class="rule-head" id="stories-head">뉴스</h2>
		<div class="first"><StoryCard story={first} big lazy={false} /></div>
		<ul class="row" aria-label="다른 뉴스">
			{#each rest as s (s.id)}<li><StoryCard story={s} /></li>{/each}
		</ul>
		<a class="more under" href={to('news/stories/')}>뉴스 전체 보기</a>
	</section>
	<section class="notices" aria-labelledby="notices-head">
		<h2 class="sec-title" id="notices-head">공지</h2>
		<NoticeList items={NOTICES.slice(0, 6)} />
		<a class="more under" href={to('news/notices/')}>공지 전체 보기</a>
	</section>
</div>

<style>
	.first {
		margin-top: 32px;
	}
	.row {
		list-style: none;
		margin: clamp(40px, 5vw, 64px) calc(-1 * var(--pad)) 0;
		padding: 0 var(--pad) 12px;
		display: grid;
		grid-auto-flow: column;
		grid-auto-columns: minmax(280px, calc((100% - 3 * clamp(20px, 2.4vw, 32px)) / 3.3));
		gap: clamp(20px, 2.4vw, 32px);
		overflow-x: auto;
		scroll-snap-type: x mandatory;
		scroll-padding: 0 var(--pad);
		scrollbar-width: thin;
		scrollbar-color: var(--paper-ink-3) transparent;
	}
	.row li {
		scroll-snap-align: start;
	}
	.notices {
		margin-top: var(--gap-sec);
	}
	.notices h2 {
		margin-bottom: 24px;
	}
	@media (max-width: 720px) {
		.row {
			grid-auto-columns: 78%;
		}
	}
</style>
