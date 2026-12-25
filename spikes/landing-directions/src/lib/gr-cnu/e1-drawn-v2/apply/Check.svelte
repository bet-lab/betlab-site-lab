<script lang="ts">
	// Whether one may apply, before writing anything: a few things to choose, and beside them what they come to — that one may, and
	// the credits then left to take, or what is still missing. It is told as soon as it is known. Nothing chosen is kept anywhere.
	import CourseName from '../CourseName.svelte';
	import Phrases from '../Phrases.svelte';
	import { to } from '../site.js';
	import { plain, type Major } from '../programme.js';
	import { CHECK } from './copy.js';

	const id = $props.id();

	let major = $state<Major>();
	let at = $state<Record<string, number>>({});
	/** the core courses had already; another major has others */
	let had = $state<string[]>([]);

	const names = $derived(CHECK && major ? CHECK.had.of(major) : []);
	const taken = $derived(names.filter((n) => had.includes(n)).length);
	const all = $derived(names.length > 0 && taken === names.length);
	const asked = $derived(CHECK?.asks ?? []);
	/** what stands in the way, as far as is known */
	const no = $derived(asked.filter((a) => at[a.id] !== undefined && !a.ok(at[a.id])));
	const left = $derived([...(major ? [] : [CHECK?.major.name ?? '']), ...asked.filter((a) => at[a.id] === undefined).map((a) => a.name)]);
	const says = $derived(
		!CHECK ? '' : all || no.some((a) => a.ever) ? CHECK.never : no.length ? CHECK.notYet : left.length ? '' : CHECK.yes
	);
</script>

{#if CHECK}
	{@const c = CHECK}
	<section class="check" aria-labelledby="{id}-head">
		<div class="in">
			<div class="ask">
				<h2 id="{id}-head">{c.name}</h2>
				<p class="lead"><Phrases of={c.lead} /></p>
				<form autocomplete="off" onsubmit={(e) => e.preventDefault()}>
					<div class="row" role="radiogroup" aria-labelledby="{id}-major">
						<span class="name" id="{id}-major">{c.major.name}</span>
						<div class="of">
							{#each c.major.of as m (m.id)}
								<label><input type="radio" name="{id}-major" value={m.id} bind:group={major} /><span>{m.name}</span></label>
							{/each}
						</div>
					</div>
					{#each c.asks as a (a.id)}
						<div class="row" role="radiogroup" aria-labelledby="{id}-{a.id}">
							<span class="name" id="{id}-{a.id}">{a.name}</span>
							<div class="of">
								{#each a.of as o, i (o)}
									<label><input type="radio" name="{id}-{a.id}" value={i} bind:group={at[a.id]} /><span>{o}</span></label>
								{/each}
							</div>
						</div>
					{/each}
					<div class="row" role="group" aria-labelledby="{id}-had">
						<span class="name" id="{id}-had">{c.had.name}</span>
						{#if names.length}
							<div class="of courses">
								{#each names as n (n)}
									<label><input type="checkbox" value={n} bind:group={had} aria-label={plain(n)} /><span><CourseName of={n} /></span></label>
								{/each}
							</div>
						{:else}
							<p class="none">{c.had.none}</p>
						{/if}
					</div>
				</form>
				<p class="kept">{c.kept}</p>
			</div>
			<div class="answer" role="status">
				{#if says === c.yes}
					<p class="says">{says}</p>
					<p class="sub">{c.todo.name}</p>
					<dl>
						{#each c.todo.of(taken) as t (t.name)}
							<div><dt>{t.name}</dt><dd><span class="num">{t.credits}</span>학점</dd></div>
						{/each}
					</dl>
					<p class="note"><Phrases of={c.todo.more} /></p>
					<a class="under" href={to(c.link.path)}>{c.link.label}</a>
				{:else if says}
					<p class="says">{says}</p>
					<ul>
						{#each no as a (a.id)}<li><Phrases of={a.no} /></li>{/each}
						{#if all}<li><Phrases of={c.allHad} /></li>{/if}
					</ul>
				{:else if left.length === c.asks.length + 1}
					<p class="wait"><Phrases of={c.wait.all} /></p>
				{:else}
					<p class="wait">{c.wait.some}</p>
					<ul class="left">{#each left as l (l)}<li>{l}</li>{/each}</ul>
				{/if}
			</div>
		</div>
	</section>
{/if}

<style>
	.check {
		padding: clamp(48px, 6vw, 92px) max(var(--pad), calc((100% - var(--max)) / 2 + var(--pad))) 0;
		background: var(--paper);
		color: var(--paper-ink);
		--ring: var(--lamp-deep);
	}
	/* nothing answers without the script */
	@media (scripting: none) {
		.check {
			display: none;
		}
	}
	.in {
		display: grid;
		grid-template-columns: minmax(0, 1fr) clamp(280px, 27vw, 380px);
		column-gap: clamp(40px, 6.6vw, 104px);
		align-items: start;
	}
	h2 {
		font-size: var(--fs-scene);
		font-weight: var(--fw-scene);
		letter-spacing: var(--ls-head);
		line-height: var(--lh-head);
	}
	.lead {
		margin-top: 8px;
		color: var(--paper-ink-2);
	}
	form {
		margin-top: clamp(20px, 2.4vw, 34px);
		border-top: 1px solid var(--paper-ink-3);
	}
	.row {
		display: grid;
		grid-template-columns: 10.5em minmax(0, 1fr);
		column-gap: 20px;
		align-items: baseline;
		padding: 10px 0;
		border-bottom: 1px solid var(--paper-rule);
	}
	.name {
		color: var(--paper-ink-3);
		font-size: var(--fs-small);
	}
	.of {
		display: flex;
		flex-wrap: wrap;
		column-gap: 32px;
	}
	.of.courses {
		display: grid;
		grid-template-columns: repeat(2, max-content);
		column-gap: 40px;
	}
	label {
		display: inline-flex;
		align-items: baseline;
		gap: 10px;
		padding: 7px 0;
		color: var(--paper-ink-2);
		cursor: pointer;
	}
	label:hover {
		color: var(--paper-ink);
	}
	label:has(:checked) {
		color: var(--paper-ink);
		font-weight: var(--fw-ui);
	}
	input {
		flex: none;
		width: 16px;
		height: 16px;
		margin: 0;
		align-self: center;
		accent-color: var(--lamp-deep);
		cursor: pointer;
	}
	.none {
		padding: 7px 0;
		color: var(--paper-ink-3);
	}
	.kept {
		margin-top: 14px;
		color: var(--paper-ink-3);
		font-size: var(--fs-small);
	}
	.answer {
		min-height: 17em;
	}
	.says {
		font-size: var(--fs-scene);
		font-weight: var(--fw-scene);
		letter-spacing: var(--ls-head);
		line-height: var(--lh-head);
	}
	.sub {
		margin-top: 20px;
		color: var(--paper-ink-2);
	}
	dl {
		margin: 10px 0 0;
		border-top: 1px solid var(--paper-ink-3);
	}
	dl div {
		display: flex;
		justify-content: space-between;
		padding: 12px 0;
		border-bottom: 1px solid var(--paper-rule);
	}
	dd {
		margin: 0;
		font-weight: var(--fw-item);
	}
	.note {
		margin-top: 14px;
		color: var(--paper-ink-2);
		font-size: var(--fs-small);
	}
	.answer .under {
		display: inline-block;
		margin-top: 12px;
	}
	ul {
		list-style: none;
		margin: 16px 0 0;
		padding: 0;
	}
	li + li {
		margin-top: 10px;
	}
	.wait {
		color: var(--paper-ink-2);
	}
	.left {
		margin-top: 8px;
	}
	.left li + li {
		margin-top: 2px;
	}
	@media (max-width: 900px) {
		.in {
			grid-template-columns: minmax(0, 1fr);
			row-gap: 36px;
		}
		.answer {
			min-height: 0;
		}
	}
	@media (max-width: 640px) {
		.row {
			grid-template-columns: minmax(0, 1fr);
			row-gap: 2px;
			padding: 14px 0 10px;
		}
		.of {
			column-gap: 26px;
		}
		.of.courses {
			grid-template-columns: minmax(0, 1fr);
		}
	}
	@media (pointer: coarse) {
		label {
			padding: 10px 0;
		}
	}
</style>
