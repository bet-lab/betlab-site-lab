<script lang="ts">
	// A recorded clip: of a study (the spec's own record `rec`, see scripts/specs-clips.mjs), or a file
	// of the page's own (`src` and its `poster`: the effects of the 참고 page).
	// Plays muted while on screen; a button over it (click, tap, or Space/Enter) pauses or resumes it.
	// With reduced motion it waits on its poster until asked. With `hover` (thumbnails inside a link
	// or button) it plays only while pointed at or while that control has keyboard focus, and not at
	// all with reduced motion; until the first time it is a picture alone, for the glossary has hundreds
	// of them, and WebKit holds the page still for seconds to let go of as many videos (a search, another
	// tab). An optional dashed outline marks where the technique shows. Recordings are media, kept out of git like all
	// media: the file is linked only in the browser (the prerender never follows it, so a clean
	// checkout still builds), and a recording that is not on this machine shows an empty plate.
	import { onMount, tick } from 'svelte';
	import { cn } from '#lib/utils.js';
	import { clipSrc, type ClipRec } from './clips.js';

	type Props = {
		rec?: ClipRec;
		/** The recording and its first picture, when it is not one of the specs' records. */
		src?: string;
		poster?: string;
		/** What is recorded, for the button's name (several clips on a page). */
		name?: string;
		/** Fractions [x, y, w, h] of the frame to outline. */
		area?: [number, number, number, number];
		/** Label on the outline (the technique's name). */
		label?: string;
		/** Play only while hovered or focused (thumbnails in the glossary). */
		hover?: boolean;
		class?: string;
	};
	let { rec, src, poster, name, area, label, hover = false, class: cls = '' }: Props = $props();
	const file = $derived(src ?? (rec && clipSrc(rec.file)));
	const still = $derived(poster ?? (rec && clipSrc(rec.poster)));

	let video: HTMLVideoElement | undefined = $state();
	let root: HTMLDivElement | undefined = $state();
	let mounted = $state(false);
	/** Paused by a click: stays paused until clicked again, even when it scrolls back into view. */
	let held = $state(false);
	let reduced = $state(false);
	// A failure belongs to the file that failed: the same Clip is reused when the page switches to
	// another study, and the next recording must get its own chance to load.
	let failedFile = $state<string | null>(null);
	/** The file was there but would not play (MEDIA_ERR_DECODE), rather than missing. */
	let undecodable = $state(false);
	const failed = $derived(!!file && failedFile === file);
	/** A thumbnail that has been played: its video is there from then on. */
	let played = $state(false);
	/** The picture that is not on this machine (a browser would draw a sign for it). */
	let failedStill = $state<string | null>(null);
	onMount(() => {
		mounted = true;
		const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
		reduced = mq.matches;
		held = reduced;
		const on = () => {
			reduced = mq.matches;
			// Turned on while the page is open: stop what is playing now.
			if (reduced) {
				held = true;
				stop();
			}
		};
		mq.addEventListener('change', on);
		return () => mq.removeEventListener('change', on);
	});

	$effect(() => {
		const v = video;
		if (!v || hover || held) return;
		// A callback already queued when this ends must not start the clip again.
		let live = true;
		const io = new IntersectionObserver(
			([e]) => {
				if (!live) return;
				if (e.isIntersecting) void v.play().catch(() => {});
				else v.pause();
			},
			{ threshold: 0.35 }
		);
		io.observe(v);
		return () => {
			live = false;
			io.disconnect();
			v.pause();
		};
	});

	/** The link or button a thumbnail sits in. */
	const host = () => (hover ? root?.closest('a, button') : null);
	/** It is to play: the first time its video is there only after a tick, by when it may have been left again. */
	let wanted = false;
	const play = async () => {
		if (reduced) return;
		wanted = true;
		played = true;
		await tick();
		if (wanted) void video?.play().catch(() => {});
	};
	const stop = () => {
		wanted = false;
		if (!video) return;
		video.pause();
		video.currentTime = 0;
	};
	// A thumbnail keeps playing while either the pointer or the keyboard focus is on it (focus from
	// a mouse press that was let go elsewhere does not count).
	const focus = () => {
		if (host()?.matches(':focus-visible')) play();
	};
	const leave = () => {
		if (!host()?.matches(':focus-visible')) stop();
	};
	const blur = () => {
		if (!root?.matches(':hover')) stop();
	};

	$effect(() => {
		const h = host();
		if (!h) return;
		h.addEventListener('focus', focus);
		h.addEventListener('blur', blur);
		return () => {
			h.removeEventListener('focus', focus);
			h.removeEventListener('blur', blur);
		};
	});
</script>

<div
	bind:this={root}
	class={cn('relative aspect-[16/10] overflow-hidden bg-[#11161c]', cls)}
	role="presentation"
	onpointerenter={hover ? play : undefined}
	onpointerleave={hover ? leave : undefined}
>
	{#if file && mounted && !failed}
		{#if hover && still && failedStill !== still}
			<!-- (under the video too, which has nothing to show before its first picture; decoded with the page, as a
			     poster is, not a moment after it) -->
			<img src={still} alt="" decoding="sync" class="pointer-events-none absolute inset-0 size-full object-cover" onerror={() => (failedStill = still)} />
		{/if}
		{#if !hover || played}
			<video
				bind:this={video}
				src={file}
				poster={still}
				onerror={(e) => {
					undecodable = (e.currentTarget as HTMLVideoElement).error?.code === 3;
					failedFile = file ?? null;
				}}
				muted
				loop
				playsinline
				preload={hover || src ? 'none' : 'metadata'}
				class="absolute inset-0 size-full object-cover"
			></video>
		{/if}
		{#if area}
			<span
				class="area pointer-events-none absolute"
				style:left="{area[0] * 100}%"
				style:top="{area[1] * 100}%"
				style:width="{area[2] * 100}%"
				style:height="{area[3] * 100}%"
			>
				{#if label}<span class="tag">{label}</span>{/if}
			</span>
		{/if}
		{#if !hover}
			<button
				type="button"
				class="absolute inset-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-white"
				aria-label={name ? `${name} 녹화 멈춤` : '녹화 멈춤'}
				aria-pressed={held}
				onclick={() => (held = !held)}
			></button>
		{/if}
	{:else if !file}
		<span class="absolute inset-0 grid place-items-center text-[12px] text-white/50">녹화 전</span>
	{:else if failed}
		<span class="absolute inset-0 grid place-items-center text-[12px] text-white/50">{undecodable ? '녹화를 재생하지 못함' : '녹화 파일이 이 컴퓨터에 없음'}</span>
	{/if}
</div>

<style>
	.area {
		outline: 2px dashed #fff;
		outline-offset: -2px;
		box-shadow:
			0 0 0 1px rgb(0 0 0 / 0.55),
			inset 0 0 0 3px rgb(0 0 0 / 0.35);
	}
	.tag {
		position: absolute;
		left: -2px;
		top: -2px;
		translate: 0 -100%;
		padding: 2px 6px;
		font: 500 12px/1.3 system-ui, sans-serif;
		color: #11161c;
		background: #fff;
		white-space: nowrap;
	}
</style>
