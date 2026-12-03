<script lang="ts">
	// One study: its full-scroll recording (when there is one), its elements in scroll order, and
	// the owner's verdict on the study as a whole (keyed by the slug).
	import { onMount } from 'svelte';
	import Thumb from './Thumb.svelte';
	import Verdict from './Verdict.svelte';
	import type { BoardEl, Study } from './studies.js';
	import type { BoardStore } from './store.svelte.js';
	import { toggleBasket, ui } from './ui.svelte.js';

	type Props = {
		study: Study;
		els: BoardEl[];
		board: BoardStore;
		onopen: (id: string) => void;
		/** Site root relative to the page ('../' for a board one route deeper). */
		root?: string;
	};
	let { study, els, board, onopen, root = './' }: Props = $props();

	let noRecording = $state(false);
	// Recordings are media kept out of git; only the browser asks for them (see Thumb.svelte).
	let mounted = $state(false);
	onMount(() => (mounted = true));
	let playing = $state(false);
	const inBasket = $derived(ui.basket.includes(study.slug));
	const strip = $derived([...els].sort((a, b) => a.at - b.at));
</script>

<article class="row" class:revision={!!study.revises} aria-labelledby="s-{study.slug}">
	<header>
		<h3 id="s-{study.slug}">
			<span class="label">{study.label}</span>
			<span class="name">{study.nameKo}</span>
		</h3>
		<p class="meta">{study.round}차 · {study.name}</p>
	</header>
	<div class="media">
		{#if playing}
			<video
				src="{root}k/media/{study.slug}.mp4"
				poster="{root}k/media/{study.slug}.jpg"
				controls
				autoplay
				muted
				playsinline
			></video>
		{:else if !mounted}
			<span class="norec"></span>
		{:else if !noRecording}
			<button type="button" class="rec" onclick={() => (playing = true)} aria-label="{study.label} 전체 스크롤 녹화 재생">
				<img
					src="{root}k/media/{study.slug}.jpg"
					alt=""
					loading="lazy"
					onerror={() => (noRecording = true)}
				/>
				<span class="play">녹화 재생</span>
			</button>
		{:else}
			<span class="norec">녹화 없음</span>
		{/if}
	</div>
	<div class="strip" aria-label="{study.label}의 요소">
		{#each strip as e (e.id)}
			<button type="button" class="el" onclick={() => onopen(e.id)} aria-label="{e.handle} {e.title} 시안에서 보기">
				<Thumb study={e.study} n={e.n} {root} />
				<span class="cap"><b>{e.handle}</b> {e.title}</span>
			</button>
		{:else}
			<p class="empty">요소 아직 없음</p>
		{/each}
	</div>
	<div class="verdict">
		<Verdict {board} id={study.slug} name={study.label} />
		<div class="links">
			<a class="open" href="{root}{study.slug}/">직접 열기</a>
			<button type="button" class="basket" aria-pressed={inBasket} onclick={() => toggleBasket(study.slug)}>
				{inBasket ? '요청에 담김' : '요청에 담기'}
			</button>
		</div>
	</div>
</article>

<style>
	.row {
		display: grid;
		/* The element strip gets a full-width row of its own: beside the recording it was left with
		   room for a single thumbnail whenever the requests panel was open. */
		grid-template-columns: 280px minmax(0, 1fr);
		grid-template-areas:
			'head head'
			'media verdict'
			'strip strip';
		gap: 10px 16px;
		padding: 14px;
		background: var(--surface);
		border: 1px solid var(--line);
		border-radius: 8px;
	}
	.row.revision {
		margin-top: -4px;
		margin-inline-start: 28px;
		background: var(--surface-2);
	}
	header {
		grid-area: head;
		display: flex;
		align-items: baseline;
		flex-wrap: wrap;
		gap: 4px 12px;
	}
	h3 {
		margin: 0;
		font-size: 16px;
		font-weight: 600;
	}
	.label {
		margin-right: 6px;
		font-variant-numeric: tabular-nums;
	}
	.name {
		font-weight: 500;
	}
	.meta {
		margin: 0;
		font-size: 12px;
		color: var(--muted);
	}
	.media {
		grid-area: media;
	}
	.rec {
		position: relative;
		display: block;
		width: 100%;
		padding: 0;
		border: 0;
		background: var(--tint);
		aspect-ratio: 16 / 10;
		overflow: hidden;
		border-radius: 4px;
		cursor: pointer;
	}
	.rec img,
	video {
		display: block;
		width: 100%;
		aspect-ratio: 16 / 10;
		object-fit: cover;
		border-radius: 4px;
		background: #000;
	}
	.play {
		position: absolute;
		left: 8px;
		bottom: 8px;
		padding: 4px 8px;
		font-size: 12px;
		font-weight: 600;
		color: #fff;
		background: rgb(0 0 0 / 0.6);
		border-radius: 4px;
	}
	.norec {
		display: grid;
		place-items: center;
		aspect-ratio: 16 / 10;
		font-size: 12px;
		color: var(--muted);
		background: var(--tint);
		border-radius: 4px;
	}
	.strip {
		grid-area: strip;
		display: grid;
		grid-auto-flow: column;
		grid-auto-columns: 168px;
		gap: 8px;
		align-content: start;
		overflow-x: auto;
		overscroll-behavior-x: contain;
		padding-bottom: 6px;
	}
	.el {
		display: grid;
		gap: 4px;
		align-content: start;
		padding: 0;
		font: inherit;
		text-align: left;
		color: var(--ink);
		background: none;
		border: 0;
		cursor: zoom-in;
	}
	.el :global(.thumb) {
		border-radius: 4px;
	}
	.cap {
		font-size: 12px;
		line-height: 1.35;
	}
	.cap b {
		font-weight: 600;
		margin-right: 2px;
	}
	.empty {
		margin: 0;
		font-size: 13px;
		color: var(--muted);
	}
	.verdict {
		grid-area: verdict;
		display: grid;
		gap: 8px;
		align-content: start;
	}
	.links {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 8px;
	}
	.open,
	.basket {
		display: grid;
		place-items: center;
		min-height: 40px;
		font: inherit;
		font-size: 13px;
		font-weight: 500;
		color: var(--ink);
		text-decoration: none;
		background: var(--surface);
		border: 1px solid var(--line);
		border-radius: 6px;
		cursor: pointer;
	}
	.basket {
		border-style: dashed;
		border-color: var(--line-strong);
	}
	.basket[aria-pressed='true'] {
		color: var(--accent-strong);
		background: var(--accent-tint);
		border-style: solid;
		border-color: var(--accent);
	}
	button:focus-visible,
	a:focus-visible {
		outline: 2px solid var(--accent);
		outline-offset: 2px;
	}
	@media (max-width: 1100px) {
		.row {
			grid-template-columns: 220px minmax(0, 1fr);
		}
	}
	@media (max-width: 640px) {
		.row {
			grid-template-columns: minmax(0, 1fr);
			grid-template-areas: 'head' 'media' 'strip' 'verdict';
		}
		.row.revision {
			margin-inline-start: 12px;
		}
		.strip {
			grid-auto-columns: 140px;
		}
	}
</style>
