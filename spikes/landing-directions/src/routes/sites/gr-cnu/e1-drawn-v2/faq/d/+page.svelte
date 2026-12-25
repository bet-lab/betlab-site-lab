<script lang="ts">
	// 자주 묻는 질문: three pictures side by side — what is learnt, those who come to it, the work while in it — and under each its
	// own questions. A question opens in its own column, under the pictures, so no picture is ever pushed. Where there is no room
	// for three columns the pictures stay together above and lead to the lists under them.
	import PartTabs from '#lib/gr-cnu/e1-drawn-v2/PartTabs.svelte';
	import Answer from '#lib/gr-cnu/e1-drawn-v2/faq/Answer.svelte';
	import { GROUPS, OPEN, OTHER } from '#lib/gr-cnu/e1-drawn-v2/faq/copy.js';
	import { LOCATION } from '#lib/gr-cnu/e1-drawn-v2/pages.js';
	import { SITE } from '#lib/gr-cnu/e1-drawn-v2/site.js';
	import Lines from '#lib/gr-cnu/e1-drawn-v2/walk/Lines.svelte';
	import { asset } from '$app/paths';

	const file = asset as unknown as (path: string) => string;
	const PICS = [
		{ src: 'news/n5', small: 'news/n5-s', w: 1600, h: 1067, hold: '50% 50%', alt: '볕이 드는 책상 위에, 연필로 그린 지붕 있는 뜰의 단면도와 그 모형이 놓여 있다. 모형의 지붕에는 태양광 패널이 있다.' },
		{ src: 'apply/one', small: '', w: 1115, h: 944, hold: '50% 0', alt: '오래된 건물 앞에 세 사람이 뒷모습으로 서서 올려다본다. 한 사람은 손을 들어 가리키고, 한 사람은 도면을 펼쳐 들었다.' },
		{ src: 'programs/build-1', small: '', w: 1040, h: 1300, hold: '50% 84%', alt: '마루에 쪼그려 앉은 사람이 창에 줄자를 대고 폭을 잰다. 옆에 수첩이 펼쳐져 있다.' }
	].map((p) => ({ ...p, src: file(`sites/gr-cnu/e1-drawn-v2/media/${p.src}.webp`), small: p.small && file(`sites/gr-cnu/e1-drawn-v2/media/${p.small}.webp`) }));
	/** A picture that did not come leaves no mark of it behind. */
	const none = (e: Event) => ((e.currentTarget as HTMLElement).style.visibility = 'hidden');
</script>

<svelte:head>
	<title>자주 묻는 질문 — {SITE.name}</title>
	<meta name="description" content={OPEN.lead.join(' ')} />
</svelte:head>

{#snippet pic(i: number, sizes: string)}
	{@const p = PICS[i]}
	<img
		src={p.src}
		srcset={p.small ? `${p.small} 800w, ${p.src} ${p.w}w` : undefined}
		sizes={p.small ? sizes : undefined}
		alt={p.alt}
		width={p.w}
		height={p.h}
		style:object-position={p.hold}
		loading="lazy"
		decoding="async"
		onerror={none}
	/>
{/snippet}

<div class="page">
	<div class="tabs"><PartTabs /></div>
	<div class="open">
		<div>
			<h1><Lines lines={OPEN.title} /></h1>
			<p class="lead">{#each OPEN.lead as l, i (i)}{i ? ' ' : ''}<span class="unit">{l}</span>{/each}</p>
		</div>
		<p class="other">{OTHER.q}은 <a class="under" href="mailto:{LOCATION.mail}">{LOCATION.mail}</a></p>
	</div>
	<nav class="ways" aria-label="질문 묶음">
		{#each GROUPS as g, i (g.name)}
			<a href="#faq-{i}">{@render pic(i, '33vw')}<span>{g.name}</span></a>
		{/each}
	</nav>
	<div class="cols">
		{#each GROUPS as g, i (g.name)}
			<section aria-labelledby="faq-{i}">
				<div class="pic">{@render pic(i, 'min(29vw, 420px)')}</div>
				<h2 id="faq-{i}">{g.name}</h2>
				<ul>
					{#each g.of as q (q.q)}
						<li>
							<details>
								<summary><span class="q">{q.q}</span><span class="mark" aria-hidden="true"></span></summary>
								<div class="said"><Answer of={q} /></div>
							</details>
						</li>
					{/each}
				</ul>
			</section>
		{/each}
	</div>
</div>

<style>
	.page {
		--side: max(var(--pad), calc((100% - var(--max)) / 2 + var(--pad)));
		/* the title as high as on the pages beside this one */
		--cq: calc((100svh - var(--head-h)) / 100);
		--air: clamp(4px, var(--cq), 12px);
		--top: calc(clamp(192px, 26 * var(--cq), 252px) - clamp(18px, 2.6 * var(--cq), 30px) - 1.34 * var(--fs-hero) - var(--air) - 1.7 * var(--fs-body));
		--gap: clamp(28px, 2.8vw, 40px);
		position: relative;
		padding: calc(var(--head-h) + var(--top)) var(--side) 24px;
		background: var(--paper);
		color: var(--paper-ink);
	}
	.tabs {
		position: absolute;
		inset: var(--head-h) 0 auto 0;
		padding-inline: var(--side);
		--paper-rule: transparent;
	}
	.tabs :global(.strip) {
		margin-bottom: 0;
	}
	.open {
		display: flex;
		flex-wrap: wrap;
		align-items: last baseline;
		justify-content: space-between;
		column-gap: 40px;
	}
	h1 {
		font-size: var(--fs-hero);
		font-weight: var(--fw-scene);
	}
	.lead {
		margin-top: var(--air);
	}
	.other {
		font-size: var(--fs-small);
		line-height: 1.95;
		color: var(--paper-ink-2);
	}
	.other a {
		display: inline-block;
		font-weight: var(--fw-ui);
		color: var(--paper-ink);
	}
	/* the ring of the keyboard, dark enough for paper */
	.page :global(:focus-visible) {
		outline-color: var(--lamp-deep);
	}
	.ways {
		display: none;
	}
	.cols {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		column-gap: var(--gap);
		align-items: start;
		margin-top: clamp(20px, 3.4 * var(--cq), 36px);
	}
	img {
		display: block;
		width: 100%;
		height: auto;
		/* the same room whether it comes or not: a description may not make it taller */
		min-height: 0;
		aspect-ratio: 3 / 2;
		overflow: hidden;
		object-fit: cover;
		background: #dcd8ce;
		color: transparent;
	}
	h2 {
		padding: 16px 0 12px;
		border-bottom: 1px solid var(--paper-ink-3);
		font-size: clamp(20px, calc(12px + 0.8vw), 24px);
		font-weight: var(--fw-scene);
	}
	/* with room for an answer from the start: opening one makes the page no longer, shutting it no shorter */
	ul {
		list-style: none;
		min-height: calc(5 * 48px + 11em);
		margin: 0;
		padding: 0;
	}
	li {
		border-bottom: 1px solid var(--paper-rule);
	}
	summary {
		display: grid;
		grid-template-columns: minmax(0, 1fr) 13px;
		gap: 16px;
		align-items: center;
		min-height: 47px;
		padding: 9px 0;
		box-sizing: border-box;
		cursor: pointer;
		list-style: none;
		scroll-margin: calc(var(--head-h) + 16px) 0 16px;
		-webkit-tap-highlight-color: rgb(29 34 40 / 0.07);
	}
	summary::-webkit-details-marker {
		display: none;
	}
	.q {
		font-size: 17px;
		font-weight: var(--fw-item);
		letter-spacing: -0.012em;
		line-height: 1.5;
		text-wrap: balance;
	}
	/* a pointer's, not a finger's: it would stay on the question last tapped */
	@media (hover: hover) {
		summary:hover .q {
			text-decoration: underline var(--lamp-deep) 1px;
			text-underline-offset: 0.3em;
		}
	}
	/* open and shut: a pencil cross that loses its upright */
	.mark {
		position: relative;
		width: 13px;
		height: 13px;
	}
	.mark::before,
	.mark::after {
		content: '';
		position: absolute;
		left: 0;
		top: 6px;
		width: 13px;
		height: 1px;
		background: var(--paper-ink);
	}
	.mark::after {
		transform: rotate(90deg);
	}
	details[open] .mark::after {
		display: none;
	}
	.said {
		padding: 0 29px 14px 0;
	}

	@media (max-width: 1019px) {
		.ways {
			display: grid;
			grid-template-columns: repeat(3, minmax(0, 1fr));
			gap: clamp(8px, 2vw, 20px);
			margin-top: clamp(20px, 3.4vw, 30px);
		}
		.ways a {
			text-decoration: none;
			font-size: clamp(15px, 1.9vw, 17px);
			font-weight: var(--fw-item);
			letter-spacing: -0.012em;
		}
		.ways span {
			display: block;
			padding: 8px 0;
		}
		.ways img {
			aspect-ratio: 4 / 3;
		}
		.page {
			padding-bottom: clamp(64px, 7.4vw, 112px);
		}
		.cols {
			display: block;
			margin-top: clamp(8px, 1.6vw, 14px);
		}
		ul {
			min-height: 0;
		}
		section .pic {
			display: none;
		}
		section + section {
			margin-top: 20px;
		}
		.said {
			max-width: 38em;
		}
	}
	@media (max-width: 639px) {
		.page {
			--top: 67px;
		}
		.open {
			display: block;
		}
		.other {
			margin-top: 10px;
		}
		.ways img {
			aspect-ratio: 1;
		}
		summary {
			min-height: 50px;
		}
		.said {
			padding-right: 0;
		}
	}
	/* a phone lying down */
	@media (max-height: 460px) and (min-aspect-ratio: 1/1) {
		.page {
			--top: 64px;
		}
		.tabs :global(.strip .tabs a) {
			padding-block: 9px 7px;
		}
	}
	@media (pointer: coarse) {
		.other a {
			padding-block: 9px;
		}
	}
</style>
