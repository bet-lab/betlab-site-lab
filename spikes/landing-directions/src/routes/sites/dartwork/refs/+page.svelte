<script lang="ts">
	import { onMount } from 'svelte';
	import { candidates, families } from '#lib/dartwork/refs/candidates.js';

	const KEY = 'dartwork-refs-picks';
	let picks = $state<number[]>([]);
	let copied = $state(false);

	onMount(() => {
		try {
			const saved = JSON.parse(localStorage.getItem(KEY) ?? '[]');
			if (Array.isArray(saved)) picks = saved.filter((n) => typeof n === 'number');
		} catch {
			// No storage (private window, blocked site data): picks just won't survive a reload.
		}
	});

	function toggle(n: number) {
		picks = picks.includes(n) ? picks.filter((p) => p !== n) : [...picks, n].sort((a, b) => a - b);
		try {
			localStorage.setItem(KEY, JSON.stringify(picks));
		} catch {
			// See onMount.
		}
	}

	async function copyPicks() {
		const text = `고른 후보: ${picks.join(', ')}`;
		try {
			await navigator.clipboard.writeText(text);
		} catch {
			const area = document.createElement('textarea');
			area.value = text;
			document.body.append(area);
			area.select();
			document.execCommand('copy');
			area.remove();
		}
		copied = true;
		setTimeout(() => (copied = false), 1600);
	}

	// Play a recording only while it is on screen, so the videos never all stream at once.
	function playWhenVisible(video: HTMLVideoElement) {
		if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		const io = new IntersectionObserver(
			([entry]) => {
				if (entry.isIntersecting) {
					video.preload = 'auto';
					video.play().catch(() => {});
				} else video.pause();
			},
			{ threshold: 0.4 }
		);
		io.observe(video);
		return () => io.disconnect();
	}
</script>

<svelte:head>
	<title>dartwork · 방향 후보</title>
</svelte:head>

<main>
	<header>
		<p class="kicker">dartwork 홈페이지 · 1차 방향 후보</p>
		<h1>어떤 결로 갈까</h1>
		<p class="lead">
			Refero에서 테크 회사, 개발 도구, 연구 조직의 사이트 스타일을 모았습니다. 영상은 Refero가 실제 사이트를
			스크롤하며 녹화한 것이고, 화면에 들어오면 재생됩니다. 마음에 드는 후보를 고르면 그것을 주 방향으로 삼아 시안을
			짓습니다. 지금 사이트의 방향(어두운 무대와 밝은 종이, 흑백)은 일부러 뺐고, betlab 시안이 주 참고로 쓴 사이트도
			두 사이트가 닮지 않게 뺐습니다.
		</p>
	</header>

	{#each families as f (f.id)}
		<section>
			<h2>{f.title}</h2>
			<p class="note">{f.note}</p>
			<div class="grid">
				{#each candidates.filter((c) => c.family === f.id) as c (c.id)}
					{@const picked = picks.includes(c.n)}
					<article id="c{c.n}" class:picked>
						{#if c.still}
							<img src="{c.media}/keyframes/0.jpg" alt="{c.site} 첫 화면" loading="lazy" />
						{:else}
							<video
								{@attach playWhenVisible}
								src="{c.media}/video.mp4"
								poster="{c.media}/keyframes/0.jpg"
								muted
								loop
								playsinline
								controls
								preload="none"
								aria-label="{c.site} 스크롤 녹화"
							></video>
						{/if}
						<h3><span class="n">{c.n}</span>{c.site}</h3>
						<p>{c.look}</p>
						<p class="use"><b>dartwork라면</b> {c.use}</p>
						<p class="meta">
							<span class="fonts">{c.fonts.join(' · ')}</span>
							<span class="swatches" aria-hidden="true">
								{#each c.palette as hex (hex)}
									<i style="background:{hex}" title={hex}></i>
								{/each}
							</span>
						</p>
						<div class="actions">
							<button type="button" aria-pressed={picked} onclick={() => toggle(c.n)}>
								{picked ? '고름' : '고르기'}
							</button>
							<a href={c.url} target="_blank" rel="noopener noreferrer">사이트 열기</a>
						</div>
					</article>
				{/each}
			</div>
		</section>
	{/each}
</main>

<div class="bar" class:show={picks.length > 0} aria-live="polite">
	<span>고른 후보 <b>{picks.join(', ')}</b></span>
	<button type="button" onclick={copyPicks}>{copied ? '복사됨' : '번호 복사'}</button>
</div>

<style>
	:global(body) {
		margin: 0;
		background: #f4f4f1;
	}
	main {
		max-width: 1240px;
		margin: 0 auto;
		padding: 48px 16px 120px;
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
		max-width: 66ch;
		margin: 0;
		color: #3c3c39;
	}
	h2 {
		margin: 64px 0 4px;
		padding-top: 16px;
		border-top: 1px solid #cfcfca;
		font-size: 20px;
		font-weight: 600;
	}
	.note {
		max-width: 66ch;
		margin: 0 0 20px;
		color: #55554f;
	}
	.grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(340px, 1fr));
		gap: 40px 24px;
	}
	article {
		min-width: 0;
		scroll-margin-top: 16px;
	}
	video,
	img {
		display: block;
		width: 100%;
		aspect-ratio: 16 / 10;
		object-fit: cover;
		object-position: top;
		background: #1a1a1a;
		outline: 1px solid #cfcfca;
		outline-offset: -1px;
	}
	article.picked video,
	article.picked img {
		outline: 3px solid #141414;
		outline-offset: 2px;
	}
	h3 {
		display: flex;
		gap: 10px;
		align-items: baseline;
		margin: 14px 0 4px;
		font-size: 18px;
		font-weight: 600;
		line-height: 1.3;
	}
	.n {
		flex: none;
		min-width: 1.6em;
		color: #6a6a66;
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
	.meta {
		display: flex;
		flex-wrap: wrap;
		gap: 6px 12px;
		align-items: center;
		font-size: 14px;
	}
	.fonts {
		color: #6a6a66;
	}
	.swatches {
		display: inline-flex;
		gap: 3px;
	}
	.swatches i {
		width: 14px;
		height: 14px;
		outline: 1px solid rgb(0 0 0 / 0.12);
		outline-offset: -1px;
	}
	.actions {
		display: flex;
		gap: 16px;
		align-items: center;
		margin-top: 10px;
	}
	button {
		min-height: 36px;
		padding: 0 14px;
		border: 1px solid #141414;
		background: transparent;
		color: #141414;
		font: inherit;
		font-size: 15px;
		cursor: pointer;
	}
	button[aria-pressed='true'] {
		background: #141414;
		color: #f4f4f1;
	}
	a {
		color: #141414;
		font-size: 15px;
		text-underline-offset: 3px;
	}
	button:focus-visible,
	a:focus-visible,
	video:focus-visible {
		outline: 2px solid #141414;
		outline-offset: 2px;
	}
	.bar {
		position: fixed;
		inset: auto 0 0 0;
		display: flex;
		gap: 16px;
		align-items: center;
		justify-content: center;
		padding: 12px 16px calc(12px + env(safe-area-inset-bottom));
		background: #141414;
		color: #f4f4f1;
		font:
			15px/1.4 system-ui,
			-apple-system,
			'Apple SD Gothic Neo',
			sans-serif;
		transform: translateY(100%);
		visibility: hidden;
		transition:
			transform 0.2s ease,
			visibility 0s linear 0.2s;
	}
	.bar.show {
		transform: none;
		visibility: visible;
		transition: transform 0.2s ease;
	}
	.bar button {
		border-color: #f4f4f1;
		color: #f4f4f1;
	}
	@media (prefers-reduced-motion: reduce) {
		.bar {
			transition: none;
		}
	}
</style>
