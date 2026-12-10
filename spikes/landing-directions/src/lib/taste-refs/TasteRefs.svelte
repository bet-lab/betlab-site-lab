<script lang="ts">
	// Style canvases: the taste of a reference site (its colours, fonts, type scale and elements,
	// rebuilt in code) as the web-design-taste skill writes it, one canvas per site. A page of the
	// hub's common library (registry.ts, shared): the same canvases under every project.
	// The canvases are not in this repository: the preview server reads them from a folder outside it
	// (serve.mjs --taste) and lists them at /refs/taste/index.json, so one made later shows here
	// without a rebuild. Without that server the page says there is nothing to show.
	// Three columns: the canvases (each with its colours, fonts and site), the canvas itself in a
	// sandboxed frame (whole, or one piece alone: the canvas's own ?solo=<id>), and what the owner does
	// with it: copy its reference to paste into a conversation, or leave a request on a project's
	// board ("taste:<canvas>/<piece>", target.ts), which the agent reads with the board's requests.
	import { onMount } from 'svelte';
	import { replaceState } from '$app/navigation';
	import ArrowUpRight from '@lucide/svelte/icons/arrow-up-right';
	import Check from '@lucide/svelte/icons/check';
	import Copy from '@lucide/svelte/icons/copy';
	import Search from '@lucide/svelte/icons/search';
	import SwatchBook from '@lucide/svelte/icons/swatch-book';
	import HubFrame, { type FrameTab } from '#lib/hub/HubFrame.svelte';
	import { projects } from '#lib/hub/projects.js';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import * as Select from '#lib/components/ui/select/index.js';
	import { Textarea } from '#lib/components/ui/textarea/index.js';
	import { cn } from '#lib/utils.js';
	import { parseTasteTarget, tasteHandle, tasteTarget } from './target.js';

	let { kind, project }: { kind: string; project: string } = $props();

	type Canvas = {
		slug: string;
		title: string;
		source: string;
		feels: string;
		dir: string;
		values: { name: string; value: string }[];
		pieces: { id: string; name: string; w?: number }[];
		updated: string;
	};
	type Request = { id: string; t: string; targets: string[]; text: string; status: 'open' | 'doing' | 'done'; reply?: string };
	/** A request on a project's board that names a canvas of this library. */
	type Sent = Request & { key: string; projectName: string };

	/** From this page (/<kind>/<project>/taste/) to the site's root. */
	const SITE = '../../../';
	const ROOT = `${SITE}refs/taste/`;
	/** A list longer than this gets a search field. */
	const SEARCH_FROM = 8;
	const WHOLE = '';
	const statusKo: Record<Request['status'], string> = { open: '대기', doing: '진행 중', done: '완료' };

	let canvases = $state<Canvas[]>([]);
	let status = $state<'loading' | 'ready' | 'unavailable'>('loading');
	let open = $state('');
	let piece = $state(WHOLE);
	let query = $state('');
	let copied = $state(false);
	/** The frame's box, to fit a piece shown alone into it. */
	let boxW = $state(0);
	let boxH = $state(0);

	// svelte-ignore state_referenced_locally
	let sendTo = $state(`${kind}/${project}`);
	let text = $state('');
	let sending = $state(false);
	let sendNote = $state('');
	/** Requests naming a canvas, from every project's board; null where the board cannot be read. */
	let sent = $state<Sent[]>([]);
	let boardsReachable = $state(true);
	/** False once the page is left: a list that arrives later changes nothing, least of all the address. */
	let alive = true;

	// One view, as every hub page shows its views: the canvases, with how many there are.
	const tabs: FrameTab[] = $derived([
		{ id: 'canvases', label: '캔버스', icon: SwatchBook, count: status === 'ready' ? String(canvases.length) : undefined, countLabel: '캔버스' }
	]);
	const current = $derived(canvases.find((c) => c.slug === open) ?? canvases[0]);
	const currentPiece = $derived(current?.pieces.find((p) => p.id === piece));
	const shown = $derived.by(() => {
		const q = query.trim().toLowerCase();
		if (!q) return canvases;
		return canvases.filter((c) => [c.title, c.slug, c.source, c.feels, ...fontsOf(c)].some((s) => s.toLowerCase().includes(q)));
	});
	const ref = $derived(current ? { canvas: current.slug, piece: currentPiece?.id } : undefined);
	const handle = $derived(ref ? tasteHandle(ref) : '');
	const pieceLabel = $derived(currentPiece?.name ?? '캔버스 전체');
	/**
	 * A piece alone is drawn at 1:1 (the canvas's ?solo, its width plus the page's 8px margins): where
	 * the column is narrower, the frame is laid out that wide and scaled down to fit, so nothing is cut.
	 */
	const soloW = $derived(currentPiece ? (currentPiece.w ?? 640) + 16 : 0);
	const scale = $derived(currentPiece && boxW > 0 ? Math.min(1, boxW / soloW) : 1);
	const frameSrc = $derived(current ? `${ROOT}${current.slug}/${currentPiece ? `?solo=${encodeURIComponent(currentPiece.id)}` : ''}` : '');
	/** What 「참조 복사」 puts on the clipboard: the name, what it is, and the file an agent opens. */
	const reference = $derived(
		current
			? `스타일 참고 ${handle} — ${currentPiece?.name ?? current.title}\n${current.dir}/index.html${currentPiece ? `?solo=${currentPiece.id}` : ''}`
			: ''
	);
	const sentHere = $derived(current ? sent.filter((r) => r.targets.some((t) => parseTasteTarget(t)?.canvas === current.slug)) : []);
	const projectLabel = $derived(projects.find((p) => `${p.kind}/${p.id}` === sendTo)?.name ?? sendTo);

	/** A colour value opaque enough to read as a swatch (a hairline at 6 % is not one). */
	function opaque(value: string) {
		if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(value)) return true;
		if (/^#([0-9a-f]{4}|[0-9a-f]{8})$/i.test(value)) {
			const a = value.length === 5 ? value[4] + value[4] : value.slice(7, 9);
			return parseInt(a, 16) >= 128;
		}
		const m = /^(?:rgba?|hsla?|oklch|oklab|lab|lch)\(([^)]*)\)$/i.exec(value);
		if (!m) return false;
		const alpha = /(?:,|\/)\s*([\d.]+)(%?)\s*$/.exec(m[1]);
		const parts = m[1].split(/[\s,/]+/).filter(Boolean);
		// rgb(a, b, c) / oklch(l c h) without an alpha part
		if (!alpha || parts.length < 4) return true;
		return Number(alpha[1]) / (alpha[2] ? 100 : 1) >= 0.5;
	}
	const coloursOf = (c: Canvas) => c.values.filter((v) => opaque(v.value));
	/** The first family of each font value (--taste-sans, --taste-serif …). */
	function fontsOf(c: Canvas) {
		const names = c.values
			.filter((v) => /(^|-)(sans|serif|mono|display|font|type|face)($|-)/.test(v.name))
			.map((v) => v.value.split(',')[0].trim().replace(/^["']|["']$/g, ''))
			.filter((f) => f && !/^(system-ui|sans-serif|serif|monospace|ui-\w+)$/.test(f));
		return [...new Set(names)];
	}
	/** The projects whose boards hold a request for this canvas. */
	const usedBy = (c: Canvas) => [
		...new Set(sent.filter((r) => r.targets.some((t) => parseTasteTarget(t)?.canvas === c.slug)).map((r) => r.projectName))
	];
	const boardApi = (key: string) => `${SITE}${key}/api/board`;

	async function load() {
		try {
			const res = await fetch(`${ROOT}index.json`, { cache: 'no-cache' });
			if (!res.ok) throw new Error(String(res.status));
			const data = (await res.json()) as { canvases?: Canvas[] };
			canvases = Array.isArray(data.canvases) ? data.canvases : [];
			status = 'ready';
			reconcile();
		} catch {
			if (status === 'loading') status = 'unavailable';
		}
	}

	/** The requests naming a canvas, read from every project's board on the server. */
	async function loadSent() {
		const got = await Promise.all(
			projects.map(async (p) => {
				const key = `${p.kind}/${p.id}`;
				try {
					const res = await fetch(boardApi(key), { cache: 'no-store', headers: { accept: 'application/json' } });
					if (!res.ok || !(res.headers.get('content-type') ?? '').includes('json')) return null;
					const s = (await res.json()) as { requests?: Request[] };
					const list = Array.isArray(s.requests) ? s.requests : [];
					return list
						.filter((r) => Array.isArray(r.targets) && r.targets.some((t) => parseTasteTarget(t)))
						.map((r) => ({ ...r, key, projectName: p.name }));
				} catch {
					return null;
				}
			})
		);
		boardsReachable = got.some((g) => g !== null);
		sent = got
			.flatMap((g) => g ?? [])
			.sort((a, b) => b.t.localeCompare(a.t));
	}

	/**
	 * After each reading of the list: a canvas that is gone gives way to the first one, a piece the
	 * shown canvas does not have is dropped, and the address says what is shown.
	 */
	function reconcile() {
		if (!alive || !current) return;
		// another canvas shown in place of one that is gone starts whole, even if it has a piece of the same name
		const gone = open !== '' && open !== current.slug;
		const changed = gone || open !== current.slug || (piece !== WHOLE && !current.pieces.some((p) => p.id === piece));
		open = current.slug;
		if (gone || !current.pieces.some((p) => p.id === piece)) piece = WHOLE;
		if (changed) place();
	}

	function place() {
		const q = new URLSearchParams();
		if (current) q.set('ref', current.slug);
		if (piece) q.set('piece', piece);
		const s = q.toString();
		replaceState(s ? `?${s}` : location.pathname, {});
	}

	function select(c: Canvas) {
		if (c.slug === current?.slug) return;
		open = c.slug;
		piece = WHOLE;
		copied = false;
		sendNote = '';
		place();
	}

	function pickPiece(id: string) {
		piece = current?.pieces.some((p) => p.id === id) ? id : WHOLE;
		copied = false;
		place();
	}

	async function copyReference() {
		try {
			await navigator.clipboard.writeText(reference);
			copied = true;
			setTimeout(() => (copied = false), 2000);
		} catch {
			copied = false;
			sendNote = '이 브라우저에서는 복사할 수 없습니다. 아래 참조 글을 직접 골라 복사해 주세요.';
		}
	}

	/** Attribute the response to the submitted project and keep any text typed while it was pending. */
	async function submit(e: SubmitEvent) {
		e.preventDefault();
		if (!ref || sending || text.trim() === '') return;
		sending = true;
		sendNote = '';
		const submitted = text;
		const recipient = projectLabel;
		const target = tasteTarget(ref);
		try {
			const res = await fetch(boardApi(sendTo), {
				method: 'POST',
				headers: { 'content-type': 'application/json', accept: 'application/json' },
				body: JSON.stringify({ op: 'request.add', targets: [target], text: submitted.trim() })
			});
			if (!res.ok) throw new Error(String(res.status));
			if (ref && tasteTarget(ref) === target) {
				if (text === submitted) text = '';
				sendNote = `${recipient} 보드의 요청함에 남겼습니다.`;
			}
			await loadSent();
		} catch {
			if (ref && tasteTarget(ref) === target) sendNote = `${recipient} 보드에 남기지 못했습니다. 잠시 뒤에 다시 눌러 주세요.`;
		} finally {
			sending = false;
		}
	}

	onMount(() => {
		const q = new URLSearchParams(location.search);
		open = q.get('ref') ?? '';
		piece = q.get('piece') ?? WHOLE;
		void load();
		void loadSent();
		// A canvas made, or a request answered, while the page was open shows when the window comes back.
		const onFocus = () => {
			void load();
			void loadSent();
		};
		window.addEventListener('focus', onFocus);
		return () => {
			alive = false;
			window.removeEventListener('focus', onFocus);
		};
	});

	function onListKey(e: KeyboardEvent) {
		const d = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0;
		if (!d) return;
		const nav = e.currentTarget as HTMLElement;
		const from = (e.target as HTMLElement).closest<HTMLElement>('[data-ref]')?.dataset.ref;
		const i = shown.findIndex((c) => c.slug === from);
		const next = shown[i + d];
		if (!next) return;
		e.preventDefault();
		select(next);
		nav.querySelector<HTMLElement>(`[data-ref="${next.slug}"]`)?.focus();
	}
</script>

<HubFrame base={SITE} title="스타일 참고" {tabs}>
	{#if status === 'loading'}
		<div class="h-[calc(100dvh-5rem)]"></div>
	{:else if !current}
		<div class="grid h-[calc(100dvh-5rem)] place-items-center rounded-lg border bg-muted/40">
			<div class="grid max-w-sm gap-1 text-center">
				<p class="text-sm font-medium">
					{status === 'unavailable' ? '이 주소에서는 스타일 캔버스를 읽을 수 없습니다' : '아직 뽑은 스타일 캔버스가 없습니다'}
				</p>
				<p class="text-xs text-muted-foreground">
					{status === 'unavailable'
						? '미리보기 서버에서 열면 캔버스 목록이 보입니다.'
						: '참고 사이트의 스타일을 캔버스로 뽑으면 여기에 쌓입니다.'}
				</p>
			</div>
		</div>
	{:else}
		<div
			class="grid grid-cols-[15rem_minmax(0,1fr)_18rem] items-start gap-4 max-xl:grid-cols-[13rem_minmax(0,1fr)] max-lg:grid-cols-1"
		>
			<!-- The canvases -->
			<div class="grid content-start gap-2 lg:sticky lg:top-16">
				{#if canvases.length > SEARCH_FROM}
					<div class="relative">
						<Search class="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
						<Input bind:value={query} placeholder="사이트·서체·느낌으로 찾기" aria-label="캔버스 찾기" class="h-8 pl-8 text-[13px]" />
					</div>
				{/if}
				<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
				<nav
					aria-label="스타일 캔버스"
					class="grid content-start gap-1 overflow-y-auto lg:max-h-[calc(100dvh-8rem)] max-lg:grid-flow-col max-lg:auto-cols-[15rem] max-lg:overflow-x-auto max-lg:pb-1"
					onkeydown={onListKey}
				>
					{#each shown as c (c.slug)}
						{@const colours = coloursOf(c)}
						{@const fonts = fontsOf(c)}
						{@const users = usedBy(c)}
						<button
							type="button"
							data-ref={c.slug}
							aria-current={c.slug === current.slug ? 'true' : undefined}
							class={cn(
								'grid min-w-0 gap-2 rounded-lg border border-transparent p-2 text-left outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50',
								c.slug === current.slug && 'border-border bg-muted'
							)}
							onclick={() => select(c)}
						>
							<span class="flex h-7 overflow-hidden rounded-md border" aria-hidden="true">
								{#each colours as v (v.name)}
									<span class="h-full min-w-0 flex-1" style:background={v.value}></span>
								{/each}
							</span>
							<span class="grid min-w-0 gap-0.5">
								<span class="truncate text-sm font-medium">{c.title}</span>
								<span class="truncate text-xs text-muted-foreground">
									{[fonts.join(' · '), c.source].filter(Boolean).join(' — ')}
								</span>
								{#if users.length}
									<span class="flex flex-wrap gap-1 pt-0.5">
										{#each users as u (u)}<Badge variant="outline" class="h-4.5 px-1.5 text-[11px]">{u}</Badge>{/each}
									</span>
								{/if}
							</span>
						</button>
					{:else}
						<p class="px-2 py-3 text-xs text-muted-foreground">찾는 캔버스가 없습니다.</p>
					{/each}
				</nav>
			</div>

			<!-- The canvas -->
			<section aria-label={current.title} class="grid min-w-0 content-start gap-2">
				<div class="grid min-w-0 gap-2">
					<div class="min-w-0">
						<div class="flex min-w-0 items-baseline gap-2">
							<h2 class="truncate text-base font-semibold">{current.title}</h2>
							{#if current.source}
								<a
									href="https://{current.source}/"
									target="_blank"
									rel="noreferrer"
									class="inline-flex shrink-0 items-center gap-0.5 text-xs text-muted-foreground underline underline-offset-4 hover:text-foreground"
								>
									{current.source}<ArrowUpRight class="size-3" aria-hidden="true" /><span class="sr-only">(새 창)</span>
								</a>
							{/if}
						</div>
						{#if current.feels}<p class="truncate text-xs text-muted-foreground" title={current.feels}>{current.feels}</p>{/if}
					</div>
					<div class="flex min-w-0 items-center gap-2">
					<Select.Root type="single" value={piece} onValueChange={pickPiece}>
						<Select.Trigger class="w-80 max-w-full min-w-0 gap-1 text-[13px]" aria-label="볼 조각">
							<span class="truncate">{pieceLabel}</span>
						</Select.Trigger>
						<Select.Content>
							<Select.Item value={WHOLE} label="캔버스 전체" />
							<Select.Separator />
							{#each current.pieces as p (p.id)}<Select.Item value={p.id} label={p.name} />{/each}
						</Select.Content>
					</Select.Root>
					<Button variant="outline" size="sm" class="shrink-0" href={frameSrc} target="_blank" rel="noreferrer">새 창에서 열기</Button>
					</div>
				</div>
				<div
					class="relative h-[calc(100dvh-12.25rem)] min-h-[28rem] w-full overflow-hidden rounded-lg border bg-muted"
					bind:clientWidth={boxW}
					bind:clientHeight={boxH}
				>
					{#key frameSrc}
						<iframe
							src={frameSrc}
							title="{current.title} {pieceLabel}"
							sandbox="allow-scripts"
							class="absolute top-0 left-0 origin-top-left border-0"
							style:width={currentPiece ? `${soloW}px` : '100%'}
							style:height={currentPiece && boxH > 0 ? `${boxH / scale}px` : '100%'}
							style:transform={scale < 1 ? `scale(${scale})` : undefined}
						></iframe>
					{/key}
				</div>
				<p class="text-xs text-muted-foreground">
					{#if !piece}
						빈 곳을 끌어 옮기고, ⌘·Ctrl과 스크롤로 확대합니다. 1은 전체 맞춤, 0은 처음 배율.
					{:else if scale < 1}
						조각 하나를 칸에 맞춰 {Math.round(scale * 100)}%로 봅니다. 실제 크기는 새 창에서 봅니다.
					{:else}
						조각 하나를 실제 크기로 봅니다.
					{/if}
				</p>
			</section>

			<!-- What to do with it: its reference for a conversation, a request for a project's board -->
			<aside aria-label="참조와 요청" class="grid content-start gap-5 max-xl:col-span-2 max-xl:grid-cols-2 max-lg:col-span-1 max-lg:grid-cols-1">
				<section class="grid content-start gap-2" aria-labelledby="taste-ref-title">
					<h3 id="taste-ref-title" class="text-xs font-medium text-muted-foreground">참조</h3>
					<p class="truncate font-mono text-sm" title={handle}>{handle}</p>
					<p class="text-xs leading-relaxed text-muted-foreground">
						{currentPiece ? '이 조각을' : '이 캔버스를'} 대화에서 가리킬 때 이 이름을 쓰거나, 복사해 붙여 넣습니다.
					</p>
					<Button variant="outline" size="sm" class="justify-self-start" onclick={copyReference}>
						{#if copied}<Check />복사했습니다{:else}<Copy />참조 복사{/if}
					</Button>
				</section>

				<section class="grid content-start gap-2" aria-labelledby="taste-ask-title">
					<h3 id="taste-ask-title" class="text-xs font-medium text-muted-foreground">요청</h3>
					<form class="grid gap-2" onsubmit={submit}>
						<Select.Root type="single" bind:value={sendTo}>
							<Select.Trigger class="w-full text-[13px]" aria-label="요청을 남길 프로젝트">
								<span class="text-muted-foreground">프로젝트</span>{projectLabel}
							</Select.Trigger>
							<Select.Content>
								{#each projects as p (`${p.kind}/${p.id}`)}<Select.Item value="{p.kind}/{p.id}" label={p.name} />{/each}
							</Select.Content>
						</Select.Root>
						<Textarea
							bind:value={text}
							aria-label="{handle}에 대한 요청"
							placeholder="{currentPiece ? '이 조각을' : '이 캔버스를'} 어디에 어떻게 쓸지"
							class="min-h-24 text-[13px]"
						/>
						<Button type="submit" size="sm" class="justify-self-start" disabled={sending || text.trim() === '' || !boardsReachable}>
							요청 남기기
						</Button>
						<p class="min-h-4 text-xs text-muted-foreground" role="status">
							{sendNote || (boardsReachable ? `${projectLabel} 보드의 요청함으로 갑니다.` : '보드 서버에 닿지 않아 지금은 남길 수 없습니다.')}
						</p>
					</form>
				</section>

				{#if sentHere.length}
					<section class="grid content-start gap-2" aria-labelledby="taste-sent-title">
						<h3 id="taste-sent-title" class="text-xs font-medium text-muted-foreground">이 캔버스에 남긴 요청 {sentHere.length}</h3>
						<ul class="grid gap-2">
							{#each sentHere as r (`${r.key}:${r.id}`)}
								<li class="grid gap-1 rounded-lg border p-2">
									<div class="flex flex-wrap items-center gap-1.5 text-xs">
										<Badge variant={r.status === 'done' ? 'secondary' : 'outline'} class="h-4.5 px-1.5 text-[11px]">{statusKo[r.status]}</Badge>
										<span class="font-medium">{r.projectName}</span>
										{#each r.targets.map(parseTasteTarget).filter((x) => x?.canvas === current.slug) as t, i (i)}
											<span class="font-mono text-muted-foreground">{t ? tasteHandle(t) : ''}</span>
										{/each}
									</div>
									<p class="text-[13px] leading-snug whitespace-pre-line">{r.text}</p>
									{#if r.reply}<p class="text-xs leading-snug whitespace-pre-line text-muted-foreground">{r.reply}</p>{/if}
								</li>
							{/each}
						</ul>
					</section>
				{/if}
			</aside>
		</div>
	{/if}
</HubFrame>
