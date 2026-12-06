<script lang="ts">
	// The wordmark's standard sizes on one sheet: every height at its true size, under each of the
	// weight curves being compared, on a light and on a dark ground. A working page, not a study.
	import Wordmark from '#lib/brand/Wordmark.svelte';
	import { curves, sizes, weightAt, type Scheme, type Size } from '#lib/brand/standard.svelte.js';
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
	// One entry per curve: a curve added to standard.svelte.ts without one here does not type-check.
	const about: Record<Scheme, { name: string; note: string }> = {
		flat: { name: '고정', note: '모든 크기에서 로고 파일의 굵기' },
		a: { name: 'A', note: '24px 위로 커질수록 가볍게' },
		b: { name: 'B', note: 'A에 더해, 24px 아래로 작아질수록 조금 굵게' }
	};
	const schemes = (Object.keys(curves) as Scheme[]).map((id) => ({ id, ...about[id] }));
	const rows = (Object.keys(sizes) as Size[]).map((name) => ({ name, px: sizes[name], use: use[name] }));
	const grounds = [
		{ id: 'light', name: '밝은 바탕' },
		{ id: 'dark', name: '어두운 바탕' }
	];
	// Every study that is built, newest round first as the list has them.
	const built = new Set(
		Object.keys(import.meta.glob('/src/routes/*/+page.svelte')).map((p) => p.split('/')[3])
	);
	const pages = directions.filter((d) => built.has(d.slug)).map((d) => ({ slug: d.slug, name: d.label }));
	const s = (v: number) => (Number.isInteger(v) ? String(v) : v.toFixed(1));
</script>

<svelte:head>
	<title>betlab 워드마크 — 표준 크기</title>
</svelte:head>

<main>
	<header>
		<h1>betlab 워드마크 — 표준 크기</h1>
		<p>
			높이는 b의 높이(px)다. 칸마다 실제 크기로 그렸고, 아래 숫자는 그 크기에 쓰는 획 굵기(S)다. 24px
			아래에서는 브랜드의 작은 판 규칙대로 글자 사이가 벌어진다.
		</p>
	</header>

	{#each grounds as ground (ground.id)}
		<!-- The widest row is wider than a small window: the sheet scrolls sideways, by keyboard too. -->
		<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
		<section class="sheet {ground.id}" aria-label="표준 크기, {ground.name}" tabindex="0">
			<table>
				<thead>
					<tr>
						<th scope="col" class="size">{ground.name}</th>
						{#each schemes as sc (sc.id)}
							<th scope="col"><b>{sc.name}</b><span>{sc.note}</span></th>
						{/each}
					</tr>
				</thead>
				<tbody>
					{#each rows as row (row.name)}
						<tr>
							<th scope="row" class="size">
								<b>{row.px}px</b><code>--wordmark-{row.name}</code><span>{row.use}</span>
							</th>
							{#each schemes as sc (sc.id)}
								{@const weight = weightAt(row.px, sc.id)}
								<td>
									<span class="mark" style:height="{row.px}px"><Wordmark size={row.px} {weight} /></span>
									<span class="s">S {s(weight)}</span>
								</td>
							{/each}
						</tr>
					{/each}
				</tbody>
			</table>
		</section>
	{/each}

	<section class="live">
		<h2>시안에서 전체 화면으로 보기</h2>
		<p>주소에 <code>?wm=</code>이 붙어 있으면 그 페이지에서 키 1 · 2 · 3으로 고정 · A · B를 제자리에서 바꿔 볼 수 있다.</p>
		<ul>
			{#each pages as page (page.slug)}
				<li>
					<b>{page.name}</b>
					{#each schemes as sc (sc.id)}
						<a href="/{page.slug}/?wm={sc.id}">{sc.name}</a>
					{/each}
				</li>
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

	.sheet {
		overflow-x: auto;
		margin-bottom: 20px;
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
	.mark {
		display: flex;
		align-items: flex-end;
	}
	.mark :global(svg) {
		height: 100%;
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
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(190px, 1fr));
		column-gap: 28px;
		max-width: 1100px;
		margin: 14px 0 0;
		padding: 0;
		list-style: none;
	}
	.live li {
		display: flex;
		gap: 14px;
		align-items: baseline;
		padding: 5px 0;
	}
	.live b {
		width: 64px;
		font-weight: 600;
	}
	.live a {
		color: inherit;
		text-underline-offset: 3px;
	}
</style>
