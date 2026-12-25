<script lang="ts">
	// The courses of each stage, for each of the two majors, under the model as it stands at that stage: first the four
	// stages, how much of each is asked for and what it is for; then major by major the courses themselves, in the same four
	// columns on a wide screen and one stage after another on a narrow one.
	import CourseName from '../CourseName.svelte';
	import Phrases from '../Phrases.svelte';
	import { PLAN, plain, termOf, type Course } from '../programme.js';
	import { STAGES, TABLE } from './copy.js';
	import { media } from './pictures.js';

	/** Whether a course is for those of the other major too. */
	const both = (c: Course) => {
		const name = plain(c.name);
		return name === PLAN?.shared ? TABLE.shared : PLAN?.open.includes(name) ? TABLE.open : '';
	};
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
			<div class="rounds">
				{#each STAGES as s (s.id)}
					<div>
						<h4>{s.name}</h4>
						{#if PLAN}
							<ul>
								{#each PLAN.courses[m.id][s.id] as c (c.name)}
									<li>
										<span class="course"><CourseName of={c.name} /></span>
										<span class="when">{termOf(c.term)}</span>
										<p><Phrases of={c.about} /></p>
										{#if both(c)}<span class="both">{both(c)}</span>{/if}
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
		gap: 36px var(--gap);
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
	/* the name and its term in one row, and under them what it is about */
	.rounds li {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		justify-content: space-between;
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
	.rounds li p {
		flex: 0 0 100%;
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
		.rounds {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
	@media (max-width: 760px) {
		.stages {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			row-gap: 24px;
		}
		.name {
			margin-top: 10px;
		}
	}
	@media (max-width: 599px) {
		.rounds {
			grid-template-columns: minmax(0, 1fr);
			row-gap: 32px;
		}
	}
</style>
