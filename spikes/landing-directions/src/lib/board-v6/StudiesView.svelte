<script lang="ts">
	// Board v6 (from v5) 시안 tab (the first step): one Card per study — its recording, its elements in scroll
	// order, and where the study goes (its elements follow it). "흐름 보기" opens the study live
	// from the top, ready to play. Revisions sit under the original.
	import { onMount } from 'svelte';
	import ExternalLink from '@lucide/svelte/icons/external-link';
	import Play from '@lucide/svelte/icons/play';
	import Waves from '@lucide/svelte/icons/audio-waveform';
	import ScrollText from '@lucide/svelte/icons/scroll-text';
	import { Checkbox } from '#lib/components/ui/checkbox/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import Send from '@lucide/svelte/icons/send';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import type { BoardStore } from '../board/store.svelte.js';
	import { studies, type BoardEl } from '../board/studies.js';
	import { toggleBasket, ui } from '../board/ui.svelte.js';
	import { ROOT } from '../board-v2/model.js';
	import Tile from './Tile.svelte';
	import Verdict from './Verdict.svelte';

	import { effective } from './facets.js';

	type Props = {
		board: BoardStore;
		elsByStudy: Record<string, BoardEl[]>;
		onopen: (id: string) => void;
		/** Open the study live at the top (and play it through). */
		onflow: (slug: string) => void;
		/** Open the study's spec on the 스펙 tab (a quiet link at the title row's right end). */
		onspec?: (slug: string) => void;
	};
	let { board, elsByStudy, onopen, onflow, onspec }: Props = $props();
	let undecidedOnly = $state(false);
	const shownStudies = $derived(undecidedOnly ? studies.filter((s) => !board.item(s.slug).bucket) : studies);

	let mounted = $state(false);
	onMount(() => (mounted = true));
	let playing = $state<string[]>([]);
	let noRecording = $state<string[]>([]);
</script>

{#snippet actions(slug: string, n: number, inBasket: boolean)}
	<Button variant="outline" size="sm" onclick={() => onflow(slug)} disabled={!n} data-flow-study={slug}><Waves />흐름 보기</Button>
	<Button variant="outline" size="sm" href="{ROOT}{slug}/" target="_blank" rel="noopener"><ExternalLink />직접 열기</Button>
	<Button variant={inBasket ? 'secondary' : 'outline'} size="sm" aria-pressed={inBasket} onclick={() => toggleBasket(slug)}
		><Send />{inBasket ? '요청에 담김' : '요청에 담기'}</Button
	>
{/snippet}

<div class="grid gap-3 px-4 py-3 sm:px-5">
	<div class="flex flex-wrap items-center gap-x-4 gap-y-1">
		<p class="text-xs text-muted-foreground">
			시안마다 어디에 쓸지 고르면 그 시안의 요소가 따라간다. 요소 하나만 다르게 두려면 요소 탭에서 고른다.
		</p>
		<Label class="ml-auto text-[13px] font-normal"
			><Checkbox checked={undecidedOnly} onCheckedChange={(v) => (undecidedOnly = v === true)} data-undecided-only />안 정한 것만</Label
		>
	</div>
	{#each shownStudies as s (s.slug)}
		{@const els = [...(elsByStudy[s.slug] ?? [])].sort((a, b) => a.at - b.at)}
		{@const inBasket = ui.basket.includes(s.slug)}
		<Card.Root class="gap-3 py-3 shadow-none {s.revises ? 'ml-6 bg-muted/30 max-sm:ml-3' : ''}">
			<Card.Header class="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 px-4">
				<Card.Title class="text-sm"><span class="mr-1.5 tabular-nums">{s.label}</span>{s.nameKo}</Card.Title>
				<Card.Description class="text-xs">{s.round}차 · {s.name}</Card.Description>
				{#if onspec}
					<Button variant="ghost" size="sm" class="-my-1 ml-auto h-7 self-center px-2 text-xs text-muted-foreground" onclick={() => onspec(s.slug)} data-spec-study={s.slug}><ScrollText />스펙</Button>
				{/if}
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
				<!-- Every element in view: the tiles wrap and share the row (a scrolling row hid 38 at 1440). -->
				<div
					class="grid grid-cols-[repeat(auto-fill,minmax(144px,1fr))] content-start gap-x-2 gap-y-3 max-lg:col-span-2 max-lg:row-start-2 max-sm:col-span-1 max-sm:row-start-auto"
					aria-label="{s.label}의 요소"
				>
					{#each els as e (e.id)}
						<div class="min-w-0">
							<Tile
								el={e}
								item={board.item(e.id)}
								inBasket={ui.basket.includes(e.id)}
								bucket={effective(board, e).bucket}
								inherited={effective(board, e).inherited}
								mini
								onpick={() => onopen(e.id)}
							/>
							<p class="mt-1 line-clamp-2 text-xs leading-snug"><b class="mr-1 font-semibold tabular-nums">{e.handle}</b>{e.title}</p>
						</div>
					{:else}
						<p class="text-xs text-muted-foreground">요소 없음</p>
					{/each}
				</div>
				<div class="grid content-start gap-2">
					<Verdict {board} id={s.slug} name={s.label} kind="study" hints={false} />
					<div class="grid grid-cols-3 gap-2 max-sm:grid-cols-2">{@render actions(s.slug, els.length, inBasket)}</div>
				</div>
			</Card.Content>
		</Card.Root>
	{:else}
		<p class="rounded-lg border border-dashed py-10 text-center text-sm text-muted-foreground">모든 시안을 정했다.</p>
	{/each}
</div>
