<script lang="ts">
	// The triage stage: the element's thumbnail at once, and (unless `live` is off) the study
	// itself in a same-origin iframe scrolled to the element, shown over the thumbnail once it
	// has loaded and settled. Swipes on the still image move to the next or previous element.
	import { onMount } from 'svelte';
	import { thumbOf, type BoardEl } from '../board/studies.js';
	import { ROOT } from './model.js';

	type Props = {
		el: BoardEl;
		live: boolean;
		onswipe?: (dir: 1 | -1) => void;
		/** Pressing the still image (on a phone: turn the live view on). */
		onstill?: () => void;
		/** Esc pressed inside the live study. */
		onescape?: () => void;
	};
	let { el, live, onswipe, onstill, onescape }: Props = $props();

	let mounted = $state(false);
	onMount(() => (mounted = true));
	let frame: HTMLIFrameElement | undefined = $state();
	let loaded = $state('');
	/** Id of the element the iframe has been placed at and shown for. */
	let shown = $state('');
	const src = $derived(`${ROOT}${el.study}/`);

	let timers: ReturnType<typeof setTimeout>[] = [];
	// Same placement as board/Viewer.svelte: pages that settle late may move the scroll back,
	// so the position is set again a few times while it is wrong.
	function place() {
		timers.forEach(clearTimeout);
		timers = [];
		const w = frame?.contentWindow;
		if (!w) return;
		const id = el.id;
		const at = w.innerWidth < 700 ? (el.phoneAt ?? el.at) : el.at;
		const go = () => {
			const y = Math.round(at * w.innerHeight);
			if (Math.abs(w.scrollY - y) > 8) w.scrollTo(0, y);
		};
		go();
		timers = [300, 900, 1800, 3000].map((ms) => setTimeout(go, ms));
		// Show the live page once the first corrections are done, so the still does not jump.
		timers.push(setTimeout(() => (shown = id), 1000));
	}
	$effect(() => {
		if (live && loaded === src && el) {
			shown = '';
			place();
		}
	});
	$effect(() => () => timers.forEach(clearTimeout));

	let startX = 0;
	let startY = 0;
	function down(e: PointerEvent) {
		startX = e.clientX;
		startY = e.clientY;
	}
	function up(e: PointerEvent) {
		const dx = e.clientX - startX;
		const dy = e.clientY - startY;
		if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) onswipe?.(dx < 0 ? 1 : -1);
		else if (Math.abs(dx) < 8 && Math.abs(dy) < 8) onstill?.();
	}
	const isLive = $derived(live && shown === el.id && loaded === src);
</script>

<div class="stage" data-live={isLive || undefined}>
	<button
		type="button"
		class="still"
		onpointerdown={down}
		onpointerup={up}
		aria-label={live ? '정지 화면' : '정지 화면 — 누르면 시안을 띄운다'}
	>
		{#if mounted}<img src={thumbOf(el, ROOT)} alt="" draggable="false" />{/if}
	</button>
	{#if live && mounted}
		<iframe
			bind:this={frame}
			{src}
			title="{el.handle} 시안"
			class:on={isLive}
			onload={() => {
				loaded = src;
				try {
					frame?.contentWindow?.addEventListener('keydown', (e) => {
						if (e.key === 'Escape') onescape?.();
					});
				} catch {
					// Another origin: nothing to listen to.
				}
			}}
		></iframe>
	{/if}
	<span class="state" aria-live="polite">
		{#if !live}정지 화면{:else if isLive}시안 실시간{:else}시안 불러오는 중…{/if}
	</span>
</div>

<style>
	.stage {
		position: relative;
		width: 100%;
		height: 100%;
		min-height: 0;
		overflow: hidden;
		background: #0d0e10;
	}
	.still {
		position: absolute;
		inset: 0;
		display: block;
		width: 100%;
		height: 100%;
		padding: 0;
		background: none;
		border: 0;
		cursor: default;
		touch-action: pan-y;
	}
	.still img {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: contain;
	}
	iframe {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		border: 0;
		background: transparent;
		opacity: 0;
		pointer-events: none;
		transition: opacity 0.25s;
	}
	iframe.on {
		opacity: 1;
		pointer-events: auto;
	}
	.state {
		position: absolute;
		left: 8px;
		top: 8px;
		padding: 2px 8px;
		font-size: 12px;
		color: #fff;
		background: rgb(0 0 0 / 0.55);
		border-radius: 4px;
		pointer-events: none;
	}
	.still:focus-visible {
		outline: 3px solid var(--focus);
		outline-offset: -3px;
	}
</style>
