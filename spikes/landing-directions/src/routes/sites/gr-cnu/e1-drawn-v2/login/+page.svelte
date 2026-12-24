<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { LOCATION } from '#lib/gr-cnu/e1-drawn-v2/pages.js';
	import { REVEAL } from '#lib/gr-cnu/e1-drawn-v2/walk/copy.js';
	import { SIGNED, SITE, to, walk } from '#lib/gr-cnu/e1-drawn-v2/site.js';
	import { posts } from '#lib/gr-cnu/e1-drawn-v2/student/course.js';
	import { studentKey } from '#lib/gr-cnu/e1-drawn-v2/student/session.js';

	const next = $derived(page.url.searchParams.get('next'));
	const destination = $derived(next && ['portal/board/', ...posts.map(p => `portal/board/${p.id}/`)].includes(next) ? next : 'portal/');
	let failed = $state(false);

	function enter() {
		try {
			if (sessionStorage.getItem(SIGNED) !== '1') sessionStorage.removeItem(studentKey);
			sessionStorage.setItem(SIGNED, '1');
		} catch {
			failed = true;
			return;
		}
		void goto(to(destination));
	}
</script>

<svelte:head>
	<title>로그인 · 과정생 포털 — {SITE.name}</title>
	<meta name="description" content="과정생 포털에서 수업 일정과 발표 자료를 확인하고 비교과 활동과 게시판을 둘러보세요." />
</svelte:head>

<div class="split">
	<figure><img src={walk('d/k0d.webp')} alt={REVEAL.alt} decoding="async" /></figure>
	<div class="side">
		<p class="kicker">{SITE.house}</p>
		<h1>과정생 포털</h1>
		<p class="lead">수업 일정을 살피고, 발표 자료를 준비하고, 동료들과 작업 이야기를 나누는 곳입니다.</p>
		<button type="button" onclick={enter}>로그인 없이 둘러보기</button>
		<p class="note">신청과 제출, 댓글은 이 탭에서만 보입니다. 사업단이나 다른 과정생에게 전달되지 않습니다.</p>
		{#if failed}<p role="alert">브라우저에서 사이트 데이터 저장을 허용한 뒤 다시 시도해 주세요.</p>{/if}
		<div class="help">
			<h2>계정을 찾고 계신가요?</h2>
			<p>계정을 받지 못했거나 비밀번호를 잊으셨다면 사업단에 계정 확인을 요청하세요. 문의 내용에 비밀번호를 적지 마세요.</p>
			<a class="under" href="mailto:{LOCATION.mail}">{LOCATION.mail}</a>
		</div>
	</div>
</div>

<style>
	.split {
		display: grid;
		grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
		max-width: var(--max);
		margin: auto;
		min-height: min(100svh, 960px);
		background: var(--ground);
		color: var(--ink);
	}
	:global(.dr.sub main):has(.split) { background: var(--ground); }
	figure { position: relative; margin: 0; overflow: hidden; }
	img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: 64% 50%; }
	.side {
		align-self: center;
		padding: calc(var(--head-h) + 48px) var(--pad) 64px;
		max-width: 25em;
	}
	.kicker, .note, .help, [role='alert'] { font-size: var(--fs-small); }
	.kicker, [role='alert'] { color: var(--glow); }
	h1 { margin-top: 8px; font-size: var(--fs-hero); }
	.lead, .note, .help p { color: var(--ink-2); margin-top: 12px; }
	button {
		margin-top: 36px;
		font: inherit;
		font-weight: var(--fw-item);
		color: var(--ground);
		background: var(--paper);
		border: 0;
		min-height: 50px;
		width: 100%;
		cursor: pointer;
	}
	button:hover { background: var(--glow); }
	.help { border-top: 1px solid var(--rule); margin-top: 36px; padding-top: 24px; }
	h2 { font-size: var(--fs-body); font-weight: var(--fw-item); }
	a { display: inline-block; padding-block: 12px; }
	@media (max-width: 860px) {
		.split { display: block; padding-top: var(--head-h); min-height: auto; }
		figure { height: clamp(130px, 48vw, 300px); }
		.side { margin-inline: auto; padding-block: 32px 48px; }
		button { margin-top: 24px; }
	}
</style>
