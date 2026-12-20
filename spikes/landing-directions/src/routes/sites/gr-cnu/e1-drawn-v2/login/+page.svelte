<script lang="ts">
	// 로그인: half the screen is the studio window at dusk, the other half the form. The form sends
	// nothing anywhere: it opens the portal for this tab and forgets what was typed.
	import { goto } from '$app/navigation';
	import { REVEAL } from '#lib/gr-cnu/e1-drawn-v2/walk/copy.js';
	import { LOGIN_PAGE } from '#lib/gr-cnu/e1-drawn-v2/content.js';
	import { SIGNED, SITE, to, walk } from '#lib/gr-cnu/e1-drawn-v2/site.js';

	let id = $state('');
	let pw = $state('');
	let tried = $state(false);
	const ready = $derived(id.trim() !== '' && pw !== '');

	function enter(e: SubmitEvent) {
		e.preventDefault();
		tried = true;
		if (!ready) return;
		id = '';
		pw = '';
		sessionStorage.setItem(SIGNED, '1');
		void goto(to('portal/'));
	}
</script>

<svelte:head>
	<title>로그인 — {SITE.name}</title>
	<meta name="description" content={LOGIN_PAGE.lead} />
</svelte:head>

<div class="split">
	<figure class="pic"><img src={walk('d/k0d.webp')} alt={REVEAL.alt} decoding="async" /></figure>
	<div class="side">
		<h1>{LOGIN_PAGE.title}</h1>
		<p class="lead">{LOGIN_PAGE.lead}</p>
		<form onsubmit={enter} novalidate>
			<label>
				<span>{LOGIN_PAGE.id}</span>
				<input autocomplete="username" bind:value={id} aria-invalid={tried && !id.trim()} required />
			</label>
			<label>
				<span>{LOGIN_PAGE.password}</span>
				<input type="password" autocomplete="current-password" bind:value={pw} aria-invalid={tried && !pw} required />
			</label>
			{#if tried && !ready}<p class="err" role="alert">아이디와 비밀번호를 모두 넣어 주세요.</p>{/if}
			<button type="submit">{LOGIN_PAGE.submit}</button>
		</form>
		<p class="help">{LOGIN_PAGE.help}</p>
	</div>
</div>

<style>
	.split {
		display: grid;
		grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
		min-height: 100svh;
		background: var(--ground);
		color: var(--ink);
	}
	.pic {
		margin: 0;
		position: relative;
		overflow: hidden;
	}
	.pic img {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
		object-position: 64% 50%;
	}
	.side {
		display: flex;
		flex-direction: column;
		justify-content: center;
		padding: calc(var(--head-h) + 48px) var(--pad) 64px;
		max-width: 460px;
		box-sizing: border-box;
		width: 100%;
	}
	h1 {
		font-size: var(--fs-hero);
	}
	.lead {
		margin-top: 14px;
		color: var(--ink-2);
	}
	form {
		margin-top: 40px;
		display: flex;
		flex-direction: column;
		gap: 20px;
	}
	label {
		display: flex;
		flex-direction: column;
		gap: 8px;
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: var(--ink-2);
	}
	input {
		font: inherit;
		font-size: var(--fs-body);
		color: var(--ink);
		background: transparent;
		border: 0;
		border-bottom: 1px solid var(--ink-3);
		border-radius: 0;
		padding: 10px 0;
		min-height: 44px;
		box-sizing: border-box;
	}
	input:focus {
		outline: none;
		border-bottom-color: var(--glow);
	}
	input:focus-visible {
		outline: none;
		box-shadow: 0 1px 0 0 var(--glow);
	}
	input[aria-invalid='true'] {
		border-bottom-color: #e28b6e;
	}
	.err {
		font-size: var(--fs-small);
		color: #f0a88f;
	}
	button {
		margin-top: 12px;
		align-self: flex-start;
		font: inherit;
		font-weight: var(--fw-item);
		color: var(--ground);
		background: var(--paper);
		border: 0;
		min-height: 48px;
		padding: 0 32px;
		cursor: pointer;
		transition: background-color 160ms ease;
	}
	button:hover {
		background: var(--glow);
	}
	.help {
		margin-top: 32px;
		font-size: var(--fs-small);
		color: var(--ink-3);
	}
	@media (max-width: 860px) {
		.split {
			grid-template-columns: minmax(0, 1fr);
			grid-template-rows: auto 1fr;
		}
		.pic {
			aspect-ratio: 16 / 9;
			margin-top: var(--head-h);
		}
		.side {
			padding-top: 40px;
			max-width: none;
		}
	}
</style>
