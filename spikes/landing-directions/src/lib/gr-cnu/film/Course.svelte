<script lang="ts">
	// The course. On a wide screen its five cards stand in the same five columns as the names on
	// the film's lower edge, so when the film lets go each card rises under its own name. Below them
	// the course is told as the order of a repair: a straight line with four steps, which fills as
	// the page goes down it.
	import { COURSE, FIELDS } from './copy.js';
	import { photo } from './media.js';
	import { clamp } from './timeline.js';
	import { onframe, view } from './view.svelte.js';

	let steps = $state<HTMLElement>();
	/** How far down the line the page is, 0–1. */
	let done = $state(0);

	$effect(() => {
		if (!steps || view.reduced) return;
		const el = steps;
		return onframe(() => {
			const box = el.getBoundingClientRect();
			done = clamp((innerHeight * 0.72 - box.top) / box.height);
		});
	});
	const fill = $derived(view.reduced ? 1 : done);
	const count = COURSE.steps.length;
	/** The film's lower edge stands over the cards and names them. */
	const headed = $derived(!view.small && !view.reduced);
</script>

<section class="course" class:headed id="course" data-tone="night" aria-labelledby="course-title">
	<div class="intro">
		<h2 id="course-title">
			{#each COURSE.title as row (row)}<span>{row}</span>{/each}
		</h2>
		<p>{COURSE.lead}</p>
	</div>

	<ul class="cards">
		{#each FIELDS as f (f.id)}
			<li id="course-{f.id}">
				<img src={photo(f.shot)} alt={f.alt} width="1080" height="1350" loading="lazy" decoding="async" />
				<div>
					<h3>{f.name}</h3>
					<p>{f.learn}</p>
				</div>
			</li>
		{/each}
	</ul>

	<ol class="steps" bind:this={steps} style:--fill={fill}>
		{#each COURSE.steps as step, i (step.name)}
			<li class:on={fill >= (i + 0.35) / count}>
				<h3>{step.name}</h3>
				<p>{step.text}</p>
			</li>
		{/each}
	</ol>
</section>

<style>
	.course {
		display: grid;
		grid-template-columns: minmax(0, 5fr) minmax(0, 6fr);
		grid-template-areas:
			'cards cards'
			'intro steps';
		column-gap: clamp(32px, 8vw, 128px);
		padding: 0 var(--gut) clamp(80px, 8.6vw, 128px);
		background: var(--night);
	}

	.cards {
		grid-area: cards;
		display: grid;
		grid-template-columns: repeat(5, minmax(0, 1fr));
		column-gap: 24px;
	}
	.cards li {
		scroll-margin-top: calc(var(--head) + 24px);
	}
	.cards img {
		width: 100%;
		height: auto;
		aspect-ratio: 4 / 5;
		object-fit: cover;
		background: var(--night-2);
	}
	.cards h3 {
		margin-top: 20px;
		font-size: 1.1875rem;
		font-weight: 700;
		line-height: 1.4;
		letter-spacing: -0.02em;
	}
	.cards p {
		margin-top: 8px;
		font-size: 0.9375rem;
		line-height: 1.7;
		color: var(--mist);
	}
	/* Under the film's edge the names already stand over the cards, in the same columns: the page
	   comes to rest with that edge just under the header, and a card's own name is kept for a
	   reader who does not see the page. */
	.headed {
		scroll-margin-top: 64px;
	}
	.headed .cards h3 {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
	.headed .cards p {
		margin-top: 18px;
	}

	.intro {
		grid-area: intro;
		margin-top: clamp(80px, 8.6vw, 128px);
	}
	.intro h2 {
		font-size: clamp(1.875rem, 3.2vw, 2.875rem);
		font-weight: 700;
		line-height: 1.3;
		letter-spacing: -0.035em;
	}
	.intro h2 span {
		display: block;
	}
	.intro p {
		margin-top: 24px;
		max-width: 31em;
		font-size: 1.0625rem;
		line-height: 1.8;
		color: var(--mist);
	}

	/* The order of a repair: one straight line, a mark at each step. The line and the marks turn
	   to lamplight as the page passes them. */
	.steps {
		grid-area: steps;
		position: relative;
		margin-top: clamp(80px, 8.6vw, 128px);
		display: grid;
		gap: 44px;
		padding-left: 36px;
		align-self: start;
	}
	.steps::before,
	.steps::after {
		content: '';
		position: absolute;
		left: 4px;
		top: 10px;
		bottom: 10px;
		width: 1px;
		background: var(--hair-night);
	}
	.steps::after {
		background: var(--lamp);
		transform-origin: 50% 0;
		transform: scaleY(var(--fill));
	}
	.steps li {
		position: relative;
	}
	.steps li::before {
		content: '';
		position: absolute;
		z-index: 1;
		left: -36px;
		top: 10px;
		width: 9px;
		height: 9px;
		background: #46515f;
		transition: background-color 0.3s;
	}
	.steps li.on::before {
		background: var(--lamp);
	}
	.steps h3 {
		font-size: 1.25rem;
		font-weight: 700;
		line-height: 1.45;
		letter-spacing: -0.02em;
		color: var(--mist);
		transition: color 0.3s;
	}
	.steps li.on h3 {
		color: var(--snow);
	}
	.steps p {
		margin-top: 6px;
		max-width: 30em;
		color: var(--mist);
	}

	@media (max-width: 1099.98px) {
		.cards h3 {
			font-size: 1.0625rem;
		}
		.cards p {
			font-size: 0.875rem;
		}
	}

	/* One column: the title, then the five fields as rows — picture beside the words — then the line. */
	@media (max-width: 899.98px) {
		.course {
			display: block;
			padding-top: 44px;
		}
		.intro,
		.steps {
			margin-top: 0;
		}
		.intro h2 {
			font-size: clamp(1.375rem, 6.4vw, 2.25rem);
		}
		.intro p {
			margin-top: 16px;
			font-size: 1rem;
		}
		.cards {
			display: block;
			margin-top: 44px;
		}
		.cards li {
			display: grid;
			grid-template-columns: 104px minmax(0, 1fr);
			column-gap: 18px;
			align-items: start;
			padding: 20px 0;
			box-shadow: 0 -1px 0 var(--hair-night);
		}
		.cards h3 {
			margin-top: -3px;
			font-size: 1.125rem;
		}
		.cards p {
			margin-top: 6px;
			font-size: 0.9375rem;
			line-height: 1.65;
		}
		.steps {
			margin-top: 60px;
			gap: 32px;
			padding-left: 30px;
		}
		.steps li::before {
			left: -30px;
		}
		.steps h3 {
			font-size: 1.125rem;
		}
	}
</style>
