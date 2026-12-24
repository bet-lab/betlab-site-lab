<script lang="ts">
	// What the courses of each stage are about, for each of the two majors, under the model as it stands at that stage. A
	// table on a wide screen, and on a narrow one the same as a list of the stages. Only one of the two is ever shown, so a
	// screen reader meets the rows once.
	import Phrases from '../Phrases.svelte';
	import { STAGES, TABLE } from './copy.js';
	import { media } from './pictures.js';

	const ROWS = [
		{ name: TABLE.majors[0], of: STAGES.map((s) => s.eng) },
		{ name: TABLE.majors[1], of: STAGES.map((s) => s.des) }
	];
</script>

{#snippet picture(i: number)}
	<img src={media(`stage-${i + 1}`)} alt={STAGES[i].alt} width="800" height="600" loading="lazy" decoding="async" />
{/snippet}

<section class="table" aria-labelledby="courses-table">
	<h2 id="courses-table">{TABLE.title}</h2>
	<table>
		<thead>
			<tr>
				{#each STAGES as s, i (s.name)}
					<th scope="col">{@render picture(i)}<span class="name">{s.name}</span></th>
				{/each}
			</tr>
		</thead>
		{#each ROWS as r (r.name)}
			<tbody>
				<tr><th class="major" scope="rowgroup" colspan={STAGES.length}>{r.name}</th></tr>
				<tr>
					{#each r.of as words, i (i)}<td><Phrases of={words} /></td>{/each}
				</tr>
			</tbody>
		{/each}
	</table>
	<ol class="stages">
		{#each STAGES as s, i (s.name)}
			<li>
				<div class="view">{@render picture(i)}</div>
				<div>
					<h3 class="name">{s.name}</h3>
					<dl>
						{#each ROWS as r (r.name)}
							<div><dt class="major">{r.name}</dt><dd><Phrases of={r.of[i]} /></dd></div>
						{/each}
					</dl>
				</div>
			</li>
		{/each}
	</ol>
</section>

<style>
	.table {
		position: relative;
		padding: clamp(22px, 1.7vw, 28px) max(var(--pad), calc((100% - var(--max)) / 2 + var(--pad))) clamp(48px, 5.4vw, 80px);
		background: var(--paper);
		color: var(--paper-ink);
	}
	h2 {
		font-size: var(--fs-scene);
		font-weight: var(--fw-scene);
		letter-spacing: var(--ls-head);
		line-height: var(--lh-head);
	}
	table {
		--gap: clamp(16px, 2vw, 32px);
		width: calc(100% + 2 * var(--gap));
		margin: clamp(22px, 2.4vw, 34px) calc(-1 * var(--gap)) 0;
		table-layout: fixed;
		border-collapse: separate;
		border-spacing: var(--gap) 0;
	}
	th,
	td {
		padding: 0;
		text-align: left;
		vertical-align: top;
		font-weight: inherit;
	}
	img {
		display: block;
		width: 100%;
		height: auto;
		aspect-ratio: 4 / 3;
		object-fit: cover;
		background: #0a121c;
	}
	.name {
		display: block;
		font-size: clamp(18px, calc(12px + 0.56vw), 22px);
		font-weight: var(--fw-item);
		letter-spacing: -0.014em;
		line-height: 1.4;
	}
	thead .name {
		padding: 14px 0 18px;
	}
	.major {
		font-size: var(--fs-small);
		font-weight: var(--fw-item);
		line-height: 1.5;
		color: var(--lamp-deep);
	}
	tbody .major {
		padding-top: 14px;
		border-top: 1px solid var(--paper-rule);
	}
	td {
		padding: 6px 0 24px;
		font-size: clamp(16px, calc(14px + 0.2vw), 17px);
		line-height: 1.6;
	}
	tbody:last-child td {
		padding-bottom: 0;
	}
	.stages {
		display: none;
		list-style: none;
		padding: 0;
	}

	@media (max-width: 900px) {
		table {
			display: none;
		}
		.stages {
			display: block;
			margin-top: 20px;
		}
		li {
			display: grid;
			grid-template-columns: clamp(112px, 38%, 216px) minmax(0, 1fr);
			column-gap: clamp(14px, 3.8vw, 32px);
			align-items: start;
			padding-block: 20px;
			border-top: 1px solid var(--paper-rule);
		}
		li:last-child {
			padding-bottom: 0;
		}
		dl {
			display: grid;
			grid-template-columns: repeat(2, minmax(0, 1fr));
			column-gap: 24px;
			margin-top: 10px;
		}
		dd {
			margin-top: 2px;
			font-size: 16px;
			line-height: 1.55;
		}
	}
	@media (max-width: 679px) {
		dl {
			grid-template-columns: minmax(0, 1fr);
			row-gap: 10px;
			margin-top: 6px;
		}
	}
</style>
