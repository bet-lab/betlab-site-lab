<script lang="ts">
	// 자주 묻는 질문: the questions beside a studio drawn on tracing paper. Each question opened draws the eye to the thing that
	// answers it, and that thing comes to stand where it was drawn.
	import { SITE } from '#lib/gr-cnu/e1-drawn-v2/site.js';
	import { view, watch } from '#lib/gr-cnu/e1-drawn-v2/walk/view.svelte.js';
	import Questions from '#lib/gr-cnu/e1-drawn-v2/faq/Questions.svelte';
	import Stage from '#lib/gr-cnu/e1-drawn-v2/faq/Stage.svelte';
	import type { Thing } from '#lib/gr-cnu/e1-drawn-v2/faq/space.js';

	/** The room's pictures did not come. */
	let failed = $state(false);
	let stage = $state<Stage>();
	let list = $state<Questions>();
	/** What is pointed at in the room. */
	let pointed = $state<Thing | null>(null);

	$effect(() => watch());
</script>

<svelte:head>
	<title>자주 묻는 질문 — {SITE.name}</title>
	<meta name="description" content="그린리모델링과 과정, 지원, 사이트 이용에 관해 자주 묻는 질문." />
</svelte:head>

<Stage bind:this={stage} still={view.reduced || failed} onfail={() => (failed = true)} onpick={(t) => list?.press(t)} onpoint={(t) => (pointed = t)}>
	<Questions bind:this={list} {pointed} onask={(t, there) => stage?.ask(t, there)} onleave={(t) => stage?.leave(t)} onpoint={(t) => stage?.point(t)} />
</Stage>
