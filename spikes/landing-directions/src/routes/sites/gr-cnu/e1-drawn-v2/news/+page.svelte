<script lang="ts">
	/** A lead story, the notice desk and two further reads. The tab strip already lists admissions. */
	import NewsTabs from '#lib/gr-cnu/e1-drawn-v2/NewsTabs.svelte';
	import NoticeList from '#lib/gr-cnu/e1-drawn-v2/NoticeList.svelte';
	import PageHead from '#lib/gr-cnu/e1-drawn-v2/PageHead.svelte';
	import StoryCard from '#lib/gr-cnu/e1-drawn-v2/StoryCard.svelte';
	import { NOTICES, STORIES } from '#lib/gr-cnu/e1-drawn-v2/content.js';
	import { admissions } from '#lib/gr-cnu/e1-drawn-v2/press/notices.js';
	import { SITE, to } from '#lib/gr-cnu/e1-drawn-v2/site.js';

	const [first, ...rest] = STORIES;
	const notices = NOTICES.filter((notice) => notice !== admissions).slice(0, 4);
</script>

<svelte:head>
	<title>소식 — {SITE.name}</title>
	<meta name="description" content="그린리모델링 인재양성 사업단의 공지와 뉴스." />
</svelte:head>

<PageHead title={{ d: ['소식'], p: ['소식'] }} lead="사업단 공지와 현장에서 쓴 기사를 모았습니다." />

<div class="body index">
	<NewsTabs here="all" />
	<StoryCard story={first} big lazy={false} />
	<section aria-labelledby="notices-head">
		<div class="section-line">
			<h2 class="sec-title" id="notices-head">공지</h2>
			<a class="under" href={to('news/notices/')}>공지 전체 보기</a>
		</div>
		<NoticeList items={notices} />
	</section>
	<section aria-labelledby="stories-head">
		<div class="section-line">
			<h2 class="sec-title" id="stories-head">다른 뉴스</h2>
			<a class="under" href={to('news/stories/')}>뉴스 전체 보기</a>
		</div>
		<ul>
			{#each rest.slice(0, 2) as s (s.id)}<li><StoryCard story={s} /></li>{/each}
		</ul>
	</section>
</div>

<style>
	section {
		margin-top: var(--gap-sec);
	}
	.section-line {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		margin-bottom: 16px;
	}
	.section-line a {
		padding-block: 10px;
		font-size: var(--fs-small);
	}
	ul {
		list-style: none;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: clamp(24px, 3vw, 48px);
	}
	@media (max-width: 640px) {
		ul {
			grid-template-columns: minmax(0, 1fr);
			gap: 40px;
		}
	}
</style>
