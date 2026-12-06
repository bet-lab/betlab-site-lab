<script lang="ts">
	import { groups } from '#lib/compare/concepts.js';

	// Play a clip only while it is on screen.
	function playWhenVisible(video: HTMLVideoElement) {
		if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		const io = new IntersectionObserver(
			([entry]) => {
				if (entry.isIntersecting) video.play().catch(() => {});
				else video.pause();
			},
			{ threshold: 0.4 }
		);
		io.observe(video);
		return () => io.disconnect();
	}
</script>

<svelte:head>
	<title>betlab · 시안 비교</title>
</svelte:head>

<main>
	<header>
		<p class="kicker">betlab 랜딩 · 1차부터 8차</p>
		<h1>시안 전체, 처음부터 끝까지</h1>
		<p class="lead">
			각 시안의 랜딩 전체를 위에서 아래까지 스크롤한 녹화입니다(약 34초). 움직임의 결은 직접 스크롤해야
			정확하니, 마음에 드는 것은 링크로 열어 보세요. 수정판(v2)은 원본을 덮어쓰지 않고 따로 둡니다. 사진과
			영상은 임시 스톡이거나 생성물이고 그림 속 수치는 설명용입니다. 시안 화면에는 그 표시를 두지 않고, 목록은
			시안마다의 노트와 매체 기록에 있습니다.
		</p>
	</header>

	{#each groups as g (g.title)}
		<section>
			<h2 class="group">{g.title}</h2>
			<div class="grid">
				{#each g.items as c (c.id)}
					<article>
						<video
							{@attach playWhenVisible}
							src="./media/{c.slug}.mp4"
							poster="./media/{c.slug}.jpg"
							muted
							loop
							playsinline
							controls
							preload="none"
							aria-label="{c.id} {c.title} 전체 스크롤 녹화"
						></video>
						<h3><span class="n">{c.id}</span>{c.title}</h3>
						<p class="status" class:folded={c.folded}>{c.status}</p>
						<p class="story">{c.story}</p>
						<ul>
							{#each c.flow as line (line)}
								<li>{line}</li>
							{/each}
						</ul>
						<a class="open" href="../{c.slug}/">직접 스크롤해 보기</a>
					</article>
				{/each}
			</div>
		</section>
	{/each}

	<footer>
		<a href="../refs/">효과 참고 갤러리</a> · <a href="../">보드</a> · <a href="../list/">시안 전체 목록</a>
	</footer>
</main>

<style>
	:global(body) {
		margin: 0;
		background: #f4f4f1;
	}
	main {
		max-width: 1240px;
		margin: 0 auto;
		padding: 48px 16px 96px;
		color: #141414;
		font:
			16px/1.55 system-ui,
			-apple-system,
			'Apple SD Gothic Neo',
			sans-serif;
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
		max-width: 64ch;
		margin: 0;
		color: #3c3c39;
	}
	section {
		margin-top: 56px;
	}
	.group {
		margin: 0 0 20px;
		padding-bottom: 8px;
		border-bottom: 1px solid #cfcfca;
		font-size: 17px;
		font-weight: 600;
		line-height: 1.3;
	}
	.grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 520px), 1fr));
		gap: 48px 24px;
	}
	article {
		min-width: 0;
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
		margin: 14px 0 4px;
		font-size: 22px;
		font-weight: 600;
		line-height: 1.3;
	}
	.n {
		flex: none;
		color: #a0481c;
		font:
			600 15px/1 ui-monospace,
			Menlo,
			monospace;
	}
	.status {
		margin: 0 0 6px;
		color: #a0481c;
		font-size: 14px;
	}
	.status.folded {
		color: #6a6a66;
	}
	.story {
		margin: 0 0 8px;
		font-weight: 600;
	}
	ul {
		margin: 0 0 12px;
		padding-left: 1.1em;
		color: #3c3c39;
	}
	li {
		margin: 2px 0;
	}
	a {
		color: #141414;
		text-underline-offset: 3px;
	}
	.open {
		display: inline-block;
		padding: 8px 14px;
		background: #141414;
		color: #fff;
		text-decoration: none;
	}
	a:focus-visible,
	video:focus-visible {
		outline: 2px solid #a0481c;
		outline-offset: 2px;
	}
	footer {
		margin-top: 64px;
		color: #6a6a66;
		font-size: 14px;
	}
</style>
