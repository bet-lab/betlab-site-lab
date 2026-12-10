<script lang="ts">
	// gr-cnu's 브랜드 page, one of the pages every project has (src/lib/hub/registry.ts). The studies
	// draw no logo or emblem: the wordmark is the name set in type. So the page holds what is known today: how the
	// name is written (이름), and the colours and type of the site as it stands now (기준선), which
	// the studies are measured against and are not bound to.
	import Type from '@lucide/svelte/icons/type';
	import Swatches from '@lucide/svelte/icons/swatch-book';
	import HubFrame, { type FrameTab } from '#lib/hub/HubFrame.svelte';
	import 'wanted-sans/fonts/webfonts/variable/split/WantedSansVariable.css';

	let tab = $state('name');

	// The name as the site as it stands writes it: the unit's own name, and the line that says where it
	// belongs. Both are copied from that site, letter for letter.
	const name = '그린리모델링 인재양성 사업단';
	const belongs = '전남대학교 건축학부';

	// The wordmark at the sizes a header, a footer and a first screen would set it.
	const sizes = [
		{ px: 68, weight: 500, track: '-0.04em', use: '첫 화면' },
		{ px: 30, weight: 500, track: '-0.035em', use: '머리줄 · 넓은 화면' },
		{ px: 20, weight: 500, track: '-0.03em', use: '머리줄 · 좁은 화면' },
		{ px: 15, weight: 500, track: '-0.01em', use: '끝 줄' }
	];

	type Swatch = { name: string; hex: string; role: string };
	const grounds: Swatch[] = [
		{ name: '바탕', hex: '#f7f6f2', role: '페이지 바탕 — 돌빛이 도는 종이' },
		{ name: '종이', hex: '#fdfcf9', role: '카드와 떠 있는 메뉴 띠' },
		{ name: '돌빛', hex: '#eceae3', role: '알약 트랙, 날짜 칸, 사실 칸' },
		{ name: '옅은 돌빛', hex: '#f0eee8', role: '가라앉은 면' },
		{ name: '선', hex: '#dedbd2', role: '테두리와 구분선' }
	];
	const inks: Swatch[] = [
		{ name: '먹', hex: '#171512', role: '글, 어두운 면' },
		{ name: '따뜻한 먹', hex: '#1e1c19', role: '종이 위의 주된 행동' },
		{ name: '흐린 먹', hex: '#5c5852', role: '보조 글' }
	];
	const signals: Swatch[] = [
		{ name: '목재', hex: '#9a7645', role: '진행, 새 소식' },
		{ name: '이끼', hex: '#4a6a55', role: '충족, 접수 중' },
		{ name: '모래', hex: '#cbc5b6', role: '그림의 셋째 색' },
		{ name: '경고', hex: '#a3341f', role: '오류, 취소' }
	];
	const palettes = [
		{ title: '바탕', list: grounds },
		{ title: '글', list: inks },
		{ title: '신호', list: signals }
	];

	type Step = { name: string; px: number; lh: number; track: string; weight: number; sample: string };
	const ladder: Step[] = [
		{ name: '첫 화면 문장', px: 48, lh: 1.3, track: '-0.04em', weight: 500, sample: '고쳐 쓰는 건물을 설계하는 사람' },
		{ name: '쪽 제목', px: 42, lh: 1.25, track: '-0.04em', weight: 500, sample: '교과 과정' },
		{ name: '제목', px: 30, lh: 1.3, track: '-0.035em', weight: 500, sample: '공지사항' },
		{ name: '구역 제목', px: 24, lh: 1.35, track: '-0.035em', weight: 500, sample: '다가오는 행사' },
		{ name: '소제목', px: 20, lh: 1.3, track: '-0.03em', weight: 500, sample: '지원 안내' },
		{ name: '본문', px: 16, lh: 1.6, track: '0', weight: 400, sample: '낡은 건물을 덜 쓰고도 더 쾌적하게 고치는 일을 배웁니다.' },
		{ name: '설명', px: 13, lh: 1.5, track: '0', weight: 400, sample: '2026. 12. 10. · 공지' }
	];

	const tabs: FrameTab[] = [
		{
			id: 'name',
			label: '이름',
			icon: Type,
			lead: '워드마크는 이름을 짠 글자다. 이름과 소속 줄은 지금 사이트의 표기를 그대로 옮겼고, 로고와 심볼은 그리지 않는다. 밝은 바탕과 어두운 바탕, 쓰이는 크기마다 놓았다.'
		},
		{
			id: 'baseline',
			label: '기준선',
			icon: Swatches,
			lead: '지금 사이트의 색과 서체. 새 방향이 얼마나 달라졌는지 견주는 기준이다.'
		}
	];
</script>

<HubFrame base="../../../" title="GR 인재양성 · 브랜드" {tabs} bind:tab>
	<div class="brand">
		{#if tab === 'name'}
			{#each ['light', 'dark'] as ground (ground)}
				<section class="band {ground}">
					<h2>{ground === 'light' ? '밝은 바탕' : '어두운 바탕'}</h2>
					{#each sizes as s (s.px)}
						<div class="row">
							<div class="label"><b>{s.px}px</b><span>{s.use} · 굵기 {s.weight} · 자간 {s.track}</span></div>
							<div class="mark">
								{#if s.px >= 30}<span class="belongs" style:font-size={`${Math.max(13, Math.round(s.px * 0.24))}px`}>{belongs}</span>{/if}
								<span class="word" style:font-size={`min(${s.px}px, 13vw)`} style:font-weight={s.weight} style:letter-spacing={s.track}>
									{#if s.px < 30}<span class="inline-belongs">{belongs}</span>{/if}{name}
								</span>
							</div>
						</div>
					{/each}
				</section>
			{/each}
		{:else}
			<section class="band light">
				<h2>색</h2>
				{#each palettes as p (p.title)}
					<div class="row top">
						<div class="label"><b>{p.title}</b></div>
						<ul class="swatches">
							{#each p.list as c (c.hex)}
								<li>
									<span class="chip" style:background={c.hex}></span>
									<b>{c.name}</b>
									<code>{c.hex}</code>
									<span>{c.role}</span>
								</li>
							{/each}
						</ul>
					</div>
				{/each}
			</section>

			<section class="band light">
				<h2>서체 · Wanted Sans Variable · 굵기 400 · 500</h2>
				{#each ladder as t (t.name)}
					<div class="row">
						<div class="label"><b>{t.name}</b><span>{t.px}px · 행간 {t.lh} · 자간 {t.track} · {t.weight}</span></div>
						<p class="sample" style:font-size={`${t.px}px`} style:line-height={t.lh} style:letter-spacing={t.track} style:font-weight={t.weight}>{t.sample}</p>
					</div>
				{/each}
			</section>

			<section class="band light">
				<h2>모양</h2>
				<div class="row">
					<div class="label"><b>행동</b><span>알약 — 종이 위는 먹, 사진 위는 밝게</span></div>
					<div class="shapes">
						<span class="pill ink">모집 안내</span>
						<span class="pill line">교과 과정</span>
					</div>
				</div>
				<div class="row">
					<div class="label"><b>모서리</b><span>카드 16px · 사진과 판 24px</span></div>
					<div class="shapes">
						<span class="card" style:border-radius="16px">16</span>
						<span class="card" style:border-radius="24px">24</span>
					</div>
				</div>
			</section>
		{/if}
	</div>
</HubFrame>

<style>
	.brand {
		--ink: #171512;
		--paper: #f7f6f2;
		--stage: #171512;
		--mute: #5c5852;
		--line: #dedbd2;
		color: var(--ink);
		word-break: keep-all;
		display: grid;
		gap: 20px;
		padding-bottom: 32px;
	}
	/* Each ground on a sheet of its own, as on the other projects' 브랜드 pages. */
	.band {
		padding: 24px 28px 28px;
		border: 1px solid var(--line);
	}
	.band.light {
		background: var(--paper);
		color: var(--ink);
	}
	.band.dark {
		border-color: var(--stage);
		background: var(--stage);
		color: #f7f6f2;
		--mute: #a39e94;
	}
	h2 {
		margin: 0 0 20px;
		font-size: 14px;
		font-weight: 600;
		letter-spacing: 0.02em;
	}
	.row {
		display: grid;
		grid-template-columns: minmax(180px, 260px) minmax(0, 1fr);
		gap: 24px;
		align-items: center;
		padding: 20px 0;
	}
	.row.top {
		align-items: start;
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

	/* The name: the site's own face, whatever the hub's is. */
	.mark,
	.sample,
	.shapes {
		font-family: 'Wanted Sans Variable', 'Wanted Sans', sans-serif;
	}
	.mark {
		display: grid;
		gap: 0.5em;
		min-width: 0;
	}
	.word {
		line-height: 1.15;
	}
	.belongs {
		font-weight: 500;
		color: var(--mute);
		letter-spacing: -0.01em;
	}
	.inline-belongs {
		margin-right: 0.6em;
		font-weight: 400;
		color: var(--mute);
	}

	.swatches {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(168px, 1fr));
		gap: 20px 16px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.swatches li {
		display: grid;
		gap: 2px;
		font-size: 13px;
		line-height: 1.45;
	}
	.swatches b {
		margin-top: 8px;
		font-size: 14px;
	}
	.swatches code {
		font-size: 12px;
		font-variant-numeric: tabular-nums;
	}
	.swatches span:last-child {
		color: var(--mute);
	}
	.chip {
		display: block;
		height: 64px;
		border: 1px solid color-mix(in srgb, var(--ink) 12%, transparent);
	}

	.sample {
		margin: 0;
		min-width: 0;
	}

	.shapes {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 12px;
	}
	.pill {
		display: inline-flex;
		align-items: center;
		height: 44px;
		padding: 0 22px;
		border-radius: 999px;
		font-size: 15px;
		font-weight: 500;
	}
	.pill.ink {
		background: #1e1c19;
		color: #f7f6f2;
	}
	.pill.line {
		border: 1px solid color-mix(in srgb, var(--ink) 45%, transparent);
	}
	.card {
		display: grid;
		place-items: center;
		width: 132px;
		height: 88px;
		background: #fdfcf9;
		border: 1px solid var(--line);
		font-size: 13px;
		color: var(--mute);
	}

	@media (max-width: 720px) {
		.row {
			grid-template-columns: 1fr;
			gap: 12px;
		}
	}
</style>
