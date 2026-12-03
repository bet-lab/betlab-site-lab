<script lang="ts">
	// 시안별: one Card per study — its full-scroll recording, its elements in scroll order, and the
	// owner's verdict on the study as a whole (keyed by the slug). Revisions sit under the original.
	import { onMount } from 'svelte';
	import ExternalLink from '@lucide/svelte/icons/external-link';
	import Play from '@lucide/svelte/icons/play';
	import Send from '@lucide/svelte/icons/send';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import type { BoardStore } from '../board/store.svelte.js';
	import { studies, type BoardEl } from '../board/studies.js';
	import { toggleBasket, ui } from '../board/ui.svelte.js';
	import { ROOT } from '../board-v2/model.js';
	import Tile from './Tile.svelte';
	import Verdict from './Verdict.svelte';

	type Props = { board: BoardStore; elsByStudy: Record<string, BoardEl[]>; onopen: (id: string) => void };
	let { board, elsByStudy, onopen }: Props = $props();

	let mounted = $state(false);
	onMount(() => (mounted = true));
	let playing = $state<string[]>([]);
	let noRecording = $state<string[]>([]);
</script>

<div class="grid gap-3 px-4 py-4 sm:px-5">
	{#each studies as s (s.slug)}
		{@const els = [...(elsByStudy[s.slug] ?? [])].sort((a, b) => a.at - b.at)}
		{@const inBasket = ui.basket.includes(s.slug)}
		<Card.Root class="gap-3 py-3 shadow-none {s.revises ? 'ml-6 bg-muted/30 max-sm:ml-3' : ''}">
			<Card.Header class="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 px-4">
				<Card.Title class="text-sm"><span class="mr-1.5 tabular-nums">{s.label}</span>{s.nameKo}</Card.Title>
				<Card.Description class="text-xs">{s.round}차 · {s.name}</Card.Description>
			</Card.Header>
			<Card.Content class="grid grid-cols-[240px_minmax(0,1fr)_300px] gap-4 px-4 max-lg:grid-cols-[200px_minmax(0,1fr)] max-sm:grid-cols-1">
				<div>
					{#if playing.includes(s.slug)}
						<!-- svelte-ignore a11y_media_has_caption -->
						<video
							src="{ROOT}k/media/{s.slug}.mp4"
							poster="{ROOT}k/media/{s.slug}.jpg"
							controls
							autoplay
							muted
							playsinline
							class="aspect-[16/10] w-full rounded-md bg-black object-cover"
						></video>
					{:else if mounted && !noRecording.includes(s.slug)}
						<button
							type="button"
							class="relative block aspect-[16/10] w-full overflow-hidden rounded-md bg-muted outline-none focus-visible:ring-2 focus-visible:ring-foreground"
							onclick={() => (playing = [...playing, s.slug])}
							aria-label="{s.label} 전체 스크롤 녹화 재생"
						>
							<img
								src="{ROOT}k/media/{s.slug}.jpg"
								alt=""
								loading="lazy"
								class="size-full object-cover"
								onerror={() => (noRecording = [...noRecording, s.slug])}
							/>
							<span class="absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-md bg-black/65 px-2 py-0.5 text-xs text-white"
								><Play class="size-3" />녹화</span
							>
						</button>
					{:else}
						<div class="grid aspect-[16/10] place-items-center rounded-md bg-muted text-xs text-muted-foreground">녹화 없음</div>
					{/if}
				</div>
				<div class="flex gap-2 overflow-x-auto pb-1 max-lg:col-span-2 max-lg:row-start-2 max-sm:col-span-1 max-sm:row-start-auto" aria-label="{s.label}의 요소">
					{#each els as e (e.id)}
						<div class="w-36 shrink-0">
							<Tile el={e} item={board.item(e.id)} inBasket={ui.basket.includes(e.id)} mini onpick={() => onopen(e.id)} />
							<p class="mt-1 line-clamp-2 text-xs leading-snug"><b class="mr-1 font-semibold tabular-nums">{e.handle}</b>{e.title}</p>
						</div>
					{:else}
						<p class="text-xs text-muted-foreground">요소 없음</p>
					{/each}
				</div>
				<div class="grid content-start gap-2">
					<Verdict {board} id={s.slug} name={s.label} hints={false} />
					<div class="grid grid-cols-2 gap-2">
						<Button variant="outline" size="sm" href="{ROOT}{s.slug}/" data-sveltekit-reload><ExternalLink />직접 열기</Button>
						<Button variant={inBasket ? 'secondary' : 'outline'} size="sm" aria-pressed={inBasket} onclick={() => toggleBasket(s.slug)}
							><Send />{inBasket ? '담김' : '요청에 담기'}</Button
						>
					</div>
				</div>
			</Card.Content>
		</Card.Root>
	{/each}
</div>
