<script lang="ts">
	// The page's small footer: who and where, the menu again, a way to write, the language switch.
	import Wordmark from '#lib/brand/Wordmark.svelte';
	import { addressOf } from '#lib/site/context.js';
	import { contact, lab } from '#lib/site/facts.js';
	import { menu, say, to } from './copy.js';
	import Lines from './Lines.svelte';
</script>

<footer>
	<div class="who">
		<a class="home" href={to()} aria-label="betlab, home"><Wordmark size="m" /></a>
		<address>
			<Lines text={lab.fullName} keep={[lab.fullName]} /><br />
			<Lines text={contact.place} keep={contact.placeParts} /><br />
			<Lines text={contact.address} keep={contact.addressParts} />
		</address>
	</div>
	<div class="ways">
		<nav aria-label="Site">
			{#each menu as m (m.path)}
				<a href={to(m.path)}>{m.name}</a>
			{/each}
		</nav>
		<p>
			<a href="mailto:{contact.email}">{say.email}</a>
			<span class="lang" role="group" aria-label="Language">
				<b aria-current="true">EN</b>
				<a href={addressOf('ko')} hreflang="ko" lang="ko" aria-label="한국어">KO</a>
			</span>
		</p>
	</div>
</footer>

<style>
	footer {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		gap: 24px 48px;
		padding: clamp(28px, 4svh, 44px) var(--em-gut) clamp(24px, 3.5svh, 36px);
		font-size: 13.5px;
		line-height: 1.55;
		color: var(--em-ink-2);
	}
	.who {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-start;
		gap: 12px 36px;
	}
	.home {
		display: inline-flex;
		align-items: center;
		height: 24px;
		color: var(--em-ink);
	}
	address {
		font-style: normal;
	}
	.ways {
		display: grid;
		gap: 10px;
		justify-items: end;
		align-content: start;
	}
	nav {
		display: flex;
		flex-wrap: wrap;
		gap: 4px 22px;
	}
	footer a {
		color: var(--em-ink);
		text-decoration: none;
	}
	footer a:hover {
		text-decoration: underline;
		text-underline-offset: 4px;
	}
	.ways p {
		display: flex;
		flex-wrap: wrap;
		gap: 4px 28px;
		margin: 0;
	}
	.ways p > a {
		text-decoration: underline;
		text-underline-offset: 4px;
	}
	.lang {
		display: inline-flex;
		gap: 10px;
		letter-spacing: 0.04em;
	}
	.lang b {
		font-weight: 500;
		color: var(--em-ink);
	}
	.lang a {
		color: var(--em-ink-2);
	}
	a:focus-visible {
		outline: 2px solid var(--em-ink);
		outline-offset: 3px;
	}

	/* narrower than the two blocks side by side: the second sits under the first, aligned with it */
	@media (max-width: 1180px) {
		.ways {
			justify-items: start;
		}
	}
	@media (max-height: 520px) and (min-width: 701px) {
		footer {
			padding-top: 14px;
			padding-bottom: 12px;
			font-size: 12.5px;
		}
	}
</style>
