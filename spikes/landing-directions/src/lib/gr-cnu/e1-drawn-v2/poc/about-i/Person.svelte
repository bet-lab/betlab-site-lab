<script lang="ts">
	// The person the programme means to form, in the plan's words: one line set large, as the landing sets a
	// scene's title, with its name small beside it. No picture.
	import Lines from '../../walk/Lines.svelte';
	import { ABOUT } from '../../about/facts.js';
	import { PERSON } from './copy.js';
	import { reveal } from './reveal.js';
</script>

<section class="body person" aria-labelledby="person-head" use:reveal>
	<h2 id="person-head">{ABOUT.vision.personHead}</h2>
	<p class="line"><Lines lines={PERSON} /></p>
</section>

<style>
	.person {
		display: grid;
		grid-template-columns: minmax(0, 3fr) minmax(0, 9fr);
		gap: clamp(20px, 4vw, 64px);
		align-items: baseline;
	}
	h2 {
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: var(--ink-3);
		letter-spacing: 0;
		line-height: 1.5;
		padding-top: 12px;
		border-top: 1px solid var(--ink-3);
	}
	.line {
		font-size: var(--fs-head);
		font-weight: var(--fw-scene);
		letter-spacing: var(--ls-head);
		line-height: 1.45;
		color: var(--ink);
		text-wrap: initial;
	}
	@media (max-width: 720px) {
		.person {
			grid-template-columns: minmax(0, 1fr);
		}
		h2 {
			justify-self: start;
			padding-right: 48px;
		}
	}
</style>
