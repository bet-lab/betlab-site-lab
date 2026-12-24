<script lang="ts">
	// The board's 스펙 and 용어 사전 tabs. The board's tab row chooses `tab`; the board starts this view at
	// `place`, moves it there again on back and forward, and is the only writer of the URL, from what
	// `onplace` reports (SvelteKit's replaceState lands a tick late, so two writers would overwrite each other).
	// Draft v2 (throwaway spike) of the board's spec page. Changes from v1 (/specs-draft/): sections
	// read as sections (larger headings, rules, more space, a section bar); every motion step and
	// every effect plays a clip recorded from the study at that moment — effects with a dashed
	// outline where they show; the glossary shows each term twice: a shared demo that belongs to
	// this page, and the clips of where the studies use it. Clips are the spec's own recordings, so
	// they survive a study being changed or removed; "지금 시안에서 보기" is offered only while the
	// study page exists.
	import { onMount, tick, untrack } from 'svelte';
	import '#lib/specs-draft/fonts.js';
	import MonitorPlay from '@lucide/svelte/icons/monitor-play';
	import Search from '@lucide/svelte/icons/search';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import * as Popover from '#lib/components/ui/popover/index.js';
	import * as Tabs from '#lib/components/ui/tabs/index.js';
	import CopyLink from '#lib/hub/CopyLink.svelte';
	import { rowOn } from '#lib/hub/row.js';
	import { cn } from '#lib/utils.js';
	import { commandOf, keyBelongsElsewhere } from '#lib/board/view/keys.js';
	import { LONGEST_FIND } from '#lib/board/facets.js';
	import { ask, entryOf, finds } from '#lib/board/find.js';
	import { titleOf as titleOnBoard } from '#lib/board/families.js';
	import { elementById, project, studies, studyBySlug } from '#lib/board/studies.js';
	import { handleOf } from '#lib/board/types.js';
	import Clip from '#lib/specs-draft/Clip.svelte';
	import Demo from '#lib/specs-draft/Demo.svelte';
	import LiveDialog from '#lib/specs-draft/LiveDialog.svelte';
	import { Checkbox } from '#lib/components/ui/checkbox/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import { clipOf, clipSrc, studyBuilt, type ClipRec } from '#lib/specs-draft/clips.js';
	import { specs, studyProposedTerms } from '#lib/specs-draft/specs.js';
	import { termEntry } from '#lib/specs-draft/glossary.js';
	import { terms } from '#lib/specs-draft/terms.js';
	import { proposedTerms } from '#lib/specs-draft/terms-proposed.js';
	import { groupKo, type StudySpec, type Term, type TermGroup } from '#lib/specs-draft/types.js';

	type Place = { s: string; term: string };
	let {
		tab = $bindable('studies'),
		place,
		onplace,
		back
	}: {
		tab?: 'studies' | 'terms';
		/** Where to open (the study, and the term to show on the 용어 사전 tab). */
		place?: Place;
		/** Called with the study and the shown term whenever either changes. */
		onplace?: (p: Place) => void;
		/** A way back to the card that opened this spec (shown at the section bar's end). */
		back?: { label: string; go: () => void };
	} = $props();
	/** A term card shows this many of its other uses; the rest wait behind "+N" (a common term has 100). */
	const FOLD = 10;
	let unfolded = $state<string[]>([]);

	// Glossary terms first; a term proposed in a study file joins unless its id is already taken.
	const allTerms: Term[] = [...terms, ...proposedTerms];
	for (const t of studyProposedTerms) if (!allTerms.some((x) => x.id === t.id)) allTerms.push(t);
	const termById = new Map(allTerms.map((t) => [t.id, t]));
	const termFound = new Map(allTerms.map((t) => [t.id, termEntry(t)]));
	const groups = Object.keys(groupKo) as TermGroup[];
	const short = (t: Term) => t.en.replace(/\s*\(.*\)\s*$/, '');

	/** The board's label, or one read from the slug ("b3-cinematic-v3" → "B3 v3") before it is on the board. */
	const labelOf = (slug: string) => {
		const l = studyBySlug.get(slug)?.label;
		if (l) return l;
		const v = slug.match(/-v(\d+)$/)?.[1];
		return `${slug.split('-')[0].toUpperCase()}${v ? ` v${v}` : ''}`;
	};
	const compact = (s: string) => s.replace(/\s+/g, '');
	const titleOf = (slug: string) => titleOnBoard(project, slug) || '보드에 아직 없음';
	const fmt = (x: number) => (Math.round(x * 100) / 100).toString();

	const endOf = (s: StudySpec) => Math.max(1, ...s.sequence.map((st) => st.span?.[1] ?? 0));
	/** "B4-2" for a board element, "B4@2.7" for a moment, "B4 전체" for a step over the whole page. */
	function stepHandle(s: StudySpec, i: number) {
		const st = s.sequence[i];
		if (st.n) return handleOf(labelOf(s.study), st.n);
		if (st.span && st.span[0] === 0 && st.span[1] >= endOf(s)) return `${compact(labelOf(s.study))} 전체`;
		if (st.span) return `${compact(labelOf(s.study))}@${fmt(st.span[0])}`;
		return compact(labelOf(s.study));
	}
	const fxHandle = (s: StudySpec, i: number) => {
		const c = s.effects[i].clip;
		return c ? `${compact(labelOf(s.study))}@${fmt(c.at)}` : `${compact(labelOf(s.study))} 효과`;
	};

	type Where = 'sequence' | 'effects' | 'layout' | 'tech';
	const whereKo: Record<Where, string> = { sequence: '움직임', effects: '효과', layout: '구성', tech: '기술' };
	type Use = { study: string; where: Where; i: number; handle: string; clip?: ClipRec };

	/** Where every term is used: each motion step and each effect on its own (they have clips). */
	const uses = (() => {
		const m = new Map<string, Use[]>();
		const add = (id: string, u: Use) => {
			const list = m.get(id) ?? [];
			const same = (x: Use) =>
				x.study === u.study && x.where === u.where && (u.where === 'layout' || u.where === 'tech' || x.i === u.i);
			if (!list.some(same)) list.push(u);
			m.set(id, list);
		};
		for (const s of specs) {
			s.sequence.forEach((st, i) =>
				st.terms.forEach((id) =>
					add(id, { study: s.study, where: 'sequence', i, handle: stepHandle(s, i), clip: clipOf(s.study, `seq-${i}`) })
				)
			);
			s.effects.forEach((fx, i) =>
				fx.terms.forEach((id) =>
					add(id, { study: s.study, where: 'effects', i, handle: fxHandle(s, i), clip: clipOf(s.study, `fx-${i}`) })
				)
			);
			for (const w of ['layout', 'tech'] as const)
				s[w].forEach((x, i) =>
					x.terms.forEach((id) => add(id, { study: s.study, where: w, i, handle: `${compact(labelOf(s.study))} ${whereKo[w]}` }))
				);
		}
		return m;
	})();

	let cur = $state(specs[0].study);
	let lit = $state('');
	/** A term the address asks for that the glossary does not have: said at its top until one is opened or the tab is left. */
	let unknown = $state('');
	let group = $state<'all' | TermGroup>('all');
	let usedOnly = $state(false);
	let q = $state('');
	let live = $state<{ study: string; title: string; from: number; to?: number } | null>(null);
	let mainEl: HTMLElement | undefined = $state();
	let findEl = $state<HTMLInputElement | null>(null);
	let termEl = $state<HTMLInputElement | null>(null);
	/** Recordings are linked only in the browser (see Clip.svelte); covers that fail fall back. */
	let mounted = $state(false);
	let coverFailed = $state<string[]>([]);

	const spec = $derived(specs.find((s) => s.study === cur) ?? specs[0]);

	/** The study list in board order, as on the 시안 tab (each revision under its original); a study not
	 *  yet on the board comes last. */
	const boardOrder = new Map(studies.map((s, i) => [s.slug, i]));
	const rank = (slug: string) => boardOrder.get(slug) ?? studies.length;
	const railItems = [...specs].sort((a, b) => rank(a.study) - rank(b.study));
	let find = $state('');
	/** What a study answers to in the list's search: its label, both names, its round, its fonts. */
	const railFound = new Map(
		railItems.map((s) => {
			const b = studyBySlug.get(s.study);
			const names = [labelOf(s.study), compact(labelOf(s.study)), ...(b ? [`${b.round}차`] : []), ...s.fonts.map((f) => f.family)];
			return [s.study, entryOf({ names, text: [titleOf(s.study), b?.nameKo ?? '', b?.name ?? ''].join('\n') })];
		})
	);
	const shownRail = $derived.by(() => {
		const asked = ask(find);
		return railItems.filter((s) => finds(asked, railFound.get(s.study)!));
	});

	const shownTerms = $derived.by(() => {
		const asked = ask(q);
		return allTerms.filter(
			(t) =>
				(group === 'all' || t.group === group) &&
				(!usedOnly || uses.has(t.id)) &&
				finds(asked, termFound.get(t.id)!)
		);
	});
	const groupCount = (g: 'all' | TermGroup) =>
		allTerms.filter((t) => (g === 'all' || t.group === g) && (!usedOnly || uses.has(t.id))).length;

	// ── navigation ──
	async function flash(id: string) {
		lit = id;
		unknown = '';
		await tick();
		document.getElementById(id)?.scrollIntoView({ block: 'center', behavior: 'smooth' });
	}
	/** Shows a term's card; lifts the search and filters only when they hide it. */
	function openTerm(id: string) {
		tab = 'terms';
		// Opened here: the place-follow effect below need not bring it into view a second time.
		lastTab = 'terms';
		if (!shownTerms.some((t) => t.id === id)) {
			group = 'all';
			q = '';
			usedOnly = false;
		}
		void flash(id);
	}
	function openUse(u: Use) {
		tab = 'studies';
		cur = u.study;
		void flash(`${u.study}-${u.where}-${u.i}`);
	}
	function pickStudy(slug: string) {
		cur = slug;
		lit = '';
		mainEl?.scrollTo({ top: 0 });
	}
	function goSection(id: string) {
		document.getElementById(`sec-${id}`)?.scrollIntoView({ block: 'start', behavior: 'smooth' });
	}
	function watch(study: string, from: number, to: number | undefined, title: string) {
		live = { study, from, to, title };
	}

	onMount(() => {
		mounted = true;
		const s = place?.s;
		if (s && specs.some((x) => x.study === s)) cur = s;
		if (tab === 'terms') {
			const t = place?.term;
			if (t && termById.has(t)) void flash(t);
			else unknown = t ?? '';
		} else {
			// The list is long, so the chosen study can sit far down: bring it into view.
			void tick().then(() => document.querySelector('nav [data-cur]')?.scrollIntoView({ block: 'center' }));
		}
	});
	// Report the place (a lit study spot is not a term, so it reports none; one that is not there, the address goes on
	// asking for).
	$effect(() => {
		const p = { s: cur, term: lit && termById.has(lit) ? lit : unknown };
		if (mounted) untrack(() => onplace?.(p));
	});
	// Back and forward move the board's place while this view stays open: follow it. A place this view
	// reported itself comes back equal and changes nothing. The 용어 사전 is drawn anew each time its tab
	// opens, so coming back to it brings its term into view again.
	let lastTab = tab;
	$effect(() => {
		const s = place?.s ?? '';
		const term = place?.term ?? '';
		const onTerms = tab === 'terms';
		const entered = onTerms && lastTab !== 'terms';
		lastTab = tab;
		if (!mounted) return;
		untrack(() => {
			if (s && s !== cur && specs.some((x) => x.study === s)) {
				cur = s;
				lit = '';
				mainEl?.scrollTo({ top: 0 });
			}
			if (!onTerms) return void (unknown = '');
			if (term && termById.has(term)) {
				if (term !== lit || entered) openTerm(term);
				return;
			}
			unknown = term;
			if (termById.has(lit)) lit = '';
		});
	});

	// ── type specimens ──
	function weightList(w: string): number[] {
		const r = w.match(/(\d{3})\s*[–-]\s*(\d{3})/);
		if (r) {
			const out: number[] = [];
			for (let x = +r[1]; x <= +r[2]; x += 100) out.push(x);
			return out;
		}
		return (w.match(/\d{3}/g) ?? ['400']).map(Number);
	}
	const stretchOf = (axes?: string) => {
		const m = axes?.match(/wdth\s*(\d+)/);
		return m ? `${m[1]}%` : undefined;
	};

	// ── the sequence timeline: one lane per overlap ──
	function lanes(s: StudySpec) {
		const steps = s.sequence.map((st, i) => ({ st, i })).filter((x) => x.st.span);
		const end = endOf(s);
		const laneEnd: number[] = [];
		const placed = steps.map((x) => {
			const [a, b] = x.st.span!;
			let lane = laneEnd.findIndex((e) => e <= a + 1e-6);
			if (lane < 0) {
				lane = laneEnd.length;
				laneEnd.push(b);
			} else laneEnd[lane] = b;
			return { ...x, lane, a, b };
		});
		return { placed, end, count: Math.max(1, laneEnd.length) };
	}
	const tl = $derived(lanes(spec));

	const sections = [
		['motion', '움직임'],
		['effects', '효과'],
		['type', '서체'],
		['color', '색'],
		['layout', '구성'],
		['tech', '구현 기술'],
		['rules', '규칙']
	] as const;
</script>

{#snippet copyTerm(t: Term, look: 'button' | 'icon' = 'button', className = '')}
	<CopyLink {look} name="{t.ko}({short(t)})" href="?v=terms&term={encodeURIComponent(t.id)}" class={className} />
{/snippet}

{#snippet chip(id: string)}
	{@const t = termById.get(id)}
	{#if t}
		<Popover.Root>
			<Popover.Trigger>
				{#snippet child({ props })}
					<button
						{...props}
						class="inline-flex h-6 items-center gap-1 rounded-md border bg-background px-1.5 text-[12px] leading-none whitespace-nowrap hover:bg-accent data-[state=open]:border-foreground/40 data-[state=open]:bg-accent"
					>
						<span class="font-medium">{t.ko}</span>
						<span class="text-muted-foreground">{short(t)}</span>
					</button>
				{/snippet}
			</Popover.Trigger>
			<Popover.Content class="w-80 gap-0 overflow-hidden p-0" align="start">
				{#if t.demo}
					<Demo kind={t.demo} />
					<span class="px-3 pt-2 text-xs text-muted-foreground">공통 예시</span>
				{/if}
				<div class="grid gap-1.5 p-3 pt-1.5">
					<div class="flex items-baseline gap-2">
						<span class="text-[16px] font-semibold">{t.ko}</span>
						<span class="text-[13px] text-muted-foreground">{t.en}</span>
					</div>
					<p class="text-[13px] leading-relaxed">{t.def}</p>
					<div class="mt-1 flex gap-1.5">
						<Button variant="outline" size="sm" class="h-7 text-xs" onclick={() => openTerm(t.id)}>용어 사전에서 보기</Button>
						{@render copyTerm(t)}
					</div>
				</div>
			</Popover.Content>
		</Popover.Root>
	{/if}
{/snippet}

{#snippet chips(ids: string[])}
	{#if ids.length}
		<span class="flex flex-wrap gap-1">{#each ids as id (id)}{@render chip(id)}{/each}</span>
	{/if}
{/snippet}

{#snippet secHead(id: string, title: string, sub = '')}
	<div id="sec-{id}" class="flex scroll-mt-14 items-baseline gap-3 border-t-2 border-foreground pt-4">
		<h3 class="text-[20px] font-semibold tracking-tight">{title}</h3>
		{#if sub}<span class="text-[13px] text-muted-foreground">{sub}</span>{/if}
	</div>
{/snippet}

{#snippet clipMeta(rec: ClipRec | undefined, study: string, from: number, to: number | undefined, title: string)}
	<div class="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
		{#if rec}<span class="tabular-nums">{rec.captured.slice(5).replace('-', '.')} 기록</span>{/if}
		{#if studyBuilt.has(study)}
			<button class="inline-flex min-h-6 items-center gap-1 text-foreground underline-offset-4 hover:underline" onclick={() => watch(study, from, to, title)}
				><MonitorPlay class="size-3.5" />지금 시안에서 보기</button
			>
		{:else}
			<span>시안 페이지가 없어 기록만 남음</span>
		{/if}
	</div>
{/snippet}

{#snippet plainList(where: 'layout' | 'tech')}
	<ul class="grid gap-3">
		{#each spec[where] as x, i (i)}
			{@const key = `${spec.study}-${where}-${i}`}
			<li id={key} class={cn('grid gap-1.5 rounded-md px-2 py-1.5 transition-colors', lit === key && 'bg-brand-soft')}>
				<p class="text-[14px] leading-relaxed">{x.what}</p>
				{@render chips(x.terms)}
			</li>
		{/each}
	</ul>
{/snippet}

<svelte:window
	onkeydown={(e) => {
		if (e.defaultPrevented || keyBelongsElsewhere(e) || commandOf(e)?.k !== 'search') return;
		e.preventDefault();
		(tab === 'terms' ? termEl : findEl)?.focus();
	}}
/>

<LiveDialog bind:target={live} />

<div class="flex min-h-0 flex-1 flex-col" data-specs-view>
	<Tabs.Root bind:value={tab} class="flex min-h-0 flex-1 flex-col gap-0">

		<!-- ── 시안별 스펙 ── -->
		<Tabs.Content value="studies" class="m-0 flex min-h-0 flex-1 max-[900px]:flex-col">
			<nav class="w-60 shrink-0 overflow-y-auto border-r bg-muted/40 p-2 max-[900px]:w-auto max-[900px]:border-r-0 max-[900px]:border-b">
				<div class="relative mb-2">
					<Search class="pointer-events-none absolute top-1/2 left-2 size-4 -translate-y-1/2 text-muted-foreground" />
					<Input bind:ref={findEl} bind:value={find} type="search" maxlength={LONGEST_FIND} aria-label="시안 찾기" aria-keyshortcuts="/" placeholder="시안 찾기 (이름·제목·서체)" class="h-8 bg-background pl-7 text-[13px]" />
				</div>
				{#if !shownRail.length}
					<p class="px-1.5 py-2 text-[13px] text-muted-foreground">맞는 시안이 없습니다.</p>
				{/if}
				<ul class="grid gap-1 max-[900px]:flex max-[900px]:overflow-x-auto">
					{#each shownRail as s (s.study)}
						{@const cover = clipOf(s.study, 'seq-0')}
						<li class={cn('max-[900px]:shrink-0', studyBySlug.get(s.study)?.revises && 'ml-4 max-[900px]:ml-0')}>
							<Button
								variant="ghost"
								class={cn(
									'h-auto w-full justify-start gap-2.5 p-[5px] text-left font-normal hover:bg-accent',
									cur === s.study && rowOn
								)}
								onclick={() => pickStudy(s.study)}
								data-cur={cur === s.study ? '' : undefined}
							>
								{#if cover && mounted && !coverFailed.includes(s.study)}
									<img src={clipSrc(cover.poster)} alt="" class="h-9 w-14 shrink-0 object-cover" onerror={() => (coverFailed = [...coverFailed, s.study])} />
								{:else if elementById.has(`${s.study}:1`) && !coverFailed.includes(`${s.study}#board`)}
									<img
										src="../board/media/{s.study}-1.webp"
										alt=""
										class="h-9 w-14 shrink-0 object-cover"
										onerror={() => (coverFailed = [...coverFailed, `${s.study}#board`])}
									/>
								{:else}
									<span class="h-9 w-14 shrink-0 bg-muted"></span>
								{/if}
								<span class="grid min-w-0">
									<span class="text-[13px] font-semibold">{labelOf(s.study)}</span>
									<span class="truncate text-[12px] text-muted-foreground" title={titleOf(s.study)}>{titleOf(s.study)}</span>
								</span>
							</Button>
						</li>
					{/each}
				</ul>
			</nav>

			<div bind:this={mainEl} class="min-h-0 flex-1 overflow-y-auto">
				<!-- section bar -->
				<div class="sticky top-0 z-10 border-b bg-background">
					<div class="mx-auto flex max-w-[1180px] items-center gap-1 overflow-x-auto px-6 py-1.5 max-[600px]:px-4">
						<span class="mr-2 text-[13px] font-semibold whitespace-nowrap">{labelOf(spec.study)}</span>
						{#each sections as [id, name] (id)}
							<Button variant="ghost" size="sm" class="h-8 px-2 text-[13px] font-normal text-muted-foreground" onclick={() => goSection(id)}>{name}</Button>
						{/each}
						{#if back}<Button variant="outline" size="sm" class="ml-auto h-8 shrink-0 px-2.5 text-[13px]" onclick={back.go} data-spec-back>{back.label}</Button>{/if}
					</div>
				</div>

				<article class="mx-auto grid max-w-[1180px] gap-14 px-6 pt-7 pb-24 max-[600px]:px-4">
					<header class="grid gap-3">
						<div class="flex flex-wrap items-baseline gap-x-3 gap-y-1">
							<h2 class="text-[24px] font-semibold tracking-tight">{labelOf(spec.study)}</h2>
							<span class="text-[16px] text-muted-foreground">{titleOf(spec.study)}</span>
							{#if studyBuilt.has(spec.study)}
								<Button variant="outline" size="sm" class="ml-auto h-8 gap-1.5 text-[13px]" onclick={() => watch(spec.study, 0, undefined, `${labelOf(spec.study)} ${titleOf(spec.study)}`)}
									><MonitorPlay class="size-4" />지금 시안 보기</Button
								>
							{/if}
						</div>
						<p class="max-w-[72ch] text-[16px] leading-relaxed">{spec.oneLine}</p>
						<div class="flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px] text-muted-foreground">
							<span>서체 <span class="text-foreground">{spec.fonts.map((f) => f.family).join(' · ')}</span></span>
							<span class="flex items-center gap-1.5"
								>색 {#each spec.colors.slice(0, 6) as c (c.hex + c.name)}<span class="size-3.5 border border-foreground/15" style:background={c.hex} title="{c.name} {c.hex}"></span>{/each}</span
							>
						</div>
					</header>

					<!-- 움직임 -->
					<section class="grid gap-5">
						{@render secHead('motion', '움직임', '스크롤 순서대로 · 영상은 그 구간을 스크롤하며 기록한 것')}
						<div class="grid gap-1.5 pr-9">
							<div class="relative" style:height="{tl.count * 28}px">
								{#each tl.placed as x (x.i)}
									{@const key = `${spec.study}-sequence-${x.i}`}
									<button
										class={cn(
											'absolute flex h-6 items-center overflow-hidden border px-1.5 max-md:px-0.5 text-xs font-medium whitespace-nowrap',
											lit === key ? 'border-brand bg-brand text-brand-foreground' : 'border-foreground/15 bg-muted hover:border-foreground/40'
										)}
										style:left="{(x.a / tl.end) * 100}%"
										style:width="max(28px, {((x.b - x.a) / tl.end) * 100}%)"
										style:top="{x.lane * 28}px"
										onclick={() => flash(key)}
										title="{fmt(x.a)}–{fmt(x.b)}화면"
									>
										{stepHandle(spec, x.i)}
									</button>
								{/each}
							</div>
							<div class="relative h-4 border-t text-xs text-muted-foreground tabular-nums">
								{#each Array(Math.floor(tl.end) + 1) as _, k (k)}
									<span class="absolute top-0.5 -translate-x-1/2" style:left="{(k / tl.end) * 100}%">{k}</span>
								{/each}
								<span class="absolute top-0.5 right-0 translate-x-full pl-1">화면</span>
							</div>
						</div>

						<ol class="grid gap-2">
							<!-- Keyed by study: switching studies makes fresh clips, so each loads (and may fail) anew. -->
							{#each spec.sequence as st, i (`${spec.study}-${i}`)}
								{@const key = `${spec.study}-sequence-${i}`}
								{@const rec = clipOf(spec.study, `seq-${i}`)}
								<li
									id={key}
									class={cn(
										'grid grid-cols-[minmax(0,400px)_minmax(14rem,1fr)] gap-5 rounded-md p-2 transition-colors max-[860px]:grid-cols-1',
										lit === key && 'bg-brand-soft'
									)}
								>
									<div class="grid content-start gap-1.5">
										<Clip {rec} />
										{@render clipMeta(rec, spec.study, st.span?.[0] ?? 0, st.span?.[1], `${stepHandle(spec, i)} · ${labelOf(spec.study)}`)}
									</div>
									<div class="grid content-start gap-2">
										<div class="flex items-baseline gap-2">
											<span class="font-mono text-[14px] font-semibold">{stepHandle(spec, i)}</span>
											{#if st.span}<span class="text-[12px] text-muted-foreground tabular-nums">{fmt(st.span[0])}–{fmt(st.span[1])}화면</span>{/if}
										</div>
										<p class="text-[14px] leading-relaxed">{st.what}</p>
										{@render chips(st.terms)}
									</div>
								</li>
							{/each}
						</ol>
					</section>

					<!-- 효과 -->
					<section class="grid gap-5">
						{@render secHead('effects', '효과', '점선 안이 그 효과가 보이는 자리')}
						<ul class="grid gap-2">
							{#each spec.effects as fx, i (`${spec.study}-${i}`)}
								{@const key = `${spec.study}-effects-${i}`}
								{@const rec = clipOf(spec.study, `fx-${i}`)}
								{@const first = termById.get(fx.terms[0])}
								<li
									id={key}
									class={cn(
										'grid grid-cols-[minmax(0,400px)_minmax(14rem,1fr)] gap-5 rounded-md p-2 transition-colors max-[860px]:grid-cols-1',
										lit === key && 'bg-brand-soft'
									)}
								>
									<div class="grid content-start gap-1.5">
										<Clip {rec} area={fx.clip?.area} label={first?.ko} />
										{#if fx.clip}{@render clipMeta(rec, spec.study, fx.clip.at, fx.clip.to, `${fxHandle(spec, i)} · ${first?.ko ?? '효과'}`)}{/if}
									</div>
									<div class="grid content-start gap-2">
										{#if fx.clip}
											<div class="flex items-baseline gap-2">
												<span class="font-mono text-[14px] font-semibold">{fxHandle(spec, i)}</span>
												<span class="text-[12px] text-muted-foreground tabular-nums"
													>{fx.clip.to !== undefined ? `${fmt(fx.clip.at)}–${fmt(fx.clip.to)}화면을 스크롤하며` : `${fmt(fx.clip.at)}화면에 멈춰서`}</span
												>
											</div>
										{/if}
										<p class="text-[14px] leading-relaxed">{fx.what}</p>
										{@render chips(fx.terms)}
									</div>
								</li>
							{/each}
						</ul>
					</section>

					<!-- 서체 · 색 -->
					<div class="grid gap-14 min-[1100px]:grid-cols-2 min-[1100px]:gap-10">
						<section class="grid content-start gap-5">
							{@render secHead('type', '서체')}
							{#each spec.fonts as f (f.family + f.role)}
								<div class="grid gap-2">
									<div class="flex flex-wrap items-baseline gap-x-2">
										<span class="text-[16px] font-semibold">{f.family}</span>
										<span class="text-[13px] text-muted-foreground tabular-nums">{f.weights}{f.axes ? ` · ${f.axes}` : ''}</span>
									</div>
									<div class="flex flex-wrap items-end gap-x-5 gap-y-1">
										{#each weightList(f.weights) as w (w)}
											<span class="grid justify-items-start">
												<span class="text-[34px] leading-none" style:font-family={f.css} style:font-weight={w} style:font-stretch={stretchOf(f.axes)}>Ag</span>
												<span class="text-xs text-muted-foreground tabular-nums">{w}</span>
											</span>
										{/each}
										<span class="pb-4 text-[17px]" style:font-family={f.css} style:font-weight={weightList(f.weights)[0]} style:font-stretch={stretchOf(f.axes)}>Read the research 0123</span>
									</div>
									<p class="text-[13px] leading-relaxed text-muted-foreground">{f.role}</p>
									{#if f.axes}{@render chips(['variable-font'])}{/if}
								</div>
							{/each}
						</section>

						<section class="grid content-start gap-5">
							{@render secHead('color', '색')}
							<ul class="grid grid-cols-[repeat(auto-fill,minmax(170px,1fr))] gap-x-4 gap-y-3">
								{#each spec.colors as c (c.hex + c.name)}
									<li class="grid grid-cols-[40px_1fr] items-start gap-2.5">
										<span class="size-10 border border-foreground/10" style:background={c.hex}></span>
										<span class="grid gap-0.5">
											<span class="text-[13px] font-medium">{c.name} <span class="font-mono text-[12px] font-normal text-muted-foreground">{c.hex}</span></span>
											<span class="text-[12px] leading-snug text-muted-foreground">{c.role}</span>
										</span>
									</li>
								{/each}
							</ul>
						</section>
					</div>

					<section class="grid gap-5">
						{@render secHead('layout', '구성')}
						{@render plainList('layout')}
					</section>

					<section class="grid gap-5">
						{@render secHead('tech', '구현 기술')}
						{@render plainList('tech')}
					</section>

					{#if spec.rules.length}
						<section class="grid gap-5">
							{@render secHead('rules', '지키는 규칙')}
							<ul class="grid gap-2 text-[14px] leading-relaxed">
								{#each spec.rules as r, i (i)}<li class="flex gap-2"><span class="text-muted-foreground">·</span>{r}</li>{/each}
							</ul>
						</section>
					{/if}
				</article>
			</div>
		</Tabs.Content>

		<!-- ── 용어 사전 ── -->
		<Tabs.Content value="terms" class="m-0 flex min-h-0 flex-1 max-[900px]:flex-col">
			<nav class="w-60 shrink-0 overflow-y-auto border-r bg-muted/40 p-2 max-[900px]:w-auto max-[900px]:border-r-0 max-[900px]:border-b">
				<div class="relative mb-2">
					<Search class="pointer-events-none absolute top-1/2 left-2 size-4 -translate-y-1/2 text-muted-foreground" />
					<Input bind:ref={termEl} bind:value={q} type="search" maxlength={LONGEST_FIND} aria-label="용어 찾기" aria-keyshortcuts="/" placeholder="용어 찾기 (한글·영어)" class="h-8 bg-background pl-7 text-[13px]" />
				</div>
				<div class="mb-2 flex items-center gap-2 px-1.5">
					<Checkbox id="terms-used-only" bind:checked={usedOnly} />
					<Label for="terms-used-only" class="text-[13px] font-normal">시안에 쓰인 것만</Label>
				</div>
				<ul class="grid gap-0.5 max-[900px]:flex max-[900px]:overflow-x-auto">
					{#each ['all', ...groups] as g (g)}
						<li class="max-[900px]:shrink-0">
							<Button
								variant="ghost"
								class={cn(
									'h-8 w-full justify-between gap-3 px-2 text-left text-[13px] font-normal hover:bg-accent',
									group === g && cn('font-medium', rowOn)
								)}
								aria-pressed={group === g}
								onclick={() => (group = g as 'all' | TermGroup)}
							>
								<span class="whitespace-nowrap">{g === 'all' ? '전체' : groupKo[g as TermGroup]}</span>
								<span class="text-[12px] text-muted-foreground tabular-nums">{groupCount(g as 'all' | TermGroup)}</span>
							</Button>
						</li>
					{/each}
				</ul>
			</nav>

			<!-- (`relative`: what is placed by the box around it stays in what scrolls, and does not make the document as long as
			     the list) -->
			<div class="relative min-h-0 flex-1 overflow-y-auto">
				<!-- Built only while open: its demos and clips stay out of the page on the other tab. -->
				{#if tab === 'terms'}
				<div class="mx-auto grid max-w-[1400px] gap-14 px-6 pt-7 pb-24 max-[600px]:px-4">
					<div class="contents" role="status">
						{#if unknown}<p class="-mt-3 -mb-9 text-xs leading-6 text-muted-foreground" data-named-line>용어 사전에 없는 용어입니다: <span class="text-foreground [overflow-wrap:anywhere]">{unknown}</span></p>{/if}
					</div>
					{#each groups.filter((g) => shownTerms.some((t) => t.group === g)) as g (g)}
						<section class="grid gap-5">
							{@render secHead(`g-${g}`, groupKo[g])}
							<ul class="grid grid-cols-[repeat(auto-fill,minmax(290px,1fr))] gap-4">
								{#each shownTerms.filter((t) => t.group === g) as t (t.id)}
									{@const us = uses.get(t.id) ?? []}
									{@const withClip = us.filter((u) => u.clip)}
									<!-- Every use past the six clips, as chips: none is left as a count that can't be opened. -->
									{@const rest = [...withClip.slice(6), ...us.filter((u) => !u.clip)]}
									<li id={t.id} class={cn('grid content-start overflow-hidden rounded-lg border bg-card', lit === t.id && 'ring-2 ring-brand')}>
										{#if t.demo}
											<figure class="grid">
												<Demo kind={t.demo} />
												<figcaption class="border-b px-3 py-1 text-xs text-muted-foreground">공통 예시</figcaption>
											</figure>
										{/if}
										<div class="grid gap-2 p-3">
											<div class="flex items-start gap-2">
												<div class="grid min-w-0 gap-0.5">
													<span class="text-[16px] font-semibold">{t.ko}</span>
													<span class="text-[13px] text-muted-foreground">{t.en}</span>
												</div>
												{@render copyTerm(t, 'icon', '-mt-0.5 -mr-1.5 ml-auto shrink-0 justify-end')}
											</div>
											<p class="text-[13px] leading-relaxed">{t.def}</p>
											{#if t.aka?.length}
												<p class="text-[12px] text-muted-foreground">다른 이름 · {t.aka.join(', ')}</p>
											{/if}
											{#if t.vs?.length}
												<div class="flex flex-wrap items-center gap-1 text-[12px] text-muted-foreground">
													헷갈리기 쉬운 것
													{#each t.vs as v (v)}
														{@const o = termById.get(v)}
														{#if o}<button class="inline-flex h-6 items-center rounded-md border px-1.5 text-foreground hover:bg-accent" onclick={() => openTerm(v)}>{o.ko}</button>{/if}
													{/each}
												</div>
											{/if}
											{#if withClip.length}
												<div class="grid gap-1.5 pt-1">
													<span class="text-[12px] text-muted-foreground">시안에서 · 가리키면 재생</span>
													<div class="grid grid-cols-3 gap-1.5">
														{#each withClip.slice(0, 6) as u (u.study + u.where + u.i)}
															<button class="grid gap-0.5 text-left" onclick={() => openUse(u)} title="{u.handle}로 가기">
																<Clip rec={u.clip} hover area={u.where === 'effects' ? specs.find((s) => s.study === u.study)?.effects[u.i].clip?.area : undefined} />
																<span class="font-mono text-xs">{u.handle}</span>
															</button>
														{/each}
													</div>
												</div>
											{/if}
											{#if rest.length}
												{@const open = rest.length <= FOLD || unfolded.includes(t.id)}
												<div class="flex flex-wrap items-center gap-1 text-[12px] text-muted-foreground" data-term-uses>
													{withClip.length ? '그 밖에' : '쓴 곳'}
													{#each open ? rest : rest.slice(0, FOLD) as u (u.study + u.where + u.i)}
														<button class="inline-flex h-6 items-center rounded-md bg-muted px-1.5 font-mono text-foreground hover:bg-accent" onclick={() => openUse(u)}>{u.handle}</button>
													{/each}
													{#if rest.length > FOLD}
														<button
															class="inline-flex h-6 items-center rounded-md border px-1.5 text-foreground tabular-nums hover:bg-accent"
															aria-expanded={open}
															onclick={() => (unfolded = open ? unfolded.filter((x) => x !== t.id) : [...unfolded, t.id])}
															data-term-fold>{open ? '접기' : `+${rest.length - FOLD}`}</button
														>
													{/if}
												</div>
											{/if}
										</div>
									</li>
								{/each}
							</ul>
						</section>
					{:else}
						<p class="text-[14px] text-muted-foreground">맞는 용어가 없습니다.</p>
					{/each}
				</div>
				{/if}
			</div>
		</Tabs.Content>
	</Tabs.Root>
</div>
