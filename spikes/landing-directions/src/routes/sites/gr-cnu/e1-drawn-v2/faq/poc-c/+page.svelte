<script lang="ts">
	// 자주 묻는 질문, begun by asking: a line to write a word on in the dusk head, the groups under it,
	// and the questions on the paper narrowing as the word is written — those found opened on their
	// answers, the word marked in them. The finding is done here in the page; nothing is sent anywhere.
	import PartTabs from '#lib/gr-cnu/e1-drawn-v2/PartTabs.svelte';
	import Head from '#lib/gr-cnu/e1-drawn-v2/poc/apply/Head.svelte';
	import { FAQ_HEAD, GROUPS, QUESTIONS, tie, type Asked } from '#lib/gr-cnu/e1-drawn-v2/poc/apply/faq.js';
	import { SITE, to } from '#lib/gr-cnu/e1-drawn-v2/site.js';

	let query = $state('');
	let group = $state<string | null>(null);

	const squeeze = (s: string) => s.toLowerCase().replace(/\s+/g, '');
	const terms = $derived(
		query
			.trim()
			.toLowerCase()
			.split(/\s+/)
			.filter((t) => t.length > 0)
	);
	const has = (q: Asked, term: string) => {
		const hay = [q.q, ...q.a, q.group].join(' ');
		return hay.toLowerCase().includes(term) || squeeze(hay).includes(squeeze(term));
	};
	const shown = $derived(QUESTIONS.filter((q) => (!group || q.group === group) && terms.every((t) => has(q, t))));
	const searching = $derived(terms.length > 0);

	/** words the answers hold, to look for with one press */
	const OFTEN = ['장학', '면접', '서류', '일정', '로그인'];

	const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
	/** a text in pieces, the pieces that are a word being looked for marked */
	function pieces(raw: string) {
		const text = tie(raw);
		if (!terms.length) return [{ t: text, hit: false }];
		const re = new RegExp(`(${terms.map(escape).join('|')})`, 'gi');
		return text
			.split(re)
			.filter((t) => t !== '')
			.map((t) => ({ t, hit: terms.includes(t.toLowerCase()) }));
	}
</script>

<svelte:head>
	<title>자주 묻는 질문 — {SITE.name}</title>
	<meta name="description" content={FAQ_HEAD.description} />
</svelte:head>

<Head title={FAQ_HEAD.title} lead={FAQ_HEAD.lead}>
	{#snippet under()}
		<div class="ask" role="search">
			<label class="ask-label" for="ask">질문에서 찾기</label>
			<div class="field">
				<input
					id="ask"
					type="search"
					bind:value={query}
					placeholder="장학, 면접, 로그인"
					autocomplete="off"
					enterkeyhint="search"
					spellcheck="false"
				/>
				{#if query}
					<button class="clear" type="button" onclick={() => (query = '')}>지우기</button>
				{/if}
			</div>
			<div class="often">
				<span class="often-label" id="often-label">바로 찾기</span>
				<div class="words" role="group" aria-labelledby="often-label">
					{#each OFTEN as w (w)}
						<button type="button" class="word" aria-pressed={query.trim() === w} onclick={() => (query = w)}>{w}</button>
					{/each}
				</div>
			</div>
			<div class="groups" role="group" aria-label="질문 갈래">
				<button type="button" aria-pressed={group === null} onclick={() => (group = null)}>전체</button>
				{#each GROUPS as g (g)}
					<button type="button" aria-pressed={group === g} onclick={() => (group = group === g ? null : g)}>{g}</button>
				{/each}
			</div>
		</div>
	{/snippet}
</Head>

<div class="body tabs"><PartTabs /></div>

<div class="body">
	<p class="status" role="status">
		{#if searching}
			<span class="term">{query.trim()}</span>{group ? ` · ${group}` : ''} — 질문 {shown.length}개
		{:else}
			{group ?? '전체'} 질문 {shown.length}개
		{/if}
	</p>
	{#if shown.length}
		<ul class="qs">
			{#each shown as q (q.q)}
				<li>
					<details open={searching}>
						<summary>
							<span class="g">{q.group}</span>
							<span class="q">{#each pieces(q.q) as p, i (i)}{#if p.hit}<mark>{p.t}</mark>{:else}{p.t}{/if}{/each}</span>
							<span class="mark" aria-hidden="true"></span>
						</summary>
						<div class="a">
							{#each q.a as a (a)}
								<p>{#each pieces(a) as p, i (i)}{#if p.hit}<mark>{p.t}</mark>{:else}{p.t}{/if}{/each}</p>
							{/each}
							<div class="actions">
								{#each q.actions as action (action.path)}
									<a class="under" href={to(action.path)}>{action.label}</a>
								{/each}
							</div>
						</div>
					</details>
				</li>
			{/each}
		</ul>
	{:else}
		<div class="none">
			<p>찾는 질문이 없습니다. 다른 낱말로 찾아보거나, 학부 사무실에 물어 주세요.</p>
			<button class="reset under" type="button" onclick={() => ((query = ''), (group = null))}>모든 질문 보기</button>
		</div>
	{/if}
	<a class="more under" href={to(FAQ_HEAD.elsewhere.path)}>{FAQ_HEAD.elsewhere.label}</a>
</div>

<style>
	/* ── the line to ask on, in the dusk head ──────────────────────────────────────────────── */
	.ask {
		max-width: 760px;
	}
	.ask-label {
		display: block;
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: var(--ink-3);
		margin-bottom: 6px;
	}
	.field {
		position: relative;
		display: flex;
		align-items: center;
		gap: 16px;
		border-bottom: 1px solid var(--ink-3);
		transition: border-color 160ms ease;
	}
	.field:focus-within {
		border-bottom-color: var(--glow);
	}
	input {
		flex: 1;
		min-width: 0;
		font: inherit;
		font-size: clamp(19px, 1.6vw, 23px);
		letter-spacing: var(--ls-head);
		color: var(--ink);
		background: none;
		border: 0;
		padding: 14px 0 12px;
		-webkit-appearance: none;
		appearance: none;
	}
	input::placeholder {
		color: var(--ink-3);
		opacity: 1;
	}
	input::-webkit-search-cancel-button {
		-webkit-appearance: none;
		appearance: none;
	}
	/* the line itself shows the focus: the lamp's colour under the words */
	input:focus-visible {
		outline: none;
	}
	.clear {
		font: inherit;
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: var(--ink-2);
		background: none;
		border: 0;
		padding: 0 2px;
		min-height: 44px;
		cursor: pointer;
	}
	.clear:hover {
		color: var(--glow);
	}
	.often {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 4px 18px;
		margin-top: 14px;
		font-size: var(--fs-small);
	}
	.often-label {
		color: var(--ink-3);
		font-weight: var(--fw-ui);
	}
	.words {
		display: flex;
		flex-wrap: wrap;
		column-gap: 16px;
	}
	.word {
		font: inherit;
		font-size: var(--fs-small);
		color: var(--ink-2);
		background: none;
		border: 0;
		padding: 8px 0;
		cursor: pointer;
		text-decoration: underline 1px var(--rule);
		text-underline-offset: 0.34em;
	}
	.word:hover,
	.word[aria-pressed='true'] {
		color: var(--ink);
		text-decoration-color: var(--glow);
	}
	.groups {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
		margin-top: 22px;
	}
	.groups button {
		font: inherit;
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: var(--ink-2);
		background: none;
		border: 1px solid var(--rule);
		min-height: 36px;
		padding: 0 16px;
		cursor: pointer;
		transition: border-color 160ms ease, color 160ms ease;
	}
	.groups button:hover {
		border-color: var(--ink-3);
		color: var(--ink);
	}
	.groups button[aria-pressed='true'] {
		background: var(--ink);
		border-color: var(--ink);
		color: var(--ground);
	}

	/* ── what is found, on the paper ───────────────────────────────────────────────────────── */
	.status {
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: var(--paper-ink-3);
		padding-bottom: 12px;
	}
	.term {
		color: var(--paper-ink);
	}
	.qs {
		list-style: none;
		margin: 0;
		padding: 0;
		border-top: 1px solid var(--paper-ink-3);
	}
	.qs li {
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
		text-decoration: underline 1px var(--lamp-deep);
		text-underline-offset: 0.3em;
	}
	/* the word looked for: underlined by the lamp, not filled */
	mark {
		background: none;
		color: inherit;
		text-decoration: underline 2px var(--lamp-deep);
		text-underline-offset: 0.24em;
		text-decoration-skip-ink: none;
	}
	.mark {
		position: relative;
		width: 13px;
		height: 13px;
		align-self: center;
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
	.actions {
		display: flex;
		flex-wrap: wrap;
		column-gap: 24px;
	}
	.actions a {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		color: var(--lamp-deep);
		font-weight: var(--fw-item);
		font-size: var(--fs-menu);
	}
	.none {
		border-top: 1px solid var(--paper-ink-3);
		padding: 28px 0;
		color: var(--paper-ink-2);
	}
	.reset {
		font: inherit;
		font-weight: var(--fw-ui);
		color: var(--paper-ink);
		background: none;
		border: 0;
		padding: 10px 0;
		margin-top: 6px;
		cursor: pointer;
	}
	@media (prefers-reduced-motion: reduce) {
		.mark::after,
		.field,
		.groups button {
			transition: none;
		}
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
		input {
			font-size: 18px;
		}
		/* the five groups on one row of a phone */
		.groups {
			gap: 6px;
		}
		.groups button {
			padding: 0 10px;
		}
	}
</style>
