<script lang="ts">
	// Every page of the students' portal — the portal and its board — opens only with this tab's
	// sign-in mark. Without it, the page shows its name and the way to the sign-in, and nothing else;
	// that is also what the page is before the script has read the mark (and without a script).
	import { page } from '$app/state';
	import { SIGNED, SITE, to } from '#lib/gr-cnu/e1-drawn-v2/site.js';

	let { children } = $props();

	let signed = $state<boolean | null>(null);
	$effect(() => {
		void page.url.pathname;
		signed = sessionStorage.getItem(SIGNED) === '1';
	});
</script>

<svelte:head>
	{#if !signed}
		<title>과정생 포털 — {SITE.name}</title>
		<meta name="robots" content="noindex" />
	{/if}
</svelte:head>

{#if signed}
	{@render children()}
{:else}
	<div class="top">
		<div class="in">
			<h1>과정생 포털</h1>
		</div>
	</div>
	<div class="body gate">
		<p>과정생 포털은 로그인한 뒤에 볼 수 있습니다.</p>
		<a class="more under" href={to('login/')}>로그인</a>
	</div>
{/if}

<style>
	.top {
		background: var(--ground);
		color: var(--ink);
		padding: calc(var(--head-h) + 48px) var(--pad) 40px;
	}
	.in {
		max-width: var(--max);
		margin: 0 auto;
	}
	h1 {
		margin-top: 8px;
		font-size: var(--fs-head);
	}
	.gate p {
		margin-bottom: 8px;
	}
</style>
