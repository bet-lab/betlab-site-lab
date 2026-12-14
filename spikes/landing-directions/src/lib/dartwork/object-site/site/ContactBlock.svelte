<script lang="ts">
	// How to reach the company: the closing words of a page, the address and when to expect an
	// answer. With `page`, it is the body of the Contact page itself rather than the close of another.
	import { EMAIL } from '../content.js';
	import { COMPANY } from '../io.js';
	import { CLOSING } from './copy.js';
	import Phrase from './Phrase.svelte';

	let { page = false }: { page?: boolean } = $props();
</script>

<section class="contact" class:page aria-labelledby={page ? undefined : 'dw-contact-title'}>
	<div class="reach">
		{#if !page}
			<h2 id="dw-contact-title"><Phrase text={CLOSING} /></h2>
		{/if}
		<p class="mail"><a href={`mailto:${EMAIL}`}>{EMAIL}</a></p>
		<p class="note">We typically respond within 2 business days.</p>
		{#if page}
			<p class="office"><span>Office</span> {COMPANY.office}</p>
			<p class="acts"><a class="btn" href={`mailto:${EMAIL}`}>Tell us the problem</a></p>
		{/if}
	</div>
</section>

<style>
	.contact {
		padding: clamp(64px, 8vw, 120px) var(--gutter);
		border-top: 1px solid var(--line);
	}
	.contact.page {
		padding-top: clamp(48px, 6vw, 96px);
		border-top: 0;
	}
	h2,
	p {
		margin: 0;
	}
	.reach h2 {
		max-width: 16em;
		font-size: clamp(26px, 3vw, 40px);
		font-weight: 500;
		line-height: 1.14;
		letter-spacing: -0.022em;
		text-wrap: balance;
	}
	.office {
		margin-top: 18px;
		color: var(--text-2);
		font-size: 15.5px;
	}
	.office span {
		margin-right: 10px;
		color: var(--text-3);
	}
	.mail {
		margin-top: clamp(20px, 3vw, 32px);
		font-size: clamp(22px, 2.2vw, 30px);
		font-weight: 500;
		letter-spacing: -0.012em;
	}
	.page .mail {
		margin-top: 0;
		font-size: clamp(26px, 3vw, 40px);
	}
	.mail a {
		color: var(--text);
		white-space: nowrap;
		text-decoration: underline;
		text-decoration-color: rgb(255 244 230 / 0.42);
		text-decoration-thickness: 1px;
		text-underline-offset: 0.2em;
		transition: text-decoration-color 0.2s ease;
	}
	.mail a:hover {
		text-decoration-color: #fff;
	}
	.note {
		margin-top: 12px;
		color: var(--text-3);
		font-size: 15.5px;
	}
	.acts {
		margin-top: 32px;
	}
	.btn {
		display: inline-flex;
		align-items: center;
		min-height: 48px;
		padding: 0 20px;
		border: 1px solid #fbf9f5;
		border-radius: 6px;
		background: #fbf9f5;
		color: #1a1716;
		font-size: 16px;
		font-weight: 600;
		text-decoration: none;
		transition:
			background-color 0.2s ease,
			border-color 0.2s ease;
	}
	.btn:hover {
		border-color: #fff;
		background: #fff;
	}
	a:focus-visible {
		outline: 2px solid #fff;
		outline-offset: 4px;
		border-radius: 2px;
	}
	.btn:focus-visible {
		border-radius: 6px;
	}
</style>
