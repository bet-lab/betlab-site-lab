<script lang="ts">
	// The courses by their terms, and the ones that are left for whoever says who they are.
	import type { Programme } from '../programme.js';
	import Ask from './Ask.svelte';
	import Blank from './Blank.svelte';
	import { choice, said } from './choice.svelte.js';
	import { MAP } from './copy.js';
	import Had from './Had.svelte';
	import Route from './Route.svelte';
	import { STARTS } from './starts.js';

	let { plan }: { plan: Programme } = $props();
</script>

<Ask id="curriculum-terms" title={MAP.name} plain says={[said() ?? MAP.all]}>
	{#snippet ask()}
		<span class="unit">저는 <Blank label="전공" of={MAP.of} bind:value={choice.major} /> 학생이고,</span>
		<span class="unit"><Blank label="시작할 학기" of={STARTS} empty={MAP.when} bind:value={choice.start} />에 과정을 시작합니다.</span>
		<Had {plan} />
	{/snippet}
	<Route {plan} />
</Ask>
