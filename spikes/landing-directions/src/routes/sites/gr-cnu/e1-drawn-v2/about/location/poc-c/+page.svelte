<script lang="ts">
	// 찾아오는 길: the page is a drawing's title block on the dusk ground — a grid of ruled cells, each
	// with its small name in the corner and its one fact, the window at dawn in the tall cell on the
	// right. The cells that go somewhere are links as a whole: the telephone, the homepage, the map.
	import PartTabs from '#lib/gr-cnu/e1-drawn-v2/PartTabs.svelte';
	import Pencil from '#lib/gr-cnu/e1-drawn-v2/poc/about/Pencil.svelte';
	import { LOCATION } from '#lib/gr-cnu/e1-drawn-v2/pages.js';
	import { SITE, walk } from '#lib/gr-cnu/e1-drawn-v2/site.js';

	const ALT = '새벽 남색 하늘의 설계실 창. 창에 테이프로 붙인 트레이싱지 너머로 언덕 동네가 비치고, 책상 위 주황 스탠드 하나가 켜져 있다.';
</script>

<svelte:head>
	<title>찾아오는 길 — {SITE.name}</title>
	<meta name="description" content={LOCATION.lead} />
</svelte:head>

<div class="head">
	<div class="frame">
		<div class="block">
			<div class="cell title">
				<p class="crumb">소개</p>
				<h1>찾아오는 길</h1>
				<Pencil />
				<p class="lead">{LOCATION.lead}</p>
			</div>
			<figure class="cell pic">
				<img src={walk('d/k0.webp')} alt={ALT} decoding="async" fetchpriority="high" />
			</figure>
			<div class="cell place">
				<p class="k">장소</p>
				<p class="v">{#each LOCATION.place as p (p)}<span class="unit">{p}</span>{' '}{/each}</p>
			</div>
			<div class="cell addr">
				<p class="k">주소</p>
				<address class="v">{#each LOCATION.address as p (p)}<span class="unit">{p}</span>{' '}{/each}</address>
			</div>
			<a class="cell go tel" href="tel:{LOCATION.phone.tel}">
				<span class="k">{LOCATION.phone.label}</span>
				<span class="v num"><span class="u">{LOCATION.phone.number}</span></span>
			</a>
			<a class="cell go home" href={LOCATION.home.href} target="_blank" rel="noopener noreferrer">
				<span class="k">홈페이지</span>
				<span class="v"><span class="u">{LOCATION.home.label}</span><span class="sr"> (새 창)</span></span>
			</a>
			<a class="cell go map" href={LOCATION.map.href} target="_blank" rel="noopener noreferrer">
				<span class="k">지도</span>
				<span class="v"><span class="u">{LOCATION.map.label}</span><span class="sr"> (새 창)</span></span>
			</a>
			<div class="cell note">
				<p class="k">방문</p>
				<p class="say">{LOCATION.visit}</p>
			</div>
		</div>
	</div>
</div>

<div class="body tabs after"><PartTabs /></div>

<style>
	.head {
		background: var(--ground);
		color: var(--ink);
	}
	.frame {
		box-sizing: border-box;
		max-width: var(--max);
		margin-inline: auto;
		padding: calc(var(--head-h) + clamp(32px, 4vw, 56px)) var(--pad) clamp(48px, 5vw, 72px);
	}
	/* the title block: ruled cells, the picture in the tall one on the right */
	.block {
		--line: rgb(238 240 242 / 0.24);
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr)) minmax(0, 1.9fr);
		grid-template-areas:
			'title title title pic'
			'place addr addr pic'
			'tel home map pic'
			'note note note pic';
		border-top: 1px solid var(--line);
		border-left: 1px solid var(--line);
	}
	.cell {
		box-sizing: border-box;
		margin: 0;
		padding: clamp(16px, 1.8vw, 26px);
		border-right: 1px solid var(--line);
		border-bottom: 1px solid var(--line);
		min-width: 0;
	}
	.title {
		grid-area: title;
		padding-block: clamp(28px, 3.2vw, 48px);
	}
	.pic {
		grid-area: pic;
		position: relative;
		padding: 0;
		min-height: 420px;
		overflow: hidden;
	}
	.pic img {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
		object-position: 64% 50%;
		filter: saturate(0.9) brightness(0.94);
	}
	.place {
		grid-area: place;
	}
	.addr {
		grid-area: addr;
	}
	.tel {
		grid-area: tel;
	}
	.home {
		grid-area: home;
	}
	.map {
		grid-area: map;
	}
	.note {
		grid-area: note;
	}
	.crumb {
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: var(--ink-3);
		margin-bottom: 12px;
	}
	h1 {
		font-size: var(--fs-hero);
	}
	.title :global(.pa-pencil) {
		margin: 18px 0 20px;
	}
	.lead {
		color: var(--ink-2);
	}
	.k {
		display: block;
		font-size: var(--fs-tiny);
		font-weight: var(--fw-ui);
		color: var(--ink-3);
		letter-spacing: 0.02em;
	}
	.v {
		display: block;
		margin-top: clamp(12px, 1.6vw, 22px);
		font-size: clamp(18px, calc(12px + 0.6vw), 22px);
		font-style: normal;
		font-weight: var(--fw-ui);
		letter-spacing: -0.01em;
		line-height: 1.4;
	}
	.place .v,
	.addr .v {
		font-weight: var(--fw-head);
		font-size: var(--fs-head);
		letter-spacing: var(--ls-head);
		line-height: var(--lh-head);
	}
	/* a cell that goes somewhere: its value underlined, the cell warming under the lamp on hover */
	.go {
		display: block;
		text-decoration: none;
		transition: background-color 160ms ease;
	}
	.u {
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.3em;
		text-decoration-color: rgb(238 240 242 / 0.5);
	}
	.go:hover {
		background: rgb(226 164 110 / 0.08);
	}
	.go:hover .u {
		text-decoration-color: var(--glow);
	}
	.say {
		margin-top: 10px;
		color: var(--ink-2);
	}
	.after {
		padding-top: 8px;
	}
	@media (max-width: 1100px) {
		.block {
			grid-template-columns: repeat(3, minmax(0, 1fr));
			grid-template-areas:
				'title title title'
				'pic pic pic'
				'place addr addr'
				'tel home map'
				'note note note';
		}
		.pic {
			min-height: 0;
			aspect-ratio: 16 / 7;
		}
	}
	@media (max-width: 720px) {
		.block {
			grid-template-columns: minmax(0, 1fr);
			grid-template-areas: 'title' 'pic' 'place' 'addr' 'tel' 'home' 'map' 'note';
		}
		.pic {
			aspect-ratio: 4 / 3;
		}
	}
</style>
