<script lang="ts">
	// The wordmark's standard on one sheet: every height at its true size with the stroke weight
	// that goes with it, on a light and on a dark ground. A working page, not a study.
	import Wordmark from '#lib/brand/Wordmark.svelte';
	import { sizes, weightAt, type Size } from '#lib/brand/standard.js';
	import { isBuilt } from '#lib/board/data.js';
	import { directions } from '#lib/directions.js';

	const use: Record<Size, string> = {
		xs: '바닥글의 작은 표시',
		s: '작은 머리줄',
		m: '큰 머리줄 · 좁은 화면',
		l: '큰 머리줄',
		xl: '끝 서명 · 좁은 화면',
		'2xl': '끝 서명',
		'3xl': '큰 끝 서명 · 좁은 화면',
		'4xl': '큰 끝 서명'
	};
	const s = (v: number) => (Number.isInteger(v) ? String(v) : v.toFixed(1));
	const rows = (Object.keys(sizes) as Size[]).map((name) => ({
		name,
		px: sizes[name],
		use: use[name],
		weight: s(weightAt(sizes[name]))
	}));
	const grounds = [
		{ id: 'light', name: '밝은 바탕' },
		{ id: 'dark', name: '어두운 바탕' }
	];
	// Every study that is built, newest round first as the list has them.
	const built = { has: (slug: string) => isBuilt('sites', 'betlab', slug) };
	const pages = directions.filter((d) => built.has(d.slug)).map((d) => ({ slug: d.slug, name: d.label }));
</script>

<svelte:head>
	<title>betlab 워드마크 — 표준 크기</title>
</svelte:head>

<main>
	<header>
		<h1>betlab 워드마크 — 표준 크기</h1>
		<p>
			높이는 b의 높이(px)다. 줄마다 실제 크기로 그렸고, S는 그 크기에 쓰는 획 굵기다(24px에서 로고 파일의 굵기,
			커질수록 가볍게, 작아질수록 조금 굵게). 24px 아래에서는 브랜드의 작은 판 규칙대로 글자 사이가 벌어진다.
		</p>
	</header>

	<div class="sheets">
		{#each grounds as ground (ground.id)}
			<!-- The widest row is wider than a small window: the sheet scrolls sideways, by keyboard too. -->
			<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
			<section class="sheet {ground.id}" aria-label="표준 크기, {ground.name}" tabindex="0">
				<table>
					<thead>
						<tr>
							<th scope="col" class="size">{ground.name}</th>
							<th scope="col">실제 크기</th>
						</tr>
					</thead>
					<tbody>
						{#each rows as row (row.name)}
							<tr>
								<th scope="row" class="size">
									<b>{row.px}px</b><code>{row.name}</code><span>{row.use}</span>
								</th>
								<td>
									<Wordmark size={row.name} />
									<span class="s">S {row.weight}</span>
								</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</section>
		{/each}
	</div>

	<section class="live">
		<h2>시안에서 보기</h2>
		<ul>
			{#each pages as page (page.slug)}
				<li><a href="../{page.slug}/">{page.name}</a></li>
			{/each}
		</ul>
	</section>
</main>

<style>
	main {
		min-height: 100vh;
		padding: 32px 24px 80px;
		background: #f4f4f2;
		color: #17181b;
		font:
			400 14px/1.5 system-ui,
			-apple-system,
			'Apple SD Gothic Neo',
			sans-serif;
	}
	header {
		max-width: 720px;
		margin-bottom: 28px;
	}
	h1 {
		margin: 0 0 8px;
		font-size: 22px;
		font-weight: 600;
		letter-spacing: -0.01em;
	}
	h2 {
		margin: 0 0 6px;
		font-size: 16px;
		font-weight: 600;
	}
	p {
		margin: 0;
		color: #55585e;
	}
	code {
		font:
			400 12px/1.4 ui-monospace,
			'SF Mono',
			Menlo,
			monospace;
	}

	.sheets {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 560px), 1fr));
		gap: 20px;
	}
	.sheet {
		overflow-x: auto;
		border: 1px solid #dcdcd8;
	}
	.sheet:focus-visible {
		outline: 2px solid #2563eb;
		outline-offset: 2px;
	}
	.sheet.light {
		background: #fff;
		color: #17181b;
	}
	.sheet.dark {
		background: #111315;
		color: #fff;
		border-color: #111315;
	}
	table {
		border-collapse: collapse;
		min-width: 100%;
	}
	th,
	td {
		padding: 18px 22px;
		text-align: left;
		vertical-align: bottom;
		white-space: nowrap;
		font-weight: 400;
	}
	thead th {
		padding-block: 14px;
		border-bottom: 1px solid color-mix(in srgb, currentColor 16%, transparent);
	}
	tbody tr + tr > * {
		border-top: 1px solid color-mix(in srgb, currentColor 9%, transparent);
	}
	th b {
		font-weight: 600;
	}
	th span,
	th code {
		display: block;
		opacity: 0.62;
		font-size: 12px;
	}
	th.size {
		width: 150px;
	}
	.s {
		display: block;
		margin-top: 8px;
		opacity: 0.62;
		font:
			400 11px/1 ui-monospace,
			'SF Mono',
			Menlo,
			monospace;
	}

	.live {
		margin-top: 32px;
	}
	.live ul {
		display: flex;
		flex-wrap: wrap;
		gap: 6px 18px;
		max-width: 900px;
		margin: 12px 0 0;
		padding: 0;
		list-style: none;
	}
	.live a {
		color: inherit;
		text-underline-offset: 3px;
	}
</style>
