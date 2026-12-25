<script lang="ts">
	// Draft v2: the study page as it is now, in a same-origin frame at 1440×900 (the unit every
	// position is written in), scaled to fit. Opens at `from`; with `to`, scrolls there the way the
	// clip does, and "처음부터" plays that again.
	import ExternalLink from '@lucide/svelte/icons/external-link';
	import RotateCcw from '@lucide/svelte/icons/rotate-ccw';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Dialog from '#lib/components/ui/dialog/index.js';

	type Target = { study: string; title: string; from: number; to?: number };
	let { target = $bindable() }: { target: Target | null } = $props();

	const W = 1440;
	const H = 900;
	let frame: HTMLIFrameElement | undefined = $state();
	let box = $state(960);
	let raf = 0;
	let timer = 0;

	const scale = $derived(box / W);

	/** Stops a pending start and a running scroll (closing, another study, or leaving the page). */
	function stop() {
		clearTimeout(timer);
		cancelAnimationFrame(raf);
	}

	// A new target (or none) ends whatever the last one started.
	$effect(() => {
		void target;
		return stop;
	});

	function run() {
		const w = frame?.contentWindow;
		if (!w || !target) return;
		stop();
		const a = target.from * H;
		const b = (target.to ?? target.from) * H;
		w.scrollTo(0, a);
		if (Math.abs(b - a) < 2) return;
		const seconds = Math.min(8, Math.max(2.4, ((b - a) / H) * 2.6));
		let t0 = 0;
		const step = (now: number) => {
			if (!t0) t0 = now + 900; // let the page settle at the start first
			const k = Math.min(1, Math.max(0, (now - t0) / 1000 / seconds));
			w.scrollTo(0, a + (b - a) * k);
			if (k < 1) raf = requestAnimationFrame(step);
		};
		raf = requestAnimationFrame(step);
	}

	function onLoad() {
		// Give the page its entrance and its own scroll set-up before moving it.
		stop();
		const t = target;
		timer = window.setTimeout(() => {
			if (target === t) run();
		}, 1200);
	}

	function onOpenChange(v: boolean) {
		if (!v) {
			stop();
			target = null;
		}
	}
</script>

<Dialog.Root open={!!target} {onOpenChange}>
	<Dialog.Content class="w-[min(1100px,94vw)] gap-3 p-3 sm:max-w-none">
		{#if target}
			<Dialog.Header class="flex-row flex-wrap items-center gap-x-3 gap-y-1 pr-8">
				<Dialog.Title class="text-[16px]">{target.title}</Dialog.Title>
				<span class="text-[13px] text-muted-foreground tabular-nums">
					{target.to !== undefined && target.to !== target.from ? `${target.from}–${target.to}화면` : `${target.from}화면`}
				</span>
				<span class="ml-auto flex gap-1.5">
					<Button variant="outline" size="sm" class="h-7 gap-1 text-xs" onclick={run}><RotateCcw class="size-3.5" />처음부터</Button>
					<Button variant="ghost" size="sm" class="h-7 gap-1 text-xs" href="../{target.study}/" target="_blank" rel="noopener"
						><ExternalLink class="size-3.5" />새 탭에서 열기</Button
					>
				</span>
			</Dialog.Header>
			<div class="relative w-full overflow-hidden bg-black" bind:clientWidth={box} style:height="{H * scale}px">
				<iframe
					bind:this={frame}
					src="../{target.study}/"
					title={target.title}
					onload={onLoad}
					class="absolute top-0 left-0 origin-top-left border-0"
					style:width="{W}px"
					style:height="{H}px"
					style:transform="scale({scale})"
				></iframe>
			</div>
		{/if}
	</Dialog.Content>
</Dialog.Root>
