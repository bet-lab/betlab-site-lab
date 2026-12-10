<script lang="ts">
	// The 효과 tab of a project's 참고 page: what other sites do while they scroll, recorded, to choose
	// the kinds of effect from. It shows the effects of the hub's one list (src/lib/library/) that
	// the page gives it, under their sets; the recordings are kept out of git.
	import { mediaUrl, type EffectRef, type RefSet } from '#lib/library/index.js';
	import { concepts } from '#lib/refs/concepts.js';

	let {
		effects,
		groups,
		root
	}: {
		effects: EffectRef[];
		/** The sets of the effects, in order. */
		groups: RefSet[];
		/** The relative way from the page to the site root (its files are addressed from there). */
		root: string;
	} = $props();

	const byNumber = $derived(new Map(effects.map((e) => [e.n, e])));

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

<div class="effects">
	{#each groups as g (g.id)}
		<section>
			<h2>{g.name}</h2>
			<div class="grid">
				{#each effects.filter((e) => e.tags.set === g.id) as e (e.slug)}
					<article id="e{e.n}">
						<video
							{@attach playWhenVisible}
							src={e.media.clip && mediaUrl(root, e.media.dir, e.media.clip)}
							poster={mediaUrl(root, e.media.dir, e.media.poster)}
							muted
							loop
							playsinline
							controls
							preload="none"
							aria-label="{e.name} 스크롤 녹화"
						></video>
						<h3><span class="n">{e.n}</span>{e.title}</h3>
						<p>{e.what}</p>
						<p class="use"><b>betlab에서라면</b> {e.use}</p>
						<a href={e.url} target="_blank" rel="noopener noreferrer">{e.name} 열기 ↗</a>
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
							<a class="chip" href="#e{n}">{n} {byNumber.get(n)?.name}</a>
						{/each}
					</p>
				</article>
			{/each}
		</div>
	</section>

	<footer>참고용 화면 녹화입니다. 사설망 미리보기에서만 보이고 저장소에는 넣지 않습니다.</footer>
</div>

<style>
	.effects {
		color: #141414;
		font-size: 16px;
		line-height: 1.55;
		/* Korean: break between words, not inside them. */
		word-break: keep-all;
		overflow-wrap: anywhere;
	}
	.lead {
		max-width: 62ch;
		margin: 0 0 8px;
		color: #3c3c39;
	}
	h2 {
		margin: 48px 0 16px;
		padding-top: 16px;
		border-top: 1px solid #d9d9d6;
		font-size: 18px;
		font-weight: 600;
	}
	section:first-child h2 {
		margin-top: 4px;
		padding-top: 0;
		border-top: 0;
	}
	.grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
		gap: 32px 20px;
	}
	article {
		min-width: 0;
		scroll-margin-top: 64px;
	}
	video {
		display: block;
		width: 100%;
		aspect-ratio: 16 / 9;
		background: #111;
		border: 1px solid #d9d9d6;
	}
	h3 {
		display: flex;
		gap: 10px;
		align-items: baseline;
		margin: 12px 0 4px;
		font-size: 17px;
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
		text-decoration: underline;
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
		border: 1px solid #d9d9d6;
		font-size: 14px;
		text-decoration: none;
	}
	footer {
		margin: 48px 0 32px;
		color: #6a6a66;
		font-size: 13px;
	}
</style>
