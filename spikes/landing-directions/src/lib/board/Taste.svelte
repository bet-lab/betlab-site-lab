<script lang="ts">
	// What the assistant believes about the owner's taste, for the owner to confirm, reject or
	// rewrite; the owner's own statements; and likes/dislikes counted by tag and reason.
	import NoteField from './NoteField.svelte';
	import { boardElements, studies } from './studies.js';
	import type { BoardStore } from './store.svelte.js';
	import { tasteStatements } from './taste.js';
	import { deviceKo, roleKo, topicKo, type TasteVerdict } from './types.js';

	type Props = { board: BoardStore };
	let { board }: Props = $props();

	// Guesses first: they are the ones that need the owner's answer.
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

	// Bound to one statement id, so a save that runs later still goes to the statement it was typed for.
	const saveText = (tid: string) => (text: string) =>
		board.send({ op: 'taste', id: tid, patch: { text } });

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
		const sorted = (g: Map<string, Tally>) =>
			[...g.values()].sort((a, b) => b.up + b.down - (a.up + a.down));
		return [
			{ title: '장치', rows: sorted(groups.device) },
			{ title: '역할', rows: sorted(groups.role) },
			{ title: '주제', rows: sorted(groups.topic) },
			{ title: '이유(요소와 시안)', rows: sorted(groups.reason) }
		];
	});
	const maxCount = $derived(
		Math.max(1, ...tallies.flatMap((g) => g.rows.map((r) => Math.max(r.up, r.down))))
	);
</script>

<div class="taste">
	<section aria-labelledby="ts-h">
		<h2 id="ts-h">조수가 이해한 취향</h2>
		<p class="lead">문장마다 맞는지 골라 주세요. 추정한 문장이 위에, 직접 말한 것을 옮긴 문장이 아래에 있다.</p>
		<ol class="statements">
			{#each ordered as s (s.id)}
				{@const v = board.state.taste[s.id] ?? {}}
				<li class="st" class:guess={s.basis === 'guess'}>
					<div class="st-head">
						<span class="basis">{s.basis === 'guess' ? '조수의 추정' : '직접 말함'}</span>
						{#if s.from}<span class="from">{s.from}</span>{/if}
					</div>
					<p class="text">{s.text}</p>
					<div class="verdicts" role="group" aria-label="{s.id} 판정">
						{#each verdicts as k (k)}
							<button
								type="button"
								aria-pressed={v.verdict === k}
								onclick={() => board.send({ op: 'taste', id: s.id, patch: { verdict: k } })}
								>{verdictKo[k]}</button
							>
						{/each}
					</div>
					{#if v.verdict === 'edit'}
						<NoteField
							value={v.text ?? ''}
							draftKey="taste:{s.id}"
							label="{s.id} 고쳐 쓴 문장"
							placeholder="고쳐 쓴 문장"
							onsave={saveText(s.id)}
						/>
					{/if}
				</li>
			{/each}
		</ol>
	</section>

	<section aria-labelledby="own-h">
		<h2 id="own-h">내가 더한 문장</h2>
		<ol class="statements">
			{#each own as [id, v] (id)}
				<li class="st">
					<NoteField
						value={v.text ?? ''}
						draftKey="taste:{id}"
						label="{id} 문장"
						placeholder="문장"
						onsave={saveText(id)}
					/>
				</li>
			{/each}
		</ol>
		<form class="add" onsubmit={add}>
			<textarea bind:value={added} rows="2" maxlength="4000" aria-label="더할 취향 문장" placeholder="예: 화면이 처음 열릴 때 글보다 그림이 먼저 보이면 좋다."
			></textarea>
			<button type="submit" disabled={!added.trim()}>문장 더하기</button>
		</form>
	</section>

	<section aria-labelledby="tally-h">
		<h2 id="tally-h">좋아요·싫어요 집계</h2>
		{#if tallies.every((g) => g.rows.length === 0)}
			<p class="lead">아직 좋아요·싫어요를 누른 요소가 없다.</p>
		{:else}
			<div class="tallies">
				{#each tallies as g (g.title)}
					{#if g.rows.length > 0}
						<div class="group">
							<h3>{g.title}</h3>
							<ul>
								{#each g.rows as r (r.key)}
									<li>
										<span class="t-label">{r.label}</span>
										<span class="bars" aria-hidden="true">
											<span class="up" style:width="{(r.up / maxCount) * 100}%"></span>
											<span class="down" style:width="{(r.down / maxCount) * 100}%"></span>
										</span>
										<span class="t-num">{r.up} 좋아요 / {r.down} 싫어요</span>
									</li>
								{/each}
							</ul>
						</div>
					{/if}
				{/each}
			</div>
		{/if}
	</section>
</div>

<style>
	.taste {
		display: grid;
		gap: 28px;
		max-width: 920px;
	}
	h2 {
		margin: 0 0 4px;
		font-size: 16px;
		font-weight: 600;
	}
	h3 {
		margin: 0 0 6px;
		font-size: 13px;
		font-weight: 600;
		color: var(--muted);
	}
	.lead {
		margin: 0 0 10px;
		font-size: 13px;
		color: var(--muted);
	}
	.statements {
		display: grid;
		gap: 8px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.st {
		display: grid;
		gap: 8px;
		padding: 12px;
		background: var(--surface);
		border: 1px solid var(--line);
		border-radius: 8px;
	}
	.st.guess {
		background: var(--accent-tint);
		border-color: var(--accent-line);
	}
	.st-head {
		display: flex;
		flex-wrap: wrap;
		gap: 4px 10px;
		align-items: baseline;
	}
	.basis {
		font-size: 12px;
		font-weight: 600;
	}
	.guess .basis {
		color: var(--accent-strong);
	}
	.from {
		font-size: 12px;
		color: var(--muted);
	}
	.text {
		margin: 0;
		font-size: 15px;
		line-height: 1.5;
	}
	.verdicts {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
	}
	.verdicts button,
	.add button {
		min-height: 40px;
		padding: 0 14px;
		font: inherit;
		font-size: 13px;
		font-weight: 500;
		color: var(--ink);
		background: var(--surface);
		border: 1px solid var(--line);
		border-radius: 6px;
		cursor: pointer;
	}
	.verdicts button[aria-pressed='true'] {
		color: var(--accent-ink);
		background: var(--accent);
		border-color: var(--accent);
		font-weight: 600;
	}
	.add {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		gap: 8px;
		align-items: start;
		margin-top: 8px;
	}
	.add textarea {
		box-sizing: border-box;
		width: 100%;
		padding: 9px 10px;
		font: inherit;
		font-size: 14px;
		line-height: 20px;
		color: var(--ink);
		background: var(--surface);
		border: 1px solid var(--line);
		border-radius: 6px;
		resize: vertical;
	}
	.add button:disabled {
		color: var(--muted);
		cursor: default;
	}
	.tallies {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
		gap: 16px 24px;
	}
	.group ul {
		display: grid;
		gap: 4px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.group li {
		display: grid;
		grid-template-columns: 72px minmax(0, 1fr) auto;
		gap: 8px;
		align-items: center;
		font-size: 13px;
	}
	.t-label {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.bars {
		display: grid;
		gap: 2px;
	}
	.up,
	.down {
		display: block;
		height: 6px;
	}
	.up {
		background: var(--accent);
	}
	.down {
		background: var(--muted);
	}
	.t-num {
		font-size: 12px;
		color: var(--muted);
		font-variant-numeric: tabular-nums;
	}
	button:focus-visible,
	textarea:focus-visible {
		outline: 2px solid var(--accent);
		outline-offset: 2px;
	}
	@media (max-width: 640px) {
		.add {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
