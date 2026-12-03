<script lang="ts">
	// Side-by-side overview of the round-3 concept landings: one full-scroll recording each,
	// with a link to the live page. Recordings are private clips kept out of git (static/k/media/).
	const concepts = [
		{
			id: 'K1',
			slug: 'k1-lenses',
			status: '다듬음 — 모형과 렌즈 그림의 디테일을 올림',
			title: '한 도시, 네 개의 렌즈',
			story: '같은 도시를 네 가지 방법으로 다시 본다.',
			flow: [
				'미니어처 도시가 화면에 고정되고, 스크롤마다 렌즈가 바뀐다: 네트워크, 불확실성, 학습, 엑서지',
				'건물이 눌려 평면도가 되고 프로젝트 필지와 소프트웨어 핀이 선다',
				'어두운 구역에서 논문 판이 가로로 흐르고, 작은 도시와 합류로 끝난다'
			]
		},
		{
			id: 'K2',
			slug: 'k2-scale',
			status: '접음 — 공간 규모를 지나치게 강조',
			title: '방에서 도시까지',
			story: '방 하나의 온도에서 도시의 에너지까지, 같은 방법이 통한다.',
			flow: [
				'스크롤이 줌아웃이다: 방, 건물, 단지, 동네, 도시. 옆의 척도 눈금이 지금 규모를 가리킨다',
				'무대가 둥근 카드로 접히고, 규모 축 위에 프로젝트와 소프트웨어가 놓인다',
				'논문은 규모별 다섯 열, 끝은 다섯 장면이 겹친 합류'
			]
		},
		{
			id: 'K4',
			slug: 'k4-masterplan',
			status: '접음 — 색·디자인·서체가 취향이 아님',
			title: '마스터플랜 도면',
			story: '연구실의 계획이 한 장의 큰 도면이다.',
			flow: [
				'도면 전체가 스스로 그려진 뒤, 스크롤이 카메라가 되어 네 구역으로 이동·확대한다',
				'물러나면 도면이 사이트 지도가 되고, 설비 일람표(소프트웨어)와 도면 목록(논문)으로 들어간다',
				'도면이 블록 단위로 어두워지며 표제란 푸터와 합류로 끝난다'
			]
		},
		{
			id: 'K5',
			slug: 'k5-data',
			status: '다듬음 — 서체를 절제하고 마무리를 조용하게',
			title: '데이터가 결정이 되기까지',
			story: '측정값이 모이고, 분포가 되고, 예측이 되고, 더 나은 운전이 된다.',
			flow: [
				'같은 점 수천 개가 페이지 내내 모양을 바꾼다: 글자, 측정값, 신호, 분포, 예측, 건물과 네트워크, 운전 곡선',
				'소프트웨어 판이 원근으로 겹쳤다 펼쳐진다',
				'밝은 종이 위의 논문, 호박색 합류로 끝난다'
			]
		}
	].sort((a, b) => Number(a.status.startsWith('접음')) - Number(b.status.startsWith('접음')));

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
	<title>betlab · 컨셉 넷 비교</title>
</svelte:head>

<main>
	<header>
		<p class="kicker">betlab 랜딩 · 3차</p>
		<h1>컨셉 넷, 처음부터 끝까지</h1>
		<p class="lead">
			각 컨셉의 랜딩 전체를 위에서 아래까지 스크롤한 녹화입니다(약 34초). 움직임의 결은 직접 스크롤해야
			정확하니, 마음에 드는 것은 링크로 열어 보세요. 그림 속 수치와 도시는 설명용이고, 사진은 임시 스톡입니다.
		</p>
	</header>

	<div class="grid">
		{#each concepts as c (c.id)}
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
					aria-label="{c.title} 전체 스크롤 녹화"
				></video>
				<h2><span class="n">{c.id}</span>{c.title}</h2>
				<p class="status" class:folded={c.status.startsWith('접음')}>{c.status}</p>
				<p class="story">{c.story}</p>
				<ul>
					{#each c.flow as line (line)}
						<li>{line}</li>
					{/each}
				</ul>
				<a class="open" href="../{c.slug}/">직접 스크롤해 보기 →</a>
			</article>
		{/each}
	</div>

	<footer>
		<a href="../refs/">효과 참고 갤러리</a> · <a href="../">시안 전체 목록</a>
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
	.grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 520px), 1fr));
		gap: 48px 24px;
		margin-top: 40px;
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
	h2 {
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
