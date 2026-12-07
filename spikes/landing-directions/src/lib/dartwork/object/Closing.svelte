<script lang="ts">
	// The page closes where the object begins: at the rough end.
	import Wordmark from '#lib/dartwork/Wordmark.svelte';
	import { MEDIA } from './media.js';
	import { EMAIL, NAV } from './content.js';

	const year = new Date().getFullYear();
</script>

<section class="contact" id="contact">
	<div class="wrap">
		<h2 data-fade>The problem does not have to be defined yet.</h2>
		<p class="large" data-fade>We start with you, from defining it.</p>
		<p class="mail" data-fade><a href={`mailto:${EMAIL}`}>{EMAIL}</a></p>
		<p class="note" data-fade>We typically respond within 2 business days.</p>
	</div>
	<picture>
		<source
			media="(orientation: portrait) and (max-width: 859.98px)"
			srcset={`${MEDIA}/endon-p-1088.webp`}
			width="1088"
			height="910"
		/>
		<img
			class="end"
			src={`${MEDIA}/endon-1600.webp`}
			srcset={`${MEDIA}/endon-1600.webp 1600w, ${MEDIA}/endon-2880.webp 2880w`}
			sizes="100vw"
			width="2880"
			height="1210"
			loading="lazy"
			decoding="async"
			alt="The same glass bar seen from its rough end, close up: fractured cast glass full of bubbles in the foreground, the polished length and the metal collar receding out of focus."
		/>
	</picture>
</section>

<footer>
	<div class="wrap row">
		<a class="home" href="#top" aria-label="dartwork, back to the top"><Wordmark height={20} /></a>
		<nav aria-label="Footer">
			{#each NAV as item (item.label)}
				<a href={item.href}>{item.label}</a>
			{/each}
			<a href="#contact">Contact</a>
		</nav>
	</div>
	<div class="wrap row legal">
		<p>© {year} Dartwork Co., Ltd. All rights reserved.</p>
		<p>Seoul, South Korea</p>
	</div>
</footer>

<style>
	.wrap {
		width: min(1200px, 100% - 2 * max(24px, 4vw));
		margin: 0 auto;
	}
	.contact {
		position: relative;
		padding-top: clamp(120px, 15vw, 216px);
		background: var(--ink);
		color: var(--text);
		overflow: hidden;
	}
	.contact .wrap {
		position: relative;
		z-index: 1;
	}
	h2 {
		margin: 0;
		max-width: 15em;
		font-size: clamp(32px, 3.5vw, 50px);
		font-weight: 500;
		line-height: 1.1;
		letter-spacing: -0.026em;
	}
	.large {
		margin: 22px 0 0;
		font-size: clamp(17px, 1.45vw, 20px);
		line-height: 1.5;
		color: var(--text-2);
	}
	.mail {
		margin: clamp(32px, 4vw, 48px) 0 0;
		font-size: clamp(24px, 2.6vw, 36px);
		font-weight: 500;
		letter-spacing: -0.02em;
	}
	.mail a {
		color: var(--text);
		text-decoration: underline;
		text-decoration-color: rgb(255 255 255 / 0.34);
		text-decoration-thickness: 1px;
		text-underline-offset: 0.22em;
		transition: text-decoration-color 0.2s ease;
	}
	.mail a:hover {
		text-decoration-color: #fff;
	}
	.note {
		margin: 16px 0 0;
		font-size: 16px;
		line-height: 1.5;
		color: var(--text-2);
	}
	.end {
		display: block;
		width: 100%;
		height: auto;
		margin-top: clamp(-150px, -9vw, -40px);
		-webkit-mask-image: linear-gradient(transparent 0, #000 9%, #000 84%, transparent 100%);
		mask-image: linear-gradient(transparent 0, #000 9%, #000 84%, transparent 100%);
		pointer-events: none;
	}

	footer {
		padding: 28px 0 40px;
		background: var(--ink);
		color: var(--text-2);
	}
	.row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 24px 40px;
		flex-wrap: wrap;
	}
	.home {
		display: inline-flex;
		align-items: center;
		height: 44px;
		color: var(--text);
	}
	nav {
		display: flex;
		flex-wrap: wrap;
		gap: 6px 28px;
	}
	nav a {
		padding: 8px 0;
		color: var(--text-2);
		font-size: 14.5px;
		font-weight: 500;
		text-decoration: none;
		transition: color 0.2s ease;
	}
	nav a:hover {
		color: var(--text);
	}
	.legal {
		margin-top: 28px;
		padding-top: 22px;
		border-top: 1px solid var(--line);
		font-size: 14px;
		color: var(--text-3);
	}
	.legal p {
		margin: 0;
	}
	a:focus-visible {
		outline: 2px solid #fff;
		outline-offset: 4px;
		border-radius: 2px;
	}

	@media (orientation: portrait) and (max-width: 859.98px) {
		.end {
			margin-top: -24px;
			-webkit-mask-image: linear-gradient(transparent 0, #000 22%, #000 84%, transparent 100%);
			mask-image: linear-gradient(transparent 0, #000 22%, #000 84%, transparent 100%);
		}
	}
</style>
