<script lang="ts">
	// The flow bar under the live study: the whole scroll (0 … max screens) split into the
	// elements' spans (overlapping spans stacked in lanes, moments as ticks), the position now,
	// and the element now. Press a band to go to its element, press or drag the track to go to a
	// position. Play scrolls the study by itself; "이 지점 짚기" and "담기" add to the request.
	import Pause from '@lucide/svelte/icons/pause';
	import Pin from '@lucide/svelte/icons/map-pin';
	import Play from '@lucide/svelte/icons/play';
	import RotateCcw from '@lucide/svelte/icons/rotate-ccw';
	import Send from '@lucide/svelte/icons/send';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Kbd } from '#lib/components/ui/kbd/index.js';
	import * as Tooltip from '#lib/components/ui/tooltip/index.js';
	import { cn } from '#lib/utils.js';
	import { laneCount, type Seg } from './flow.js';

	type Props = {
		segs: Seg[];
		max: number;
		pos: number;
		currentId?: string;
		playing: boolean;
		speed: 1 | 2;
		inBasket: boolean;
		phone?: boolean;
		onseek: (pos: number) => void;
		onband: (seg: Seg) => void;
		onplay: () => void;
		onrestart: () => void;
		onspeed: () => void;
		onpin: () => void;
		onbasket: () => void;
	};
	let {
		segs,
		max,
		pos,
		currentId,
		playing,
		speed,
		inBasket,
		phone = false,
		onseek,
		onband,
		onplay,
		onrestart,
		onspeed,
		onpin,
		onbasket
	}: Props = $props();

	const lanes = $derived(laneCount(segs));
	// On a phone a single lane fills the 44 px track so a band is a full-height target.
	const laneH = $derived(phone ? (lanes === 1 ? 36 : 24) : 18);
	const trackH = $derived(Math.max(phone ? 44 : 32, lanes * laneH + 8));
	const pct = (x: number) => `${Math.max(0, Math.min(100, (x / max) * 100))}%`;

	let track: HTMLDivElement | undefined = $state();
	let dragging = false;
	function posAt(clientX: number) {
		const r = track!.getBoundingClientRect();
		return Math.max(0, Math.min(1, (clientX - r.left) / r.width)) * max;
	}
	function down(e: PointerEvent) {
		if ((e.target as HTMLElement).closest('[data-seg]')) return;
		dragging = true;
		track?.setPointerCapture(e.pointerId);
		onseek(posAt(e.clientX));
	}
	function move(e: PointerEvent) {
		if (dragging) onseek(posAt(e.clientX));
	}
	function up(e: PointerEvent) {
		dragging = false;
		track?.releasePointerCapture?.(e.pointerId);
	}
	function key(e: KeyboardEvent) {
		// The track is a slider for keyboard users too.
		const step = e.shiftKey ? 1 : 0.1;
		if (e.key === 'ArrowRight' || e.key === 'ArrowUp') onseek(Math.min(max, pos + step));
		else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') onseek(Math.max(0, pos - step));
		else if (e.key === 'Home') onseek(0);
		else if (e.key === 'End') onseek(max);
		else return;
		e.preventDefault();
		e.stopPropagation();
	}
	const fmt = (x: number) => x.toFixed(2);
</script>

<div
	class={cn('flex items-center gap-2 border-t bg-background px-3 py-1.5', phone && 'flex-wrap gap-y-1.5 px-2')}
	data-flowbar
>
	<div class="flex items-center gap-1">
		<Tooltip.Root>
			<Tooltip.Trigger>
				{#snippet child({ props })}
					<Button
						{...props}
						variant={playing ? 'default' : 'outline'}
						size="icon"
						class={phone ? 'size-10' : 'size-8'}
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
					<Button {...props} variant="ghost" size="sm" class={cn('px-2 tabular-nums', phone ? 'h-10' : 'h-8')} onclick={onspeed} aria-label="재생 속도 {speed}배"
						>{speed}×</Button
					>
				{/snippet}
			</Tooltip.Trigger>
			<Tooltip.Content>재생 속도 (한 화면에 {speed === 1 ? '약 4초' : '약 2초'})</Tooltip.Content>
		</Tooltip.Root>
		<Tooltip.Root>
			<Tooltip.Trigger>
				{#snippet child({ props })}
					<Button {...props} variant="ghost" size="icon" class={phone ? 'size-10' : 'size-8'} onclick={onrestart} aria-label="처음부터 재생" data-restart><RotateCcw /></Button>
				{/snippet}
			</Tooltip.Trigger>
			<Tooltip.Content>처음부터 재생</Tooltip.Content>
		</Tooltip.Root>
	</div>

	<div
		bind:this={track}
		class={cn('relative min-w-0 flex-1 cursor-pointer touch-none rounded-md bg-muted outline-none focus-visible:ring-2 focus-visible:ring-ring', phone && 'order-last basis-full')}
		style="height: {trackH}px"
		role="slider"
		tabindex="0"
		aria-label="시안 스크롤 위치 (화면 단위)"
		aria-valuemin={0}
		aria-valuemax={Number(max.toFixed(2))}
		aria-valuenow={Number(pos.toFixed(2))}
		aria-valuetext="{fmt(pos)}화면"
		onpointerdown={down}
		onpointermove={move}
		onpointerup={up}
		onpointercancel={up}
		onkeydown={key}
	>
		{#each segs as s (s.el.id)}
			{@const cur = s.el.id === currentId}
			<button
				type="button"
				tabindex="-1"
				class={cn(
					'absolute flex items-center justify-center overflow-hidden rounded-[3px] border text-[10px] font-semibold tabular-nums transition-colors',
					s.point ? 'w-2 -translate-x-1/2' : 'px-0.5',
					cur ? 'border-foreground bg-foreground text-background' : 'border-foreground/20 bg-background text-foreground/80 hover:bg-accent'
				)}
				style="left: {pct(s.start)}; {s.point ? '' : `width: max(10px, calc(${pct(s.end - s.start)} - 2px));`} top: {4 + s.lane * laneH}px; height: {laneH - 3}px"
				title="{s.el.handle} {s.el.title} · {s.point ? `${fmt(s.start)}화면` : `${fmt(s.start)} ~ ${fmt(s.end)}화면`}"
				aria-label="{s.el.handle} {s.el.title}"
				data-seg={s.el.n}
				data-current={cur || undefined}
				onclick={(e) => {
					e.stopPropagation();
					onband(s);
				}}>{#if !s.point}{s.el.n}{/if}</button
			>
		{/each}
		<span
			class="pointer-events-none absolute top-0 bottom-0 w-0.5 -translate-x-1/2 bg-brand"
			style="left: {pct(pos)}"
			data-playhead
			data-pos={fmt(pos)}
		></span>
	</div>
	<span class="w-10 text-right text-xs text-muted-foreground tabular-nums" aria-hidden="true">{fmt(pos)}</span>

	<div class={cn('flex items-center gap-1', phone && 'ml-auto')}>
		<Tooltip.Root>
			<Tooltip.Trigger>
				{#snippet child({ props })}
					<Button {...props} variant="outline" size="sm" class={cn('gap-1 text-[13px]', phone ? 'h-10' : 'h-8')} onclick={onpin} data-pin><Pin />이 지점 짚기</Button>
				{/snippet}
			</Tooltip.Trigger>
			<Tooltip.Content class="max-w-64">지금 보이는 순간(이 시안의 {fmt(pos)}화면)을 Claude에게 요청할 것에 담는다</Tooltip.Content>
		</Tooltip.Root>
		<Tooltip.Root>
			<Tooltip.Trigger>
				{#snippet child({ props })}
					<Button
						{...props}
						variant={inBasket ? 'secondary' : 'outline'}
						size="sm"
						class={cn('gap-1 text-[13px]', phone ? 'h-10' : 'h-8')}
						onclick={onbasket}
						aria-pressed={inBasket}
						aria-keyshortcuts="R"
						data-basket><Send />{inBasket ? '담김' : '담기'}<Kbd class="ml-0.5">R</Kbd></Button
					>
				{/snippet}
			</Tooltip.Trigger>
			<Tooltip.Content>지금 요소를 Claude에게 요청할 것에 담는다</Tooltip.Content>
		</Tooltip.Root>
	</div>
</div>
