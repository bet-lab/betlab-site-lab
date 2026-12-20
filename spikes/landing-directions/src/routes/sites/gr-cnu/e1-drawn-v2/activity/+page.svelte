<script lang="ts">
	/** The sheet, keyboard and swipe gestures all follow the same newest-first sequence. */
	import { tick } from 'svelte';
	import PageHead from '#lib/gr-cnu/e1-drawn-v2/PageHead.svelte';
	import PartTabs from '#lib/gr-cnu/e1-drawn-v2/PartTabs.svelte';
	import { POSTS } from '#lib/gr-cnu/e1-drawn-v2/content.js';
	import { SITE, iso, own } from '#lib/gr-cnu/e1-drawn-v2/site.js';

	const photos = [...POSTS].sort((a, b) => b.date.localeCompare(a.date));
	let at = $state(-1);
	let box: HTMLDialogElement;
	let opener: HTMLButtonElement;
	let touch: Touch | undefined;
	let lost = $state<Record<string, boolean>>({});
	const post = $derived(photos[at]);

	/** Render the selected photo before the native dialog places focus on the close button. */
	async function show(i: number, trigger: HTMLButtonElement) {
		opener = trigger;
		at = i;
		await tick();
		box?.showModal();
	}

	/** Move one photo in either direction, wrapping at the ends. */
	function step(delta: 1 | -1) {
		at = (at + delta + photos.length) % photos.length;
	}

	/** Return to the original thumbnail, including after Escape and touch navigation. */
	function closed() {
		touch = undefined;
		at = -1;
		opener?.focus({ preventScroll: true });
	}

	/** Leave browser shortcuts and native Escape handling intact. */
	function key(event: KeyboardEvent) {
		if (event.altKey || event.metaKey || event.ctrlKey) return;
		if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
		event.preventDefault();
		step(event.key === 'ArrowRight' ? 1 : -1);
	}

	/** Ignore small drags, vertical scrolls and multi-touch gestures. */
	function swipe(event: TouchEvent) {
		const start = touch;
		touch = undefined;
		const end = event.changedTouches[0];
		if (!start || !end || end.identifier !== start.identifier || event.touches.length) return;
		const dx = end.clientX - start.clientX;
		const dy = end.clientY - start.clientY;
		if (Math.abs(dx) > Math.max(48, Math.abs(dy) * 1.5)) step(dx < 0 ? 1 : -1);
	}
</script>

<svelte:head>
	<title>활동 사진 — {SITE.name}</title>
	<meta name="description" content="그린리모델링 인재양성 사업단의 답사와 측정, 모형 제작과 리뷰 사진." />
</svelte:head>

<PageHead title={{ d: ['활동 사진'], p: ['활동 사진'] }} lead="첫 답사부터 기말 리뷰까지, 한 학기의 사진 기록입니다." />

<div class="body tabs"><PartTabs /></div>

<div class="body gallery">
	<ol class="wall" aria-label="활동 사진, 최신순">
		{#each photos as p, i (p.id)}
			<li>
				<button type="button" onclick={(e) => show(i, e.currentTarget)} aria-haspopup="dialog">
					<span class="pic" style:--ratio={p.ratio}>
						{#if !lost[p.id]}
							<img src={own(p.photo)} alt={p.alt} loading={i < 3 ? 'eager' : 'lazy'} decoding="async" onerror={() => (lost[p.id] = true)} />
						{:else}
							<span>{p.alt}</span>
						{/if}
					</span>
					<span class="cap">
						<time class="num" datetime={iso(p.date)}>{p.date}</time>
						<span class="t">{p.title}</span>
					</span>
				</button>
			</li>
		{/each}
	</ol>
</div>

<dialog
	bind:this={box}
	aria-label="활동 사진 크게 보기"
	onclose={closed}
	onkeydown={key}
	onclick={(e) => {
		if (e.target === box) box.close();
	}}
>
	{#if post}
		<div class="viewer">
			<div class="controls">
				<button type="button" class="close" onclick={() => box.close()}>닫기</button>
				<button type="button" onclick={() => step(-1)}>이전 사진</button>
				<span class="num">{at + 1} / {photos.length}</span>
				<button type="button" onclick={() => step(1)}>다음 사진</button>
			</div>
			<figure
				ontouchstart={(e) => (touch = e.touches.length === 1 ? e.touches[0] : undefined)}
				ontouchcancel={() => (touch = undefined)}
				ontouchend={swipe}
			>
				{#if !lost[post.id]}
					{#key post.id}
						<img src={own(post.photo)} alt={post.alt} decoding="async" onerror={() => (lost[post.id] = true)} />
					{/key}
				{:else}
					<p>{post.alt}</p>
				{/if}
			</figure>
			<div class="caption" aria-live="polite" aria-atomic="true">
				<time class="num" datetime={iso(post.date)}>{post.date}</time>
				<h2>{post.title}</h2>
				<p>{post.text}</p>
			</div>
		</div>
	{/if}
</dialog>

<style>
	.gallery.body {
		padding-top: var(--gap-intro);
		container-type: inline-size;
	}
	.wall {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(12, minmax(0, 1fr));
		gap: clamp(36px, 4vw, 64px) clamp(16px, 1.65vw, 26px);
	}
	/* Keep a common print height in each row. Only the widths change with the original crops. */
	.wall li {
		grid-column: span 3;
	}
	.wall li:nth-child(12n + 3),
	.wall li:nth-child(12n + 11) {
		grid-column: span 6;
	}
	.wall li:nth-child(12n + 4),
	.wall li:nth-child(12n + 9) {
		grid-column: span 4;
	}
	.wall li:nth-child(12n + 5),
	.wall li:nth-child(12n + 7) {
		grid-column: span 5;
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
		display: grid;
		place-items: center;
		grid-template: minmax(0, 1fr) / minmax(0, 1fr);
		width: 100%;
		height: 30cqi;
		overflow: hidden;
		background: var(--paper-rule);
	}
	.pic span {
		padding: 16px;
	}
	.pic img {
		width: 100%;
		height: 100%;
		min-height: 0;
		object-fit: cover;
	}
	@media (prefers-reduced-motion: no-preference) {
		.pic img {
			transition: transform 600ms cubic-bezier(0.2, 0.7, 0.2, 1);
		}
		.wall button:hover img {
			transform: scale(1.03);
		}
	}
	.cap {
		display: grid;
		gap: 3px;
		margin-top: 14px;
	}
	.cap .t {
		font-size: clamp(17px, 1.4vw, 21px);
		line-height: 1.42;
		letter-spacing: -0.018em;
		font-weight: var(--fw-item);
		text-wrap: balance;
	}
	.wall button:is(:hover, :focus-visible) .t {
		text-decoration: underline 1px var(--lamp-deep);
		text-underline-offset: 0.3em;
	}
	.cap time {
		display: flex;
		align-items: center;
		gap: 14px;
		font-size: var(--fs-small);
		color: var(--lamp-deep);
	}
	.cap time::after {
		content: '';
		flex: 1;
		border-top: 1px solid var(--paper-rule);
	}
	@media (max-width: 1000px) {
		.wall {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
		.wall li:nth-child(n) {
			grid-column: auto;
		}
		.pic {
			height: 46cqi;
		}
	}
	@media (max-width: 600px) {
		.wall {
			grid-template-columns: minmax(0, 1fr);
		}
		.pic {
			height: auto;
			aspect-ratio: var(--ratio);
		}
	}
	:global(html):has(dialog[open]),
	:global(body):has(dialog[open]) {
		overflow: hidden;
	}
	dialog {
		width: min(94vw, 1320px);
		max-width: 100vw;
		max-height: 100dvh;
		padding: 0;
		border: 0;
		background: var(--ground);
		color: var(--ink);
		font-family: var(--font);
		overscroll-behavior: contain;
	}
	dialog::backdrop {
		background: rgb(6 10 16 / 0.88);
	}
	.viewer {
		display: grid;
		grid-template-rows: auto minmax(160px, 1fr) auto;
		height: 94dvh;
		grid-template-columns: minmax(0, 1fr);
	}
	figure {
		display: grid;
		place-items: center;
		grid-template: minmax(0, 1fr) / minmax(0, 1fr);
		margin: 0;
		background: #070c13;
		touch-action: pan-y pinch-zoom;
	}
	figure img {
		width: 100%;
		height: 100%;
		object-fit: contain;
	}
	.caption {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr);
		gap: 4px 24px;
		align-items: baseline;
		padding: 20px var(--pad) 24px;
	}
	.caption time {
		grid-row: span 2;
		color: var(--glow);
		font-size: var(--fs-small);
	}
	.caption h2 {
		font-size: clamp(18px, 1.65vw, 24px);
		font-weight: var(--fw-ui);
	}
	.caption p {
		color: var(--ink-2);
		font-size: var(--fs-menu);
	}
	.controls {
		position: sticky;
		top: 0;
		display: flex;
		align-items: center;
		gap: clamp(6px, 2vw, 24px);
		padding: 8px var(--pad);
		background: var(--ground);
		font-size: var(--fs-small);
	}
	.controls .num {
		color: var(--glow);
	}
	.controls button {
		background: none;
		border: 0;
		padding: 0 5px;
		min-height: 44px;
		min-width: 44px;
		font: inherit;
		color: inherit;
		cursor: pointer;
	}
	.controls button:hover {
		color: var(--glow);
	}
	.controls .close {
		margin-left: auto;
		order: 1;
	}
	@media (max-width: 760px) {
		dialog {
			width: 100vw;
		}
		.viewer {
			height: 100dvh;
		}
		.caption {
			grid-template-columns: minmax(0, 1fr);
			padding: 16px var(--pad) max(24px, env(safe-area-inset-bottom));
		}
		.caption time {
			grid-row: auto;
		}
		.controls {
			padding-top: max(8px, env(safe-area-inset-top));
		}
	}
</style>
