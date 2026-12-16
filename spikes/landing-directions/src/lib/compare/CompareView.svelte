<script lang="ts">
	// The board's 비교 tab: each study's landing recorded from top to bottom (the /k/ recordings),
	// large and side by side, with the scenes in order. One clip plays at a time, so the eye has one place to go.
	import Waves from '@lucide/svelte/icons/audio-waveform';
	import ScrollText from '@lucide/svelte/icons/scroll-text';
	import { ROOT } from '#lib/board-v2/model.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { project } from '#lib/board/studies.js';
	import { compareGroups } from './registry.js';

	type Props = {
		/** Open the study live at the top (and play it through); absent when the study has no elements. */
		onflow: (slug: string) => void;
		canFlow: (slug: string) => boolean;
		/** Open the study's spec on the 스펙 tab (absent: no button). */
		onspec?: (slug: string) => void;
		/** Whether the study has a spec to open (a study without one gets no button). */
		canSpec?: (slug: string) => boolean;
		/** A study the board has discarded (버림): it leaves the comparison, as it leaves the 시안 tab. */
		hidden?: (slug: string) => boolean;
	};
	let { onflow, canFlow, onspec, canSpec = () => true, hidden = () => false }: Props = $props();
	// The list of the project on the board (it is set before the board draws).
	const all = compareGroups[project.id] ?? [];
	const groups = $derived(all.map((g) => ({ ...g, items: g.items.filter((c) => !hidden(c.slug)) })).filter((g) => g.items.length));

	// One clip plays at a time: the one started from its own controls while any of it is on screen, else
	// the one last pointed at while it stays half on screen, else the most visible. A clip paused from its
	// own controls stays in charge (so nothing else starts) while a quarter of it is on screen. With reduced
	// motion nothing starts by itself, but starting a clip still stops the others.
	const seen = new Map<HTMLVideoElement, number>();
	let chosen: HTMLVideoElement | null = null;
	let focus: HTMLVideoElement | null = null;
	/** Paused from their own controls: each stays paused until started again. */
	const held = new Set<HTMLVideoElement>();
	let watch: IntersectionObserver | undefined;
	// The board's own play and pause calls, so their events are not read as the viewer's.
	const selfPlay = new WeakSet<HTMLVideoElement>();
	const selfPause = new WeakSet<HTMLVideoElement>();
	const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
	const keeps = (v: HTMLVideoElement) => (seen.get(v) ?? 0) >= (held.has(v) ? 0.25 : 0.001);
	function current() {
		if (chosen && keeps(chosen)) return chosen;
		// Past the clip in charge, a clip paused by hand is passed over: it does not keep the others quiet
		// once it has let go (scrolled away and back).
		if (focus && !held.has(focus) && (seen.get(focus) ?? 0) >= 0.5) return focus;
		let best: HTMLVideoElement | null = null;
		let top = 0.4;
		// The map keeps page order, so among equals the first (top left) wins.
		for (const [v, r] of seen) if (!held.has(v) && r > top + 0.01) ((best = v), (top = r));
		return best;
	}
	function settle() {
		const now = current();
		for (const v of seen.keys()) {
			if (v === now) {
				if (v.paused && !held.has(v) && !still()) {
					selfPlay.add(v);
					// Refused before it started (no play event will come): drop the mark, or the viewer's
					// next start of this clip would be read as the board's.
					v.play().catch(() => {
						if (v.paused) selfPlay.delete(v);
					});
				}
			} else if (!v.paused) {
				selfPause.add(v);
				v.pause();
			}
		}
	}
	function playOne(video: HTMLVideoElement) {
		seen.set(video, 0);
		// One observer for every clip, so the first look at the page settles on one clip in one go.
		watch ??= new IntersectionObserver(
			(entries) => {
				for (const e of entries) {
					const v = e.target as HTMLVideoElement;
					// A report that lands after its clip was taken away does not bring it back.
					if (!seen.has(v)) continue;
					// Touching the edge reports 0 while showing: count it as on screen until the next threshold.
					seen.set(v, e.isIntersecting ? Math.max(e.intersectionRatio, 0.001) : 0);
				}
				// A clip started by hand lets go once it has left the screen (a paused one, below a quarter).
				if (chosen && !keeps(chosen)) chosen = null;
				settle();
			},
			{ threshold: [0, 0.25, 0.4, 0.5, 0.6, 0.75, 0.9, 1] }
		);
		watch.observe(video);
		// Pointing at a clip makes it the next to play, but a clip started by hand keeps playing while on screen.
		const point = () => {
			if (focus === video || still()) return;
			focus = video;
			// A paused clip that has already slipped below its quarter lets go now, not at the next report.
			if (chosen && !keeps(chosen)) chosen = null;
			if (!chosen) settle();
		};
		const onplay = () => {
			if (selfPlay.delete(video)) return;
			// Started from its own controls: this one becomes the clip that plays, and is no longer held.
			held.delete(video);
			chosen = focus = video;
			settle();
		};
		const onpause = () => {
			if (selfPause.delete(video)) return;
			// It becomes the clip in charge, so pausing one does not start another.
			held.add(video);
			chosen = video;
		};
		video.addEventListener('pointerenter', point);
		video.addEventListener('play', onplay);
		video.addEventListener('pause', onpause);
		return () => {
			watch?.unobserve(video);
			seen.delete(video);
			if (chosen === video) chosen = null;
			if (focus === video) focus = null;
			held.delete(video);
			video.removeEventListener('pointerenter', point);
			video.removeEventListener('play', onplay);
			video.removeEventListener('pause', onpause);
		};
	}
</script>

<div class="grid gap-10 px-4 pt-4 pb-16" data-compare-view>
	{#each groups as g (g.title)}
		<section class="grid gap-4">
			<h2 class="border-b pb-2 text-[13px] font-semibold text-muted-foreground">{g.title}</h2>
			<div class="grid grid-cols-[repeat(auto-fill,minmax(min(100%,440px),1fr))] gap-x-5 gap-y-8">
				{#each g.items as c (c.id)}
					<article class="grid min-w-0 content-start gap-2" data-compare={c.slug}>
						<!-- svelte-ignore a11y_media_has_caption -->
						<video
							{@attach playOne}
							src="{ROOT}k/media/{c.slug}.mp4"
							poster="{ROOT}k/media/{c.slug}.jpg"
							muted
							loop
							playsinline
							controls
							preload="none"
							class="aspect-video w-full rounded-md border bg-black"
							aria-label="{c.id} {c.title} 전체 스크롤 녹화"
						></video>
						<div class="mt-1 flex items-baseline gap-2">
							<span class="text-sm font-semibold tabular-nums">{c.id}</span>
							<span class="min-w-0 text-sm font-semibold">{c.title}</span>
						</div>
						<p class="text-xs text-muted-foreground">{c.status}</p>
						<p class="text-[13px] leading-relaxed">{c.story}</p>
						<ol class="grid list-decimal gap-0.5 pl-4 text-xs leading-relaxed text-muted-foreground">
							{#each c.flow as line, i (i)}<li>{line}</li>{/each}
						</ol>
						<div class="mt-1 flex gap-2">
							<Button variant="outline" size="sm" class="h-8 text-[13px]" onclick={() => onflow(c.slug)} disabled={!canFlow(c.slug)} data-flow-study={c.slug}><Waves />흐름 보기</Button>
							{#if onspec && canSpec(c.slug)}<Button variant="outline" size="sm" class="h-8 text-[13px]" onclick={() => onspec(c.slug)} data-spec-study={c.slug}><ScrollText />스펙</Button>{/if}
						</div>
					</article>
				{/each}
			</div>
		</section>
	{/each}
</div>
