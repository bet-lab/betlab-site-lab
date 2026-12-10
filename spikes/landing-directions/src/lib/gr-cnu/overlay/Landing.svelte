<script lang="ts">
	// 랜딩 한 쪽을 조립한다. 색 · 서체 · 간격의 값은 여기 한 곳에 둔다.
	import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css';
	import { site } from './copy.js';
	import Header from './Header.svelte';
	import Hero from './Hero.svelte';
	import Course from './Course.svelte';
	import Notice from './Notice.svelte';
	import News from './News.svelte';
	import Activity from './Activity.svelte';
	import Closing from './Closing.svelte';

	let reduced = $state(false);
	let overPhoto = $state(true);
	let rest: HTMLElement | undefined = $state();

	$effect(() => {
		const query = window.matchMedia('(prefers-reduced-motion: reduce)');
		const read = () => (reduced = query.matches);
		read();
		query.addEventListener('change', read);
		return () => query.removeEventListener('change', read);
	});

	// 첫 장면의 무대가 화면을 다 채우는 동안만 머리줄에 바탕이 없다.
	// 무대가 풀려 아래 구획이 화면에 들어오면(건너뛰어 와도) 머리줄이 바탕을 얻는다.
	$effect(() => {
		if (!rest) return;
		const observer = new IntersectionObserver(([entry]) => {
			overPhoto = !entry.isIntersecting;
		});
		observer.observe(rest);
		return () => observer.disconnect();
	});
</script>

<svelte:head>
	<title>{site.title}</title>
	<meta name="description" content={site.description} />
</svelte:head>

<div class="overlay" id="top">
	<Header overPhoto={overPhoto && !reduced} />
	<main>
		<Hero {reduced} />
		<div bind:this={rest}>
			<Course />
			<Notice />
			<News />
			<Activity />
			<Closing />
		</div>
	</main>
</div>

<style>
	.overlay {
		/* 하늘 · 종이: 첫 장면 사진의 흐린 하늘에서 잰 차가운 회백 */
		--sky: #e8edf1;
		--paper: #f4f6f7;
		--paper-2: #e9edf0;
		/* 먹: 고친 뒤 창틀의 무연탄색 */
		--ink: #1b2126;
		--ink-2: #47515a;
		--ink-3: #5c666e;
		--line: rgb(27 33 38 / 0.16);
		/* 열: 한 색. 열과 그 줄어듦에만 쓴다 */
		--heat: #d62b1a;
		--dusk: #86a6c9;
		--gutter: clamp(20px, 4vw, 64px);
		--max: 1280px;
		--header: 64px;

		font-family:
			'Pretendard Variable',
			Pretendard,
			-apple-system,
			BlinkMacSystemFont,
			'Apple SD Gothic Neo',
			'Malgun Gothic',
			sans-serif;
		color: var(--ink);
		background: var(--paper);
		word-break: keep-all;
		overflow-wrap: break-word;
		-webkit-font-smoothing: antialiased;
		text-rendering: optimizeLegibility;
		font-feature-settings: 'ss06' 0;
	}
	.overlay :global(*),
	.overlay :global(*::before),
	.overlay :global(*::after) {
		box-sizing: border-box;
	}
	.overlay :global(:focus-visible) {
		outline: 2px solid var(--ink);
		outline-offset: 3px;
		border-radius: 2px;
	}
	.overlay :global(.closing footer :focus-visible) {
		outline-color: #fff;
	}
	:global(html) {
		scroll-behavior: smooth;
	}
	:global(body) {
		margin: 0;
		background: #f4f6f7;
	}
	@media (max-width: 899px) {
		.overlay {
			--header: 56px;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		:global(html) {
			scroll-behavior: auto;
		}
	}
</style>
