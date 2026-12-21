<script lang="ts">
	// Who teaches, on the tracing paper as the landing lists its news: a small head over a pencil rule for each
	// of the two majors, side by side, and under it one row a person — the name, the rank, what they work on,
	// and the programme's courses they teach. The one who leads the programme says so in a word beside the
	// name. Everything here is read from the plan's file; the page leaves this section out without it.
	import { ABOUT, PRIVATE } from '../../about/facts.js';
	import { FACULTY, tie } from './copy.js';
	import { reveal } from './reveal.js';

	/** a list on one line, the dot kept at the end of a line rather than the start of the next */
	const join = (l: string[]) => l.join(' · ');
	const people = PRIVATE?.faculty ?? [];
	const role = PRIVATE?.director.role ?? '';
	/** the majors in the order the plan first names them, each with its people in the plan's order */
	const majors = [...new Set(people.map((p) => p.major))].map((name) => ({
		name,
		people: people.filter((p) => p.major === name)
	}));
</script>

{#if majors.length}
	<section class="body faculty" aria-labelledby="faculty-head">
		<div class="intro" use:reveal>
			<h2 id="faculty-head">{ABOUT.facultyHead}</h2>
			<p>{tie(ABOUT.facultyLead)}</p>
		</div>
		<div class="majors">
			{#each majors as m, i (m.name)}
				<div class="major" use:reveal={i * 140}>
					<h3>{m.name}</h3>
					<ul>
						{#each m.people as p (p.name)}
							<li>
								<p class="who">
									<span class="name">{p.name}</span>
									<span class="rank">{p.title}</span>
									{#if p.director && role}<span class="role">{role}</span>{/if}
								</p>
								<p class="fields">{join(p.fields)}</p>
								{#if p.teaches?.length}
									<p class="teaches"><span class="k">{FACULTY.teaches}</span>{join(p.teaches)}</p>
								{/if}
							</li>
						{/each}
					</ul>
				</div>
			{/each}
		</div>
	</section>
{/if}

<style>
	.intro {
		max-width: 44em;
	}
	h2 {
		font-size: var(--fs-head);
		font-weight: var(--fw-scene);
		color: var(--paper-ink);
	}
	.intro p {
		margin-top: 14px;
		max-width: var(--measure);
		color: var(--paper-ink-2);
	}
	.majors {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: clamp(28px, 4vw, 64px);
		align-items: start;
		margin-top: clamp(36px, 4vw, 56px);
	}
	h3 {
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: var(--paper-ink-3);
		letter-spacing: 0;
		line-height: 1.5;
		padding-bottom: 12px;
		border-bottom: 1px solid var(--paper-ink-3);
	}
	ul {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	li {
		padding: 16px 0 17px;
		border-bottom: 1px solid var(--paper-rule);
	}
	.who {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		column-gap: 10px;
	}
	.name {
		font-size: var(--fs-body);
		font-weight: var(--fw-item);
		color: var(--paper-ink);
	}
	.rank {
		font-size: var(--fs-small);
		color: var(--paper-ink-3);
	}
	.role {
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: var(--lamp-deep);
	}
	.fields {
		margin-top: 4px;
		font-size: var(--fs-small);
		line-height: 1.6;
		color: var(--paper-ink-2);
	}
	.teaches {
		margin-top: 4px;
		font-size: var(--fs-small);
		line-height: 1.6;
		color: var(--paper-ink-3);
	}
	.k {
		margin-right: 8px;
		font-weight: var(--fw-ui);
		color: var(--paper-ink-2);
	}
	@media (max-width: 720px) {
		.majors {
			grid-template-columns: minmax(0, 1fr);
			gap: 44px;
		}
	}
</style>
