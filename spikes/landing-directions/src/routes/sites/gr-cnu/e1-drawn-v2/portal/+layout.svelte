<script lang="ts">
	import { page } from '$app/state';
	import { pathOf, SIGNED, SITE, to } from '#lib/gr-cnu/e1-drawn-v2/site.js';
	import { restore, setStudent, studentKey, type Student } from '#lib/gr-cnu/e1-drawn-v2/student/session.js';
	import '#lib/gr-cnu/e1-drawn-v2/student/student.css';

	let { children } = $props();

	const student = $state<Student>({ activities: [], submission: null, comments: {} });
	setStudent(student);
	let signed = $state<boolean | null>(null);
	let saved = $state(true);
	$effect(() => {
		void page.url.pathname;
		const active = sessionStorage.getItem(SIGNED) === '1';
		if (active && !signed) Object.assign(student, restore());
		signed = active;
	});

	$effect(() => {
		if (!signed) return;
		try {
			sessionStorage.setItem(studentKey, JSON.stringify(student));
			saved = true;
		} catch {
			saved = false;
		}
	});
</script>

<svelte:head>
	{#if !signed}
		<title>과정생 포털 — {SITE.name}</title>
		<meta name="robots" content="noindex" />
	{/if}
</svelte:head>

<div class="student">
	{#if signed}
		{#if !saved}<p class="warning" role="alert">저장 공간이 부족합니다. 새로고침하면 최근 변경 사항이 사라집니다.</p>{/if}
		{@render children()}
	{:else}
		<div class="mast"><div class="frame"><h1>과정생 포털</h1></div></div>
		<div class="body">
			<p>계정 없이 과정생의 수업 일정과 게시판을 둘러볼 수 있습니다.</p>
			<a class="more under" href={to('login/') + '?next=' + encodeURIComponent(pathOf(page.url.pathname))}>포털 입장 안내</a>
		</div>
	{/if}
</div>

<style>
	.warning { padding: calc(var(--head-h) + 12px) var(--pad) 12px; }
</style>
