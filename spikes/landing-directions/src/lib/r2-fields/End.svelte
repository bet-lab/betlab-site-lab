<script lang="ts">
	// The end of the page: the five topics once more, as one band of read fragments, then the
	// footer with the address and the sections.
	import Wordmark from '#lib/brand/Wordmark.svelte';
	import { addressOf } from '#lib/site/context.js';
	import { contact, lab } from '#lib/site/facts.js';
	import { media } from './media.js';
	import { full, scenes, tint } from './scenes.js';

	const sections = [
		{ name: 'Research', href: addressOf('en', 'research/') },
		{ name: 'Publications', href: addressOf('en', 'publications/') },
		{ name: 'Software', href: addressOf('en', 'software/') },
		{ name: 'People', href: addressOf('en', 'people/') },
		{ name: 'News & Blog', href: addressOf('en', 'news/') }
	];
	const ways = [
		{ name: 'Prospective students', href: addressOf('en', 'contact/students/') },
		{ name: 'Collaboration', href: addressOf('en', 'contact/collaboration/') }
	];
</script>

<nav class="band" aria-label="Research topics">
	<ul>
		{#each scenes as s (s.id)}
			<li style:--tint={tint(s)} style:--full={full(s)}>
				<a href={addressOf('en', `research/${s.topic.slug}/`)}>
					<span class="pic" style:--fx="{s.focusNarrow[0] * 100}%" style:--fy="{s.focus[1] * 100}%">
						<img src={media(`${s.id}-read.webp`)} alt="" loading="lazy" />
					</span>
					<span class="name" data-under>{s.topic.name}</span>
				</a>
			</li>
		{/each}
	</ul>
</nav>

<footer>
	<div class="lab" data-under>
		<a class="home" href={addressOf('en')} aria-label="{lab.name}, home"><Wordmark size="m" /></a>
		<p>{lab.fullName}</p>
		<p>{contact.place}</p>
	</div>
	<address data-under>
		<p>{contact.address}</p>
		<p><a href="mailto:{contact.email}">{contact.email}</a></p>
	</address>
	<nav aria-label="Sections" data-under>
		<ul>
			{#each sections as s (s.name)}
				<li><a href={s.href}>{s.name}</a></li>
			{/each}
		</ul>
		<ul>
			{#each ways as w (w.name)}
				<li><a href={w.href}>{w.name}</a></li>
			{/each}
		</ul>
	</nav>
</footer>

<style>
	.band {
		padding: clamp(56px, 10vh, 120px) var(--r2-gut) 0;
		color: var(--r2-ink);
	}
	.band ul {
		display: flex;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.band li {
		flex: 1 1 0;
		min-width: 0;
	}
	.band a {
		display: block;
		color: inherit;
		text-decoration: none;
	}
	.pic {
		position: relative;
		display: block;
		height: clamp(84px, 15vh, 150px);
		overflow: hidden;
		background: #14181e;
	}
	.pic img {
		position: absolute;
		inset: 0;
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
		object-position: var(--fx) var(--fy);
		transition: transform 0.6s cubic-bezier(0.2, 0.6, 0.2, 1);
	}
	.band a:hover img,
	.band a:focus-visible img {
		transform: scale(1.05);
	}
	@media (prefers-reduced-motion: reduce) {
		.pic img {
			transition: none;
		}
		.band a:hover img,
		.band a:focus-visible img {
			transform: none;
		}
	}
	.name {
		display: block;
		padding: 14px 16px 0 0;
		font-family: var(--r2-display);
		font-size: clamp(1rem, 1.3vw, 1.25rem);
		font-weight: 480;
		line-height: 1.2;
		letter-spacing: -0.01em;
		color: var(--tint);
		text-decoration: underline;
		text-decoration-color: transparent;
		text-decoration-thickness: 2px;
		text-underline-offset: 0.2em;
		text-wrap: balance;
		transition: text-decoration-color 0.2s;
	}
	.band a:hover .name,
	.band a:focus-visible .name {
		text-decoration-color: var(--full);
	}

	footer {
		display: grid;
		grid-template-columns: minmax(0, 4fr) minmax(0, 4fr) minmax(0, 4fr);
		gap: 36px clamp(24px, 5vw, 80px);
		margin-top: clamp(56px, 10vh, 110px);
		padding: 32px var(--r2-gut) 40px;
		border-top: 1px solid rgb(230 235 241 / 0.16);
		font-size: 0.9375rem;
		line-height: 1.5;
		color: var(--r2-dim);
	}
	.home {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		margin-bottom: 6px;
		color: var(--r2-ink);
	}
	p {
		margin: 0;
	}
	address {
		font-style: normal;
	}
	address p:first-child {
		max-width: 22em;
		margin-top: 12px;
	}
	footer a {
		color: var(--r2-soft);
		text-decoration: none;
	}
	footer a:not(.home) {
		display: inline-block;
		line-height: 32px;
	}
	footer a:not(.home):hover {
		color: var(--r2-ink);
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.3em;
	}
	footer nav {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0 24px;
		margin-top: 6px;
	}
	footer ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}
	a:focus-visible {
		outline: 2px solid var(--r2-ink);
		outline-offset: 4px;
		border-radius: 3px;
	}

	@media (max-width: 760px) {
		.band ul {
			flex-direction: column;
		}
		.band a {
			display: grid;
			grid-template-columns: 96px minmax(0, 1fr);
			gap: 18px;
			align-items: center;
		}
		.pic {
			height: 60px;
		}
		.name {
			padding: 0;
			font-size: 1.0625rem;
		}
		footer {
			grid-template-columns: 1fr;
		}
	}
	@media (orientation: landscape) and (max-height: 480px) {
		.pic {
			height: 64px;
		}
	}
</style>
