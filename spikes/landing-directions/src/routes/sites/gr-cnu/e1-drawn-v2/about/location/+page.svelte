<script lang="ts">
	// 찾아오는 길: where the programme is, the school's office to call before coming, and the school's
	// own pages. The address, the telephone and the homepage are the school's public ones.
	import PageHead from '#lib/gr-cnu/e1-drawn-v2/PageHead.svelte';
	import PartTabs from '#lib/gr-cnu/e1-drawn-v2/PartTabs.svelte';
	import { LOCATION } from '#lib/gr-cnu/e1-drawn-v2/pages.js';
	import { SITE, walk } from '#lib/gr-cnu/e1-drawn-v2/site.js';
</script>

<svelte:head>
	<title>찾아오는 길 — {SITE.name}</title>
	<meta name="description" content={LOCATION.lead} />
</svelte:head>

<PageHead
	title={LOCATION.title}
	lead={LOCATION.lead}
	picture={{
		src: walk('d/k0.webp'),
		alt: '새벽 남색 하늘의 설계실 창. 창에 테이프로 붙인 트레이싱지 너머로 언덕 동네가 비치고, 책상 위 주황 스탠드 하나가 켜져 있다.',
		pos: '72% 50%'
	}}
/>

<div class="body tabs"><PartTabs /></div>

<section class="body where" aria-labelledby="where-head">
	<h2 class="sr" id="where-head">주소와 연락처</h2>
	<address>
		<span class="place">{#each LOCATION.place as p (p)}<span class="unit">{p}</span>{' '}{/each}</span>
		<span class="addr">{#each LOCATION.address as p (p)}<span class="unit">{p}</span>{' '}{/each}</span>
		<a class="map under" href={LOCATION.map.href} target="_blank" rel="noopener noreferrer"
			>{LOCATION.map.label}<span class="sr"> (새 창)</span></a
		>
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
	</dl>
	<p class="visit">{LOCATION.visit}</p>
</section>

<style>
	.where {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		gap: clamp(24px, 4vw, 64px);
		align-items: start;
	}
	address {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 6px;
		font-style: normal;
	}
	.place {
		font-size: var(--fs-head);
		font-weight: var(--fw-head);
		letter-spacing: var(--ls-head);
		line-height: var(--lh-head);
	}
	.addr {
		font-size: 18px;
		color: var(--paper-ink-2);
	}
	.map {
		margin-top: 18px;
		padding: 8px 0;
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
	}
	dl {
		margin: 0;
		border-top: 1px solid var(--paper-ink-3);
	}
	dl div {
		display: grid;
		grid-template-columns: 8em minmax(0, 1fr);
		gap: 16px;
		align-items: baseline;
		padding: 16px 0;
		border-bottom: 1px solid var(--paper-rule);
	}
	dt {
		font-size: var(--fs-small);
		color: var(--paper-ink-3);
		font-weight: var(--fw-ui);
	}
	dd {
		margin: 0;
		font-size: 17px;
		font-weight: var(--fw-ui);
	}
	.visit {
		grid-column: 2;
		margin-top: -8px;
		color: var(--paper-ink-2);
		max-width: var(--measure);
	}
	@media (max-width: 860px) {
		.where {
			grid-template-columns: minmax(0, 1fr);
		}
		.visit {
			grid-column: 1;
			margin-top: 0;
		}
	}
</style>
