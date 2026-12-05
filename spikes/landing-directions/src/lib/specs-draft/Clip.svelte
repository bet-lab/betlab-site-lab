<script lang="ts">
	// Draft v2: a recorded clip of a study (the spec's own record, see scripts/specs-clips.mjs).
	// Plays muted while on screen (or, `hover`, only while pointed at), with an optional dashed
	// outline around where the technique shows. Recordings are media, kept out of git like all
	// media: the file is linked only in the browser (the prerender never follows it, so a clean
	// checkout still builds), and a recording that is not on this machine shows an empty plate.
	import { onMount } from 'svelte';
	import type { ClipRec } from './clips.js';

	type Props = {
		rec?: ClipRec;
		/** Fractions [x, y, w, h] of the frame to outline. */
		area?: [number, number, number, number];
		/** Label on the outline (the technique's name). */
		label?: string;
		/** Play only while hovered or focused (thumbnails in the glossary). */
		hover?: boolean;
		class?: string;
	};
	let { rec, area, label, hover = false, class: cls = '' }: Props = $props();

	let video: HTMLVideoElement | undefined = $state();
	let mounted = $state(false);
	// A failure belongs to the file that failed: the same Clip is reused when the page switches to
	// another study, and the next recording must get its own chance to load.
	let failedFile = $state<string | null>(null);
	const failed = $derived(!!rec && failedFile === rec.file);
	onMount(() => (mounted = true));

	$effect(() => {
		const v = video;
		if (!v || hover) return;
		const io = new IntersectionObserver(
			([e]) => {
				if (e.isIntersecting) void v.play().catch(() => {});
				else v.pause();
			},
			{ threshold: 0.35 }
		);
		io.observe(v);
		return () => io.disconnect();
	});

	const play = () => void video?.play().catch(() => {});
	const stop = () => {
		if (!video) return;
		video.pause();
		video.currentTime = 0;
	};
</script>

<div
	class="relative aspect-[16/10] overflow-hidden bg-[#11161c] {cls}"
	role="presentation"
	onpointerenter={hover ? play : undefined}
	onpointerleave={hover ? stop : undefined}
>
	{#if rec && mounted && !failed}
		<video
			bind:this={video}
			src="..{rec.file}"
			poster="..{rec.poster}"
			onerror={() => (failedFile = rec.file)}
			muted
			loop
			playsinline
			preload={hover ? 'none' : 'metadata'}
			class="absolute inset-0 size-full object-cover"
		></video>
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
	{:else if !rec}
		<span class="absolute inset-0 grid place-items-center text-[12px] text-white/50">녹화 전</span>
	{:else if failed}
		<span class="absolute inset-0 grid place-items-center text-[12px] text-white/50">녹화 파일이 이 컴퓨터에 없음</span>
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
		font: 500 11px/1.3 system-ui, sans-serif;
		color: #11161c;
		background: #fff;
		white-space: nowrap;
	}
</style>
