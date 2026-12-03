<script lang="ts">
	// The selected element (larger thumbnail, what it is, verdict, note, basket) or, with several
	// selected, bulk sorting, rating and adding to the request basket.
	import { onMount, type Snippet } from 'svelte';
	import Verdict from '../board/Verdict.svelte';
	import type { BoardStore } from '../board/store.svelte.js';
	import { studyBySlug, thumbOf, type BoardEl } from '../board/studies.js';
	import { bucketKo, deviceKo, roleKo, topicKo } from '../board/types.js';
	import { copy, notify, toggleBasket, ui } from '../board/ui.svelte.js';
	import { ROOT, bucketKeys } from './model.js';
	import Tile from './Tile.svelte';

	type Props = {
		board: BoardStore;
		els: BoardEl[];
		onopen: (id: string) => void;
		onclose: () => void;
		onpick: (id: string, e: MouseEvent) => void;
		onhelp: () => void;
		bulkBucket: (b: (typeof bucketKeys)[number]) => void;
		bulkLike: (v: -1 | 0 | 1) => void;
		bulkBasket: () => void;
		/** Extra lines under the tags of a single element (board v3: style and theme chips). */
		meta?: Snippet<[BoardEl]>;
	};
	let { board, els, onopen, onclose, onpick, onhelp, bulkBucket, bulkLike, bulkBasket, meta }: Props =
		$props();

	let mounted = $state(false);
	onMount(() => (mounted = true));
	const el = $derived(els.length === 1 ? els[0] : undefined);
	const study = $derived(el ? studyBySlug.get(el.study) : undefined);
	const inBasket = $derived(el ? ui.basket.includes(el.id) : false);
	const allInBasket = $derived(els.every((e) => ui.basket.includes(e.id)));
</script>

<div class="inspector" data-note-host>
	<div class="top">
		<span class="count">{els.length > 1 ? `${els.length}개 선택` : '선택한 요소'}</span>
		<button type="button" class="ghost" onclick={onhelp} aria-keyshortcuts="?">단축키</button>
		<button type="button" class="ghost" onclick={onclose} aria-keyshortcuts="Escape">닫기</button>
	</div>
	{#if el}
		<button type="button" class="big" onclick={() => onopen(el.id)} aria-label="{el.handle} 시안에서 보기">
			{#if mounted}<img src={thumbOf(el, ROOT)} alt="" />{/if}
			<span class="play">시안에서 보기 ↵</span>
		</button>
		<div class="head">
			<button
				type="button"
				class="handle"
				title="번호 복사"
				onclick={async () => notify((await copy(el.handle)) ? `${el.handle} 복사함` : '복사하지 못했습니다')}
				>{el.handle}</button
			>
			<h2>{el.title}</h2>
		</div>
		<p class="what">{el.what}</p>
		<ul class="tags" aria-label="꼬리표">
			<li>{roleKo[el.role]}</li>
			{#each el.device as d (d)}<li>{deviceKo[d]}</li>{/each}
			<li>{topicKo[el.topic]}</li>
		</ul>
		{@render meta?.(el)}
		<Verdict {board} id={el.id} name={el.handle} hints />
		<div class="row2">
			<button
				type="button"
				class="basket"
				aria-pressed={inBasket}
				aria-keyshortcuts="R"
				onclick={() => toggleBasket(el.id)}>{inBasket ? '요청에 담김' : '요청에 담기'} <kbd>R</kbd></button
			>
			<a class="study" href="{ROOT}{el.study}/">{study?.label} 열기</a>
		</div>
	{:else}
		<div class="strip">
			{#each els.slice(0, 12) as e (e.id)}
				<Tile el={e} item={board.item(e.id)} inBasket={ui.basket.includes(e.id)} mini onpick={onpick} />
			{/each}
			{#if els.length > 12}<span class="more">+{els.length - 12}</span>{/if}
		</div>
		<div class="bulk" role="group" aria-label="{els.length}개 분류">
			{#each bucketKeys as b, i (b)}
				<button type="button" aria-keyshortcuts={String(i + 1)} onclick={() => bulkBucket(b)}
					><kbd>{i + 1}</kbd>{bucketKo[b]}</button
				>
			{/each}
		</div>
		<div class="bulk two" role="group" aria-label="{els.length}개 평가">
			<button type="button" aria-keyshortcuts="+" onclick={() => bulkLike(1)}><kbd>+</kbd>모두 좋아요</button>
			<button type="button" aria-keyshortcuts="-" onclick={() => bulkLike(-1)}><kbd>−</kbd>모두 싫어요</button>
			<button type="button" aria-keyshortcuts="0" onclick={() => bulkLike(0)}><kbd>0</kbd>평가 지우기</button>
			<button type="button" aria-keyshortcuts="R" onclick={bulkBasket}
				><kbd>R</kbd>{allInBasket ? '요청에서 빼기' : '모두 요청에 담기'}</button
			>
		</div>
		<p class="note">메모는 하나씩 고른 뒤에 쓸 수 있다.</p>
	{/if}
	<p class="keys">
		<kbd>←→↑↓</kbd> 옮기기 · <kbd>Shift</kbd> 여러 개 · <kbd>1</kbd>–<kbd>4</kbd> 분류 · <kbd>+</kbd><kbd>−</kbd> 평가
		· <kbd>N</kbd> 메모 · <kbd>R</kbd> 담기 · <kbd>Enter</kbd> 크게 · <kbd>Esc</kbd> 풀기
	</p>
</div>

<style>
	.inspector {
		display: grid;
		gap: 10px;
		align-content: start;
		padding: 12px;
	}
	.top {
		display: flex;
		align-items: center;
		gap: 6px;
	}
	.count {
		flex: 1;
		font-size: 12px;
		font-weight: 600;
		color: var(--muted);
	}
	.ghost,
	.handle,
	.basket,
	.study,
	.bulk button {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 6px;
		min-height: 40px;
		padding: 0 10px;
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
	.ghost {
		min-height: 32px;
		color: var(--muted);
	}
	.big {
		position: relative;
		display: block;
		padding: 0;
		aspect-ratio: 16 / 10;
		overflow: hidden;
		background: var(--tint);
		border: 0;
		border-radius: 6px;
		cursor: zoom-in;
	}
	.big img {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.play {
		position: absolute;
		right: 8px;
		bottom: 8px;
		padding: 3px 8px;
		font-size: 12px;
		font-weight: 600;
		color: #fff;
		background: rgb(0 0 0 / 0.6);
		border-radius: 4px;
	}
	.head {
		display: flex;
		align-items: center;
		gap: 10px;
	}
	.handle {
		flex: none;
		font-size: 17px;
		font-weight: 600;
		font-variant-numeric: tabular-nums;
		background: var(--tint);
		border-color: transparent;
		cursor: copy;
	}
	h2 {
		margin: 0;
		font-size: 15px;
		font-weight: 600;
		line-height: 1.3;
	}
	.what {
		margin: 0;
		font-size: 13px;
		line-height: 1.5;
		color: var(--muted);
	}
	.tags {
		display: flex;
		flex-wrap: wrap;
		gap: 4px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.tags li {
		padding: 2px 7px;
		font-size: 12px;
		color: var(--muted);
		border: 1px solid var(--line);
		border-radius: 4px;
	}
	.row2 {
		display: grid;
		grid-template-columns: 1fr auto;
		gap: 8px;
	}
	.basket[aria-pressed='true'] {
		color: var(--accent-strong);
		background: var(--accent-tint);
		border-color: var(--accent);
	}
	.strip {
		display: grid;
		grid-template-columns: repeat(4, 1fr);
		gap: 4px;
	}
	.more {
		display: grid;
		place-items: center;
		font-size: 12px;
		color: var(--muted);
	}
	.bulk {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 4px;
	}
	.note {
		margin: 0;
		font-size: 12px;
		color: var(--muted);
	}
	kbd {
		font: inherit;
		font-size: 11px;
		font-variant-numeric: tabular-nums;
		color: var(--muted);
	}
	.keys {
		margin: 4px 0 0;
		padding: 8px 10px;
		font-size: 11.5px;
		line-height: 1.7;
		color: var(--muted);
		background: var(--tint);
		border-radius: 6px;
	}
	.keys kbd {
		padding: 0 4px;
		color: var(--ink);
		background: var(--surface);
		border: 1px solid var(--line);
		border-radius: 3px;
	}
	button:focus-visible,
	a:focus-visible {
		outline: 2px solid var(--focus);
		outline-offset: 2px;
	}
	@media (max-width: 760px) {
		.big {
			aspect-ratio: auto;
			height: 72px;
		}
		.keys {
			display: none;
		}
	}
</style>
