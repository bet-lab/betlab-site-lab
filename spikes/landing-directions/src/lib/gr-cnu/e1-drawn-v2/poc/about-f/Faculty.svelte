<script lang="ts">
	// The faculty, after the night studio: every name set large on the dusk ground under its major, one row
	// above to narrow them by major or by the strand of a building each works on, and the chosen name opened
	// beside the index (under it, on the phone) with the fields each researches and the courses each teaches.
	import type { Member, Private } from '../../about/facts.js';
	import { FACULTY, STRANDS, strandsOf } from './copy.js';

	let { faculty, director }: { faculty: Member[]; director: Private['director'] } = $props();

	type Filter = { by: 'all' } | { by: 'major'; key: string } | { by: 'strand'; key: string };

	const majors = $derived([...new Set(faculty.map((m) => m.major))]);
	const strands = $derived(STRANDS.filter((s) => faculty.some((m) => strandsOf(m).includes(s.key))));
	const people = $derived(faculty.map((m, i) => ({ m, i, strands: strandsOf(m) })));

	let filter = $state<Filter>({ by: 'all' });
	let picked = $state(-1);

	const fits = (p: { m: Member; strands: string[] }, f: Filter) =>
		f.by === 'all' || (f.by === 'major' ? p.m.major === f.key : p.strands.includes(f.key));
	const keyOf = (f: Filter) => (f.by === 'all' ? '' : f.key);
	const pressed = (f: Filter) => filter.by === f.by && keyOf(filter) === keyOf(f);

	/** the name opened: the one picked, while it fits the filter; else the first that fits, the lead first */
	const sel = $derived.by(() => {
		const fitting = people.filter((p) => fits(p, filter));
		if (fitting.some((p) => p.i === picked)) return picked;
		return (fitting.find((p) => p.m.director) ?? fitting[0])?.i ?? 0;
	});
	const chosen = $derived(people[sel]);

	function choose(f: Filter) {
		filter = f;
	}
</script>

{#snippet card(p: { m: Member; strands: string[] })}
	<div class="card-in">
		{#if p.m.director}<p class="role">{director.role}</p>{/if}
		<p class="who"><span class="nm">{p.m.name}</span><span class="tt">{p.m.title}</span></p>
		<p class="mj">{p.m.major}</p>
		<h4>{FACULTY.fields}</h4>
		<ul class="fields">
			{#each p.m.fields as f (f)}<li>{f}</li>{/each}
		</ul>
		{#if p.m.teaches?.length}
			<h4>{FACULTY.teaches}</h4>
			<ul class="courses">
				{#each p.m.teaches as c (c)}<li>{c}</li>{/each}
			</ul>
		{/if}
		{#if p.strands.length}
			<p class="strands">{p.strands.join(' · ')}</p>
		{/if}
	</div>
{/snippet}

<div class="faculty">
	<div class="filter" role="group" aria-label={FACULTY.filter}>
		<button type="button" aria-pressed={pressed({ by: 'all' })} onclick={() => choose({ by: 'all' })}>{FACULTY.all}</button>
		{#each majors as k (k)}
			<button type="button" aria-pressed={pressed({ by: 'major', key: k })} onclick={() => choose({ by: 'major', key: k })}>{k}</button>
		{/each}
		<span class="sep" aria-hidden="true"></span>
		{#each strands as s (s.key)}
			<button type="button" aria-pressed={pressed({ by: 'strand', key: s.key })} onclick={() => choose({ by: 'strand', key: s.key })}
				>{s.key}</button
			>
		{/each}
	</div>

	<div class="grid">
		<div class="index">
			{#each majors as major (major)}
				<div class="block">
					<h3 class="major">{major}</h3>
					<ul class="names">
						{#each people.filter((p) => p.m.major === major) as p (p.i)}
							<li class:off={!fits(p, filter)} class:sel={sel === p.i}>
								<button type="button" aria-current={sel === p.i ? 'true' : undefined} onclick={() => (picked = p.i)}>
									<span class="nm">{p.m.name}</span>
									<span class="tt">{p.m.title}</span>
									{#if p.m.director}<span class="dir">{director.role}</span>{/if}
								</button>
								{#if sel === p.i}
									<div class="inline">{@render card(p)}</div>
								{/if}
							</li>
						{/each}
					</ul>
				</div>
			{/each}
		</div>
		<aside class="card" aria-live="polite">
			{#key sel}
				{#if chosen}{@render card(chosen)}{/if}
			{/key}
		</aside>
	</div>
</div>

<style>
	.faculty {
		color: var(--ink);
	}
	.filter {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 6px 4px;
		padding-bottom: 18px;
		border-bottom: 1px solid var(--rule);
	}
	.filter button {
		appearance: none;
		border: 1px solid transparent;
		background: none;
		color: var(--ink-3);
		font: inherit;
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		padding: 8px 12px;
		min-height: 40px;
		cursor: pointer;
		white-space: nowrap;
		transition:
			color 160ms ease,
			border-color 160ms ease;
	}
	.filter button:hover {
		color: var(--ink);
	}
	.filter button[aria-pressed='true'] {
		color: var(--ink);
		border-color: var(--ink-3);
	}
	.sep {
		width: 1px;
		height: 18px;
		margin-inline: 10px;
		background: var(--rule);
	}
	.grid {
		display: grid;
		grid-template-columns: minmax(0, 7fr) minmax(0, 4fr);
		gap: clamp(32px, 5vw, 88px);
		padding-top: clamp(32px, 3.6vw, 52px);
	}
	.block + .block {
		margin-top: clamp(36px, 3.6vw, 56px);
	}
	.major {
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: var(--ink-3);
		letter-spacing: 0;
		margin-bottom: 10px;
	}
	.names {
		list-style: none;
		padding: 0;
		display: flex;
		flex-wrap: wrap;
		column-gap: clamp(22px, 2.6vw, 44px);
	}
	.names li {
		transition: opacity 280ms ease;
	}
	.names li.off {
		opacity: 0.22;
	}
	.names button {
		appearance: none;
		border: 0;
		background: none;
		color: var(--ink-2);
		font: inherit;
		display: inline-flex;
		align-items: baseline;
		gap: 8px;
		padding: 8px 0;
		cursor: pointer;
		position: relative;
		transition: color 160ms ease;
	}
	.nm {
		font-size: clamp(24px, 0.9vw + 15px, 30px);
		font-weight: 300;
		letter-spacing: -0.01em;
		line-height: 1.3;
	}
	.tt {
		font-size: var(--fs-tiny);
		color: var(--ink-3);
	}
	.dir {
		font-size: var(--fs-tiny);
		font-weight: var(--fw-ui);
		color: var(--glow);
	}
	.names button:hover,
	.names li.sel button {
		color: var(--ink);
	}
	/* the name opened: a pencil line drawn under it */
	.names li.sel button::after {
		content: '';
		position: absolute;
		left: 0;
		right: 0;
		bottom: 4px;
		height: 1px;
		background: var(--glow);
	}
	.inline {
		display: none;
	}
	.card {
		position: sticky;
		top: calc(var(--head-h) + 40px);
		align-self: start;
		border-top: 1px solid var(--ink-3);
		padding-top: 22px;
		min-height: 22em;
	}
	.card-in {
		animation: rise 320ms ease both;
	}
	@keyframes rise {
		from {
			opacity: 0;
			transform: translateY(8px);
		}
	}
	.role {
		font-size: var(--fs-tiny);
		font-weight: var(--fw-ui);
		color: var(--glow);
		margin-bottom: 6px;
	}
	.who {
		display: flex;
		align-items: baseline;
		gap: 10px;
	}
	.who .nm {
		font-size: var(--fs-head);
		font-weight: var(--fw-head);
		color: var(--ink);
	}
	.who .tt {
		font-size: var(--fs-small);
	}
	.mj {
		margin-top: 4px;
		font-size: var(--fs-small);
		color: var(--ink-3);
	}
	h4 {
		margin: 26px 0 8px;
		font-size: var(--fs-tiny);
		font-weight: var(--fw-ui);
		color: var(--ink-3);
		letter-spacing: 0;
	}
	.fields,
	.courses {
		list-style: none;
		padding: 0;
		margin: 0;
	}
	.fields li {
		font-size: var(--fs-body);
		line-height: 1.6;
		color: var(--ink);
		word-break: keep-all;
	}
	.courses {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
	}
	.courses li {
		font-size: var(--fs-small);
		color: var(--ink-2);
		border: 1px solid var(--rule);
		padding: 4px 10px;
		white-space: nowrap;
	}
	.strands {
		margin-top: 26px;
		padding-top: 12px;
		border-top: 1px solid var(--rule);
		font-size: var(--fs-tiny);
		color: var(--ink-3);
	}
	@media (max-width: 820px) {
		.grid {
			grid-template-columns: minmax(0, 1fr);
		}
		.card {
			display: none;
		}
		.names {
			flex-direction: column;
		}
		.names li {
			border-bottom: 1px solid var(--rule);
		}
		.names button {
			width: 100%;
			padding: 12px 0;
		}
		.names li.sel button::after {
			display: none;
		}
		.inline {
			display: block;
			padding: 4px 0 24px;
		}
		.inline :is(.who, .role, .mj) {
			display: none;
		}
		.inline h4:first-of-type {
			margin-top: 8px;
		}
	}
	@media (max-width: 720px) {
		.filter {
			flex-wrap: nowrap;
			overflow-x: auto;
			margin-inline: calc(-1 * var(--pad));
			padding-inline: var(--pad);
			scrollbar-width: none;
		}
		.filter::-webkit-scrollbar {
			display: none;
		}
		.nm {
			font-size: 24px;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.card-in {
			animation: none;
		}
	}
</style>
