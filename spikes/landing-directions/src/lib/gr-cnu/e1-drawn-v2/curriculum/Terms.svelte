<script lang="ts">
	// The courses of the two majors by the term they are given in, and by what they count towards. A table on a wide
	// screen: the two majors share its columns, so the terms of one stand under those of the other. On a narrower one, for
	// each major a list of its terms. Only one of the two is ever shown, so a screen reader meets the courses once.
	import CourseName from '../CourseName.svelte';
	import { termOf, type Course, type Major, type Programme, type Round } from '../programme.js';
	import { TERMS } from './copy.js';

	let { plan }: { plan: Programme } = $props();

	/** The internship and the capstones count as general ones. */
	const counts = (r: Round): Round => (r === 'last' ? 'general' : r);
	const kinds = TERMS.rounds;
	const majors = $derived(
		(['eng', 'des'] as Major[]).map((id) => {
			const all = Object.entries(plan.courses[id]).flatMap(([r, list]) => list.map((c) => ({ ...c, as: counts(r as Round) })));
			return { id, name: TERMS.majors[id], all };
		})
	);
	const terms = $derived([...new Set(majors.flatMap((m) => m.all.map((c) => c.term)))].sort());
	const years = $derived([...new Set(terms.map((t) => t[0]))].map((y) => ({ y, long: terms.filter((t) => t[0] === y).length })));
	const nameOf = (as: Round) => kinds.find((k) => k.id === as)!.name;
	const order = (a: Course & { as: Round }, b: Course & { as: Round }) => kinds.findIndex((k) => k.id === a.as) - kinds.findIndex((k) => k.id === b.as);
</script>

<section class="terms" aria-labelledby="curriculum-terms">
	<div class="head">
		<h2 id="curriculum-terms">{TERMS.title}</h2>
		<p>{TERMS.note}</p>
	</div>
	<table>
		<thead>
			<tr>
				<td rowspan="2"></td>
				{#each years as { y, long } (y)}<th scope="colgroup" colspan={long}>{y}학년</th>{/each}
			</tr>
			<tr>
				{#each terms as t (t)}<th scope="col">{t[2]}학기</th>{/each}
			</tr>
		</thead>
		{#each majors as m (m.id)}
			<tbody>
				<tr><th class="major" scope="rowgroup" colspan={terms.length + 1}>{m.name}</th></tr>
				{#each kinds as k (k.id)}
					<tr>
						<th scope="row">{k.name}<span>{k.asks}</span></th>
						{#each terms as t (t)}
							<td>
								{#each m.all.filter((c) => c.term === t && c.as === k.id) as c (c.name)}<span><CourseName of={c.name} /></span>{/each}
							</td>
						{/each}
					</tr>
				{/each}
			</tbody>
		{/each}
	</table>
	<div class="lists">
		{#each majors as m (m.id)}
			<div>
				<h3 class="major">{m.name}</h3>
				<dl>
					{#each terms.filter((t) => m.all.some((c) => c.term === t)) as t (t)}
						<div>
							<dt>{termOf(t)}</dt>
							{#each m.all.filter((c) => c.term === t).sort(order) as c (c.name)}
								<dd><span><CourseName of={c.name} /></span> <span class="kind">{nameOf(c.as)}</span></dd>
							{/each}
						</div>
					{/each}
				</dl>
			</div>
		{/each}
	</div>
</section>

<style>
	.terms {
		padding: clamp(56px, 6.5vw, 96px) max(var(--pad), calc((100% - var(--max)) / 2 + var(--pad))) 0;
		background: var(--paper);
		color: var(--paper-ink);
		--ring: var(--lamp-deep);
	}
	.head {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		justify-content: space-between;
		gap: 4px 32px;
	}
	h2 {
		font-size: var(--fs-scene);
		font-weight: var(--fw-scene);
		letter-spacing: var(--ls-head);
		line-height: var(--lh-head);
	}
	.head p {
		color: var(--paper-ink-2);
	}
	table {
		width: 100%;
		margin-top: clamp(22px, 2.4vw, 34px);
		table-layout: fixed;
		border-collapse: collapse;
	}
	th,
	td {
		padding: 0 14px 0 0;
		text-align: left;
		vertical-align: top;
		font-weight: inherit;
	}
	thead {
		font-size: var(--fs-small);
		line-height: 1.5;
	}
	thead td {
		width: clamp(100px, 11.4%, 150px);
	}
	thead tr:first-child th {
		font-weight: var(--fw-item);
	}
	thead tr:last-child th {
		padding-bottom: 14px;
		color: var(--paper-ink-2);
	}
	.major {
		font-size: clamp(17px, calc(12px + 0.42vw), 20px);
		font-weight: var(--fw-item);
		letter-spacing: -0.012em;
		line-height: 1.5;
	}
	tbody .major {
		padding: 16px 0 12px;
		border-top: 1px solid var(--paper-ink-3);
	}
	tbody tr:not(:first-child) > * {
		padding-block: 12px;
		border-top: 1px solid var(--paper-rule);
	}
	tbody:not(:last-child) tr:last-child > * {
		padding-bottom: 36px;
	}
	th[scope='row'] {
		font-size: 15px;
		font-weight: var(--fw-item);
		line-height: 1.5;
	}
	th[scope='row'] span {
		display: block;
		font-size: var(--fs-small);
		font-weight: var(--fw-body);
		color: var(--paper-ink-2);
	}
	tbody td span {
		display: block;
		font-size: 15px;
		font-weight: var(--fw-ui);
		letter-spacing: -0.01em;
		line-height: 1.5;
	}
	tbody td span + span {
		margin-top: 8px;
	}
	.lists {
		display: none;
	}

	@media (max-width: 960px) {
		table {
			display: none;
		}
		.lists {
			display: grid;
			grid-template-columns: repeat(2, minmax(0, 1fr));
			gap: 44px clamp(24px, 4vw, 40px);
			margin-top: 24px;
		}
		.lists .major {
			padding: 14px 0 12px;
			border-top: 1px solid var(--paper-ink-3);
		}
		dl > div {
			padding-block: 12px;
			border-top: 1px solid var(--paper-rule);
		}
		dt {
			font-size: var(--fs-small);
			line-height: 1.5;
			color: var(--paper-ink-2);
		}
		dd {
			display: flex;
			align-items: baseline;
			justify-content: space-between;
			gap: 16px;
			margin-top: 4px;
			font-size: 16px;
			font-weight: var(--fw-ui);
			line-height: 1.5;
		}
		.kind {
			flex: none;
			font-size: var(--fs-small);
			font-weight: var(--fw-body);
			color: var(--paper-ink-2);
		}
	}
	@media (max-width: 679px) {
		.lists {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
