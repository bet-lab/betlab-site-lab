<script lang="ts">
	// What the programme does, briefly: the opening building comes back as the thing studied, and the
	// words beside it say what the programme teaches, with one door to the curriculum.
	import Lines from './Lines.svelte';
	import { PROGRAM } from './copy.js';
	import { still } from './media.js';
</script>

<section class="program" id="program" data-tone="plaster" aria-labelledby="program-h">
	<figure>
		<img src={still(0, 960)} alt={PROGRAM.alt} width="960" height="960" loading="lazy" />
	</figure>
	<div class="txt">
		<h2 class="head-type" id="program-h"><Lines lines={PROGRAM.head} /></h2>
		{#each PROGRAM.body as p, i (i)}<p>{p}</p>{/each}
		<div class="doors">
			<a class="door" href={PROGRAM.go.href}>{PROGRAM.go.label}</a>
			<a class="door quiet" href={PROGRAM.more.href}>{PROGRAM.more.label}</a>
		</div>
	</div>
</section>

<style>
	.program {
		display: grid;
		grid-template-columns: minmax(0, 6fr) minmax(0, 5fr);
		align-items: center;
		gap: clamp(32px, 6vw, 96px);
		padding: 112px var(--gut) 104px;
		background: var(--plaster);
	}
	figure {
		margin: 0;
	}
	img {
		display: block;
		width: 100%;
		max-width: 640px;
		height: auto;
		justify-self: start;
	}
	.txt {
		max-width: 31em;
	}
	h2 {
		margin: 0 0 26px;
		font-size: var(--fs-scene);
	}
	p {
		margin: 0 0 14px;
		color: var(--ink-2);
	}
	.doors {
		display: flex;
		flex-wrap: wrap;
		gap: 8px 32px;
		margin-top: 22px;
	}
	.quiet {
		font-weight: var(--fw-ui);
		text-decoration-color: var(--rule);
	}
	@media (max-width: 899.98px) {
		.program {
			grid-template-columns: 1fr;
			gap: 36px;
			padding: 72px var(--gut) 72px;
		}
	}
</style>
