<script lang="ts">
	// White chapter that rises under the shrinking film (T1 "offset narrative statement"):
	// a small square-marked label on the left half, one light 32px paragraph from the centre axis.
	// B2: the paragraph states the lab's whole scope (built environment + data, Bayesian, AI);
	// the four research themes from content.ts follow as a list.
	import type { Attachment } from 'svelte/attachments';
	import { lab, topics } from '#lib/content.js';

	let shown = $state(false);

	/** Reveal once the chapter enters the viewport. */
	const reveal: Attachment<HTMLElement> = (node) => {
		const io = new IntersectionObserver(
			([e]) => {
				if (e.isIntersecting) {
					shown = true;
					io.disconnect();
				}
			},
			{ threshold: 0, rootMargin: '0px 0px -12% 0px' }
		);
		io.observe(node);
		return () => io.disconnect();
	};
</script>

<section class="narrative" id="research" {@attach reveal} class:shown aria-labelledby="b-research-label">
	<div class="label-col">
		<p class="label" id="b-research-label"><i aria-hidden="true"></i>Research</p>
		<p class="place">{lab.fullName}<br />{lab.school}<br />{lab.university}<br />{lab.city}</p>
	</div>
	<div class="body-col">
		<p class="statement" style:--d="0">
			Rooms, buildings and whole districts run on energy systems that never stop producing data.
			betlab turns that data into understanding — with data science, Bayesian statistics and
			machine learning — and uses what the models learn to design, retrofit and run the built
			environment better.
		</p>
		<ol class="topics">
			{#each topics as topic, i (topic.id)}
				<li style:--d={5 + i}>
					<span class="n">{String(i + 1).padStart(2, '0')}</span>{topic.en}
				</li>
			{/each}
		</ol>
		<a class="outline" href="#research">Explore research</a>
	</div>
</section>

<style>
	.narrative {
		position: relative;
		display: grid;
		grid-template-columns: 1fr 1fr;
		max-width: 1400px;
		margin: 0 auto;
		box-sizing: border-box;
		padding: 104px 60px 120px;
		color: var(--b-ink);
		background: var(--b-canvas);
	}
	.label {
		display: flex;
		align-items: center;
		gap: 8px;
		margin: 6px 0 0;
		font: 400 12px/1.3 var(--b-mono);
		letter-spacing: 0.01em;
		text-transform: uppercase;
	}
	.label i {
		width: 7px;
		height: 7px;
		background: var(--b-ink);
	}
	.place {
		margin: 20px 0 0 15px;
		font: 400 12px/1.5 var(--b-mono);
		letter-spacing: 0.01em;
		text-transform: uppercase;
		color: var(--b-muted);
	}
	.statement {
		margin: 0;
		max-width: 660px;
		font: 300 32px/1.2 var(--b-sans);
		letter-spacing: normal;
	}
	.topics {
		display: grid;
		gap: 0;
		max-width: 560px;
		margin: 48px 0 0;
		padding: 0;
		list-style: none;
		border-top: 1px solid rgba(43, 40, 38, 0.16);
	}
	.topics li {
		display: flex;
		gap: 20px;
		padding: 13px 0;
		border-bottom: 1px solid rgba(43, 40, 38, 0.16);
		font: 400 12px/1.3 var(--b-mono);
		letter-spacing: 0.01em;
		text-transform: uppercase;
	}
	.n {
		color: var(--b-muted);
	}
	.outline {
		display: inline-flex;
		margin-top: 48px;
		padding: 17.5px 22.4px;
		border: 1px solid rgba(43, 40, 38, 0.3);
		border-radius: 16px;
		color: var(--b-ink);
		text-decoration: none;
		font: 400 14px/1 var(--b-sans);
		letter-spacing: 0.01em;
		transition:
			background-color 0.25s,
			transform 0.25s;
	}
	.outline:hover {
		background: var(--b-chalk);
		transform: scale(0.985);
	}
	a:focus-visible {
		outline: 2px solid var(--b-ink);
		outline-offset: 3px;
		border-radius: 4px;
	}

	/* Rise-in when the chapter enters (no-op under reduced motion). */
	@media (prefers-reduced-motion: no-preference) {
		.statement,
		.topics li,
		.outline {
			opacity: 0;
			transform: translateY(18px);
			transition:
				opacity 0.8s ease,
				transform 0.9s cubic-bezier(0.2, 0.7, 0.1, 1);
			transition-delay: calc(var(--d, 9) * 60ms);
		}
		.shown .statement,
		.shown .topics li,
		.shown .outline {
			opacity: 1;
			transform: none;
		}
	}

	@media (max-width: 900px) {
		.narrative {
			grid-template-columns: 1fr;
			gap: 28px;
			padding: 64px 16px 88px;
		}
		.statement {
			font-size: 24px;
			line-height: 1.22;
		}
		.place {
			display: none;
		}
	}
</style>
