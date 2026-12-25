<script lang="ts">
	// The way through the courses for the one who said who they are (./choice.svelte.ts): the credits asked for, and under them
	// the map (./CourseMap.svelte). Before anything is said it is the whole of the major. Without a script both majors stand.
	import Phrases from '../Phrases.svelte';
	import type { Major, Programme } from '../programme.js';
	import { choice, hadBefore, theWay, toggle } from './choice.svelte.js';
	import { MAP } from './copy.js';
	import CourseMap from './CourseMap.svelte';
	import { itemsOf, yearOf } from './planner.js';
	import { STARTS } from './starts.js';
	import Sum from './Sum.svelte';

	let { plan }: { plan: Programme } = $props();
	const MAJORS: Major[] = ['eng', 'des'];
	const way = $derived.by(() => {
		const w = theWay();
		return typeof w === 'object' ? w : undefined;
	});
	const hint = $derived(choice.start === undefined ? MAP.guide.start : choice.start > STARTS[0].value ? MAP.guide.had : MAP.guide.first);
	/** It goes on past the last year of the major, and one has not said that one stays that long. */
	const late = $derived(!!way && choice.stay !== 'yes' && yearOf(way.terms.at(-1)!) > yearOf(Math.max(...itemsOf(plan, choice.major).map((i) => i.at))));
</script>

<Sum {plan} {way} />
<p class="hint" aria-live="polite"><Phrases of={hint} /></p>
{#each MAJORS as m (m)}
	<div class="major" class:shown={choice.major === m}>
		<h3>{MAP.majors[m]}</h3>
		{#if choice.major === m}
			<CourseMap {plan} major={m} start={choice.start} had={hadBefore()} {way} onpress={toggle} />
		{:else}
			<CourseMap {plan} major={m} />
		{/if}
	</div>
{/each}
<p class="note" class:on={way}>
	<Phrases of={MAP.example} />
	{#if late}<Phrases of={MAP.late} />{/if}
</p>

<style>
	.hint,
	.note {
		color: var(--paper-ink-2);
	}
	.hint {
		margin-top: clamp(30px, 3.2vw, 46px);
	}
	.major {
		margin-top: 12px;
	}
	.major:not(.shown),
	.shown h3 {
		display: none;
	}
	h3 {
		margin: 28px 0 14px;
		font-size: clamp(17px, calc(12px + 0.42vw), 20px);
		font-weight: var(--fw-item);
	}
	.note {
		margin-top: 18px;
		visibility: hidden;
	}
	.note.on {
		visibility: visible;
	}
	@media (scripting: none) {
		.hint,
		.note {
			display: none;
		}
		.major:not(.shown),
		.shown h3 {
			display: block;
		}
	}
</style>
