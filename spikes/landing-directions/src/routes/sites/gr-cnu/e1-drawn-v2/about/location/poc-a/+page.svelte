<script lang="ts">
	// 찾아오는 길: the studio window at dawn across the whole width, and on it one sheet of tracing paper,
	// taped up, that holds everything a visitor needs — where, the office to call first, the school's
	// pages, the map. Read as one card.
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

<div class="stand">
	<img src={walk('d/k0.webp')} alt={ALT} decoding="async" fetchpriority="high" />
	<div class="frame">
		<div class="pa-trace pa-tape card">
			<p class="crumb">소개</p>
			<h1>찾아오는 길</h1>
			<Pencil deep />
			<p class="lead">{LOCATION.lead}</p>
			<address>
				<span class="place">{#each LOCATION.place as p (p)}<span class="unit">{p}</span>{' '}{/each}</span>
				<span class="addr">{#each LOCATION.address as p (p)}<span class="unit">{p}</span>{' '}{/each}</span>
			</address>
			<dl>
				<div>
					<dt>{LOCATION.phone.label}</dt>
					<dd><a class="under num" href="tel:{LOCATION.phone.tel}">{LOCATION.phone.number}</a></dd>
				</div>
				<div>
					<dt>홈페이지</dt>
					<dd>
						<a class="under" href={LOCATION.home.href} target="_blank" rel="noopener noreferrer"
							>{LOCATION.home.label}<span class="sr"> (새 창)</span></a
						>
					</dd>
				</div>
				<div>
					<dt>지도</dt>
					<dd>
						<a class="under" href={LOCATION.map.href} target="_blank" rel="noopener noreferrer"
							>{LOCATION.map.label}<span class="sr"> (새 창)</span></a
						>
					</dd>
				</div>
			</dl>
			<p class="visit">{LOCATION.visit}</p>
		</div>
	</div>
</div>

<div class="body tabs after"><PartTabs /></div>

<style>
	.stand {
		position: relative;
		display: flex;
		align-items: center;
		min-height: clamp(640px, 92vh, 900px);
		padding-top: var(--head-h);
		box-sizing: border-box;
		background: var(--ground);
		overflow: hidden;
	}
	.stand img {
		position: absolute;
		inset: var(--head-h) 0 0 0;
		width: 100%;
		height: calc(100% - var(--head-h));
		object-fit: cover;
		object-position: 40% 50%;
		filter: saturate(0.9) brightness(0.92);
	}
	.frame {
		position: relative;
		z-index: 1;
		box-sizing: border-box;
		width: 100%;
		max-width: var(--max);
		margin-inline: auto;
		padding: clamp(40px, 6vh, 72px) var(--pad);
	}
	.card {
		position: relative;
		width: min(100%, 30rem);
		padding: clamp(28px, 3vw, 44px);
		box-shadow: 0 18px 50px rgb(0 0 0 / 0.28);
	}
	.crumb {
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: var(--paper-ink-3);
		margin-bottom: 10px;
	}
	h1 {
		font-size: var(--fs-hero);
	}
	.card :global(.pa-pencil) {
		margin: 18px 0 20px;
		width: min(220px, 60%);
	}
	.lead {
		color: var(--paper-ink-2);
	}
	address {
		display: flex;
		flex-direction: column;
		gap: 2px;
		margin-top: clamp(24px, 3vw, 36px);
		font-style: normal;
	}
	.place {
		font-size: var(--fs-head);
		letter-spacing: var(--ls-head);
		line-height: var(--lh-head);
	}
	.addr {
		font-size: 18px;
		color: var(--paper-ink-2);
	}
	dl {
		margin: 22px 0 0;
		border-top: 1px solid var(--paper-ink-3);
	}
	dl div {
		display: grid;
		grid-template-columns: 6.5em minmax(0, 1fr);
		gap: 12px;
		align-items: baseline;
		padding: 12px 0;
		border-bottom: 1px solid var(--paper-rule);
	}
	dt {
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: var(--paper-ink-3);
	}
	dd {
		margin: 0;
		font-size: 17px;
		font-weight: var(--fw-ui);
	}
	dd a {
		display: inline-block;
		padding: 4px 0;
	}
	.visit {
		margin-top: 18px;
		font-size: var(--fs-small);
		color: var(--paper-ink-2);
	}
	.after {
		padding-top: 8px;
	}
	@media (max-width: 720px) {
		.stand {
			display: block;
			min-height: 0;
		}
		.stand img {
			position: relative;
			inset: auto;
			display: block;
			height: min(62vh, 520px);
			object-position: 60% 50%;
		}
		.frame {
			margin-top: -120px;
			padding-top: 0;
		}
		.card {
			width: 100%;
			background: rgb(239 236 229 / 0.97);
		}
	}
</style>
