<script lang="ts">
	// 활동: the photographs the programme's staff post, newest first, each at its own shape in columns
	// like a wall of prints. A press opens the print large with its few words; the keys and the two
	// buttons step through the wall.
	import { tick } from 'svelte';
	import PageHead from '#lib/gr-cnu/e1-drawn-v2/PageHead.svelte';
	import { POSTS } from '#lib/gr-cnu/e1-drawn-v2/content.js';
	import { SITE, iso, own } from '#lib/gr-cnu/e1-drawn-v2/site.js';

	let at = $state(-1);
	let box = $state<HTMLDialogElement>();
	let lost = $state<Record<string, boolean>>({});
	const openers: HTMLButtonElement[] = [];

	const post = $derived(at >= 0 ? POSTS[at] : null);

	/** the picture the dialog was opened from: focus goes back to it, wherever the visitor went inside */
	let from = -1;

	function show(i: number) {
		at = i;
		from = i;
		void tick().then(() => {
			if (box && !box.open) box.showModal();
		});
	}
	function step(d: number) {
		at = (at + d + POSTS.length) % POSTS.length;
	}
	function closed() {
		at = -1;
		openers[from]?.focus();
	}
	function key(e: KeyboardEvent) {
		if (e.key === 'ArrowRight') step(1);
		if (e.key === 'ArrowLeft') step(-1);
	}
</script>

<svelte:head>
	<title>활동 — {SITE.name}</title>
	<meta name="description" content="그린리모델링 인재양성 사업단의 답사 · 측정 · 리뷰 기록 사진." />
</svelte:head>

<PageHead title={{ d: ['활동'], p: ['활동'] }} lead="답사와 측정, 모형과 리뷰. 한 학기 동안 건물을 들여다본 날들을 사진으로 남깁니다." />

<div class="body">
	<ul class="wall">
		{#each POSTS as p, i (p.id)}
			<li>
				<button type="button" bind:this={openers[i]} onclick={() => show(i)} aria-haspopup="dialog">
					{#if !lost[p.id]}
						<span class="pic" style:aspect-ratio={p.ratio}
							><img src={own(p.photo)} alt={p.alt} loading={i < 4 ? 'eager' : 'lazy'} decoding="async" onerror={() => (lost[p.id] = true)} /></span
						>
					{/if}
					<span class="cap">
						<span class="t">{p.title}</span>
						<time class="num" datetime={iso(p.date)}>{p.date}</time>
					</span>
				</button>
			</li>
		{/each}
	</ul>
</div>

<dialog
	bind:this={box}
	aria-label={post?.title ?? '활동 사진'}
	onclose={closed}
	onkeydown={key}
	onclick={(e) => {
		if (e.target === box) box?.close();
	}}
>
	{#if post}
		<div class="lb">
			<figure>
				{#if !lost[post.id]}<img src={own(post.photo)} alt={post.alt} decoding="async" />{/if}
			</figure>
			<div class="side">
				<time class="num" datetime={iso(post.date)}>{post.date}</time>
				<h2>{post.title}</h2>
				<p>{post.text}</p>
				<div class="ctl">
					<button type="button" onclick={() => step(-1)}>이전 사진</button>
					<button type="button" onclick={() => step(1)}>다음 사진</button>
					<button type="button" class="x" onclick={() => box?.close()}>닫기</button>
				</div>
			</div>
		</div>
	{/if}
</dialog>

<style>
	.wall {
		list-style: none;
		margin: 0;
		padding: 0;
		columns: 3 300px;
		column-gap: clamp(20px, 2.4vw, 32px);
	}
	.wall li {
		break-inside: avoid;
		margin-bottom: clamp(32px, 3.4vw, 48px);
	}
	.wall button {
		display: block;
		width: 100%;
		padding: 0;
		border: 0;
		background: none;
		font: inherit;
		color: inherit;
		text-align: left;
		cursor: zoom-in;
	}
	.pic {
		display: block;
		overflow: hidden;
		background: var(--paper-rule);
	}
	.pic img {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
		transition: transform 700ms cubic-bezier(0.2, 0.7, 0.2, 1);
	}
	.wall button:hover img {
		transform: scale(1.03);
	}
	@media (prefers-reduced-motion: reduce) {
		.wall button:hover img {
			transform: none;
		}
	}
	.cap {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		gap: 16px;
		margin-top: 12px;
		font-size: var(--fs-small);
	}
	.cap .t {
		font-weight: var(--fw-item);
		text-wrap: balance;
	}
	.wall button:hover .t {
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.3em;
		text-decoration-color: var(--lamp-deep);
	}
	.cap time {
		color: var(--paper-ink-3);
		white-space: nowrap;
	}
	dialog {
		width: min(100vw, 1280px);
		max-width: 100vw;
		max-height: 100dvh;
		padding: 0;
		border: 0;
		background: var(--ground);
		color: var(--ink);
		font-family: var(--font);
	}
	dialog::backdrop {
		background: rgb(6 10 16 / 0.82);
	}
	.lb {
		display: grid;
		grid-template-columns: minmax(0, 1fr) 300px;
		max-height: 92dvh;
	}
	figure {
		margin: 0;
		background: #070c13;
		display: flex;
		align-items: center;
		justify-content: center;
		min-height: 0;
	}
	figure img {
		display: block;
		max-width: 100%;
		max-height: 92dvh;
		object-fit: contain;
	}
	.side {
		display: flex;
		flex-direction: column;
		gap: 12px;
		padding: 32px 28px;
	}
	.side time {
		font-size: var(--fs-small);
		color: var(--ink-3);
	}
	.side h2 {
		font-size: 22px;
	}
	.side p {
		color: var(--ink-2);
		font-size: var(--fs-small);
		line-height: 1.75;
	}
	.ctl {
		margin-top: auto;
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
	}
	.ctl button {
		font: inherit;
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: var(--ink);
		background: none;
		border: 1px solid var(--rule);
		min-height: 40px;
		padding: 0 14px;
		cursor: pointer;
	}
	.ctl button:hover {
		border-color: var(--ink-3);
	}
	.ctl .x {
		margin-left: auto;
	}
	@media (pointer: coarse) {
		.ctl button {
			min-height: 44px;
		}
	}
	@media (max-width: 860px) {
		.lb {
			grid-template-columns: minmax(0, 1fr);
			max-height: 100dvh;
			overflow-y: auto;
		}
		figure img {
			max-height: 62dvh;
		}
		.side {
			padding: 20px var(--pad) 28px;
		}
	}
</style>
