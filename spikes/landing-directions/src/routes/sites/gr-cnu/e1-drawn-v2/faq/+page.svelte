<script lang="ts">
	// 자주 묻는 질문: the questions in their groups, each opening on its answer. They open without
	// script; a group's name above narrows the list.
	import PageHead from '#lib/gr-cnu/e1-drawn-v2/PageHead.svelte';
	import { FAQ } from '#lib/gr-cnu/e1-drawn-v2/content.js';
	import { SITE } from '#lib/gr-cnu/e1-drawn-v2/site.js';

	const GROUPS = [...new Set(FAQ.map((q) => q.group))];
	let group = $state<string | null>(null);
	const shown = $derived(group ? FAQ.filter((q) => q.group === group) : FAQ);
</script>

<svelte:head>
	<title>자주 묻는 질문 — {SITE.name}</title>
	<meta name="description" content="그린리모델링과 과정, 지원, 사이트 이용에 관해 자주 묻는 질문." />
</svelte:head>

<PageHead title={{ d: ['자주 묻는 질문'], p: ['자주 묻는 질문'] }} lead="그린리모델링과 과정, 지원과 사이트 이용에 관해 자주 묻는 것들입니다." />

<div class="body">
	<div class="groups" role="group" aria-label="질문 분류">
		<button type="button" aria-pressed={group === null} onclick={() => (group = null)}>전체</button>
		{#each GROUPS as g (g)}
			<button type="button" aria-pressed={group === g} onclick={() => (group = g)}>{g}</button>
		{/each}
	</div>
	<ul class="qs">
		{#each shown as q (q.q)}
			<li>
				<details>
					<summary><span class="g">{q.group}</span><span class="q">{q.q}</span><span class="mark" aria-hidden="true"></span></summary>
					<div class="a">
						{#each q.a as a (a)}<p>{a}</p>{/each}
					</div>
				</details>
			</li>
		{/each}
	</ul>
</div>

<style>
	.groups {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
		margin-bottom: 28px;
	}
	.groups button {
		font: inherit;
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: var(--paper-ink-2);
		background: none;
		border: 1px solid var(--paper-rule);
		min-height: 36px;
		padding: 0 16px;
		cursor: pointer;
	}
	.groups button:hover {
		border-color: var(--paper-ink-3);
		color: var(--paper-ink);
	}
	.groups button[aria-pressed='true'] {
		background: var(--paper-ink);
		border-color: var(--paper-ink);
		color: var(--paper);
	}
	.qs {
		list-style: none;
		margin: 0;
		padding: 0;
		border-top: 1px solid var(--paper-ink-3);
	}
	li {
		border-bottom: 1px solid var(--paper-rule);
	}
	summary {
		display: grid;
		grid-template-columns: 120px minmax(0, 1fr) 20px;
		gap: clamp(20px, 3vw, 40px);
		align-items: baseline;
		padding: 20px 0;
		cursor: pointer;
		list-style: none;
	}
	summary::-webkit-details-marker {
		display: none;
	}
	.g {
		font-size: var(--fs-small);
		color: var(--lamp-deep);
		font-weight: var(--fw-ui);
	}
	.q {
		font-size: 17px;
		font-weight: var(--fw-item);
		text-wrap: balance;
	}
	summary:hover .q {
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.3em;
		text-decoration-color: var(--lamp-deep);
	}
	/* open and shut: a pencil cross that loses its upright */
	.mark {
		position: relative;
		width: 14px;
		height: 14px;
		align-self: center;
	}
	.mark::before,
	.mark::after {
		content: '';
		position: absolute;
		left: 0;
		top: 6.5px;
		width: 14px;
		height: 1px;
		background: var(--paper-ink);
		transition: transform 200ms ease;
	}
	.mark::after {
		transform: rotate(90deg);
	}
	details[open] .mark::after {
		transform: rotate(0deg);
	}
	.a {
		padding: 0 0 24px calc(120px + clamp(20px, 3vw, 40px));
		display: flex;
		flex-direction: column;
		gap: 12px;
		color: var(--paper-ink-2);
		max-width: calc(var(--measure) + 160px);
	}
	@media (pointer: coarse) {
		.groups button {
			min-height: 44px;
		}
	}
	@media (max-width: 720px) {
		summary {
			grid-template-columns: minmax(0, 1fr) 20px;
			gap: 4px 16px;
		}
		.g {
			grid-column: 1 / -1;
		}
		.a {
			padding-left: 0;
		}
	}
</style>
