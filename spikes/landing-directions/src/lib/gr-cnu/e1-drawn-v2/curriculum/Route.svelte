<script lang="ts">
	// The way through the courses for the one who said who they are (./choice.svelte.ts): the credits asked for and why it is so
	// many of each (./Credits.svelte), and under them the map (./CourseMap.svelte). Before anything is said it is the whole of
	// the major. Without a script both majors stand.
	import { tick } from 'svelte';
	import Phrases from '../Phrases.svelte';
	import type { Major, Programme } from '../programme.js';
	import { again, change, changed, choice, lastOut, short, theChanges, theWay } from './choice.svelte.js';
	import { MAP } from './copy.js';
	import CourseMap from './CourseMap.svelte';
	import Credits from './Credits.svelte';
	import { endOf } from './planner.js';

	let { plan }: { plan: Programme } = $props();
	const MAJORS: Major[] = ['eng', 'des'];
	const found = $derived(theWay());
	const way = $derived(typeof found === 'object' ? found : undefined);
	/** It goes on past the last year of the major, and one has not said that one stays that long. */
	const late = $derived(!!way && choice.stay !== 'yes' && way.terms.at(-1)! >= endOf(plan, choice.major));

	let maps = $state<HTMLElement[]>([]);
	/** The button goes with what it takes back; whoever goes by keys is led to the course that was changed last, or to the first one there is to change. */
	async function back(e: MouseEvent & { currentTarget: HTMLElement }) {
		const keys = e.currentTarget.matches(':focus-visible');
		const last = lastOut();
		again();
		if (!keys) return;
		await tick();
		const map = maps[MAJORS.indexOf(choice.major)];
		(map?.querySelector<HTMLElement>(`[data-id="${CSS.escape(last ?? '')}"] select`) ?? map?.querySelector<HTMLElement>('select'))?.focus();
	}
</script>

<Credits {plan} />
{#if typeof found !== 'string'}
	<p class="hint"><Phrases of={way ? MAP.example(choice.major, short()) : MAP.start} /></p>
	{#each MAJORS as m, i (m)}
		<div bind:this={maps[i]} class="major" class:shown={choice.major === m}>
			<h3>{MAP.majors[m]}</h3>
			{#if choice.major === m}
				<CourseMap {plan} major={m} {way} changes={theChanges()} onchange={change} />
			{:else}
				<CourseMap {plan} major={m} />
			{/if}
		</div>
	{/each}
	{#if late || changed()}
		<!-- the way back stands under the map, so that nothing moves under the finger that changed a course -->
		<div class="note">
			{#if late}<p><Phrases of={MAP.late} /></p>{/if}
			{#if changed()}<button type="button" class="under" onclick={back}>{MAP.again}</button>{/if}
		</div>
	{/if}
{/if}

<style>
	.hint,
	.note {
		color: var(--paper-ink-2);
	}
	.hint {
		margin-top: clamp(28px, 3vw, 42px);
	}
	button {
		padding: 0;
		border: 0;
		background-color: transparent;
		font: inherit;
		color: var(--paper-ink);
		cursor: pointer;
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
		display: flex;
		flex-wrap: wrap;
		gap: 4px 20px;
		margin-top: 18px;
	}
	@media (scripting: none) {
		.hint {
			display: none;
		}
		.major:not(.shown),
		.shown h3 {
			display: block;
		}
	}
</style>
