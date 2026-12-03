<script lang="ts">
	import { effects, concepts } from '#lib/refs/effects.js';

	const groups = [
		{ id: 'motion', title: '점이 아닌 동적 장치 — 흐르는 선, 렌즈, 등고선, 띠' },
		{ id: 'stage', title: '주 무대 — 스크롤 전체를 끌고 가는 효과' },
		{ id: 'section', title: '구역 — 넘어가고, 읽히고, 이어지는 효과' }
	] as const;
	const byNumber = new Map(effects.map((e) => [e.n, e]));

	// Play a clip only while it is on screen, so the videos never all run at once.
	function playWhenVisible(video: HTMLVideoElement) {
		const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
		if (still) return;
		const io = new IntersectionObserver(
			([entry]) => {
				if (entry.isIntersecting) video.play().catch(() => {});
				else video.pause();
			},
			{ threshold: 0.5 }
		);
		io.observe(video);
		return () => io.disconnect();
	}
</script>

<svelte:head>
	<title>betlab · 효과 참고</title>
</svelte:head>

<main>
	<header>
		<p class="kicker">betlab 랜딩 · 다음 라운드 준비</p>
		<h1>어떤 효과를 쓸 수 있나</h1>
		<p class="lead">
			다른 사이트가 스크롤할 때 실제로 무엇을 하는지 녹화했습니다. 모양을 가져오려는 것이 아니라
			<b>효과의 종류</b>를 고르기 위한 자료입니다. 클립은 화면에 들어오면 재생되고, 링크로 실제 사이트를
			열어 직접 스크롤해 볼 수 있습니다.
		</p>
	</header>

	{#each groups as g (g.id)}
		<section>
			<h2>{g.title}</h2>
			<div class="grid">
				{#each effects.filter((e) => e.group === g.id) as e (e.id)}
					<article id="e{e.n}">
						<video
							{@attach playWhenVisible}
							src="./media/{e.id}.mp4"
							poster="./media/{e.id}.jpg"
							muted
							loop
							playsinline
							controls
							preload="none"
							aria-label="{e.site} 스크롤 녹화"
						></video>
						<h3><span class="n">{e.n}</span>{e.title}</h3>
						<p>{e.what}</p>
						<p class="use"><b>betlab에서라면</b> {e.use}</p>
						<a href={e.url} target="_blank" rel="noopener noreferrer">{e.site} 열기 ↗</a>
					</article>
				{/each}
			</div>
		</section>
	{/each}

	<section>
		<h2>컨셉 후보와 쓰는 효과</h2>
		<p class="lead">시간(하루·계절)을 이야기의 축으로 쓰는 안은 뺐습니다.</p>
		<div class="concepts">
			{#each concepts as c (c.id)}
				<article>
					<h3><span class="n">{c.id}</span>{c.title}</h3>
					<p class="story">{c.story}</p>
					<p>{c.scroll}</p>
					<p class="use">
						<b>효과</b>
						{#each c.uses as n (n)}
							<a class="chip" href="#e{n}">{n} {byNumber.get(n)?.site}</a>
						{/each}
					</p>
				</article>
			{/each}
		</div>
	</section>

	<footer>참고용 화면 녹화입니다. 사설망 미리보기에서만 보이고 저장소에는 넣지 않습니다.</footer>
</main>

<style>
	:global(body) {
		margin: 0;
		background: #f4f4f1;
	}
	main {
		max-width: 1120px;
		margin: 0 auto;
		padding: 48px 16px 96px;
		color: #141414;
		font:
			16px/1.55 system-ui,
			-apple-system,
			'Apple SD Gothic Neo',
			sans-serif;
		/* Korean: break between words, not inside them. */
		word-break: keep-all;
		overflow-wrap: anywhere;
	}
	.kicker {
		margin: 0;
		color: #6a6a66;
		font-size: 14px;
	}
	h1 {
		margin: 4px 0 12px;
		font-size: clamp(28px, 5vw, 44px);
		line-height: 1.15;
		font-weight: 600;
		letter-spacing: -0.02em;
	}
	.lead {
		max-width: 62ch;
		margin: 0 0 8px;
		color: #3c3c39;
	}
	h2 {
		margin: 56px 0 16px;
		padding-top: 16px;
		border-top: 1px solid #cfcfca;
		font-size: 20px;
		font-weight: 600;
	}
	.grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
		gap: 32px 20px;
	}
	article {
		min-width: 0;
		scroll-margin-top: 16px;
	}
	video {
		display: block;
		width: 100%;
		aspect-ratio: 16 / 9;
		background: #111;
		border: 1px solid #cfcfca;
	}
	h3 {
		display: flex;
		gap: 10px;
		align-items: baseline;
		margin: 12px 0 4px;
		font-size: 18px;
		font-weight: 600;
		line-height: 1.3;
	}
	.n {
		flex: none;
		min-width: 1.6em;
		color: #a0481c;
		font:
			600 14px/1 ui-monospace,
			Menlo,
			monospace;
	}
	article p {
		margin: 0 0 6px;
		color: #3c3c39;
	}
	.use b {
		margin-right: 6px;
		color: #141414;
		font-weight: 600;
	}
	.story {
		color: #141414;
		font-weight: 600;
	}
	a {
		color: #141414;
		text-underline-offset: 3px;
	}
	a:focus-visible,
	video:focus-visible {
		outline: 2px solid #a0481c;
		outline-offset: 2px;
	}
	.concepts {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
		gap: 28px 20px;
		margin-top: 16px;
	}
	.chip {
		display: inline-block;
		margin: 2px 6px 2px 0;
		padding: 2px 8px;
		border: 1px solid #cfcfca;
		font-size: 14px;
		text-decoration: none;
	}
	footer {
		margin-top: 64px;
		color: #6a6a66;
		font-size: 14px;
	}
</style>
