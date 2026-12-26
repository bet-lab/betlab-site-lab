<script lang="ts">
	// 로그인: the desk by the window the evening before the review, and beside it the way into the portal.
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { HELP, OPEN } from '#lib/gr-cnu/e1-drawn-v2/login/copy.js';
	import Stage from '#lib/gr-cnu/e1-drawn-v2/login/Stage.svelte';
	import { LOCATION } from '#lib/gr-cnu/e1-drawn-v2/pages.js';
	import Phrases from '#lib/gr-cnu/e1-drawn-v2/Phrases.svelte';
	import { SIGNED, SITE, to } from '#lib/gr-cnu/e1-drawn-v2/site.js';
	import { posts } from '#lib/gr-cnu/e1-drawn-v2/student/course.js';
	import { studentKey } from '#lib/gr-cnu/e1-drawn-v2/student/session.js';
	import { view, watch } from '#lib/gr-cnu/e1-drawn-v2/walk/view.svelte.js';

	const next = $derived(page.url.searchParams.get('next'));
	const destination = $derived(next && ['portal/board/', ...posts.map((p) => `portal/board/${p.id}/`)].includes(next) ? next : 'portal/');
	/** The browser keeps nothing, so the portal cannot be entered. */
	let refused = $state(false);
	/** The picture of the desk did not come. */
	let failed = $state(false);

	$effect(() => watch());

	function enter() {
		try {
			if (sessionStorage.getItem(SIGNED) !== '1') sessionStorage.removeItem(studentKey);
			sessionStorage.setItem(SIGNED, '1');
		} catch {
			refused = true;
			return;
		}
		void goto(to(destination));
	}
</script>

<svelte:head>
	<title>로그인 · 과정생 포털 — {SITE.name}</title>
	<meta name="description" content="과정생 포털에서 수업 일정과 발표 자료, 비교과 활동과 게시판을 확인할 수 있습니다." />
</svelte:head>

{#snippet lines(all: string[][])}
	{#each all as l, i (i)}{i ? ' ' : ''}<span class="ln"><Phrases of={l} /></span>{/each}
{/snippet}

<Stage still={view.reduced || failed} onfail={() => (failed = true)}>
	<div class="door">
		<div>
			<h1 id="login-title">{OPEN.title}</h1>
			<p class="lead">{@render lines(OPEN.lead)}</p>
		</div>
		<div>
			<button type="button" onclick={enter}>{OPEN.enter}</button>
			<p class="small">{@render lines(OPEN.note)}</p>
			{#if refused}<p class="small" role="alert">{@render lines(OPEN.failed)}</p>{/if}
		</div>
	</div>
	<div class="help">
		<h2>{HELP.title}</h2>
		<div>
			<p class="small">{@render lines(HELP.lines)}</p>
			<a class="under" href="mailto:{LOCATION.mail}">{LOCATION.mail}</a>
		</div>
	</div>
</Stage>

<style>
	:global(.dr.sub main):has(.door) {
		background: var(--ground);
	}
	h1 {
		font-size: var(--fs-hero);
		font-weight: var(--fw-scene);
	}
	.lead {
		margin-top: clamp(8px, 1.4svh, 14px);
		color: rgb(238 240 242 / 0.88);
	}
	.small {
		font-size: var(--fs-small);
		color: var(--ink-2);
	}
	button {
		margin-top: clamp(20px, 4svh, 38px);
		padding: 10px 0 14px;
		border: 0;
		background: none;
		color: inherit;
		font: inherit;
		font-size: 19px;
		font-weight: var(--fw-item);
		letter-spacing: -0.012em;
		line-height: 1.4;
		text-decoration: underline var(--glow) 2px;
		text-underline-offset: 0.42em;
		cursor: pointer;
		transition: color 160ms ease;
		-webkit-tap-highlight-color: rgb(226 164 110 / 0.14);
	}
	button:hover {
		color: var(--glow);
	}
	button + .small {
		margin-top: 8px;
	}
	[role='alert'] {
		margin-top: 12px;
		color: var(--glow);
	}
	h2 {
		font-size: var(--fs-body);
		font-weight: var(--fw-item);
		letter-spacing: -0.012em;
	}
	.help .small {
		margin-top: 6px;
	}
	a {
		display: inline-block;
		margin-top: 2px;
		padding-block: 11px;
		font-size: var(--fs-small);
	}
</style>
