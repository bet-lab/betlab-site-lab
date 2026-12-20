<script lang="ts">
	// 자주 묻는 질문 laid out as cards on the paper, each question a sheet with its group above it, so all
	// of them are seen at once; a sheet opens on its answer where it lies. The last sheet sends the
	// questions not here to the school office.
	import PartTabs from '#lib/gr-cnu/e1-drawn-v2/PartTabs.svelte';
	import Head from '#lib/gr-cnu/e1-drawn-v2/poc/apply/Head.svelte';
	import { FAQ_HEAD, QUESTIONS, tie } from '#lib/gr-cnu/e1-drawn-v2/poc/apply/faq.js';
	import { SITE, to } from '#lib/gr-cnu/e1-drawn-v2/site.js';
</script>

<svelte:head>
	<title>자주 묻는 질문 — {SITE.name}</title>
	<meta name="description" content={FAQ_HEAD.description} />
</svelte:head>

<Head title={FAQ_HEAD.title} lead={FAQ_HEAD.lead} low />

<div class="body tabs"><PartTabs /></div>

<div class="body">
	<ul class="cards">
		{#each QUESTIONS as q (q.q)}
			<li>
				<details class="card">
					<summary>
						<span class="g">{q.group}</span>
						<span class="q">{q.q}</span>
						<span class="mark" aria-hidden="true"></span>
					</summary>
					<div class="a">
						{#each q.a as a (a)}<p>{tie(a)}</p>{/each}
						<div class="actions">
							{#each q.actions as action (action.path)}
								<a class="under" href={to(action.path)}>{action.label}</a>
							{/each}
						</div>
					</div>
				</details>
			</li>
		{/each}
		<li class="else">
			<p class="g">그 밖의 질문</p>
			<p class="q">여기에 없는 것은 학부 사무실에 물어 주세요.</p>
			<a class="under" href={to(FAQ_HEAD.elsewhere.path)}>찾아오는 길과 연락처</a>
		</li>
	</ul>
</div>

<style>
	.cards {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: clamp(12px, 1.4vw, 20px);
		align-items: start;
	}
	.card,
	.else {
		box-sizing: border-box;
		background: rgb(255 255 255 / 0.42);
		border: 1px solid var(--paper-rule);
		transition: border-color 160ms ease, background-color 160ms ease;
	}
	.card:hover,
	.card[open] {
		border-color: var(--paper-ink-3);
	}
	.card[open] {
		background: rgb(255 255 255 / 0.62);
	}
	summary {
		display: grid;
		grid-template-rows: auto 1fr auto;
		gap: 12px;
		min-height: clamp(150px, 11.5vw, 172px);
		box-sizing: border-box;
		padding: clamp(20px, 2vw, 28px);
		cursor: pointer;
		list-style: none;
	}
	summary::-webkit-details-marker {
		display: none;
	}
	.g {
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: var(--lamp-deep);
	}
	.q {
		font-size: clamp(18px, 1.45vw, 21px);
		font-weight: var(--fw-item);
		letter-spacing: -0.01em;
		line-height: 1.45;
		text-wrap: balance;
		color: var(--paper-ink);
	}
	summary:hover .q {
		text-decoration: underline 1px var(--lamp-deep);
		text-underline-offset: 0.3em;
	}
	/* open and shut: a pencil cross that loses its upright, at the sheet's lower corner */
	.mark {
		position: relative;
		justify-self: end;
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
		transition: transform 200ms ease;
	}
	.mark::after {
		transform: rotate(90deg);
	}
	.card[open] .mark::after {
		transform: rotate(0deg);
	}
	.card[open] summary {
		min-height: 0;
	}
	.a {
		display: flex;
		flex-direction: column;
		gap: 10px;
		margin: 0 clamp(20px, 2vw, 28px);
		padding: 18px 0 clamp(20px, 2vw, 28px);
		border-top: 1px solid var(--paper-rule);
		color: var(--paper-ink-2);
		font-size: 15px;
	}
	.actions {
		display: flex;
		flex-wrap: wrap;
		column-gap: 20px;
	}
	.actions a {
		display: inline-flex;
		align-items: center;
		min-height: 40px;
		color: var(--lamp-deep);
		font-weight: var(--fw-item);
		font-size: var(--fs-menu);
	}
	.actions a:hover {
		text-decoration-thickness: 2px;
	}
	/* the sheet for the questions not here: plain, no fold */
	.else {
		display: grid;
		grid-template-rows: auto 1fr auto;
		gap: 12px;
		min-height: clamp(150px, 11.5vw, 172px);
		padding: clamp(20px, 2vw, 28px);
		background: none;
		border-style: solid;
	}
	.else .g {
		color: var(--paper-ink-3);
	}
	.else .q {
		font-weight: var(--fw-head);
	}
	.else a {
		justify-self: start;
		font-size: var(--fs-menu);
		font-weight: var(--fw-ui);
		padding: 6px 0;
	}
	@media (prefers-reduced-motion: reduce) {
		.mark::after,
		.card,
		.else {
			transition: none;
		}
	}
	@media (max-width: 1100px) {
		.cards {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
	@media (max-width: 640px) {
		.cards {
			grid-template-columns: minmax(0, 1fr);
		}
		summary,
		.else {
			min-height: 0;
		}
		/* one sheet to a row: the cross comes up beside the question */
		summary {
			grid-template-columns: minmax(0, 1fr) 13px;
			grid-template-rows: auto auto;
			column-gap: 20px;
		}
		summary .g {
			grid-column: 1 / -1;
		}
		.mark {
			grid-column: 2;
			grid-row: 2;
			align-self: center;
		}
	}
</style>
