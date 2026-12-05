<script lang="ts">
	// Draft (throwaway spike): the board's spec page. Tab 1 — one card per study (type, colour,
	// layout, the motion in scroll order, effects, technique, role rules); every technique is a term
	// chip. Tab 2 — the glossary those chips open: the industry name, a Korean name, what it looks
	// like (a looping demo), names it is confused with, and where the studies use it.
	import { onMount, tick } from 'svelte';
	import { replaceState } from '$app/navigation';
	import '@fontsource-variable/onest/wght.css';
	import '@fontsource-variable/archivo';
	import '@fontsource-variable/archivo/wdth.css';
	import '@fontsource-variable/instrument-sans/wght.css';
	import '@fontsource-variable/spline-sans-mono/wght.css';
	import '@fontsource-variable/ibm-plex-sans/wght.css';
	import Copy from '@lucide/svelte/icons/copy';
	import ExternalLink from '@lucide/svelte/icons/external-link';
	import Search from '@lucide/svelte/icons/search';
	import appCss from '#lib/specs-draft/app.css?url';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import * as Popover from '#lib/components/ui/popover/index.js';
	import * as Tabs from '#lib/components/ui/tabs/index.js';
	import { Toaster } from '#lib/components/ui/sonner/index.js';
	import { toast } from 'svelte-sonner';
	import { cn } from '#lib/utils.js';
	import { elementById, studyBySlug } from '#lib/board/studies.js';
	import { handleOf } from '#lib/board/types.js';
	import Demo from '#lib/specs-draft/Demo.svelte';
	import { specs, studyProposedTerms } from '#lib/specs-draft/specs.js';
	import { terms } from '#lib/specs-draft/terms.js';
	import { proposedTerms } from '#lib/specs-draft/terms-proposed.js';
	import { groupKo, type StudySpec, type Term, type TermGroup } from '#lib/specs-draft/types.js';

	const cssHref = appCss.startsWith('/') ? `..${appCss}` : appCss;

	// Glossary terms first; a term proposed in a study file joins unless its id is already taken.
	const allTerms: Term[] = [...terms, ...proposedTerms];
	for (const t of studyProposedTerms) if (!allTerms.some((x) => x.id === t.id)) allTerms.push(t);
	const termById = new Map(allTerms.map((t) => [t.id, t]));
	const groups = Object.keys(groupKo) as TermGroup[];
	const short = (t: Term) => t.en.replace(/\s*\(.*\)\s*$/, '');

	const labelOf = (slug: string) => studyBySlug.get(slug)?.label ?? slug;
	const compact = (s: string) => s.replace(/\s+/g, '');
	const titleOf = (slug: string) => (studyBySlug.get(slug)?.nameKo ?? '').split(' — ')[0];

	type Where = 'sequence' | 'layout' | 'effects' | 'tech';
	const whereKo: Record<Where, string> = {
		sequence: '움직임',
		layout: '구성',
		effects: '효과',
		tech: '기술'
	};
	type Use = { study: string; where: Where; i: number; handle: string };

	function stepHandle(study: string, n?: number, span?: [number, number]) {
		if (n) return handleOf(labelOf(study), n);
		if (span) return `${compact(labelOf(study))}@${span[0]}`;
		return compact(labelOf(study));
	}

	/** Where every term is used, in study order. */
	const uses = (() => {
		const m = new Map<string, Use[]>();
		const add = (id: string, u: Use) => {
			const list = m.get(id) ?? [];
			// A step is its own place; layout, effects and technique count once per study.
			const same = (x: Use) =>
				x.study === u.study && x.where === u.where && (u.where !== 'sequence' || x.i === u.i);
			if (!list.some(same)) list.push(u);
			m.set(id, list);
		};
		for (const s of specs) {
			s.sequence.forEach((st, i) =>
				st.terms.forEach((id) => add(id, { study: s.study, where: 'sequence', i, handle: stepHandle(s.study, st.n, st.span) }))
			);
			for (const w of ['layout', 'effects', 'tech'] as const)
				s[w].forEach((x, i) =>
					x.terms.forEach((id) => add(id, { study: s.study, where: w, i, handle: `${compact(labelOf(s.study))} ${whereKo[w]}` }))
				);
		}
		return m;
	})();

	let tab = $state<'studies' | 'terms'>('studies');
	let cur = $state(specs[0].study);
	let lit = $state('');
	let group = $state<'all' | TermGroup>('all');
	let usedOnly = $state(false);
	let q = $state('');

	const spec = $derived(specs.find((s) => s.study === cur) ?? specs[0]);

	const shownTerms = $derived.by(() => {
		const k = q.trim().toLowerCase();
		return allTerms.filter(
			(t) =>
				(group === 'all' || t.group === group) &&
				(!usedOnly || uses.has(t.id)) &&
				(!k ||
					[t.en, t.ko, t.def, ...(t.aka ?? [])].some((x) => x.toLowerCase().includes(k)))
		);
	});
	const groupCount = (g: 'all' | TermGroup) =>
		allTerms.filter((t) => (g === 'all' || t.group === g) && (!usedOnly || uses.has(t.id))).length;

	// ── navigation ──
	function syncUrl() {
		const u = new URL(location.href);
		u.search = '';
		if (tab === 'terms') {
			u.searchParams.set('tab', 'terms');
			if (lit && termById.has(lit)) u.searchParams.set('term', lit);
		} else u.searchParams.set('s', cur);
		replaceState(u, {});
	}
	async function flash(id: string) {
		lit = id;
		await tick();
		document.getElementById(id)?.scrollIntoView({ block: 'center', behavior: 'smooth' });
		syncUrl();
	}
	/** Shows a term's card; lifts the search and filters only when they hide it. */
	function openTerm(id: string) {
		tab = 'terms';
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
		syncUrl();
		document.getElementById('spec-top')?.scrollIntoView({ block: 'start' });
	}
	async function copyName(t: Term) {
		const text = `${t.ko}(${short(t)})`;
		try {
			await navigator.clipboard.writeText(text);
			toast.success(`복사함: ${text}`);
		} catch {
			toast.error('복사하지 못했습니다');
		}
	}

	onMount(() => {
		const sp = new URLSearchParams(location.search);
		if (sp.get('tab') === 'terms') {
			tab = 'terms';
			const t = sp.get('term');
			if (t && termById.has(t)) void flash(t);
		} else {
			const s = sp.get('s');
			if (s && specs.some((x) => x.study === s)) cur = s;
		}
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

	// ── the sequence timeline: one lane per overlap ──
	function lanes(s: StudySpec) {
		const steps = s.sequence.map((st, i) => ({ st, i })).filter((x) => x.st.span);
		const end = Math.max(1, ...steps.map((x) => x.st.span![1]));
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
	const fmt = (x: number) => (Math.round(x * 100) / 100).toString();
</script>

<svelte:head>
	<title>betlab 보드 · 시안 스펙 (초안)</title>
	<link rel="stylesheet" href={cssHref} />
</svelte:head>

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
				{#if t.demo}<Demo kind={t.demo} />{/if}
				<div class="grid gap-1.5 p-3">
					<div class="flex items-baseline gap-2">
						<span class="text-[15px] font-semibold">{t.ko}</span>
						<span class="text-[13px] text-muted-foreground">{t.en}</span>
					</div>
					<p class="text-[13px] leading-relaxed">{t.def}</p>
					<div class="mt-1 flex gap-1.5">
						<Button variant="outline" size="sm" class="h-7 text-xs" onclick={() => openTerm(t.id)}>용어 사전에서 보기</Button>
						<Button variant="ghost" size="sm" class="h-7 gap-1 text-xs" onclick={() => copyName(t)}><Copy class="size-3.5" />이름 복사</Button>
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

{#snippet itemList(where: 'layout' | 'effects' | 'tech', title: string)}
	<section class="grid gap-2">
		<h3 class="text-[13px] font-semibold text-muted-foreground">{title}</h3>
		<ul class="grid gap-2.5">
			{#each spec[where] as x, i (i)}
				{@const key = `${spec.study}-${where}-${i}`}
				<li id={key} class={cn('grid gap-1.5 rounded-md px-2 py-1.5 transition-colors', lit === key && 'bg-brand-soft')}>
					<p class="text-[14px] leading-relaxed">{x.what}</p>
					{@render chips(x.terms)}
				</li>
			{/each}
		</ul>
	</section>
{/snippet}

<Toaster position="bottom-center" />

<div class="flex h-dvh flex-col">
	<Tabs.Root bind:value={tab} onValueChange={() => syncUrl()} class="flex min-h-0 flex-1 flex-col gap-0">
		<header class="flex h-13 shrink-0 items-center gap-3 border-b bg-background px-4">
			<span class="text-[13px] text-muted-foreground">보드</span>
			<span class="text-muted-foreground/50">/</span>
			<h1 class="text-[15px] font-semibold whitespace-nowrap">시안 스펙</h1>
			<Tabs.List class="ml-2 h-8">
				<Tabs.Trigger value="studies" class="h-7 px-3 text-[13px]">시안별 스펙</Tabs.Trigger>
				<Tabs.Trigger value="terms" class="h-7 px-3 text-[13px]">용어 사전</Tabs.Trigger>
			</Tabs.List>
		</header>

		<!-- ── 시안별 스펙 ── -->
		<Tabs.Content value="studies" class="m-0 flex min-h-0 flex-1 max-[900px]:flex-col">
			<nav class="w-60 shrink-0 overflow-y-auto border-r bg-muted/40 p-2 max-[900px]:w-auto max-[900px]:border-r-0 max-[900px]:border-b">
				<ul class="grid gap-1 max-[900px]:flex max-[900px]:overflow-x-auto">
					{#each specs as s (s.study)}
						{@const el = elementById.get(`${s.study}:1`)}
						<li class="max-[900px]:shrink-0">
							<button
								class={cn(
									'flex w-full items-center gap-2.5 rounded-md p-1.5 text-left hover:bg-accent',
									cur === s.study && 'bg-background shadow-sm ring-1 ring-foreground/10'
								)}
								onclick={() => pickStudy(s.study)}
							>
								{#if el}<img src="../board/media/{s.study}-1.webp" alt="" class="h-9 w-14 shrink-0 object-cover" />{/if}
								<span class="grid min-w-0">
									<span class="text-[13px] font-semibold">{labelOf(s.study)}</span>
									<span class="truncate text-[12px] text-muted-foreground">{titleOf(s.study)}</span>
								</span>
							</button>
						</li>
					{/each}
				</ul>
			</nav>

			<main class="min-h-0 flex-1 overflow-y-auto">
				<article id="spec-top" class="mx-auto grid max-w-[1180px] gap-8 px-6 py-6 max-[600px]:px-4">
					<header class="grid gap-2">
						<div class="flex flex-wrap items-baseline gap-x-3 gap-y-1">
							<h2 class="text-[22px] font-semibold">{labelOf(spec.study)}</h2>
							<span class="text-[15px] text-muted-foreground">{titleOf(spec.study)}</span>
							<a
								href="../{spec.study}/"
								target="_blank"
								rel="noopener"
								class="ml-auto inline-flex items-center gap-1 text-[13px] text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
								>페이지 열기<ExternalLink class="size-3.5" /></a
							>
						</div>
						<p class="max-w-[72ch] text-[15px] leading-relaxed">{spec.oneLine}</p>
					</header>

					<div class="grid gap-8 min-[1100px]:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
						<!-- left: type, colour, layout, rules -->
						<div class="grid content-start gap-8">
							<section class="grid gap-3">
								<h3 class="text-[13px] font-semibold text-muted-foreground">서체</h3>
								{#each spec.fonts as f (f.family + f.role)}
									<div class="grid gap-2 border-t pt-3">
										<div class="flex flex-wrap items-baseline gap-x-2">
											<span class="text-[15px] font-semibold">{f.family}</span>
											<span class="text-[13px] text-muted-foreground tabular-nums">{f.weights}{f.axes ? ` · ${f.axes}` : ''}</span>
										</div>
										<div class="flex flex-wrap items-end gap-x-5 gap-y-1">
											{#each weightList(f.weights) as w (w)}
												<span class="grid justify-items-start">
													<span
														class="text-[34px] leading-none"
														style:font-family={f.css}
														style:font-weight={w}
														style:font-variation-settings={f.fvs}
														style:font-stretch={f.axes?.match(/wdth\s*(\d+)/)?.[1] ? `${f.axes.match(/wdth\s*(\d+)/)?.[1]}%` : undefined}
														>Ag</span
													>
													<span class="text-[11px] text-muted-foreground tabular-nums">{w}</span>
												</span>
											{/each}
											<span
												class="pb-4 text-[17px]"
												style:font-family={f.css}
												style:font-variation-settings={f.fvs}
												style:font-weight={weightList(f.weights)[0]}
												style:font-stretch={f.axes?.match(/wdth\s*(\d+)/)?.[1] ? `${f.axes.match(/wdth\s*(\d+)/)?.[1]}%` : undefined}
												>Read the research 0123</span
											>
										</div>
										<p class="text-[13px] leading-relaxed text-muted-foreground">{f.role}</p>
										{#if f.axes}{@render chips(['variable-font'])}{/if}
									</div>
								{/each}
							</section>

							<section class="grid gap-3">
								<h3 class="text-[13px] font-semibold text-muted-foreground">색</h3>
								<ul class="grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-x-4 gap-y-3">
									{#each spec.colors as c (c.hex + c.name)}
										<li class="grid grid-cols-[36px_1fr] items-start gap-2.5">
											<span class="size-9 border border-foreground/10" style:background={c.hex}></span>
											<span class="grid gap-0.5">
												<span class="text-[13px] font-medium">{c.name} <span class="font-mono text-[12px] font-normal text-muted-foreground">{c.hex}</span></span>
												<span class="text-[12px] leading-snug text-muted-foreground">{c.role}</span>
											</span>
										</li>
									{/each}
								</ul>
							</section>

							{@render itemList('layout', '구성')}

							{#if spec.rules.length}
								<section class="grid gap-2">
									<h3 class="text-[13px] font-semibold text-muted-foreground">지키는 규칙</h3>
									<ul class="grid gap-1.5 text-[14px] leading-relaxed">
										{#each spec.rules as r, i (i)}<li class="flex gap-2"><span class="text-muted-foreground">·</span>{r}</li>{/each}
									</ul>
								</section>
							{/if}
						</div>

						<!-- right: the motion in scroll order, effects, technique -->
						<div class="grid content-start gap-8">
							<section class="grid gap-3">
								<h3 class="text-[13px] font-semibold text-muted-foreground">움직임 — 스크롤 순서</h3>
								<div class="grid gap-1.5">
									<div class="relative" style:height="{tl.count * 26}px">
										{#each tl.placed as x (x.i)}
											{@const key = `${spec.study}-sequence-${x.i}`}
											<button
												class={cn(
													'absolute flex h-[22px] items-center overflow-hidden border px-1.5 text-[11px] font-medium whitespace-nowrap',
													lit === key ? 'border-brand bg-brand text-brand-foreground' : 'border-foreground/15 bg-muted hover:border-foreground/40'
												)}
												style:left="{(x.a / tl.end) * 100}%"
												style:width="max(28px, {((x.b - x.a) / tl.end) * 100}%)"
												style:top="{x.lane * 26}px"
												onclick={() => flash(key)}
												title="{fmt(x.a)}–{fmt(x.b)}화면"
											>
												{stepHandle(spec.study, x.st.n, x.st.span)}
											</button>
										{/each}
									</div>
									<div class="relative h-4 border-t text-[10px] text-muted-foreground tabular-nums">
										{#each Array(Math.floor(tl.end) + 1) as _, k (k)}
											<span class="absolute top-0.5 -translate-x-1/2" style:left="{(k / tl.end) * 100}%">{k}</span>
										{/each}
										<span class="absolute top-0.5 right-0 translate-x-full pl-1">화면</span>
									</div>
								</div>

								<ol class="grid gap-1">
									{#each spec.sequence as st, i (i)}
										{@const key = `${spec.study}-sequence-${i}`}
										<li
											id={key}
											class={cn(
												'grid grid-cols-[88px_1fr] gap-3 rounded-md px-2 py-2.5 transition-colors max-[600px]:grid-cols-1',
												lit === key && 'bg-brand-soft'
											)}
										>
											<div class="grid content-start gap-1">
												{#if st.n}
													<img src="../board/media/{spec.study}-{st.n}.webp" alt="" class="aspect-[16/10] w-full object-cover" />
												{/if}
												<span class="font-mono text-[12px] font-semibold">{stepHandle(spec.study, st.n, st.span)}</span>
												{#if st.span}<span class="text-[11px] text-muted-foreground tabular-nums">{fmt(st.span[0])}–{fmt(st.span[1])}화면</span>{/if}
											</div>
											<div class="grid content-start gap-1.5">
												<p class="text-[14px] leading-relaxed">{st.what}</p>
												{@render chips(st.terms)}
											</div>
										</li>
									{/each}
								</ol>
							</section>

							{@render itemList('effects', '효과')}
							{@render itemList('tech', '구현 기술')}
						</div>
					</div>
				</article>
			</main>
		</Tabs.Content>

		<!-- ── 용어 사전 ── -->
		<Tabs.Content value="terms" class="m-0 flex min-h-0 flex-1 max-[900px]:flex-col">
			<nav class="w-60 shrink-0 overflow-y-auto border-r bg-muted/40 p-2 max-[900px]:w-auto max-[900px]:border-r-0 max-[900px]:border-b">
				<div class="relative mb-2">
					<Search class="pointer-events-none absolute top-1/2 left-2 size-4 -translate-y-1/2 text-muted-foreground" />
					<Input bind:value={q} placeholder="용어 찾기 (한글·영어)" class="h-8 bg-background pl-7 text-[13px]" />
				</div>
				<label class="mb-2 flex items-center gap-2 px-1.5 text-[13px]">
					<input type="checkbox" bind:checked={usedOnly} class="size-3.5 accent-[var(--brand)]" />
					스펙에 쓰인 것만
				</label>
				<ul class="grid gap-0.5 max-[900px]:flex max-[900px]:overflow-x-auto">
					{#each ['all', ...groups] as g (g)}
						<li class="max-[900px]:shrink-0">
							<button
								class={cn(
									'flex w-full items-center justify-between gap-3 rounded-md px-2 py-1.5 text-left text-[13px] hover:bg-accent',
									group === g && 'bg-background font-medium shadow-sm ring-1 ring-foreground/10'
								)}
								onclick={() => (group = g as 'all' | TermGroup)}
							>
								<span class="whitespace-nowrap">{g === 'all' ? '전체' : groupKo[g as TermGroup]}</span>
								<span class="text-[12px] text-muted-foreground tabular-nums">{groupCount(g as 'all' | TermGroup)}</span>
							</button>
						</li>
					{/each}
				</ul>
			</nav>

			<main class="min-h-0 flex-1 overflow-y-auto">
				<div class="mx-auto grid max-w-[1400px] gap-8 px-6 py-6 max-[600px]:px-4">
					{#each groups.filter((g) => shownTerms.some((t) => t.group === g)) as g (g)}
						<section class="grid gap-3">
							<h2 class="text-[13px] font-semibold text-muted-foreground">{groupKo[g]}</h2>
							<ul class="grid grid-cols-[repeat(auto-fill,minmax(270px,1fr))] gap-4">
								{#each shownTerms.filter((t) => t.group === g) as t (t.id)}
									{@const us = uses.get(t.id) ?? []}
									<li
										id={t.id}
										class={cn(
											'grid content-start overflow-hidden rounded-lg border bg-card transition-shadow',
											lit === t.id && 'ring-2 ring-brand'
										)}
									>
										{#if t.demo}<Demo kind={t.demo} />{/if}
										<div class="grid gap-2 p-3">
											<div class="flex items-start gap-2">
												<div class="grid min-w-0 gap-0.5">
													<span class="text-[15px] font-semibold">{t.ko}</span>
													<span class="text-[13px] text-muted-foreground">{t.en}</span>
												</div>
												<Button
													variant="ghost"
													size="icon"
													class="ml-auto size-7 shrink-0 text-muted-foreground"
													aria-label="이름 복사: {t.ko}({short(t)})"
													onclick={() => copyName(t)}><Copy class="size-3.5" /></Button
												>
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
														{#if o}
															<button class="rounded-md border px-1.5 py-0.5 text-foreground hover:bg-accent" onclick={() => openTerm(v)}>{o.ko}</button>
														{/if}
													{/each}
												</div>
											{/if}
											{#if us.length}
												<div class="flex flex-wrap items-center gap-1 text-[12px] text-muted-foreground">
													쓴 곳
													{#each us as u (u.study + u.where + u.i)}
														<button class="rounded-md bg-muted px-1.5 py-0.5 font-mono text-foreground hover:bg-accent" onclick={() => openUse(u)}>{u.handle}</button>
													{/each}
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
			</main>
		</Tabs.Content>
	</Tabs.Root>
</div>
