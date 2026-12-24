<script lang="ts">
	// The study picked on the 시안 tab, whole: its picture (to look through, or play), its page at a glance, the scene it
	// shows by name (to copy), what it is, where it goes, its versions, the pages below it, its elements and its other scenes.
	import { tick, untrack } from 'svelte';
	import Columns2 from '@lucide/svelte/icons/columns-2';
	import ExternalLink from '@lucide/svelte/icons/external-link';
	import Play from '@lucide/svelte/icons/play';
	import ScrollText from '@lucide/svelte/icons/scroll-text';
	import Send from '@lucide/svelte/icons/send';
	import Waves from '@lucide/svelte/icons/audio-waveform';
	import { Button } from '#lib/components/ui/button/index.js';
	import CopyLink from '#lib/hub/CopyLink.svelte';
	import { rowOn } from '#lib/hub/row.js';
	import { cn } from '#lib/utils.js';
	import { dayKo, familiesOf, studyName, whole, type Family, type Version } from '../families.js';
	import type { BoardStore } from '../store.svelte.js';
	import { ROOT } from '../data.js';
	import { elementById, project, type BoardEl } from '../studies.js';
	import { bucketKo, type Bucket } from '../types.js';
	import { toggleBasket, ui } from '../ui.svelte.js';
	import SceneRows from '../../compare/SceneRows.svelte';
	import { lengthOf, sceneAt, scenesOf } from '../../compare/scenes.js';
	import { effective } from '../facets.js';
	import { onePress } from './held.js';
	import Look from './Look.svelte';
	import { elementNamed, sceneNamed } from '../named.js';
	import { FRAMES, REC, drawn, frameAt, frameStyle, middleOf, scrolledAt, shareOf } from '../strip.js';
	import Tile from './Tile.svelte';
	import Verdict from './Verdict.svelte';

	type Props = {
		board: BoardStore;
		family: Family;
		version: Version;
		els: BoardEl[];
		onpick: (slug: string) => void;
		onopen: (id: string) => void;
		onflow: (slug: string) => void;
		/** Side by side with another of its versions, at the place its recording stands at (a share of its length). */
		oncompare: (slug: string, at: number) => void;
		onspec?: (slug: string) => void;
		/** Keys act on it now: show them. */
		hints?: boolean;
		/** One of its buckets was pressed here. */
		onbucket?: (slug: string, b: Bucket) => void;
		onleave?: () => void;
		/** The live view stands over the tab: the recording stops. */
		covered?: boolean;
		/** How far down its page (in screens) the address asks for: the recording stands there. */
		at?: number;
	};
	let { board, family: f, version: v, els, onpick, onopen, onflow, oncompare, onspec, hints = false, onbucket, onleave, covered = false, at }: Props = $props();

	let frame = $state(-1);
	/** The study whose recording is open: played, or standing at a scene asked for. */
	let playing = $state('');
	let stands = $state(false);
	/** Where that is, as a share of its length. */
	let share = $state(0);
	/** Not at its place yet: the strip's moment stands in. */
	let late = $state(false);
	let video = $state<HTMLVideoElement>();
	let top = $state<HTMLElement>();
	$effect(() => {
		if (covered) video?.pause();
	});
	/** Scrolled out of the panel: it does not play on unseen (taken out of the page by whoever watches it, it does). */
	let unseen = false;
	$effect(() => {
		const v = video as (HTMLVideoElement & { webkitPresentationMode?: string }) | undefined;
		if (!v) return;
		const apart = () => document.fullscreenElement === v || document.pictureInPictureElement === v || (v.webkitPresentationMode ?? 'inline') !== 'inline';
		let inside = true;
		const look = () => {
			unseen = !inside && !apart();
			if (unseen) v.pause();
		};
		const io = new IntersectionObserver((seen) => {
			inside = seen.at(-1)!.isIntersecting;
			look();
		});
		io.observe(v);
		// (its own window closed: it is as far out of the panel as before, and nothing else says so)
		const closed = ['leavepictureinpicture', 'webkitpresentationmodechanged'];
		for (const e of closed) v.addEventListener(e, look);
		return () => {
			io.disconnect();
			for (const e of closed) v.removeEventListener(e, look);
			unseen = false;
		};
	});
	// (the board read again gives the same study as a new object: only another slug is another study)
	const slug = $derived(v.slug);
	$effect(() => {
		// Another study: its picture, not the last one's place in the page; or the place asked for.
		frame = -1;
		playing = '';
		const length = lengthOf(slug);
		if (at !== undefined && length) untrack(() => go(shareOf(Math.min(1, at / length)), false));
	});
	const clip = $derived(`${ROOT}k/media/${slug}.mp4`);
	/** Its first picture, made with it: where that is, the recording is. */
	const poster = $derived(`${ROOT}k/media/${slug}.jpg`);
	const strip = $derived(`${ROOT}k/media/${slug}.strip.jpg`);
	/** What could not be read: of a study not recorded yet, or whose twelve moments have not been made. */
	let missing = $state<Record<string, boolean>>({});
	$effect(() => {
		for (const url of [poster, strip]) {
			const img = new Image();
			img.onerror = () => (missing[url] = true);
			img.src = url;
		}
	});
	const recorded = $derived(!missing[poster] && !missing[clip]);
	const moments = $derived(recorded && !missing[strip]);
	const inBasket = $derived(ui.basket.includes(v.slug));
	const settled = $derived(project.settled?.slug === v.slug ? project.settled : undefined);
	const bucketOf = (slug: string) => board.item(slug).bucket;
	const said = $derived(v.story || v.line);
	const basis = $derived(v.basis ? familiesOf(project).flatMap((x) => x.versions).find((x) => x.slug === v.basis) : undefined);
	const placed = $derived.by(() => {
		const on = slug;
		return (b: Bucket) => onbucket?.(on, b);
	});
	/** The recording open at a share of its length: it plays on from there, or stands. */
	function go(to: number, on = true) {
		playing = slug;
		stands = !on;
		share = to;
		late = to > 0;
		requestAnimationFrame(() => {
			if (!video) return;
			video.currentTime = to * REC.length;
			if (!on) return video.pause();
			// (pressed on the strip below it, which may be all of it that is in sight)
			video.scrollIntoView({ block: 'nearest' });
			void video.play().catch(() => {});
		});
	}
	/** From where it stands. The one pressed goes: the keyboard goes on with the recording's own controls. */
	async function playOn(e: MouseEvent) {
		const had = document.activeElement === e.currentTarget;
		stands = false;
		void video?.play().catch(() => {});
		await tick();
		if (had) video?.focus({ preventScroll: true });
	}
	function there(v: HTMLVideoElement) {
		share = v.currentTime / REC.length;
		drawn(v, () => (late = v.seeking));
	}
	/** Play from what the moment pressed shows; from the start when it is none of them (-1). */
	const playFrom = (i: number) => go(i < 0 ? 0 : middleOf(i));
	/** It stands while the pointer is at the name of its scene, and goes on after unless that was copied or the live view has come over it. */
	let held = false;
	function hold() {
		held = !!video && !video.paused;
		video?.pause();
	}
	function letGo() {
		if (held && !covered && !unseen) void video?.play().catch(() => {});
		held = false;
	}
	function stay(e: MouseEvent) {
		if (!(e.target as Element).closest('[data-copy-link]')) return;
		// (a finger has left it by now, and it goes on)
		video?.pause();
		held = false;
	}

	const scenes = $derived(scenesOf(slug));
	/** The scene of the picture shown: where the recording is, the moment pointed at, or how the page opens. */
	const scene = $derived(recorded ? sceneAt(slug, scrolledAt(playing === slug ? share : frame < 0 ? 0 : middleOf(frame))) : undefined);
	/** Those that are no element of this version, on the board or discarded. */
	const others = $derived(scenes.filter((s) => elementById.get(s.id)?.study !== slug));
</script>

{#snippet head(text: string, n?: number)}
	<h3 class="text-xs text-muted-foreground">{text}{#if n !== undefined}<span class="ml-1 tabular-nums">{n}</span>{/if}</h3>
{/snippet}

{#snippet plays()}
	<span class="absolute right-2 bottom-2 inline-flex items-center gap-1 rounded-md bg-black/65 px-2 py-0.5 text-xs text-white"><Play class="size-3" />녹화</span>
{/snippet}

<div class="grid gap-4 p-4" data-note-host data-study-panel={v.slug}>
	<div bind:this={top} class="grid scroll-mt-4 gap-1.5">
		{#if playing === v.slug}
			<div class="relative">
				<!-- svelte-ignore a11y_media_has_caption -->
				<video
					bind:this={video}
					src={clip}
					{poster}
					controls={!stands}
					muted
					playsinline
					class="block aspect-video w-full scroll-mt-4 rounded-md bg-black"
					ontimeupdate={(e) => !late && (share = e.currentTarget.currentTime / REC.length)}
					onseeked={(e) => there(e.currentTarget)}
					onerror={() => {
						missing[clip] = true;
						playing = '';
					}}
				></video>
				{#if late && moments}<span class="pointer-events-none absolute inset-0 rounded-md" style={frameStyle(`${ROOT}k/media/${slug}.strip-wide.jpg`, frameAt(share))} data-stand-in></span>{/if}
				{#if stands}
					<button
						type="button"
						class="absolute inset-0 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-foreground focus-visible:ring-offset-2"
						onclick={playOn}
						aria-label="{v.label} 녹화를 여기부터 재생">{@render plays()}</button
					>
				{/if}
			</div>
		{:else if !recorded}
			<div class="relative">
				<Look slug={v.slug} wide />
				{#if missing[clip]}<span class="absolute right-2 bottom-2 rounded-md bg-black/65 px-2 py-0.5 text-xs text-white">녹화 없음</span>{/if}
			</div>
		{:else}
			<button
				type="button"
				class="relative block w-full rounded-md outline-none focus-visible:ring-2 focus-visible:ring-foreground focus-visible:ring-offset-2"
				onclick={() => playFrom(moments ? frame : -1)}
				aria-label="{v.label} 전체 스크롤 녹화 재생"
			>
				<Look slug={v.slug} wide bind:frame />
				{@render plays()}
			</button>
		{/if}
		{#if moments}
			<!-- The page at a glance: twelve moments, top to bottom. -->
			<div class="grid grid-cols-6 gap-1" role="group" aria-label="{v.label} 한눈에: 누른 곳부터 재생">
				{#each { length: FRAMES } as _, i (i)}
					<button
						type="button"
						class={cn('aspect-video rounded-[3px] bg-muted outline-none focus-visible:ring-2 focus-visible:ring-foreground', frame === i && 'ring-2 ring-foreground')}
						style={frameStyle(strip, i)}
						aria-label="{i + 1}번째 장면부터 재생"
						onpointerenter={() => (frame = i)}
						onpointerleave={() => (frame = -1)}
						onclick={() => playFrom(i)}
					></button>
				{/each}
			</div>
		{/if}
		{#if scene}
			<!-- (as tall as the longest of its names: what is below stays where it is) -->
			<div class="flex min-h-10 items-start gap-2" onpointerenter={hold} onpointerleave={letGo} onclickcapture={stay} role="presentation" data-scene-shown={scene.id}>
				<!-- (of a moment only pointed at, the name alone: it goes as the pointer leaves for it) -->
				<CopyLink look="chip" {...sceneNamed(slug, scene)} class={cn('shrink-0', playing !== slug && frame >= 0 && '[&_button]:bg-transparent [&_svg]:invisible')} />
				<p class="pt-1 text-[13px] leading-[18px] text-balance">{whole(scene.title)}</p>
			</div>
		{/if}
	</div>

	<div class="grid gap-1">
		<div class="flex items-start justify-between gap-2">
			<h2 class="text-base leading-snug text-balance"><b class="mr-1.5 font-semibold tabular-nums">{v.label}</b>{whole(f.title)}</h2>
			<CopyLink name={studyName(project, v.slug)} href="?v=studies&s={encodeURIComponent(v.slug)}" class="-mt-0.5 -mr-2 shrink-0 justify-end" />
		</div>
		<p class="text-xs text-muted-foreground">
			{dayKo(v.made)} · {v.round}차{#if v.about}, {v.about}{/if}
		</p>
		{#if basis}<p class="text-xs text-muted-foreground">바탕이 된 시안 <button type="button" class="inline-block rounded-sm leading-6 text-foreground underline decoration-foreground/25 underline-offset-4 outline-none hover:decoration-foreground focus-visible:ring-2 focus-visible:ring-foreground" onclick={() => onpick(basis.slug)} data-basis={basis.slug}>{basis.label}</button></p>{/if}
		{#if settled}<p class="text-xs font-medium text-brand" data-settled>정한 시안 · {dayKo(settled.on)}</p>{/if}
		<p class="mt-1 text-[13px] leading-relaxed text-pretty">{whole(said)}</p>
	</div>

	<div class="grid gap-1.5">
		<div class={cn('grid gap-1.5', els.length ? 'grid-cols-[auto_minmax(0,1fr)_auto]' : 'grid-cols-2')}>
			<Button variant="outline" size="sm" class="h-8 px-2 text-[13px]" onclick={() => oncompare(v.slug, playing === slug ? share : 0)} data-compare-study={v.slug}><Columns2 />나란히</Button>
			<Button variant="outline" size="sm" class="h-8 px-2 text-[13px]" href="{ROOT}{v.slug}/" target="_blank" rel="noopener"><ExternalLink />새 탭에서 열기</Button>
			{#if els.length}<Button variant="outline" size="sm" class="h-8 px-2 text-[13px]" onclick={() => onflow(v.slug)} data-flow-study={v.slug}><Waves />흐름 보기</Button>{/if}
		</div>
		<div class="-ml-2 flex flex-wrap">
			{#if onspec}<Button variant="ghost" size="sm" class="h-7 px-2 text-xs text-muted-foreground" onclick={() => onspec(v.slug)} data-spec-study={v.slug}><ScrollText />스펙</Button>{/if}
			<Button variant="ghost" size="sm" class="h-7 px-2 text-xs text-muted-foreground" aria-pressed={inBasket} onkeydown={onePress} onclick={() => toggleBasket(v.slug)}><Send />{inBasket ? '요청에 담김' : '요청에 담기'}</Button>
		</div>
	</div>

	<Verdict {board} id={v.slug} name={v.label} kind="study" {hints} onbucket={placed} {onleave} />

	{#if f.versions.length > 1}
		<section class="grid gap-1.5">
			{@render head('판', f.versions.length)}
			<ol class="-mx-2 grid" data-versions>
				{#each [...f.versions].reverse() as x (x.slug)}
					{@const b = bucketOf(x.slug)}
					<li>
						<button
							type="button"
							class={cn('grid w-full grid-cols-[72px_minmax(0,1fr)] gap-2.5 rounded-md p-2 text-left outline-none hover:bg-muted/70 focus-visible:ring-2 focus-visible:ring-foreground', x.slug === v.slug && rowOn)}
							aria-current={x.slug === v.slug ? 'true' : undefined}
							onclick={() => onpick(x.slug)}
							data-version={x.slug}
						>
							<Look slug={x.slug} class="self-start rounded-[4px]" />
							<span class="grid content-start gap-0.5">
								<span class="flex flex-wrap items-baseline gap-x-2 text-[13px] leading-tight">
									<b class="font-semibold tabular-nums">{x.label}</b>
									<span class="text-xs text-muted-foreground">{dayKo(x.made)}</span>
									{#if b}<span class="ml-auto text-xs text-muted-foreground">{bucketKo[b]}</span>{/if}
								</span>
								{#if x.slug !== v.slug || x.line !== said}<span class="text-xs leading-snug text-pretty text-muted-foreground">{whole(x.line)}</span>{/if}
							</span>
						</button>
					</li>
				{/each}
			</ol>
		</section>
	{/if}

	{#if v.pages.length}
		<section class="grid gap-1.5">
			{@render head('속 페이지', v.pages.length)}
			<ul class="flex flex-wrap gap-x-3 text-[13px] leading-6" data-pages>
				{#each v.pages as p (p.path)}
					<li><a href="{ROOT}{v.slug}/{p.path}/" target="_blank" rel="noopener" class="inline-block rounded-sm underline decoration-foreground/25 underline-offset-4 outline-none hover:decoration-foreground focus-visible:ring-2 focus-visible:ring-foreground">{p.name}</a></li>
				{/each}
			</ul>
		</section>
	{/if}

	{#if els.length}
		<section class="grid gap-1.5">
			{@render head('요소', els.length)}
			<div class="grid grid-cols-3 gap-1.5" aria-label="{v.label}의 요소">
				{#each els as e (e.id)}
					{@const eff = effective(board, e)}
					<div class="min-w-0">
						<div class="relative">
							<Tile el={e} item={board.item(e.id)} inBasket={ui.basket.includes(e.id)} bucket={eff.bucket} inherited={eff.inherited} mini opens numbered={false} onpick={() => onopen(e.id)} />
							<CopyLink look="tag" {...elementNamed(e)} class="absolute bottom-1 left-1" />
						</div>
						<p class="mt-1 text-xs leading-snug text-balance text-muted-foreground">{whole(e.title)}</p>
					</div>
				{/each}
			</div>
		</section>
	{/if}

	{#if others.length}
		<section class="grid gap-1.5">
			{@render head(els.length ? '그 밖의 장면' : '장면', others.length)}
			<SceneRows
				{slug}
				scenes={others}
				now={scene?.id}
				bare={els.length > 0}
				ongo={(s) => {
					go(shareOf(s.at), false);
					top?.scrollIntoView({ block: 'nearest' });
				}}
			/>
		</section>
	{/if}
</div>
