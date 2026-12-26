<script lang="ts">
	import BoardList from '#lib/gr-cnu/e1-drawn-v2/student/BoardList.svelte';
	import { KINDS, posts } from '#lib/gr-cnu/e1-drawn-v2/student/course.js';
	import { SITE, to } from '#lib/gr-cnu/e1-drawn-v2/site.js';

	const groups = KINDS.map((kind) => ({ kind, of: posts.filter((p) => p.kind === kind) })).filter((g) => g.of.length);
</script>

<svelte:head>
	<title>과정생 게시판 — {SITE.name}</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<div class="mast">
	<div class="frame">
		<a class="crumb" href={to('portal/')}>과정생 포털</a>
		<h1>과정생 게시판</h1>
	</div>
</div>
<div class="body">
	{#each groups as { kind, of } (kind)}
		<section aria-labelledby="kind-{kind}">
			<h2 class="rule-head" id="kind-{kind}">{kind} <span class="num">{of.length}</span></h2>
			<BoardList posts={of} />
		</section>
	{/each}
</div>

<style>
	section + section { margin-top: clamp(40px, 5vw, 64px); }
</style>
