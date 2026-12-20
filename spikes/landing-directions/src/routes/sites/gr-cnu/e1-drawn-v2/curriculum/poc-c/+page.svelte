<script lang="ts">
	// 이수 체계, told on one site. The house the landing opens on stands beside the stages; as the reader
	// goes down them, a sheet of tracing paper is laid over it and drawn on: at the foundation the house
	// is read, in the advanced stage each major draws its answer, at the capstone the two answers are one
	// and the house as the work leaves it comes up under the paper. On a wide screen the picture stays
	// beside the stages as they pass; on a narrow one each stage has the picture as it stands at it.
	import { onMount } from 'svelte';
	import PageHead from '#lib/gr-cnu/e1-drawn-v2/PageHead.svelte';
	import PartTabs from '#lib/gr-cnu/e1-drawn-v2/PartTabs.svelte';
	import SiteSheet from '#lib/gr-cnu/e1-drawn-v2/poc/curriculum/SiteSheet.svelte';
	import { STAGES, SYSTEM } from '#lib/gr-cnu/e1-drawn-v2/pages.js';
	import { SITE, to, walk } from '#lib/gr-cnu/e1-drawn-v2/site.js';

	const [eng, des] = SYSTEM.tracks;
	const before = walk('d/h1b.webp');
	const after = walk('d/h1a.webp');

	/** the stage the reader is at (1 – 3), for the picture that stays beside them */
	let at = $state(1);
	/** the stages each narrow picture has been scrolled to */
	let seen = $state([false, false, false]);
	let steps = $state<HTMLOListElement>();

	onMount(() => {
		if (!steps) return;
		const items = [...steps.querySelectorAll<HTMLElement>(':scope > li')];
		const reading = new IntersectionObserver(
			(entries) => {
				for (const e of entries) if (e.isIntersecting) at = Number((e.target as HTMLElement).dataset.stage);
			},
			{ rootMargin: '-45% 0px -45% 0px' }
		);
		const coming = new IntersectionObserver(
			(entries) => {
				for (const e of entries) {
					if (!e.isIntersecting) continue;
					const i = Number((e.target as HTMLElement).dataset.stage) - 1;
					seen[i] = true;
				}
			},
			{ threshold: 0.45 }
		);
		items.forEach((li) => reading.observe(li));
		steps.querySelectorAll<HTMLElement>('.here').forEach((fig) => coming.observe(fig));
		return () => {
			reading.disconnect();
			coming.disconnect();
		};
	});
</script>

<svelte:head>
	<title>이수 체계 — {SITE.name}</title>
	<meta name="description" content={SYSTEM.lead} />
</svelte:head>

<PageHead title={SYSTEM.title} lead={SYSTEM.lead} />

<div class="body tabs"><PartTabs /></div>

<section class="body" aria-labelledby="path-head">
	<h2 class="rule-head" id="path-head">{SYSTEM.pathHead}</h2>
	<div class="walk">
		<div class="stay">
			<SiteSheet level={at} {before} {after} />
			<ol class="marks" aria-hidden="true">
				{#each STAGES as s, i (s.name)}
					<li class:on={at === i + 1} class:past={at > i + 1}><span class="num">{i + 1}</span>{s.name}</li>
				{/each}
			</ol>
		</div>
		<ol class="steps" bind:this={steps}>
			{#each STAGES as s, i (s.name)}
				<li data-stage={i + 1} class:on={at === i + 1}>
					<div class="here" data-stage={i + 1}>
						<SiteSheet level={seen[i] ? i + 1 : i} {before} {after} />
					</div>
					<span class="n num">{i + 1}</span>
					<h3>{s.name}{#if s.also}<span class="also">{s.also}</span>{/if}</h3>
					<p class="line">{s.line}</p>
					{#if i < 2}
						<dl class="pair">
							<div>
								<dt><span class="side">{eng.side}</span>{eng.name}</dt>
								<dd>{eng.cells[i]}</dd>
							</div>
							<div>
								<dt><span class="side">{des.side}</span>{des.name}</dt>
								<dd>{des.cells[i]}</dd>
							</div>
						</dl>
						{#if i === 1}<p class="core">{SYSTEM.core}</p>{/if}
					{:else}
						<p class="cap">{SYSTEM.capstone}</p>
					{/if}
				</li>
			{/each}
		</ol>
	</div>
</section>

<section class="body" aria-labelledby="along-head">
	<h2 class="rule-head" id="along-head">{SYSTEM.alongHead}</h2>
	<ul class="along">
		{#each SYSTEM.along as a (a.path)}
			<li>
				<a href={to(a.path)}>
					<h3>{a.name}</h3>
					<p>{a.line}</p>
				</a>
			</li>
		{/each}
	</ul>
</section>

<style>
	.walk {
		margin-top: clamp(32px, 4vw, 48px);
		display: grid;
		grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
		gap: clamp(32px, 4.4vw, 72px);
		align-items: start;
	}
	/* the picture stays beside the stages while they pass */
	.stay {
		position: sticky;
		top: calc(var(--head-h) + 24px);
	}
	.marks {
		list-style: none;
		margin: 14px 0 0;
		padding: 0;
		display: flex;
		gap: clamp(20px, 2.4vw, 36px);
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: var(--paper-ink-3);
		border-top: 1px solid var(--paper-rule);
	}
	.marks li {
		position: relative;
		display: flex;
		gap: 8px;
		padding-top: 12px;
		transition: color 200ms ease;
	}
	.marks li.past {
		color: var(--paper-ink-2);
	}
	.marks li.on {
		color: var(--paper-ink);
	}
	.marks li.on::before {
		content: '';
		position: absolute;
		inset: -1px 0 auto;
		height: 2px;
		background: var(--lamp-deep);
	}
	.marks .num {
		color: var(--lamp-deep);
	}

	.steps {
		list-style: none;
		margin: 0;
		padding: 0 0 clamp(120px, 18vw, 260px);
	}
	.steps > li {
		position: relative;
		min-height: 440px;
		padding: 0 0 56px;
		border-top: 1px solid var(--paper-rule);
		box-sizing: border-box;
	}
	.steps > li:last-child {
		min-height: 0;
	}
	/* the stage the picture now shows: the lamp's rule over it */
	.steps > li::before {
		content: '';
		position: absolute;
		inset: -1px auto auto 0;
		width: 0;
		height: 2px;
		background: var(--lamp-deep);
		transition: width 400ms ease;
	}
	.steps > li.on::before {
		width: 64px;
	}
	.here {
		display: none;
	}
	.n {
		display: block;
		padding-top: 18px;
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: var(--lamp-deep);
	}
	h3 {
		margin-top: 6px;
		font-size: var(--fs-head);
	}
	.also {
		margin-left: 10px;
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		letter-spacing: 0;
		color: var(--paper-ink-3);
	}
	.line {
		margin-top: 10px;
		color: var(--paper-ink-2);
		max-width: 26em;
	}
	.pair {
		margin: 28px 0 0;
		display: grid;
		gap: 0;
	}
	.pair > div {
		padding: 16px 0 18px;
		border-top: 1px solid var(--paper-rule);
	}
	dt {
		display: flex;
		gap: 10px;
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: var(--paper-ink-2);
	}
	.side {
		color: var(--lamp-deep);
	}
	dd {
		margin: 6px 0 0;
		font-size: 18px;
		font-weight: var(--fw-ui);
		line-height: 1.55;
	}
	.core {
		margin-top: 4px;
		padding: 12px 16px;
		background: rgb(255 255 255 / 0.42);
		border: 1px solid var(--paper-rule);
		font-size: var(--fs-small);
		font-weight: var(--fw-item);
		color: var(--lamp-deep);
	}
	.cap {
		margin-top: 28px;
		padding-top: 18px;
		border-top: 1px solid var(--paper-rule);
		font-size: 19px;
		font-weight: var(--fw-ui);
		line-height: 1.6;
		max-width: 22em;
	}

	.along {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: clamp(24px, 4vw, 64px);
	}
	.along a {
		display: block;
		padding: clamp(20px, 2vw, 28px) 0;
		text-decoration: none;
		border-bottom: 1px solid var(--paper-rule);
	}
	.along h3 {
		margin: 0;
		font-size: 20px;
		text-decoration: underline 1px transparent;
		text-underline-offset: 0.3em;
		transition: text-decoration-color 160ms ease;
	}
	.along a:is(:hover, :focus-visible) h3 {
		text-decoration-color: var(--lamp-deep);
	}
	.along p {
		margin-top: 8px;
		color: var(--paper-ink-2);
	}

	/* on a narrow screen each stage carries the picture as it stands at it */
	@media (max-width: 960px) {
		.walk {
			grid-template-columns: minmax(0, 1fr);
		}
		.stay {
			display: none;
		}
		.steps > li {
			min-height: 0;
			padding: 0 0 48px;
			border-top: 0;
		}
		.steps > li::before {
			display: none;
		}
		.here {
			display: block;
			margin: 0 calc(-1 * var(--pad)) 4px;
		}
		.n {
			padding-top: 20px;
		}
		dd {
			font-size: 16px;
		}
		.cap {
			font-size: 17px;
		}
		.along {
			grid-template-columns: minmax(0, 1fr);
			gap: 0;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.steps > li::before {
			transition: none;
		}
	}
</style>
