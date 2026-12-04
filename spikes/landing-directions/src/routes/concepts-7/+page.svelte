<script lang="ts">
	import { concepts } from '#lib/concepts-7/concepts.js';

	const main = concepts.filter((c) => !c.held);
	const held = concepts.filter((c) => c.held);

	// Play a clip only while at least half of it is on screen, so the videos never all run at once.
	// A clip the viewer paused by hand stays paused until they press play again.
	function playWhenVisible(video: HTMLVideoElement) {
		const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
		if (still) return;
		let visible = false;
		let pausedByViewer = false;
		// The observer sets `visible` to false before it pauses, so a pause seen while visible is the viewer's.
		const onPause = () => {
			if (visible) pausedByViewer = true;
		};
		const onPlay = () => {
			pausedByViewer = false;
		};
		video.addEventListener('pause', onPause);
		video.addEventListener('play', onPlay);
		const io = new IntersectionObserver(
			([entry]) => {
				visible = entry.intersectionRatio >= 0.5;
				if (!visible) video.pause();
				else if (!pausedByViewer) video.play().catch(() => {});
			},
			{ threshold: 0.5 }
		);
		io.observe(video);
		return () => {
			io.disconnect();
			video.removeEventListener('pause', onPause);
			video.removeEventListener('play', onPlay);
		};
	}
</script>

<svelte:head>
	<title>betlab · 7차 컨셉 후보</title>
</svelte:head>

{#snippet card(c: (typeof concepts)[number])}
	<article id={c.id.toLowerCase()}>
		<h3><span class="n">{c.id}</span>{c.title}</h3>
		<p class="idea">{c.idea} <a class="built" href="../{c.slug}/">지은 시안 열기 →</a></p>
		<figure>
			<img
				src="./media/mood-{c.id.toLowerCase()}.webp"
				alt={c.moodAlt}
				width="1344"
				height="752"
				loading="lazy"
			/>
			<figcaption><span lang="en">Generated image</span> · 분위기만 보이는 그림이고 시안이 아닙니다</figcaption>
		</figure>
		<dl>
			<div>
				<dt>보게 되는 것</dt>
				<dd>{c.see}</dd>
			</div>
			<div>
				<dt>스크롤하면</dt>
				<dd>{c.scroll}</dd>
			</div>
			<div>
				<dt>참고에서 가져오는 것</dt>
				<dd>{c.borrow}</dd>
			</div>
			<div>
				<dt>사진·영상</dt>
				<dd>{c.media}<br /><span class="cost">{c.cost}</span></dd>
			</div>
			<div>
				<dt>걸리는 점</dt>
				<dd>{c.risk}</dd>
			</div>
		</dl>
		<div class="clips">
			{#each c.clips as k (k.id)}
				<div class="clip">
					<video
						{@attach playWhenVisible}
						src="./media/clip-{k.id}.mp4"
						poster="./media/clip-{k.id}.jpg"
						muted
						loop
						playsinline
						controls
						preload="none"
						aria-label="{k.site} 스크롤 녹화"
					></video>
					<p><b>{k.site}</b> {k.watch}</p>
					<a href={k.url} target="_blank" rel="noopener noreferrer">{k.site} 열기 ↗</a>
				</div>
			{/each}
		</div>
	</article>
{/snippet}

<!-- The spike's document language is English; this page is written in Korean. -->
<main lang="ko">
	<header>
		<p class="kicker">betlab 랜딩 · 7차 준비</p>
		<h1>새 컨셉 후보</h1>
		<p class="lead">
			지금까지의 계열(어두운 계측기, 영상 위의 계측, 편집 선, 점묘, 흐름선)을 잇지 않는 후보입니다. 사진과
			영상을 직접 만들 수 있게 되어, 그림이 주가 되는 방향을 모았습니다. 컨셉마다 분위기 그림 한 장,
			스크롤 흐름, 참고한 사이트의 실제 스크롤 녹화를 붙였습니다.
		</p>
		<p class="lead"><b>다섯 편 모두 시안으로 지었습니다.</b> 후보마다 붙은 "지은 시안 열기"로 들어갑니다. 아래 글과 그림은 짓기 전에 보인 그대로입니다.</p>
		<nav aria-label="후보 바로가기">
			{#each concepts as c (c.id)}
				<a class="chip" href="#{c.id.toLowerCase()}">{c.id} {c.title}</a>
			{/each}
		</nav>
	</header>

	<section>
		<h2>후보 넷</h2>
		{#each main as c (c.id)}
			{@render card(c)}
		{/each}
	</section>

	<section>
		<h2>보류 후보 — 취향이 갈릴 방향</h2>
		{#each held as c (c.id)}
			{@render card(c)}
		{/each}
	</section>

	<footer>
		분위기 그림은 생성 이미지이고, 영상은 참고용 화면 녹화입니다. 사설망 미리보기에서만 보이고 저장소에는
		넣지 않습니다. 크레딧은 견적의 상한입니다.
	</footer>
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
			16px/1.6 system-ui,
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
	.lead b {
		color: #141414;
		font-weight: 600;
	}
	nav {
		margin-top: 20px;
	}
	.chip {
		display: inline-block;
		margin: 2px 6px 2px 0;
		padding: 4px 10px;
		border: 1px solid #cfcfca;
		font-size: 14px;
		text-decoration: none;
	}
	h2 {
		margin: 56px 0 0;
		padding-top: 16px;
		border-top: 1px solid #cfcfca;
		font-size: 20px;
		font-weight: 600;
	}
	article {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 0 32px;
		margin-top: 32px;
		padding-bottom: 40px;
		scroll-margin-top: 16px;
	}
	article + article {
		padding-top: 8px;
		border-top: 1px solid #dededa;
	}
	h3 {
		display: flex;
		gap: 12px;
		align-items: baseline;
		margin: 24px 0 4px;
		font-size: 26px;
		font-weight: 600;
		line-height: 1.25;
		letter-spacing: -0.01em;
	}
	.n {
		flex: none;
		color: #a0481c;
		font:
			600 15px/1 ui-monospace,
			Menlo,
			monospace;
	}
	.idea {
		margin: 0 0 16px;
		color: #141414;
		font-size: 18px;
	}
	.built {
		margin-left: 8px;
		font-size: 15px;
		white-space: nowrap;
	}
	figure {
		margin: 0 0 20px;
	}
	img {
		display: block;
		width: 100%;
		height: auto;
		background: #dededa;
		border: 1px solid #cfcfca;
	}
	figcaption {
		margin-top: 6px;
		color: #6a6a66;
		font-size: 13px;
	}
	dl {
		margin: 0;
	}
	dl div {
		display: grid;
		grid-template-columns: 9.5em minmax(0, 1fr);
		gap: 0 16px;
		padding: 10px 0;
		border-top: 1px solid #dededa;
	}
	dt {
		color: #6a6a66;
		font-size: 14px;
		line-height: 1.8;
	}
	dd {
		margin: 0;
		color: #2a2a28;
	}
	.cost {
		color: #6a6a66;
		font-size: 14px;
	}
	.clips {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 300px), 1fr));
		gap: 20px;
		margin-top: 20px;
	}
	video {
		display: block;
		box-sizing: border-box;
		width: 100%;
		aspect-ratio: 16 / 9;
		background: #111;
		border: 1px solid #cfcfca;
	}
	.clip p {
		margin: 8px 0 4px;
		color: #3c3c39;
		font-size: 15px;
	}
	.clip b {
		margin-right: 6px;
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
	footer {
		margin-top: 64px;
		color: #6a6a66;
		font-size: 14px;
	}

	/* Wide screens: the picture and the clips sit left, the reading column right. */
	@media (min-width: 960px) {
		article {
			grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr);
			grid-template-areas:
				'head head'
				'idea idea'
				'fig text'
				'clips text';
			align-items: start;
		}
		h3 {
			grid-area: head;
		}
		.idea {
			grid-area: idea;
		}
		figure {
			grid-area: fig;
		}
		dl {
			grid-area: text;
		}
		.clips {
			grid-area: clips;
			margin-top: 0;
		}
	}
	@media (max-width: 560px) {
		dl div {
			grid-template-columns: minmax(0, 1fr);
		}
		dt {
			line-height: 1.4;
		}
	}
</style>
