<script lang="ts">
	// Whether one may apply: who one is, said in a few sentences with blanks, and the courses one had. The answer stands right under them; where it is yes,
	// the courses there are to take open under it (../curriculum/Route.svelte). How long one still is at the university is asked
	// only where the major and the term do not tell.
	import type { Programme } from '../programme.js';
	import Ask from '../curriculum/Ask.svelte';
	import Blank from '../curriculum/Blank.svelte';
	import { choice, said, theShut, theWay } from '../curriculum/choice.svelte.js';
	import { MAP } from '../curriculum/copy.js';
	import Had from '../curriculum/Had.svelte';
	import { itemsOf, yearOf } from '../curriculum/planner.js';
	import Route from '../curriculum/Route.svelte';
	import { STARTS } from '../curriculum/starts.js';
	import { CHECK } from './copy.js';

	let { plan }: { plan: Programme } = $props();

	/** The terms from the one they come in to the last of their major. */
	const leaves = $derived(choice.start === undefined ? Infinity : yearOf(Math.max(...itemsOf(plan, choice.major).map((i) => i.at))) * 2 - choice.start);
	const unsure = $derived(leaves < plan.spans.later[0]);
	const asked = $derived([choice.credits, choice.grade, ...(unsure ? [choice.stay] : [])]);
	/** With all of the first round had, or all of the core, there is none left to take, whatever else one says. */
	const shut = $derived(theShut());
	const no = $derived([
		...shut.map((k) => CHECK.no[k]),
		...(choice.credits === 'no' ? [CHECK.no.credits] : []),
		...(choice.grade === 'no' ? [CHECK.no.grade] : []),
		...(unsure && choice.stay === 'no' ? [CHECK.no.stay] : [])
	]);
	const open = $derived(choice.start !== undefined && !shut.length && asked.every((a) => a === 'yes'));
	const says = $derived(
		no.length ? [shut.length || (unsure && choice.stay === 'no') ? CHECK.never : CHECK.notYet, ...no] : open ? (typeof theWay() === 'string' ? [said()!] : [CHECK.yes, said()!]) : CHECK.wait
	);
</script>

<Ask id="apply-check" title={CHECK.name} {says} soft={!open && !no.length}>
	{#snippet ask()}
		<span class="line">
			<span class="unit">저는 <Blank label="전공" of={MAP.of} bind:value={choice.major} /> 학생이고,</span>
			<span class="unit"><Blank label="들어올 학기" of={STARTS} empty={MAP.when} bind:value={choice.start} />에 들어갑니다.</span>
		</span>
		<span class="line">
			<span class="unit">지금까지 이수한 학점은</span>
			<span class="unit"><Blank label="이수한 학점" of={CHECK.credits} empty="몇 학점" bind:value={choice.credits} />이고,</span>
			<span class="unit">평균 평점은 {plan.who.of}점 만점에</span>
			<span class="unit"><Blank label="평균 평점" of={CHECK.grade} empty="몇 점" bind:value={choice.grade} />입니다.</span>
		</span>
		{#if unsure}
			<span class="line">
				<span class="unit">그 학기부터 졸업까지</span>
				<span class="unit"><Blank label="졸업까지 다닐 학기" of={CHECK.stay} empty="몇 학기" bind:value={choice.stay} /> 다닙니다.</span>
			</span>
		{/if}
		<Had {plan} />
	{/snippet}
	<div class="more-of-it" class:open inert={!open}><div><Route {plan} /></div></div>
</Ask>

<style>
	.line {
		display: block;
	}
	.more-of-it {
		display: grid;
		grid-template-rows: 0fr;
		visibility: hidden;
		transition:
			grid-template-rows 0.7s cubic-bezier(0.3, 0.1, 0.16, 1),
			visibility 0s 0.7s;
	}
	.more-of-it > div {
		min-height: 0;
		overflow: hidden;
	}
	.open {
		grid-template-rows: 1fr;
		visibility: visible;
		transition: grid-template-rows 0.7s cubic-bezier(0.3, 0.1, 0.16, 1);
	}
	@media (prefers-reduced-motion: reduce) {
		.more-of-it {
			transition: none;
		}
	}
</style>
