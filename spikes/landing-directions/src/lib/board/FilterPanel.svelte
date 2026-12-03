<script lang="ts">
	// Filter chips. Each group is "any of"; groups combine with "and".
	import { activeCount, emptyFilters, type Filters, type View } from './filters.js';
	import { rounds } from './studies.js';
	import { bucketKo, deviceKo, roleKo, topicKo } from './types.js';

	type Props = { f: Filters; view: View; onchange: (f: Filters) => void };
	let { f, view, onchange }: Props = $props();

	type Key = Exclude<keyof Filters, 'q'>;
	type Group = { key: Key; title: string; options: [string, string][]; elementsOnly?: boolean };
	const groups: Group[] = [
		{
			key: 'b',
			title: '분류',
			options: [...Object.entries(bucketKo), ['none', '안 고름']]
		},
		{
			key: 'like',
			title: '평가',
			options: [
				['up', '좋아요'],
				['down', '싫어요'],
				['none', '안 고름']
			]
		},
		{ key: 'role', title: '역할', options: Object.entries(roleKo), elementsOnly: true },
		{ key: 'device', title: '장치', options: Object.entries(deviceKo), elementsOnly: true },
		{ key: 'topic', title: '주제', options: Object.entries(topicKo), elementsOnly: true },
		{ key: 'round', title: '라운드', options: rounds.map((r) => [String(r), `${r}차`]) }
	];

	function toggle(key: Key, v: string) {
		const cur = f[key];
		onchange({ ...f, [key]: cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v] });
	}
</script>

<div class="filters">
	<label class="search">
		<span>글 검색</span>
		<input
			type="search"
			value={f.q}
			placeholder="번호, 제목, 설명, 메모"
			oninput={(e) => onchange({ ...f, q: e.currentTarget.value })}
		/>
	</label>
	{#each groups.filter((g) => view === 'elements' || !g.elementsOnly) as g (g.key)}
		<fieldset>
			<legend>{g.title}</legend>
			<div class="opts">
				{#each g.options as [v, label] (v)}
					<button type="button" aria-pressed={f[g.key].includes(v)} onclick={() => toggle(g.key, v)}
						>{label}</button
					>
				{/each}
			</div>
		</fieldset>
	{/each}
	{#if activeCount(f) > 0}
		<button type="button" class="reset" onclick={() => onchange(emptyFilters())}>조건 모두 지우기</button>
	{/if}
</div>

<style>
	.filters {
		display: grid;
		gap: 12px;
		align-content: start;
	}
	.search {
		display: grid;
		gap: 4px;
		font-size: 12px;
		font-weight: 600;
		color: var(--muted);
	}
	input {
		box-sizing: border-box;
		width: 100%;
		min-height: 40px;
		padding: 0 10px;
		font: inherit;
		font-size: 14px;
		font-weight: 400;
		color: var(--ink);
		background: var(--surface);
		border: 1px solid var(--line);
		border-radius: 6px;
	}
	fieldset {
		margin: 0;
		padding: 0;
		border: 0;
		min-width: 0;
	}
	legend {
		padding: 0;
		margin-bottom: 4px;
		font-size: 12px;
		font-weight: 600;
		color: var(--muted);
	}
	.opts {
		display: flex;
		flex-wrap: wrap;
		gap: 4px;
	}
	.opts button,
	.reset {
		min-height: 40px;
		padding: 0 10px;
		font: inherit;
		font-size: 13px;
		color: var(--ink);
		background: var(--surface);
		border: 1px solid var(--line);
		border-radius: 6px;
		cursor: pointer;
	}
	.opts button[aria-pressed='true'] {
		color: var(--accent-ink);
		background: var(--accent);
		border-color: var(--accent);
		font-weight: 600;
	}
	.reset {
		color: var(--muted);
	}
	button:focus-visible,
	input:focus-visible {
		outline: 2px solid var(--accent);
		outline-offset: 2px;
	}
</style>
