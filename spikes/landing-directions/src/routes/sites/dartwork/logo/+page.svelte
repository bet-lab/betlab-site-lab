<script lang="ts">
	// dartwork wordmark candidates set in betlab Sans (lowercase), beside the current F2 wordmark.
	// The outlines were drawn from betlab Sans (bet-lab/betlab-brand at 5ebdc85) with kerning on:
	// `-nav` at the small optical cut (opsz 24) for heights up to 24px, `-big` at the normal cut.
	import Wordmark from '#lib/brand/Wordmark.svelte';
	import current from '#lib/dartwork/logo/logo-current.svg';
	import aNav from '#lib/dartwork/logo/logo-a-nav.svg';
	import bNav from '#lib/dartwork/logo/logo-b-nav.svg';
	import cNav from '#lib/dartwork/logo/logo-c-nav.svg';
	import aBig from '#lib/dartwork/logo/logo-a-big.svg';
	import bBig from '#lib/dartwork/logo/logo-b-big.svg';
	import cBig from '#lib/dartwork/logo/logo-c-big.svg';

	type Mark = { url: string; ratio: number };
	type Option = { id: string; name: string; spec: string; big: Mark; nav: Mark };

	const now: Option = {
		id: 'now',
		name: '지금',
		spec: 'F2 광학 워드마크 · 대문자',
		big: { url: current, ratio: 154.086 / 20.72 },
		nav: { url: current, ratio: 154.086 / 20.72 }
	};
	const options: Option[] = [
		now,
		{
			id: 'a',
			name: 'A',
			spec: 'betlab Sans · 둥근 끝 · 큰 크기 S50, 작은 크기 S57',
			big: { url: aBig, ratio: 4103.0 / 730 },
			nav: { url: aNav, ratio: 4193.6 / 730 }
		},
		{
			id: 'b',
			name: 'B',
			spec: 'betlab Sans · 곧은 끝 · 큰 크기 S50, 작은 크기 S57',
			big: { url: bBig, ratio: 4151.0 / 730 },
			nav: { url: bNav, ratio: 4243.6 / 730 }
		},
		{
			id: 'c',
			name: 'C',
			spec: 'betlab Sans · 둥근 끝 · 굵게 · 큰 크기 S60, 작은 크기 S66',
			big: { url: cBig, ratio: 4130.1 / 730 },
			nav: { url: cNav, ratio: 4221.4 / 730 }
		}
	];
	const candidates = options.slice(1);

	// Heights of the box: cap height for the current wordmark, height of the d for the candidates.
	const small = [12, 16, 18, 24];
</script>

<svelte:head>
	<title>dartwork · 워드마크 후보</title>
</svelte:head>

{#snippet glyph(m: Mark, h: number)}
	<span
		class="glyph"
		style:--u={`url("${m.url}")`}
		style:height={`${h}px`}
		style:aspect-ratio={m.ratio}
	></span>
{/snippet}

<main>
	<header class="top">
		<p class="kicker">dartwork 홈페이지</p>
		<h1>워드마크 후보</h1>
		<p class="lede">
			betlab Sans 소문자로 짠 dartwork 세 가지와 지금 로고. 큰 크기는 보통 판, 24px 이하는 작은 판
			윤곽이다. 지금 로고는 대문자 높이, 후보는 d의 높이를 같은 값에 맞췄다.
		</p>
	</header>

	<section class="band light" id="big-light">
		<h2>큰 크기 · 밝은 바탕 · 72px</h2>
		{#each options as o (o.id)}
			<div class="row">
				<div class="label"><b>{o.name}</b><span>{o.spec}</span></div>
				<div class="mark">{@render glyph(o.big, 72)}</div>
			</div>
		{/each}
	</section>

	<section class="band dark" id="big-dark">
		<h2>큰 크기 · 어두운 바탕 · 72px</h2>
		{#each options as o (o.id)}
			<div class="row">
				<div class="label"><b>{o.name}</b><span>{o.spec}</span></div>
				<div class="mark">{@render glyph(o.big, 72)}</div>
			</div>
		{/each}
	</section>

	<section class="band light" id="small">
		<h2>작은 크기 · 12 · 16 · 18 · 24px</h2>
		{#each options as o (o.id)}
			<div class="row">
				<div class="label"><b>{o.name}</b><span>{o.spec}</span></div>
				<div class="mark sizes">
					{#each small as h (h)}{@render glyph(o.nav, h)}{/each}
				</div>
			</div>
		{/each}
	</section>

	<section class="band light" id="family">
		<h2>betlab과 나란히 · 48px</h2>
		{#each candidates as o (o.id)}
			<div class="row">
				<div class="label"><b>{o.name}</b><span>{o.spec}</span></div>
				<div class="mark pair">
					<Wordmark size="2xl" label="betlab" />
					{@render glyph(o.big, 48)}
				</div>
			</div>
		{/each}
	</section>
</main>

<style>
	:global(body) {
		margin: 0;
		background: #f4f4f1;
	}
	main {
		--ink: #17181b;
		--paper: #f4f4f1;
		--stage: #1e1f2b;
		--mute: #6b6c72;
		color: var(--ink);
		font-family:
			'Pretendard Variable', Pretendard, -apple-system, BlinkMacSystemFont, 'Apple SD Gothic Neo',
			sans-serif;
		word-break: keep-all;
	}
	.top {
		padding: 56px clamp(16px, 5vw, 64px) 32px;
		max-width: 880px;
	}
	.kicker {
		margin: 0 0 8px;
		font-size: 13px;
		color: var(--mute);
	}
	h1 {
		margin: 0 0 16px;
		font-size: 32px;
		font-weight: 600;
		letter-spacing: -0.01em;
	}
	.lede {
		margin: 0;
		font-size: 15px;
		line-height: 1.65;
		color: #3c3d43;
	}
	.band {
		padding: 40px clamp(16px, 5vw, 64px) 48px;
	}
	.band.light {
		background: var(--paper);
		color: var(--ink);
	}
	.band.light + .band.light {
		border-top: 1px solid #deded8;
	}
	.band.dark {
		background: var(--stage);
		color: #f1f1ee;
		--mute: #9a9ba6;
	}
	h2 {
		margin: 0 0 28px;
		font-size: 14px;
		font-weight: 600;
		letter-spacing: 0.02em;
	}
	.row {
		display: grid;
		grid-template-columns: minmax(180px, 260px) 1fr;
		gap: 24px;
		align-items: center;
		padding: 18px 0;
	}
	.row + .row {
		border-top: 1px solid color-mix(in srgb, currentColor 10%, transparent);
	}
	.label {
		display: grid;
		gap: 4px;
		font-size: 13px;
		line-height: 1.5;
	}
	.label b {
		font-size: 15px;
	}
	.label span {
		color: var(--mute);
	}
	.mark {
		display: flex;
		align-items: center;
		min-width: 0;
	}
	.sizes {
		gap: 40px;
		flex-wrap: wrap;
		align-items: flex-end;
	}
	.pair {
		gap: 48px;
		flex-wrap: wrap;
		align-items: flex-end;
		color: var(--ink);
	}
	.pair :global(svg) {
		display: block;
	}
	.glyph {
		display: block;
		flex: none;
		max-width: 100%;
		background-color: currentColor;
		-webkit-mask: var(--u) left center / contain no-repeat;
		mask: var(--u) left center / contain no-repeat;
	}
	@media (max-width: 720px) {
		.row {
			grid-template-columns: 1fr;
			gap: 14px;
		}
	}
</style>
