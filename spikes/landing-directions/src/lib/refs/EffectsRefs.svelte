<script lang="ts">
	// The 효과 tab of betlab's 참고 page (/sites/betlab/refs/): what other sites do while they scroll,
	// recorded, to choose the kinds of effect from. The recordings are kept out of git
	// (static/sites/betlab/refs/media/), beside the page. An effect the owner discards (bucket 'drop'
	// under `fx-<id>` in the project's board state, as the 사이트 tab's sites) leaves the list and
	// waits on the page's 「버린 것」 tab.
	import { tick } from 'svelte';
	import type { BoardStore } from '#lib/board/store.svelte.js';
	import { effects, concepts, effectEntry } from '#lib/refs/effects.js';

	let { store }: { store: BoardStore } = $props();
	const isDropped = (id: string) => store.item(effectEntry(id)).bucket === 'drop';
	/**
	 * The effects discarded here and saved, with the order they were pressed in, said at the top with a way back. The line
	 * names the last one pressed that is discarded still: a later one that failed, or one brought back, leaves the one
	 * before it said; a 되돌리기 that fails says it again. One the saved board shows brought back (here, or in another
	 * window) leaves the list: discarded again elsewhere, it is not this page's to undo.
	 */
	let saved = $state<{ n: number; id: string; name: string }[]>([]);
	let discards = 0;
	const dropped = $derived(
		saved.filter((e) => isDropped(e.id)).reduce<(typeof saved)[number] | null>((a, e) => (!a || e.n > a.n ? e : a), null)
	);
	$effect(() => {
		const keep = saved.filter((e) => store.base.items[effectEntry(e.id)]?.bucket === 'drop');
		if (keep.length !== saved.length) saved = keep;
	});
	// The line comes to name another discard (a save answering, another window's change read): its 되돌리기 is a new
	// button. One that held the keyboard hands it on — to the new 되돌리기, else to the button that discards.
	let undoHeld = false;
	$effect.pre(() => {
		void dropped?.n;
		undoHeld = document.activeElement?.matches('.effects [data-undo]') ?? false;
	});
	$effect(() => {
		void dropped?.n;
		if (!undoHeld) return;
		undoHeld = false;
		void tick().then(() => {
			if (document.activeElement !== document.body) return;
			(document.querySelector<HTMLElement>('.effects [data-undo]') ?? document.querySelector<HTMLElement>('.effects [data-drop]'))?.focus();
		});
	});
	const button = (id: string | undefined) =>
		id === undefined ? null : document.querySelector<HTMLElement>(`.effects [data-drop="${id}"]`);

	/**
	 * The card goes at once, and its button with it: the keyboard moves to the next card's 버림 (else the one before, else
	 * the page's tab). A save that fails brings the card back, and the keyboard to it if it has stayed where it was put.
	 */
	async function discard(id: string, name: string) {
		const all = [...document.querySelectorAll<HTMLElement>('.effects [data-drop]')].map((b) => b.dataset.drop);
		const i = all.indexOf(id);
		const near = all[i + 1] ?? all[i - 1];
		const mine = ++discards;
		const saving = store.send({ op: 'item', id: effectEntry(id), patch: { bucket: 'drop' } });
		await tick();
		const put = button(near) ?? document.querySelector<HTMLElement>('[data-hub] [role="tab"][aria-selected="true"]');
		if (!button(id)) put?.focus({ preventScroll: true });
		if (await saving) {
			// said once the saved board has it discarded (not a later press of it still saving)
			// (it takes the place of an earlier discard of the same effect, and not of a later one whose save answered first)
			if (store.base.items[effectEntry(id)]?.bucket === 'drop' && !saved.some((e) => e.id === id && e.n > mine))
				saved = [...saved.filter((e) => e.id !== id), { n: mine, id, name }];
			return;
		}
		await tick();
		const at = document.activeElement;
		const back = button(id);
		if (back && (!at || at === put || at === document.body || at.contains(back))) back.focus({ preventScroll: true });
	}
	/** The card comes back at once, and the keyboard goes to it; a save that fails leaves 되돌리기 to press again. */
	async function restore(id: string) {
		const saving = store.send({ op: 'item', id: effectEntry(id), patch: { bucket: null } });
		// a change the store could not even start to save leaves the line and the keyboard where they are
		if (isDropped(id)) return;
		await tick();
		button(id)?.focus();
		// failed, the effect is discarded again and the line says it once more
		if (await saving) return;
		await tick();
		const undo = document.querySelector<HTMLElement>('.effects [data-undo]');
		const at = document.activeElement;
		if (undo && (!at || at === document.body || at.contains(undo))) undo.focus();
	}

	const groups = [
		{ id: 'motion', title: '점이 아닌 동적 장치 — 흐르는 선, 렌즈, 등고선, 띠' },
		{ id: 'stage', title: '주 무대 — 스크롤 전체를 끌고 가는 효과' },
		{ id: 'section', title: '구역 — 넘어가고, 읽히고, 이어지는 효과' }
	] as const;
	const byNumber = new Map(effects.map((e) => [e.n, e]));

	// Play a clip only while it is on screen, so the videos never all run at once.
	function playWhenVisible(video: HTMLVideoElement) {
		const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
		if (still) return;
		const io = new IntersectionObserver(
			([entry]) => {
				if (entry.isIntersecting) video.play().catch(() => {});
				else video.pause();
			},
			{ threshold: 0.5 }
		);
		io.observe(video);
		return () => io.disconnect();
	}
</script>

<div class="effects">
	{#if store.error}<p class="dropped error" role="status">{store.error}</p>{/if}
	{#if dropped}
		<p class="dropped" role="status">
			버렸습니다: {dropped.name}
			{#key dropped.n}<button type="button" data-undo aria-label={`${dropped.name} 되돌리기`} onclick={() => dropped && restore(dropped.id)}>되돌리기</button>{/key}
		</p>
	{/if}
	{#each groups as g (g.id)}
		<section>
			<h2>{g.title}</h2>
			<div class="grid">
				{#each effects.filter((e) => e.group === g.id && !isDropped(e.id)) as e (e.id)}
					<article id="e{e.n}">
						<video
							{@attach playWhenVisible}
							src="./media/{e.id}.mp4"
							poster="./media/{e.id}.jpg"
							muted
							loop
							playsinline
							controls
							preload="none"
							aria-label="{e.site} 스크롤 녹화"
						></video>
						<h3><span class="n">{e.n}</span>{e.title}</h3>
						<p>{e.what}</p>
						<p class="use"><b>betlab에서라면</b> {e.use}</p>
						<p class="actions">
							<a href={e.url} target="_blank" rel="noopener noreferrer">{e.site} 열기 ↗</a>
							<button type="button" data-drop={e.id} disabled={store.mode === 'loading'} onclick={() => discard(e.id, `${e.n} ${e.title}`)}>버림</button>
						</p>
					</article>
				{/each}
			</div>
		</section>
	{/each}

	<section>
		<h2>컨셉 후보와 쓰는 효과</h2>
		<p class="lead">시간(하루·계절)을 이야기의 축으로 쓰는 안은 뺐습니다.</p>
		<div class="concepts">
			{#each concepts as c (c.id)}
				<article>
					<h3><span class="n">{c.id}</span>{c.title}</h3>
					<p class="story">{c.story}</p>
					<p>{c.scroll}</p>
					<p class="use">
						<b>효과</b>
						{#each c.uses as n (n)}
							{@const e = byNumber.get(n)}
							{#if e && isDropped(e.id)}
								<span class="chip">{n} {e.site}</span>
							{:else}
								<a class="chip" href="#e{n}">{n} {e?.site}</a>
							{/if}
						{/each}
					</p>
				</article>
			{/each}
		</div>
	</section>

	<footer>참고용 화면 녹화입니다. 사설망 미리보기에서만 보이고 저장소에는 넣지 않습니다.</footer>
</div>

<style>
	.effects {
		color: #141414;
		font-size: 16px;
		line-height: 1.55;
		/* Korean: break between words, not inside them. */
		word-break: keep-all;
		overflow-wrap: anywhere;
	}
	.lead {
		max-width: 62ch;
		margin: 0 0 8px;
		color: #3c3c39;
	}
	h2 {
		margin: 48px 0 16px;
		padding-top: 16px;
		border-top: 1px solid #d9d9d6;
		font-size: 18px;
		font-weight: 600;
	}
	section:first-child h2 {
		margin-top: 4px;
		padding-top: 0;
		border-top: 0;
	}
	.grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
		gap: 32px 20px;
	}
	article {
		min-width: 0;
		scroll-margin-top: 64px;
	}
	video {
		display: block;
		width: 100%;
		aspect-ratio: 16 / 9;
		background: #111;
		border: 1px solid #d9d9d6;
	}
	h3 {
		display: flex;
		gap: 10px;
		align-items: baseline;
		margin: 12px 0 4px;
		font-size: 17px;
		font-weight: 600;
		line-height: 1.3;
	}
	.n {
		flex: none;
		min-width: 1.6em;
		color: #a0481c;
		font:
			600 14px/1 ui-monospace,
			Menlo,
			monospace;
	}
	article p {
		margin: 0 0 6px;
		color: #3c3c39;
	}
	.use b {
		margin-right: 6px;
		color: #141414;
		font-weight: 600;
	}
	.story {
		color: #141414;
		font-weight: 600;
	}
	a {
		color: #141414;
		text-decoration: underline;
		text-underline-offset: 3px;
	}
	.actions {
		display: flex;
		gap: 16px;
		align-items: baseline;
	}
	button {
		padding: 0;
		border: 0;
		background: none;
		color: #6a6a66;
		font: inherit;
		font-size: 14px;
		text-decoration: underline;
		text-underline-offset: 3px;
		cursor: pointer;
	}
	button:hover {
		color: #141414;
	}
	button:disabled {
		cursor: default;
		opacity: 0.5;
	}
	.dropped {
		margin: 0 0 12px;
		color: #3c3c39;
		font-size: 14px;
	}
	.error {
		color: #b42318;
	}
	.dropped button {
		margin-left: 6px;
		color: #141414;
	}
	a:focus-visible,
	button:focus-visible,
	video:focus-visible {
		outline: 2px solid #a0481c;
		outline-offset: 2px;
	}
	.concepts {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
		gap: 28px 20px;
		margin-top: 16px;
	}
	.chip {
		display: inline-block;
		margin: 2px 6px 2px 0;
		padding: 2px 8px;
		border: 1px solid #d9d9d6;
		font-size: 14px;
		text-decoration: none;
	}
	footer {
		margin: 48px 0 32px;
		color: #6a6a66;
		font-size: 13px;
	}
</style>
