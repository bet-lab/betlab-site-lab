<script lang="ts">
	// The courses of each stage, for each of the two majors, under the model as it stands at that stage: first the four
	// stages, how much of each is asked for and what it is for; then major by major the courses themselves, in the same four
	// columns on a wide screen and one stage after another on a narrow one.
	import CourseName from '../CourseName.svelte';
	import Phrases from '../Phrases.svelte';
	import { PLAN, plain, termOf, type Course, type Major } from '../programme.js';
	import { STAGES, TABLE } from './copy.js';
	import { media } from './pictures.js';

	/** How many courses the longest of the four lists of a major has. */
	const most = (m: Major) => Math.max(...STAGES.map((s) => PLAN?.courses[m][s.id].length ?? 0));
	/** Whether a course is one of both majors. */
	const both = (c: Course) => (plain(c.name) === PLAN?.shared ? TABLE.shared : '');
</script>

<section class="table" aria-labelledby="courses-table">
	<div class="head">
		<h2 id="courses-table">{TABLE.title}</h2>
		{#if TABLE.note}<p>{TABLE.note}</p>{/if}
	</div>
	<ol class="stages">
		{#each STAGES as s, i (s.id)}
			<li>
				<img src={media(`stage-${i + 1}`)} alt={s.alt} width="800" height="600" loading="lazy" decoding="async" />
				<h3 class="name"><span class="unit">{s.name}</span>{#if PLAN}{' '}<span class="asks">{s.asks}</span>{/if}</h3>
				<p><Phrases of={s.line} /></p>
			</li>
		{/each}
	</ol>
	{#each TABLE.majors as m (m.id)}
		<div class="major">
			<h3>{m.name}</h3>
			<div class="rounds" class:lists={PLAN} style:--most={most(m.id)}>
				{#each STAGES as s (s.id)}
					<div>
						<h4>{s.name}</h4>
						{#if PLAN}
							<ul>
								{#each PLAN.courses[m.id][s.id] as c (c.name)}
									<li>
										<span class="course"><CourseName of={c.name} /></span>
										<span class="when">{termOf(c.term)}</span>
										<p><Phrases of={c.about} />{#if both(c)}<span class="both">{both(c)}</span>{/if}</p>
									</li>
								{/each}
							</ul>
						{:else}
							<p class="about"><Phrases of={s.about[m.id]} /></p>
						{/if}
					</div>
				{/each}
			</div>
		</div>
	{/each}
</section>

<style>
	.table {
		position: relative;
		padding: clamp(22px, 1.7vw, 28px) max(var(--pad), calc((100% - var(--max)) / 2 + var(--pad))) clamp(64px, 7.4vw, 112px);
		background: var(--paper);
		color: var(--paper-ink);
		--gap: clamp(16px, 2vw, 32px);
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
	.stages,
	.rounds {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		column-gap: var(--gap);
	}
	ol,
	ul {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.stages {
		margin-top: clamp(22px, 2.4vw, 34px);
	}
	/* the picture, the name and the words of each on one line with the others' */
	.stages li {
		display: grid;
		grid-row: span 3;
		grid-template: subgrid / minmax(0, 1fr);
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
		margin-top: 14px;
		font-size: clamp(18px, calc(12px + 0.56vw), 22px);
		font-weight: var(--fw-item);
		letter-spacing: -0.014em;
		line-height: 1.4;
	}
	.name .unit {
		margin-right: 4px;
	}
	.asks {
		display: inline-block;
		font-size: var(--fs-small);
		font-weight: var(--fw-item);
		letter-spacing: 0;
		color: var(--lamp-deep);
	}
	p {
		color: var(--paper-ink-2);
	}
	.stages p {
		margin-top: 4px;
	}
	.major {
		margin-top: clamp(44px, 4.6vw, 68px);
		padding-top: 16px;
		border-top: 1px solid var(--paper-ink-3);
	}
	.major h3 {
		font-size: clamp(20px, calc(14px + 0.75vw), 25px);
		font-weight: var(--fw-item);
		letter-spacing: -0.016em;
		line-height: 1.4;
	}
	.rounds {
		margin-top: 18px;
	}
	h4 {
		margin: 0;
		font-size: var(--fs-small);
		font-weight: var(--fw-item);
		line-height: 1.5;
		color: var(--lamp-deep);
	}
	/* the lists go line by line, also where a course in one of them has more words: each its name over them, and for every course
	   two lines more */
	.lists > div {
		display: grid;
		grid-row: span calc(1 + 2 * var(--most));
		grid-template-rows: subgrid;
	}
	.lists ul {
		display: grid;
		grid-row: span calc(2 * var(--most));
		grid-template-rows: subgrid;
	}
	/* the name and its term, and under them what it is about */
	.rounds li {
		display: grid;
		grid-row: span 2;
		grid-template: subgrid / minmax(0, 1fr) auto;
		align-items: first baseline;
		column-gap: 12px;
		margin-top: 12px;
		padding-top: 11px;
		border-top: 1px solid var(--paper-rule);
	}
	.rounds li:first-child {
		margin-top: 8px;
	}
	.course {
		font-size: clamp(16px, calc(14px + 0.2vw), 17px);
		font-weight: var(--fw-item);
		letter-spacing: -0.012em;
		line-height: 1.5;
	}
	.when,
	.both {
		font-size: var(--fs-small);
		line-height: 1.6;
		color: var(--paper-ink-3);
	}
	.both {
		display: block;
	}
	.rounds li p {
		grid-column: 1 / -1;
		margin-top: 2px;
		font-size: 15px;
		line-height: 1.6;
	}
	.about {
		margin-top: 6px;
		font-size: clamp(16px, calc(14px + 0.2vw), 17px);
		line-height: 1.6;
	}

	@media (max-width: 1099px) {
		/* not all four have room for it beside the name */
		.asks {
			display: block;
		}
		.rounds {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
		.rounds > :nth-child(n + 3) h4 {
			margin-top: 36px;
		}
	}
	@media (max-width: 760px) {
		.stages {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
		.stages > :nth-child(n + 3) {
			margin-top: 24px;
		}
		.name {
			margin-top: 10px;
		}
	}
	@media (max-width: 599px) {
		.rounds {
			grid-template-columns: minmax(0, 1fr);
		}
		.rounds > :nth-child(n + 2) h4 {
			margin-top: 32px;
		}
	}
</style>
