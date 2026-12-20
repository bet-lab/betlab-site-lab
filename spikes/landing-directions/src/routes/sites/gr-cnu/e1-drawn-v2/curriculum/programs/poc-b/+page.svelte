<script lang="ts">
	// 비교과 프로그램 as three sheets of tracing paper laid one over the next, down across a picture of
	// the field and on onto the page: each kind is a sheet, its name and what it holds written on it,
	// and where one sheet lies over another the paper is doubled. Under the last of them, where the work
	// a student takes part in is kept.
	import PageHead from '#lib/gr-cnu/e1-drawn-v2/PageHead.svelte';
	import PartTabs from '#lib/gr-cnu/e1-drawn-v2/PartTabs.svelte';
	import { POSTS } from '#lib/gr-cnu/e1-drawn-v2/content.js';
	import { PROGRAMS } from '#lib/gr-cnu/e1-drawn-v2/pages.js';
	import { SITE, own, to } from '#lib/gr-cnu/e1-drawn-v2/site.js';

	const roof = POSTS.find((p) => p.id === 'a07')!;
	let lost = $state(false);
</script>

<svelte:head>
	<title>비교과 프로그램 — {SITE.name}</title>
	<meta name="description" content={PROGRAMS.lead} />
</svelte:head>

<PageHead title={PROGRAMS.title} lead={PROGRAMS.lead} />

<div class="body tabs"><PartTabs /></div>

<section class="body" aria-label="세 갈래">
	<div class="desk">
		<div class="photo" class:lost>
			{#if !lost}<img src={own(roof.photo)} alt={roof.alt} decoding="async" onerror={() => (lost = true)} />{/if}
		</div>
		<ol class="sheets">
			{#each PROGRAMS.kinds as k, i (k.name)}
				<li class="sheet s{i + 1}">
					<i class="tape a" aria-hidden="true"></i>
					<i class="tape b" aria-hidden="true"></i>
					<h2><span class="n num">{i + 1}</span>{k.name}</h2>
					<p class="line">{k.line}</p>
					<ul>
						{#each k.items as it (it)}<li>{it}</li>{/each}
					</ul>
				</li>
			{/each}
		</ol>
		<section class="log" aria-labelledby="log-head">
			<h2 class="rule-head" id="log-head">{PROGRAMS.logHead}</h2>
			<p>{PROGRAMS.logLine}</p>
			<div class="links">
				<a class="more under" href={to(PROGRAMS.feedLink.path)}>{PROGRAMS.feedLink.label}</a>
				<a class="more under" href={to(PROGRAMS.noticeLink.path)}>{PROGRAMS.noticeLink.label}</a>
			</div>
		</section>
	</div>
</section>

<style>
	/* the desk: the picture of the field, and the sheets laid down across it and on past its foot */
	.desk {
		--lap: clamp(44px, 4.4vw, 64px);
		display: grid;
		grid-template-columns: repeat(12, minmax(0, 1fr));
		grid-template-rows: clamp(140px, 14vw, 200px) auto auto auto;
		column-gap: clamp(12px, 1.4vw, 20px);
	}
	.photo {
		grid-column: 1 / -1;
		grid-row: 1 / 4;
		background: var(--paper-rule);
		overflow: hidden;
	}
	.photo img {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
		object-position: 50% 40%;
	}
	.sheets {
		display: contents;
		list-style: none;
	}
	/* a sheet of tracing paper, the landing's paper made thick enough to write on: the picture comes
	   through it faintly, and where two sheets lie one over the other the paper is doubled */
	.sheet {
		position: relative;
		grid-row: var(--row);
		grid-column: var(--col);
		margin: 0;
		padding: clamp(28px, 3vw, 44px) clamp(24px, 2.8vw, 40px) clamp(32px, 3.4vw, 48px);
		background: rgb(240 237 230 / 0.9);
		border: 1px solid rgb(255 255 255 / 0.55);
		box-shadow: 0 10px 22px -18px rgb(20 24 30 / 0.5);
		display: flex;
		flex-direction: column;
		gap: 14px;
	}
	.s1 {
		--row: 2;
		--col: 2 / 8;
		transform: rotate(-0.6deg);
	}
	.s2 {
		--row: 3;
		--col: 5 / 11;
		margin-top: calc(-1 * var(--lap));
		transform: rotate(0.5deg);
	}
	.s3 {
		--row: 4;
		--col: 7 / 13;
		margin-top: calc(-1 * var(--lap));
		transform: rotate(-0.35deg);
	}
	/* taped down at its two top corners, the way the landing's sheets are */
	.tape {
		position: absolute;
		top: -2px;
		width: 52px;
		height: 14px;
		background: rgb(214 201 166 / 0.78);
	}
	.tape.a {
		left: -14px;
		transform: rotate(-38deg);
	}
	.tape.b {
		right: -14px;
		transform: rotate(38deg);
	}
	.sheet h2 {
		font-size: var(--fs-head);
		font-weight: var(--fw-head);
		letter-spacing: var(--ls-head);
		line-height: var(--lh-head);
	}
	.n {
		margin-right: 12px;
		font-size: var(--fs-small);
		color: var(--lamp-deep);
		font-weight: var(--fw-ui);
		letter-spacing: 0;
		vertical-align: 0.2em;
	}
	.line {
		color: var(--paper-ink-2);
		max-width: 26em;
	}
	ul {
		list-style: none;
		margin: 4px 0 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		column-gap: 24px;
	}
	ul li {
		padding: 11px 0;
		border-top: 1px solid rgb(43 48 55 / 0.22);
		font-size: 17px;
		font-weight: var(--fw-ui);
		word-break: keep-all;
	}

	/* where the work taken part in is kept: on the page, beside the last sheet */
	.log {
		grid-row: 4;
		grid-column: 1 / 6;
		align-self: end;
		padding: clamp(40px, 4vw, 56px) 0 4px;
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 14px;
	}
	.log .rule-head {
		align-self: stretch;
	}
	.log p {
		color: var(--paper-ink-2);
		max-width: 24em;
	}
	.links {
		display: flex;
		flex-wrap: wrap;
		column-gap: 28px;
	}

	@media (max-width: 960px) {
		.desk {
			grid-template-columns: repeat(8, minmax(0, 1fr));
			grid-template-rows: clamp(160px, 30vw, 240px) auto auto auto;
		}
		.s1 {
			--col: 1 / 8;
		}
		.s2 {
			--col: 2 / 9;
		}
		.s3 {
			--col: 1 / 8;
		}
		.log {
			grid-row: 5;
			grid-column: 1 / -1;
		}
	}
	@media (max-width: 640px) {
		.desk {
			--lap: 28px;
			grid-template-columns: minmax(0, 1fr);
			grid-template-rows: 200px auto auto auto;
			column-gap: 0;
		}
		.photo {
			margin-inline: calc(-1 * var(--pad));
		}
		.s1,
		.s2,
		.s3 {
			--col: 1 / -1;
		}
		.s1 {
			margin-right: 14px;
		}
		.s2 {
			margin-left: 14px;
		}
		.s3 {
			margin-right: 8px;
			margin-left: 6px;
		}
		ul {
			grid-template-columns: minmax(0, 1fr);
		}
		ul li {
			padding: 9px 0;
		}
	}
</style>
