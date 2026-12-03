<script lang="ts">
	// 내 취향: what Claude believes about the owner's taste (confirm, reject or rewrite), the owner's
	// own statements, and likes/dislikes counted by tag and reason. Same behaviour as
	// board/Taste.svelte, in shadcn parts.
	import Plus from '@lucide/svelte/icons/plus';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import { Textarea } from '#lib/components/ui/textarea/index.js';
	import * as ToggleGroup from '#lib/components/ui/toggle-group/index.js';
	import { boardElements, studies } from '../board/studies.js';
	import type { BoardStore } from '../board/store.svelte.js';
	import { tasteStatements } from '../board/taste.js';
	import { deviceKo, roleKo, topicKo, type TasteVerdict } from '../board/types.js';
	import NoteArea from './NoteArea.svelte';

	type Props = { board: BoardStore };
	let { board }: Props = $props();

	const ordered = [...tasteStatements].sort(
		(a, b) => (a.basis === 'guess' ? 0 : 1) - (b.basis === 'guess' ? 0 : 1)
	);
	const verdictKo: Record<NonNullable<TasteVerdict['verdict']>, string> = {
		yes: '맞음',
		no: '아님',
		edit: '고쳐 쓰기'
	};
	const verdicts = ['yes', 'no', 'edit'] as const;
	const own = $derived(
		Object.entries(board.state.taste)
			.filter(([k]) => k.startsWith('own-'))
			.sort(([a], [b]) => Number(a.slice(4)) - Number(b.slice(4)))
	);
	const saveText = (tid: string) => (text: string) => board.send({ op: 'taste', id: tid, patch: { text } });
	function setVerdict(id: string, v: string) {
		if (!v) return;
		void board.send({ op: 'taste', id, patch: { verdict: v as 'yes' | 'no' | 'edit' } });
	}

	let added = $state('');
	async function add(e: SubmitEvent) {
		e.preventDefault();
		if (!added.trim()) return;
		if (await board.send({ op: 'taste.add', text: added.trim() })) added = '';
	}

	type Tally = { key: string; label: string; up: number; down: number };
	const tallies = $derived.by(() => {
		const groups: Record<'device' | 'role' | 'topic' | 'reason', Map<string, Tally>> = {
			device: new Map(),
			role: new Map(),
			topic: new Map(),
			reason: new Map()
		};
		const bump = (g: Map<string, Tally>, key: string, label: string, like: number) => {
			const t = g.get(key) ?? { key, label, up: 0, down: 0 };
			if (like > 0) t.up++;
			else t.down++;
			g.set(key, t);
		};
		for (const e of boardElements) {
			const it = board.item(e.id);
			if (!it.like) continue;
			e.device.forEach((d) => bump(groups.device, d, deviceKo[d], it.like!));
			bump(groups.role, e.role, roleKo[e.role], it.like);
			bump(groups.topic, e.topic, topicKo[e.topic], it.like);
			(it.reasons ?? []).forEach((r) => bump(groups.reason, r, r, it.like!));
		}
		for (const s of studies) {
			const it = board.item(s.slug);
			if (it.like) (it.reasons ?? []).forEach((r) => bump(groups.reason, r, r, it.like!));
		}
		const sorted = (g: Map<string, Tally>) => [...g.values()].sort((a, b) => b.up + b.down - (a.up + a.down));
		return [
			{ title: '장치', rows: sorted(groups.device) },
			{ title: '쓰임', rows: sorted(groups.role) },
			{ title: '주제', rows: sorted(groups.topic) },
			{ title: '이유', rows: sorted(groups.reason) }
		];
	});
	const maxCount = $derived(Math.max(1, ...tallies.flatMap((g) => g.rows.map((r) => Math.max(r.up, r.down)))));
</script>

<div class="mx-auto grid max-w-3xl gap-8 px-4 py-6">
	<section class="grid gap-3" aria-labelledby="ts-h">
		<div>
			<h2 id="ts-h" class="text-base font-semibold">Claude가 이해한 취향</h2>
			<p class="text-[13px] text-muted-foreground">문장마다 맞는지 골라 주세요. Claude의 추정이 위, 직접 말한 것을 옮긴 문장이 아래.</p>
		</div>
		{#each ordered as s (s.id)}
			{@const v = board.state.taste[s.id] ?? {}}
			<Card.Root class="gap-2 py-3 shadow-none {s.basis === 'guess' ? 'bg-brand-soft/60' : ''}">
				<Card.Content class="grid gap-2 px-4">
					<div class="flex flex-wrap items-center gap-2">
						<Badge variant={s.basis === 'guess' ? 'secondary' : 'outline'} class="rounded-md"
							>{s.basis === 'guess' ? 'Claude의 추정' : '직접 말함'}</Badge
						>
						{#if s.from}<span class="text-xs text-muted-foreground">{s.from}</span>{/if}
					</div>
					<p class="text-sm leading-relaxed">{s.text}</p>
					<ToggleGroup.Root
						type="single"
						variant="outline"
						size="sm"
						class="justify-start"
						aria-label="{s.id} 판정"
						bind:value={() => v.verdict ?? '', (x) => setVerdict(s.id, x)}
					>
						{#each verdicts as k (k)}
							<ToggleGroup.Item value={k} class="h-8 px-3 text-[13px] data-[state=on]:bg-foreground data-[state=on]:text-background"
								>{verdictKo[k]}</ToggleGroup.Item
							>
						{/each}
					</ToggleGroup.Root>
					{#if v.verdict === 'edit'}
						<NoteArea value={v.text ?? ''} draftKey="taste:{s.id}" label="{s.id} 고쳐 쓴 문장" placeholder="고쳐 쓴 문장" onsave={saveText(s.id)} />
					{/if}
				</Card.Content>
			</Card.Root>
		{/each}
	</section>

	<section class="grid gap-3" aria-labelledby="own-h">
		<h2 id="own-h" class="text-base font-semibold">내가 더한 문장</h2>
		{#each own as [id, v] (id)}
			<NoteArea value={v.text ?? ''} draftKey="taste:{id}" label="{id} 문장" placeholder="문장" onsave={saveText(id)} />
		{/each}
		<form class="grid grid-cols-[1fr_auto] items-start gap-2 max-sm:grid-cols-1" onsubmit={add}>
			<Textarea
				bind:value={added}
				rows={2}
				maxlength={4000}
				aria-label="더할 취향 문장"
				placeholder="예: 화면이 처음 열릴 때 글보다 그림이 먼저 보이면 좋다."
				class="text-[13px] md:text-[13px]"
			/>
			<Button type="submit" size="sm" disabled={!added.trim()}><Plus />문장 더하기</Button>
		</form>
	</section>

	<section class="grid gap-3" aria-labelledby="tally-h">
		<h2 id="tally-h" class="text-base font-semibold">좋아요·싫어요 집계</h2>
		{#if tallies.every((g) => g.rows.length === 0)}
			<p class="text-[13px] text-muted-foreground">아직 좋아요·싫어요를 누른 요소가 없다.</p>
		{:else}
			<div class="grid grid-cols-2 gap-4 max-sm:grid-cols-1">
				{#each tallies as g (g.title)}
					{#if g.rows.length}
						<Card.Root class="gap-2 py-3 shadow-none">
							<Card.Header class="px-4"><Card.Title class="text-[13px]">{g.title}</Card.Title></Card.Header>
							<Card.Content class="grid gap-1.5 px-4">
								{#each g.rows as r (r.key)}
									<div class="grid grid-cols-[72px_1fr_auto] items-center gap-2 text-xs">
										<span class="truncate">{r.label}</span>
										<span class="grid gap-0.5" aria-hidden="true">
											<span class="block h-1.5 rounded-full bg-brand" style:width="{(r.up / maxCount) * 100}%"></span>
											<span class="block h-1.5 rounded-full bg-muted-foreground/60" style:width="{(r.down / maxCount) * 100}%"></span>
										</span>
										<span class="text-muted-foreground tabular-nums">{r.up} 좋아요 / {r.down} 싫어요</span>
									</div>
								{/each}
							</Card.Content>
						</Card.Root>
					{/if}
				{/each}
			</div>
		{/if}
	</section>
</div>
