<script lang="ts">
	// One element: thumbnail (opens the study at that place), its handle (copies on press),
	// what it is, and the owner's verdict.
	import Thumb from './Thumb.svelte';
	import Verdict from './Verdict.svelte';
	import type { BoardEl } from './studies.js';
	import type { BoardStore } from './store.svelte.js';
	import { deviceKo, roleKo, topicKo } from './types.js';
	import { copy, notify, toggleBasket, ui } from './ui.svelte.js';

	type Props = { el: BoardEl; board: BoardStore; onopen: (id: string) => void };
	let { el, board, onopen }: Props = $props();

	const inBasket = $derived(ui.basket.includes(el.id));

	async function copyHandle() {
		notify((await copy(el.handle)) ? `${el.handle} 복사함` : '복사하지 못했습니다');
	}
</script>

<article class="card" aria-labelledby="h-{el.id}">
	<button type="button" class="shot" onclick={() => onopen(el.id)} aria-label="{el.handle} 시안에서 보기">
		<Thumb study={el.study} n={el.n} />
	</button>
	<div class="body">
		<div class="head">
			<button type="button" class="handle" onclick={copyHandle} title="번호 복사">{el.handle}</button>
			<h3 id="h-{el.id}">{el.title}</h3>
		</div>
		<p class="what">{el.what}</p>
		<ul class="tags" aria-label="꼬리표">
			<li>{roleKo[el.role]}</li>
			{#each el.device as d (d)}<li>{deviceKo[d]}</li>{/each}
			<li>{topicKo[el.topic]}</li>
		</ul>
		<Verdict {board} id={el.id} name={el.handle} />
		<button type="button" class="basket" aria-pressed={inBasket} onclick={() => toggleBasket(el.id)}>
			{inBasket ? '요청에 담김' : '요청에 담기'}
		</button>
	</div>
</article>

<style>
	.card {
		display: flex;
		flex-direction: column;
		background: var(--surface);
		border: 1px solid var(--line);
		border-radius: 8px;
		overflow: hidden;
		min-width: 0;
	}
	.shot {
		display: block;
		padding: 0;
		border: 0;
		background: none;
		cursor: zoom-in;
	}
	.shot:focus-visible {
		outline: 3px solid var(--accent);
		outline-offset: -3px;
	}
	.body {
		display: grid;
		gap: 8px;
		padding: 10px 12px 12px;
	}
	.head {
		display: flex;
		align-items: center;
		gap: 10px;
		min-width: 0;
	}
	.handle {
		flex: none;
		min-height: 40px;
		padding: 0 10px;
		font: inherit;
		font-size: 18px;
		font-weight: 600;
		font-variant-numeric: tabular-nums;
		letter-spacing: 0.01em;
		color: var(--ink);
		background: var(--tint);
		border: 1px solid transparent;
		border-radius: 6px;
		cursor: copy;
	}
	h3 {
		margin: 0;
		font-size: 15px;
		font-weight: 600;
		line-height: 1.3;
		min-width: 0;
	}
	.what {
		margin: 0;
		font-size: 13px;
		line-height: 1.45;
		color: var(--muted);
		display: -webkit-box;
		-webkit-line-clamp: 2;
		line-clamp: 2;
		-webkit-box-orient: vertical;
		overflow: hidden;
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
	.basket {
		min-height: 40px;
		font: inherit;
		font-size: 13px;
		font-weight: 500;
		color: var(--ink);
		background: var(--surface);
		border: 1px dashed var(--line-strong);
		border-radius: 6px;
		cursor: pointer;
	}
	.basket[aria-pressed='true'] {
		color: var(--accent-strong);
		background: var(--accent-tint);
		border-style: solid;
		border-color: var(--accent);
	}
	.handle:focus-visible,
	.basket:focus-visible {
		outline: 2px solid var(--accent);
		outline-offset: 2px;
	}
	@media (hover: hover) {
		.handle:hover {
			border-color: var(--line-strong);
		}
		.basket:hover:not([aria-pressed='true']) {
			background: var(--tint);
		}
	}
</style>
