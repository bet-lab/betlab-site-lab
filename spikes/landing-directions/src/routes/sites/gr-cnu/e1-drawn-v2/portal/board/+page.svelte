<script lang="ts">
	import BoardList from '#lib/gr-cnu/e1-drawn-v2/student/BoardList.svelte';
	import { SITE, to } from '#lib/gr-cnu/e1-drawn-v2/site.js';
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
	<h2 class="rule-head">전체 글</h2>
	<BoardList />
</div>
