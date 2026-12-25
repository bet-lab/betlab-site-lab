<script lang="ts">
	// The flow bar: the whole scroll of a study as ONE row of cells that never overlap (flow.ts
	// flowOf), the always-visible elements as chips left of the row, the position now and the
	// element now. The layout follows the bar's own width (container queries), not the window's:
	// ≥ 760px one line, < 760px two lines (controls / chips + row), < 360px icon-only actions.
	// (760, not 640: between the two a dozen touch-size cells did not fit beside the buttons and the
	// row had to scroll.)
	// On a bar under 420px a cell may be 20px wide (two digits still fit), so a study of a dozen
	// elements stays in one row without scrolling. The playhead and dragging use the cells' real boxes (linear inside a cell): the
	// playhead's are re-measured on resize, a press or drag reads them as they are then.
	import { onMount } from 'svelte';
	import Pause from '@lucide/svelte/icons/pause';
	import Pin from '@lucide/svelte/icons/map-pin';
	import Play from '@lucide/svelte/icons/play';
	import RotateCcw from '@lucide/svelte/icons/rotate-ccw';
	import Send from '@lucide/svelte/icons/send';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Kbd } from '#lib/components/ui/kbd/index.js';
	import * as Tooltip from '#lib/components/ui/tooltip/index.js';
	import CopyLink from '#lib/hub/CopyLink.svelte';
	import { cn } from '#lib/utils.js';
	import type { BoardEl } from '../studies.js';
	import { currentAt, type Flow } from '../flow.js';
	import type { Named } from '../named.js';

	type Props = {
		flow: Flow;
		pos: number;
		currentId?: string;
		playing: boolean;
		speed: 1 | 2;
		inBasket?: boolean;
		onseek: (pos: number) => void;
		/** Go to an element (a cell or a chip). */
		onband: (el: BoardEl) => void;
		onplay: () => void;
		onrestart: () => void;
		onspeed: () => void;
		onpin: () => void;
		/** Off while the study is not on screen (loading, still images): no position to point at. */
		canPin?: boolean;
		/** This moment by name, to copy. */
		moment: Named;
		/** Absent: no button for it here. */
		onbasket?: () => void;
		/** What the stage shows (live, a still…), beside the position instead of over the study. */
		status: string;
	};
	let { flow, pos, currentId, playing, speed, inBasket, status, onseek, onband, onplay, onrestart, onspeed, onpin, canPin = true, moment, onbasket }: Props =
		$props();

	/** The element at the position now. (The panel's own, `currentId`, stays another where the list leaves this one out.) */
	const here = $derived(currentAt(flow, pos));

	const fmt = (x: number) => x.toFixed(2);
	const fmt1 = (x: number) => x.toFixed(1);

	// Real boxes of the cells, relative to the track's content (it may scroll sideways when very narrow).
	let track: HTMLDivElement | undefined = $state();
	let boxes = $state<{ left: number; width: number }[]>([]);
	function measure() {
		if (!track) return;
		const cells = [...track.querySelectorAll<HTMLElement>('[data-cell]')];
		boxes = cells.map((c) => ({ left: c.offsetLeft, width: c.offsetWidth }));
	}
	onMount(() => {
		const ro = new ResizeObserver(() => measure());
		if (track) ro.observe(track);
		return () => ro.disconnect();
	});
	$effect(() => {
		void flow;
		requestAnimationFrame(measure);
	});

	/** x of a position inside the track's content (linear within its cell). */
	const headX = $derived.by(() => {
		const cs = flow.cells;
		if (!boxes.length || boxes.length !== cs.length) return 0;
		let i = cs.findIndex((c) => pos < c.end);
		if (i < 0) i = cs.length - 1;
		const c = cs[i];
		const b = boxes[i];
		const f = Math.max(0, Math.min(1, (pos - c.start) / Math.max(1e-6, c.end - c.start)));
		return b.left + f * b.width;
	});

	/** The position under x, or null when there is none to read. The cells' boxes are read as they are
	 * now, not the measured ones (those follow a switch of layout a frame late, and the press would
	 * read the cells the bar has just left). */
	function posAt(clientX: number): number | null {
		if (!track) return null;
		const cs = flow.cells;
		const now = [...track.querySelectorAll<HTMLElement>('[data-cell]')].map((c) => ({ left: c.offsetLeft, width: c.offsetWidth }));
		if (!now.length || now.length !== cs.length) return null;
		const r = track.getBoundingClientRect();
		const x = clientX - r.left + track.scrollLeft;
		// The cell under x, or the nearest one (the 2px gaps between cells).
		let best = 0;
		let d = Infinity;
		now.forEach((b, i) => {
			const dd = x < b.left ? b.left - x : x > b.left + b.width ? x - b.left - b.width : 0;
			if (dd < d) {
				d = dd;
				best = i;
			}
		});
		const b = now[best];
		const c = cs[best];
		const f = Math.max(0, Math.min(1, (x - b.left) / Math.max(1, b.width)));
		return c.start + f * (c.end - c.start);
	}
	let dragging = false;
	// A press or drag with no position to read moves nothing, so it does not count as a move either (a
	// move drops a play or restart still waiting to start).
	function seekAt(clientX: number) {
		const p = posAt(clientX);
		if (p != null) onseek(p);
	}
	function down(e: PointerEvent) {
		if ((e.target as HTMLElement).closest('[data-seg]')) return;
		dragging = true;
		track?.setPointerCapture(e.pointerId);
		seekAt(e.clientX);
	}
	function move(e: PointerEvent) {
		if (dragging) seekAt(e.clientX);
	}
	function up(e: PointerEvent) {
		dragging = false;
		track?.releasePointerCapture?.(e.pointerId);
	}
	function key(e: KeyboardEvent) {
		const step = e.shiftKey ? 1 : 0.1;
		if (e.key === 'ArrowRight' || e.key === 'ArrowUp') onseek(Math.min(flow.length, pos + step));
		else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') onseek(Math.max(0, pos - step));
		else if (e.key === 'Home') onseek(0);
		else if (e.key === 'End') onseek(flow.length);
		else return;
		e.preventDefault();
		e.stopPropagation();
	}
	const ctlBtn = 'size-8 shrink-0 pointer-coarse:size-10';
	const actBtn = 'h-8 shrink-0 gap-1 px-2 text-[13px] whitespace-nowrap pointer-coarse:h-10';
</script>

<div class="@container border-t bg-background" data-flowbar>
	<div
		class="grid items-center gap-x-2 gap-y-1.5 px-2 py-1.5 [grid-template-areas:'ctl_lane_pos_act'] grid-cols-[auto_minmax(0,1fr)_auto_auto] @max-[760px]:grid-cols-[auto_minmax(0,1fr)_auto] @max-[760px]:[grid-template-areas:'ctl_pos_act'_'lane_lane_lane']"
	>
		<div class="flex items-center gap-0.5 [grid-area:ctl]">
			<Tooltip.Root>
				<Tooltip.Trigger>
					{#snippet child({ props })}
						<Button
							{...props}
							variant={playing ? 'default' : 'outline'}
							size="icon"
							class={ctlBtn}
							onclick={onplay}
							aria-label={playing ? '멈춤' : '재생'}
							aria-pressed={playing}
							data-play
							data-playing={playing || undefined}>{#if playing}<Pause />{:else}<Play />{/if}</Button
						>
					{/snippet}
				</Tooltip.Trigger>
				<Tooltip.Content>{playing ? '멈춤' : '지금 위치에서 끝까지 스스로 스크롤'}</Tooltip.Content>
			</Tooltip.Root>
			<Tooltip.Root>
				<Tooltip.Trigger>
					{#snippet child({ props })}
						<Button {...props} variant="ghost" size="sm" class="h-8 w-9 shrink-0 px-0 text-[13px] tabular-nums pointer-coarse:h-10" onclick={onspeed} aria-label="재생 속도 {speed}배"
							>{speed}×</Button
						>
					{/snippet}
				</Tooltip.Trigger>
				<Tooltip.Content>재생 속도 (한 화면에 {speed === 1 ? '약 4초' : '약 2초'})</Tooltip.Content>
			</Tooltip.Root>
			<Tooltip.Root>
				<Tooltip.Trigger>
					{#snippet child({ props })}
						<Button {...props} variant="ghost" size="icon" class={ctlBtn} onclick={onrestart} aria-label="처음부터 재생" data-restart><RotateCcw /></Button>
					{/snippet}
				</Tooltip.Trigger>
				<Tooltip.Content>처음부터 재생</Tooltip.Content>
			</Tooltip.Root>
		</div>

		<div class="flex min-w-0 items-center gap-1.5 [grid-area:lane]">
			{#each flow.chips as el (el.id)}
				<Tooltip.Root>
					<Tooltip.Trigger>
						{#snippet child({ props })}
							<button
								{...props}
								type="button"
								class={cn(
									'grid h-8 min-w-8 shrink-0 place-items-center rounded-[4px] border border-dashed px-1 text-[11px] font-semibold whitespace-nowrap tabular-nums pointer-coarse:h-9 pointer-coarse:min-w-9',
									el.id === currentId ? 'border-foreground bg-foreground text-background' : 'border-foreground/40 text-foreground/80 hover:bg-accent'
								)}
								aria-label="{el.handle} {el.title} · 내내 보임"
								data-chip={el.n}
								onclick={() => onband(el)}>{el.n}</button
							>
						{/snippet}
					</Tooltip.Trigger>
					<Tooltip.Content>{el.handle} {el.title} · 내내 보임</Tooltip.Content>
				</Tooltip.Root>
			{/each}
			<div
				bind:this={track}
				class="relative flex h-8 min-w-0 flex-1 cursor-pointer touch-none gap-0.5 overflow-x-auto overflow-y-hidden rounded-[4px] bg-muted outline-none select-none [scrollbar-width:none] focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:h-9"
				role="slider"
				tabindex="0"
				aria-label="시안 스크롤 위치 (기준 화면 단위)"
				aria-valuemin={0}
				aria-valuemax={Number(flow.length.toFixed(2))}
				aria-valuenow={Number(pos.toFixed(2))}
				aria-valuetext="{fmt(pos)}화면{here ? `, ${here.handle} ${here.title}` : ''}"
				onpointerdown={down}
				onpointermove={move}
				onpointerup={up}
				onpointercancel={up}
				onkeydown={key}
				data-track
			>
				{#each flow.cells as c, i (i)}
					{#if c.el}
						{@const el = c.el}
						{@const cur = el.id === currentId}
						<!-- (a part of the slider, for the hand alone: with the keyboard and a screen reader the slider itself moves, and
						     says which element it is at) -->
						<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
						<span
							class={cn(
								'flex h-full min-w-[22px] cursor-default items-center justify-center overflow-hidden rounded-[3px] border px-0.5 text-[11px] leading-none font-semibold whitespace-nowrap tabular-nums transition-colors pointer-coarse:min-w-7 @max-[420px]:min-w-5!',
								cur ? 'border-foreground bg-foreground text-background' : 'border-foreground/20 bg-background text-foreground/80 hover:bg-accent'
							)}
							style="flex: {c.end - c.start} 1 0%"
							title="{el.handle} {el.title} · {c.span ? `${fmt1(c.span[0])} ~ ${fmt1(c.span[1])}화면` : ''}"
							data-cell
							data-seg={el.n}
							data-current={cur || undefined}
							onclick={(e) => {
								e.stopPropagation();
								onband(el);
							}}>{el.n}</span
						>
					{:else}
						<span class="min-w-0" style="flex: {c.end - c.start} 1 0%" data-cell aria-hidden="true"></span>
					{/if}
				{/each}
				<span
					class="pointer-events-none absolute top-0 bottom-0 z-10 w-0.5 -translate-x-1/2 bg-brand"
					style="left: {headX}px"
					data-playhead
					data-pos={fmt(pos)}
				></span>
			</div>
		</div>

		<span class="flex items-center gap-1.5 text-xs whitespace-nowrap text-muted-foreground [grid-area:pos] @max-[760px]:justify-self-start" data-bar-status>
			<!-- A fixed width, so the row of cells does not shift when the status changes. -->
			<span class="w-[4.5rem] text-right" aria-live="polite">{status}</span>
			<span class="flex min-w-[4.25rem] justify-end">{#if canPin}<CopyLink look="chip" {...moment} short={fmt(pos)} data-moment />{:else}<span class="tabular-nums" aria-hidden="true">{fmt(pos)}</span>{/if}</span>
		</span>

		<div class="flex items-center gap-1 justify-self-end [grid-area:act]">
			<Tooltip.Root>
				<Tooltip.Trigger>
					{#snippet child({ props })}
						<Button {...props} variant="outline" size="sm" class={actBtn} onclick={onpin} disabled={!canPin} aria-label="이 지점 짚기" data-pin
							><Pin /><span class="@max-[520px]:sr-only">이 지점 짚기</span></Button
						>
					{/snippet}
				</Tooltip.Trigger>
				<Tooltip.Content class="max-w-64">지금 보이는 순간(이 시안의 {fmt(pos)}화면)을 Claude에게 보낼 요청에 담습니다.</Tooltip.Content>
			</Tooltip.Root>
			{#if onbasket}
				<Tooltip.Root>
					<Tooltip.Trigger>
						{#snippet child({ props })}
							<Button
								{...props}
								variant={inBasket ? 'secondary' : 'outline'}
								size="sm"
								class={actBtn}
								onclick={onbasket}
								aria-pressed={inBasket}
								aria-label={inBasket ? '요청에 담김' : '요청에 담기'}
								aria-keyshortcuts="R"
								data-basket><Send /><span class="@max-[520px]:sr-only">{inBasket ? '요청에 담김' : '요청에 담기'}</span><Kbd class="ml-0.5 @max-[520px]:hidden">R</Kbd></Button
							>
						{/snippet}
					</Tooltip.Trigger>
					<Tooltip.Content>지금 요소를 Claude에게 보낼 요청에 담습니다. (R)</Tooltip.Content>
				</Tooltip.Root>
			{/if}
		</div>
	</div>
</div>
