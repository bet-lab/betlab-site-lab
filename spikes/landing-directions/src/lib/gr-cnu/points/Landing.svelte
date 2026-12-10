<script lang="ts">
	// 랜딩 한 쪽을 조립한다. 색 · 서체 · 글자 크기 · 자간 · 굵기의 값은 여기 한 곳(.points의 변수)에 둔다.
	import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css';
	import { site } from './copy.js';
	import Header from './Header.svelte';
	import Stage from './Stage.svelte';
	import Still from './Still.svelte';
	import News from './News.svelte';
	import Footer from './Footer.svelte';

	let reduced = $state(false);
	let failed = $state(false);

	$effect(() => {
		const query = window.matchMedia('(prefers-reduced-motion: reduce)');
		const read = () => (reduced = query.matches);
		read();
		query.addEventListener('change', read);
		return () => query.removeEventListener('change', read);
	});

	// 문서의 언어: 이 쪽은 한국어다(서버의 언어 판정 목록에 이 주소가 들기 전까지 브라우저에서 바로잡는다)
	$effect(() => {
		const before = document.documentElement.lang;
		document.documentElement.lang = 'ko';
		return () => {
			document.documentElement.lang = before;
		};
	});
</script>

<svelte:head>
	<title>{site.title}</title>
	<meta name="description" content={site.description} />
</svelte:head>

<div class="points" id="top" lang="ko">
	<Header />
	<main>
		{#if reduced || failed}
			<Still />
		{:else}
			<Stage onfail={() => (failed = true)} />
		{/if}
		<News />
	</main>
	<Footer />
</div>

<style>
	.points {
		/* 종이: 외벽 사진의 흐린 겨울 하늘을 중립 쪽으로 당긴 회백. 먹: 사진의 가장 짙은 그림자.
		   열: 적벽돌의 색상에서 채도만 올린 붉은 주황 — 점에만 쓴다(engine.ts의 COLORS와 같은 값). */
		--paper: #e8ebee;
		--ink: #1c1a17;
		--ink-2: #57544f;
		--rule: rgb(28 26 23 / 0.14);
		--head: 68px;
		--gutter: clamp(20px, 4vw, 64px);

		/* 글자 크기 · 자간 · 굵기 — 이 값만 바꾸면 쪽 전체가 따라간다 */
		--fs-hero: clamp(29px, 2.4vw + 9.5px, 44px);
		--fs-reveal: clamp(27px, 1.9vw + 9px, 38px);
		--fs-scene: clamp(23px, 1.4vw + 12px, 32px);
		--fs-body: 16px;
		--fs-menu: 14.5px;
		--fs-small: 14px;
		--ls-head: -0.02em;
		/* 굵기: 큰 글은 가볍게, 작은 이름표는 무겁게 */
		--fw-head: 300;
		--fw-body: 400;
		--fw-ui: 500;
		--fw-item: 600;
		--fw-mark: 700;

		min-height: 100svh;
		background: var(--paper);
		color: var(--ink);
		font-family: 'Pretendard Variable', Pretendard, -apple-system, BlinkMacSystemFont, 'Apple SD Gothic Neo', sans-serif;
		font-weight: var(--fw-body);
		word-break: keep-all;
		overflow-wrap: break-word;
		-webkit-font-smoothing: antialiased;
	}
	:global(body) {
		margin: 0;
		background: #e8ebee;
	}
	.points :global(a:focus-visible),
	.points :global(button:focus-visible) {
		outline: 2px solid var(--ink);
		outline-offset: 3px;
	}
	.points :global(h1),
	.points :global(h2),
	.points :global(h3) {
		text-wrap: balance;
	}
	@media (max-width: 759px) {
		.points {
			--head: 56px;
			--fs-body: 15px;
			--fs-menu: 15px;
			--fs-small: 14px;
		}
	}
</style>
