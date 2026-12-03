<script lang="ts">
	// One element at a time: a large stage (still at once, the live study once loaded), the
	// verdict beside it, progress and switches on top, and a filmstrip of neighbours below.
	import Verdict from '../board/Verdict.svelte';
	import type { BoardStore } from '../board/store.svelte.js';
	import { studyBySlug, type BoardEl } from '../board/studies.js';
	import { deviceKo, roleKo, topicKo } from '../board/types.js';
	import { copy, notify, toggleBasket, ui } from '../board/ui.svelte.js';
	import LiveStage from './LiveStage.svelte';
	import { ROOT } from './model.js';
	import Tile from './Tile.svelte';

	type Props = {
		board: BoardStore;
		queue: BoardEl[];
		index: number;
		unsorted: number;
		unsortedOnly: boolean;
		advance: boolean;
		live: boolean;
		onjump: (i: number) => void;
		onunsortedOnly: (v: boolean) => void;
		onadvance: (v: boolean) => void;
		onlive: (v: boolean) => void;
		onhelp: () => void;
		onexit: () => void;
	};
	let {
		board,
		queue,
		index,
		unsorted,
		unsortedOnly,
		advance,
		live,
		onjump,
		onunsortedOnly,
		onadvance,
		onlive,
		onhelp,
		onexit
	}: Props = $props();

	const el = $derived(queue[index]);
	const study = $derived(el ? studyBySlug.get(el.study) : undefined);
	const inBasket = $derived(el ? ui.basket.includes(el.id) : false);
	const from = $derived(Math.max(0, Math.min(index - 7, queue.length - 15)));
	const strip = $derived(queue.slice(from, from + 15));

	let filmEl: HTMLElement | undefined = $state();
	$effect(() => {
		// Keep the current frame of the filmstrip in view.
		const cur = filmEl?.querySelector<HTMLElement>('[aria-current="true"]');
		if (el && cur) cur.scrollIntoView({ block: 'nearest', inline: 'nearest' });
	});
</script>

<div class="triage">
	<div class="bar">
		<span class="progress" aria-live="polite">
			<b>{queue.length ? index + 1 : 0} / {queue.length}</b>
			<span class="muted">안 고름 {unsorted}</span>
		</span>
		<label class="sw"
			><input type="checkbox" checked={unsortedOnly} onchange={(e) => onunsortedOnly(e.currentTarget.checked)} /> 안 고른 것만</label
		>
		<label class="sw"
			><input type="checkbox" checked={advance} onchange={(e) => onadvance(e.currentTarget.checked)} /> 분류하면 다음으로</label
		>
		<label class="sw"
			><input type="checkbox" checked={!live} onchange={(e) => onlive(!e.currentTarget.checked)} /> 정지 화면만</label
		>
		<span class="grow"></span>
		<button type="button" class="ghost" onclick={onhelp} aria-keyshortcuts="?">단축키</button>
		<button type="button" class="ghost" onclick={onexit} aria-keyshortcuts="Escape">라이브러리로</button>
	</div>

	{#if el}
		<div class="body">
			<div class="stagewrap">
				<LiveStage
					{el}
					{live}
					onswipe={(d) => onjump(index + d)}
					onstill={() => {
						if (!live) onlive(true);
					}}
					onescape={onexit}
				/>
			</div>
			<aside class="panel" data-note-host aria-label="{el.handle} 판정">
				<div class="nav">
					<button type="button" disabled={index === 0} onclick={() => onjump(index - 1)} aria-keyshortcuts="ArrowLeft"
						>← 이전</button
					>
					<button
						type="button"
						disabled={index >= queue.length - 1}
						onclick={() => onjump(index + 1)}
						aria-keyshortcuts="ArrowRight">다음 →</button
					>
				</div>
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
				<Verdict
					{board}
					id={el.id}
					name={el.handle}
					hints
					onbucket={() => {
						if (advance) onjump(index + 1);
					}}
				/>
				<div class="row2">
					<button
						type="button"
						class="basket"
						aria-pressed={inBasket}
						aria-keyshortcuts="R"
						onclick={() => toggleBasket(el.id)}>{inBasket ? '요청에 담김' : '요청에 담기'} <kbd>R</kbd></button
					>
					<a class="study" href="{ROOT}{el.study}/" target="_blank" rel="noopener">{study?.label} 새 탭</a>
				</div>
				<p class="keys">
					<kbd>←</kbd><kbd>→</kbd> 이전·다음 · <kbd>1</kbd>–<kbd>4</kbd> 분류{advance ? '하고 다음' : ''} ·
					<kbd>+</kbd><kbd>−</kbd> 평가 · <kbd>N</kbd> 메모 · <kbd>Esc</kbd> 라이브러리
				</p>
			</aside>
		</div>
		<div class="film" bind:this={filmEl} role="listbox" aria-label="이웃 요소">
			{#each strip as e, i (e.id)}
				<div class="frame" aria-current={from + i === index}>
					<Tile
						el={e}
						item={board.item(e.id)}
						inBasket={ui.basket.includes(e.id)}
						selected={from + i === index}
						mini
						onpick={() => onjump(from + i)}
					/>
				</div>
			{/each}
		</div>
	{:else}
		<div class="done">
			<p>{unsortedOnly ? '안 고른 요소가 없다. 모두 분류했다.' : '조건에 맞는 요소가 없다.'}</p>
			{#if unsortedOnly}<button type="button" class="ghost" onclick={() => onunsortedOnly(false)}>모두 보기</button>{/if}
		</div>
	{/if}
</div>

<style>
	.triage {
		display: grid;
		grid-template-rows: auto minmax(0, 1fr) auto;
		height: 100%;
		min-height: 0;
	}
	.bar {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 6px 14px;
		padding: 6px 20px;
		border-bottom: 1px solid var(--line);
	}
	.progress b {
		font-size: 15px;
		font-weight: 600;
		font-variant-numeric: tabular-nums;
	}
	.muted {
		margin-left: 8px;
		font-size: 12px;
		color: var(--muted);
	}
	.sw {
		display: inline-flex;
		align-items: center;
		gap: 5px;
		min-height: 36px;
		font-size: 13px;
		cursor: pointer;
	}
	.sw input {
		width: 16px;
		height: 16px;
		accent-color: var(--accent);
	}
	.grow {
		flex: 1;
	}
	.body {
		display: grid;
		grid-template-columns: minmax(0, 1fr) 360px;
		min-height: 0;
	}
	.stagewrap {
		min-height: 0;
		min-width: 0;
	}
	.panel {
		display: grid;
		gap: 10px;
		align-content: start;
		padding: 12px;
		overflow-y: auto;
		overscroll-behavior: contain;
		border-inline-start: 1px solid var(--line);
	}
	.nav {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 6px;
	}
	.nav button,
	.ghost,
	.handle,
	.basket,
	.study {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 6px;
		min-height: 40px;
		padding: 0 12px;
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
	.nav button:disabled {
		color: var(--muted);
		opacity: 0.6;
		cursor: default;
	}
	.ghost {
		min-height: 36px;
	}
	.head {
		display: flex;
		align-items: center;
		gap: 10px;
	}
	.handle {
		flex: none;
		font-size: 18px;
		font-weight: 600;
		background: var(--tint);
		border-color: transparent;
		cursor: copy;
	}
	h2 {
		margin: 0;
		font-size: 16px;
		font-weight: 600;
		line-height: 1.3;
	}
	.what {
		margin: 0;
		font-size: 13.5px;
		line-height: 1.5;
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
	kbd {
		font: inherit;
		font-size: 11px;
		color: var(--muted);
	}
	.keys {
		margin: 0;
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
	.film {
		display: grid;
		grid-auto-flow: column;
		grid-auto-columns: 104px;
		gap: 6px;
		padding: 8px 20px;
		overflow-x: auto;
		border-top: 1px solid var(--line);
		background: var(--surface-2);
	}
	.frame {
		padding: 3px;
	}
	.done {
		display: grid;
		place-content: center;
		justify-items: center;
		gap: 10px;
		color: var(--muted);
	}
	button:focus-visible,
	a:focus-visible,
	.sw input:focus-visible {
		outline: 2px solid var(--focus);
		outline-offset: 2px;
	}
	@media (max-width: 760px) {
		.bar {
			padding: 4px 16px;
			gap: 2px 12px;
		}
		.bar .ghost {
			display: none;
		}
		.body {
			grid-template-columns: minmax(0, 1fr);
			grid-template-rows: 40dvh minmax(0, 1fr);
		}
		.panel {
			border-inline-start: 0;
			border-top: 1px solid var(--line);
			padding: 10px 16px;
		}
		.keys {
			display: none;
		}
		.film {
			grid-auto-columns: 72px;
			padding: 6px 16px;
		}
	}
</style>
