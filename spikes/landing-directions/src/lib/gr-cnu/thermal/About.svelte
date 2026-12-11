<script lang="ts">
	// What the programme does, short: the closing line's promise said plainly in two paragraphs, the
	// five scenes again as a row of strips named by their problem, and the one door to the curriculum.
	import Lines from './Lines.svelte';
	import Strip from './Strip.svelte';
	import { ABOUT } from './copy.js';
	import { still } from './scenes.js';

	// where each strip holds its crop: on the problem
	const FOCUS = ['66% 40%', '28% 45%', '70% 40%', '45% 75%', '50% 80%'];
</script>

<section class="about" id="about" aria-labelledby="about-title">
	<div class="head">
		<h2 id="about-title"><Lines lines={ABOUT.title} /></h2>
		<div class="body">
			{#each ABOUT.body as b (b)}<p>{b}</p>{/each}
			<a class="door under" href={ABOUT.door.href}>{ABOUT.door.label}</a>
		</div>
	</div>
	<ul class="strips">
		{#each ABOUT.strips as name, i (name)}
			<li>
				<div class="frame">
					<Strip photo={still('d', i + 1)} heat={still('d', i + 1, true)} focus={FOCUS[i]} delay={i * 140} />
				</div>
				<span class="name">{name}</span>
			</li>
		{/each}
	</ul>
</section>

<style>
	.about {
		max-width: var(--max);
		margin: 0 auto;
		padding: clamp(88px, 12vw, 168px) var(--pad) clamp(72px, 9vw, 128px);
	}
	.head {
		display: grid;
		grid-template-columns: 5fr 1fr 6fr;
		align-items: start;
	}
	h2 {
		font-size: var(--fs-scene);
		grid-column: 1;
	}
	.body {
		grid-column: 3;
		display: flex;
		flex-direction: column;
		gap: 16px;
		color: var(--ink-2);
		max-width: 36rem;
	}
	.door {
		align-self: flex-start;
		margin-top: 12px;
		color: var(--ink);
		font-size: 17px;
		font-weight: var(--fw-item);
		padding: 6px 0;
		min-height: 44px;
		display: inline-flex;
		align-items: center;
	}
	.strips {
		list-style: none;
		margin: clamp(56px, 7vw, 96px) 0 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(5, 1fr);
		gap: 10px;
	}
	.frame {
		aspect-ratio: 3 / 4;
	}
	.name {
		display: block;
		margin-top: 12px;
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: var(--ink-2);
	}
	@media (max-width: 720px) {
		.head {
			grid-template-columns: 1fr;
			gap: 24px;
		}
		.body {
			grid-column: 1;
		}
		.strips {
			grid-template-columns: 1fr;
			gap: 18px;
		}
		.frame {
			aspect-ratio: 16 / 7;
		}
		.name {
			margin-top: 8px;
		}
	}
</style>
