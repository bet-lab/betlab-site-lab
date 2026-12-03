<script lang="ts">
	// One row of filters above the library (search, a popover per condition with its active
	// count, clear), the tile size and grouping. Popovers are bits-ui (focus, Esc, outside click,
	// placement); they render into the board's own layer so they keep its colours.
	import { Popover } from 'bits-ui';
	import { activeCount, emptyFilters, type Filters } from '../board/filters.js';
	import { rounds } from '../board/studies.js';
	import { bucketKo, deviceKo, roleKo, topicKo } from '../board/types.js';
	import type { GroupBy } from './model.js';

	type Props = {
		f: Filters;
		onchange: (f: Filters) => void;
		size?: number;
		sizeMin?: number;
		onsize?: (n: number) => void;
		group?: GroupBy;
		ongroup?: (g: GroupBy) => void;
		/** Where popovers render (inside the board, so they inherit its tokens). */
		layer: string;
		searchEl?: HTMLInputElement;
	};
	let {
		f,
		onchange,
		size,
		sizeMin = 110,
		onsize,
		group,
		ongroup,
		layer,
		searchEl = $bindable()
	}: Props = $props();

	type Key = Exclude<keyof Filters, 'q'>;
	const groups: { key: Key; title: string; options: [string, string][] }[] = [
		{ key: 'b', title: '분류', options: [...Object.entries(bucketKo), ['none', '안 고름']] },
		{
			key: 'like',
			title: '평가',
			options: [
				['up', '좋아요'],
				['down', '싫어요'],
				['none', '안 고름']
			]
		},
		{ key: 'role', title: '역할', options: Object.entries(roleKo) },
		{ key: 'device', title: '장치', options: Object.entries(deviceKo) },
		{ key: 'topic', title: '주제', options: Object.entries(topicKo) },
		{ key: 'round', title: '라운드', options: rounds.map((r) => [String(r), `${r}차`]) }
	];
	const groupings: [GroupBy, string][] = [
		['none', '없음'],
		['study', '시안별'],
		['bucket', '분류별']
	];

	function toggle(key: Key, v: string) {
		const cur = f[key];
		onchange({ ...f, [key]: cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v] });
	}
</script>

<div class="bar" role="search" aria-label="걸러 보기">
	<input
		bind:this={searchEl}
		class="search"
		type="search"
		value={f.q}
		placeholder="검색 ( / )"
		aria-label="글 검색"
		aria-keyshortcuts="/"
		oninput={(e) => onchange({ ...f, q: e.currentTarget.value })}
	/>
	{#each groups as g (g.key)}
		<Popover.Root>
			<Popover.Trigger class="v2-chip" data-active={f[g.key].length > 0 || undefined}>
				{g.title}{#if f[g.key].length}<span class="v2-count">{f[g.key].length}</span>{/if}
				<svg class="v2-caret" width="10" height="10" viewBox="0 0 10 10" aria-hidden="true"
					><path d="M2 3.5 5 6.5 8 3.5" fill="none" stroke="currentColor" stroke-width="1.4" /></svg
				>
			</Popover.Trigger>
			<Popover.Portal to={layer}>
				<Popover.Content class="v2-pop" sideOffset={4} align="start" collisionPadding={8}>
					<div class="v2-pop-title">{g.title}</div>
					<div class="v2-opts" role="group" aria-label={g.title}>
						{#each g.options as [v, label] (v)}
							<button
								type="button"
								class="v2-opt"
								aria-pressed={f[g.key].includes(v)}
								onclick={() => toggle(g.key, v)}>{label}</button
							>
						{/each}
					</div>
					{#if f[g.key].length}
						<button type="button" class="v2-opt v2-clear" onclick={() => onchange({ ...f, [g.key]: [] })}
							>{g.title} 지우기</button
						>
					{/if}
				</Popover.Content>
			</Popover.Portal>
		</Popover.Root>
	{/each}
	{#if activeCount(f) > 0}
		<button type="button" class="clear" onclick={() => onchange(emptyFilters())}>지우기</button>
	{/if}
	<span class="spacer"></span>
	{#if onsize && size !== undefined}
		<label class="size">
			<span>크기</span>
			<input
				type="range"
				min={sizeMin}
				max="360"
				step="2"
				value={size}
				aria-valuetext="{size}px"
				oninput={(e) => onsize(Number(e.currentTarget.value))}
			/>
		</label>
	{/if}
	{#if ongroup && group}
		<div class="grouping" role="group" aria-label="묶기">
			<span class="g-label">묶기</span>
			{#each groupings as [g, label] (g)}
				<button type="button" aria-pressed={group === g} onclick={() => ongroup(g)}>{label}</button>
			{/each}
		</div>
	{/if}
</div>

<style>
	.bar {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 6px;
		min-width: 0;
	}
	.search {
		box-sizing: border-box;
		width: 200px;
		min-height: 36px;
		padding: 0 10px;
		font: inherit;
		font-size: 13px;
		color: var(--ink);
		background: var(--surface);
		border: 1px solid var(--line);
		border-radius: 6px;
	}
	.bar :global(.v2-chip),
	.clear,
	.grouping button {
		display: inline-flex;
		align-items: center;
		gap: 5px;
		min-height: 36px;
		padding: 0 10px;
		font: inherit;
		font-size: 13px;
		color: var(--ink);
		background: var(--surface);
		border: 1px solid var(--line);
		border-radius: 6px;
		cursor: pointer;
		white-space: nowrap;
	}
	.bar :global(.v2-chip[data-active]) {
		border-color: var(--accent);
		background: var(--accent-tint);
		color: var(--accent-strong);
		font-weight: 600;
	}
	.bar :global(.v2-count) {
		min-width: 16px;
		padding: 0 4px;
		font-size: 11px;
		line-height: 16px;
		text-align: center;
		color: #fff;
		background: var(--accent);
		border-radius: 8px;
	}
	.bar :global(.v2-caret) {
		opacity: 0.6;
	}
	.clear {
		color: var(--muted);
	}
	.spacer {
		flex: 1;
	}
	.size,
	.g-label {
		white-space: nowrap;
	}
	.size {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		font-size: 12px;
		color: var(--muted);
	}
	.size input {
		width: 120px;
		accent-color: var(--accent);
	}
	.grouping {
		display: inline-flex;
		align-items: center;
		gap: 2px;
	}
	.g-label {
		margin-right: 4px;
		font-size: 12px;
		color: var(--muted);
	}
	.grouping button[aria-pressed='true'] {
		color: #fff;
		background: var(--ink);
		border-color: var(--ink);
	}
	.search:focus-visible,
	.bar :global(.v2-chip:focus-visible),
	.clear:focus-visible,
	.grouping button:focus-visible,
	.size input:focus-visible {
		outline: 2px solid var(--focus);
		outline-offset: 2px;
	}
	@media (pointer: coarse) {
		.search,
		.bar :global(.v2-chip),
		.clear,
		.grouping button {
			min-height: 40px;
		}
	}
	@media (max-width: 760px) {
		.bar {
			flex-wrap: nowrap;
			overflow-x: auto;
			scrollbar-width: none;
			padding-bottom: 2px;
		}
		.search {
			width: 130px;
			flex: none;
		}
		.spacer {
			display: none;
		}
		.size input {
			width: 90px;
		}
	}
</style>
