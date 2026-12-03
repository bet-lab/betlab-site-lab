<script lang="ts">
	// Opens the study an element lives in, scrolled to the element (same-origin iframe), with the
	// element's verdict beside it (below it on a phone). Esc closes; ← → move through the list.
	import Verdict from './Verdict.svelte';
	import { studyBySlug, type BoardEl } from './studies.js';
	import type { BoardStore } from './store.svelte.js';
	import { copy, notify, toggleBasket, ui } from './ui.svelte.js';

	type Props = {
		board: BoardStore;
		el: BoardEl;
		prev?: BoardEl;
		next?: BoardEl;
		onmove: (id: string) => void;
		onclose: () => void;
		/** Site root relative to the page; '../' when the board lives one route deeper. */
		root?: string;
	};
	let { board, el, prev, next, onmove, onclose, root = './' }: Props = $props();

	let dialog: HTMLDialogElement | undefined;
	let frame: HTMLIFrameElement | undefined = $state();
	let loaded = $state('');
	const src = $derived(`${root}${el.study}/`);
	const study = $derived(studyBySlug.get(el.study));
	const inBasket = $derived(ui.basket.includes(el.id));
	// On a phone the description starts folded so the study keeps more of the screen height.
	let detail = $state(!window.matchMedia('(max-width: 760px)').matches);

	const modal = (d: HTMLDialogElement) => {
		dialog = d;
		d.showModal();
		// Start on the panel, not inside the study: Esc and ← → then reach the viewer.
		d.querySelector<HTMLElement>('button.close')?.focus();
	};

	let retry: ReturnType<typeof setTimeout>[] = [];
	/** Scroll the study to the element. Pages that settle late (fonts, media, pinned scenes)
	 * may move the scroll back, so the position is set again a few times while it is wrong. */
	function place() {
		retry.forEach(clearTimeout);
		retry = [];
		const w = frame?.contentWindow;
		if (!w) return;
		const phone = w.innerWidth < 700;
		const at = phone ? (el.phoneAt ?? el.at) : el.at;
		const go = () => {
			const y = Math.round(at * w.innerHeight);
			if (Math.abs(w.scrollY - y) > 8) w.scrollTo(0, y);
		};
		go();
		retry = [300, 900, 1800, 3000].map((ms) => setTimeout(go, ms));
	}

	// Same study, another element: no new load event, so place directly.
	$effect(() => {
		if (loaded === src && el) place();
	});

	/** Esc pressed inside the study (same origin) still closes the viewer. */
	function escapeFromFrame(f: HTMLIFrameElement | undefined, close: () => void) {
		try {
			f?.contentWindow?.addEventListener('keydown', (e) => {
				if (e.key === 'Escape') close();
			});
		} catch {
			// Not reachable (another origin): Esc then works once focus is back on the board.
		}
	}

	function onkeydown(e: KeyboardEvent) {
		const t = e.target as HTMLElement;
		if (t.closest('textarea, input')) return;
		if (e.key === 'ArrowLeft' && prev) onmove(prev.id);
		else if (e.key === 'ArrowRight' && next) onmove(next.id);
	}
</script>

<dialog
	{@attach modal}
	class="viewer"
	aria-label="{el.handle} {el.title}"
	onclose={onclose}
	{onkeydown}
>
	<div class="stage">
		<iframe
			bind:this={frame}
			{src}
			title="{study?.label ?? el.study} 시안"
			onload={() => {
				loaded = src;
				escapeFromFrame(frame, () => dialog?.close());
				place();
			}}
		></iframe>
	</div>
	<aside class="side">
		<div class="bar">
			<button type="button" class="nav" disabled={!prev} onclick={() => prev && onmove(prev.id)}
				>← 이전</button
			>
			<button type="button" class="nav" disabled={!next} onclick={() => next && onmove(next.id)}
				>다음 →</button
			>
			<button type="button" class="more" aria-expanded={detail} onclick={() => (detail = !detail)}
				>{detail ? '설명 접기' : '설명 펴기'}</button
			>
			<button type="button" class="close" onclick={() => dialog?.close()}>닫기</button>
		</div>
		<div class="info" class:shut={!detail}>
			<div class="head">
				<button
					type="button"
					class="handle"
					title="번호 복사"
					onclick={async () =>
						notify((await copy(el.handle)) ? `${el.handle} 복사함` : '복사하지 못했습니다')}
					>{el.handle}</button
				>
				<h2>{el.title}</h2>
			</div>
			<p class="what">{el.what}</p>
			<p class="from">
				{study?.label} · {study?.nameKo}
				<a href={src} target="_blank" rel="noopener">새 탭으로 열기</a>
			</p>
			<Verdict {board} id={el.id} name={el.handle} />
			<button type="button" class="basket" aria-pressed={inBasket} onclick={() => toggleBasket(el.id)}>
				{inBasket ? '요청에 담김' : '요청에 담기'}
			</button>
		</div>
	</aside>
</dialog>

<style>
	.viewer {
		box-sizing: border-box;
		width: 100vw;
		height: 100vh;
		height: 100dvh;
		max-width: none;
		max-height: none;
		margin: 0;
		padding: 0;
		border: 0;
		background: var(--bg);
		color: var(--ink);
		overflow: hidden;
	}
	.viewer[open] {
		display: grid;
		grid-template-columns: minmax(0, 1fr) 360px;
	}
	.viewer::backdrop {
		background: rgb(0 0 0 / 0.5);
	}
	.stage {
		position: relative;
		min-width: 0;
		min-height: 0;
		background: #000;
	}
	iframe {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		border: 0;
		background: #fff;
	}
	.side {
		display: flex;
		flex-direction: column;
		min-height: 0;
		background: var(--bg);
		border-inline-start: 1px solid var(--line);
	}
	.bar {
		display: grid;
		grid-template-columns: 1fr 1fr auto;
		gap: 6px;
		padding: 10px;
		border-bottom: 1px solid var(--line);
	}
	.info {
		display: grid;
		gap: 10px;
		align-content: start;
		padding: 12px;
		min-height: 0;
		overflow-y: auto;
		overscroll-behavior: contain;
	}
	.head {
		display: flex;
		align-items: center;
		gap: 10px;
	}
	h2 {
		margin: 0;
		font-size: 16px;
		font-weight: 600;
	}
	.what {
		margin: 0;
		font-size: 14px;
		line-height: 1.5;
	}
	.from {
		margin: 0;
		font-size: 13px;
		color: var(--muted);
	}
	.from a {
		margin-left: 6px;
		color: var(--accent-strong);
	}
	.more {
		display: none;
	}
	.nav,
	.more,
	.close,
	.basket,
	.handle {
		min-height: 40px;
		padding: 0 12px;
		font: inherit;
		font-size: 14px;
		font-weight: 500;
		color: var(--ink);
		background: var(--surface);
		border: 1px solid var(--line);
		border-radius: 6px;
		cursor: pointer;
	}
	.nav:disabled {
		color: var(--muted);
		cursor: default;
		opacity: 0.6;
	}
	.handle {
		font-size: 18px;
		font-weight: 600;
		background: var(--tint);
		border-color: transparent;
		cursor: copy;
	}
	.basket[aria-pressed='true'] {
		color: var(--accent-strong);
		background: var(--accent-tint);
		border-color: var(--accent);
	}
	button:focus-visible,
	a:focus-visible {
		outline: 2px solid var(--accent);
		outline-offset: 2px;
	}
	@media (max-width: 760px) {
		.viewer[open] {
			grid-template-columns: minmax(0, 1fr);
			grid-template-rows: minmax(0, 1fr) auto;
		}
		.side {
			max-height: 46vh;
			max-height: 46dvh;
			border-inline-start: 0;
			border-top: 1px solid var(--line);
		}
		.bar {
			order: 2;
			grid-template-columns: 1fr 1fr auto auto;
			border-bottom: 0;
			border-top: 1px solid var(--line);
		}
		.more {
			display: block;
		}
		.info {
			padding: 10px 12px;
		}
		/* Folded: the description and links go; handle, title and verdict stay. */
		.info.shut .what,
		.info.shut .from,
		.info.shut .basket {
			display: none;
		}
	}
</style>
