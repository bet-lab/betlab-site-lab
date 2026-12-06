<script lang="ts">
	// Closing: two doors on white — Research and Join — set like instrument rows (index, a hairline
	// that draws across, a light name that underlines), then a small index footer and the wordmark.
	// Lab name and affiliation are the only facts on the page.
	import Wordmark from '#lib/brand/Wordmark.svelte';
	import { join, lab, nav } from '#lib/content.js';
	import { revealOnce } from './motion.js';

	let shown = $state(false);
	const doors = [
		{ id: 'research', href: '#research', label: 'Research', note: 'What we read, forecast and improve' },
		{ id: 'join', href: '#join', label: join.en, note: 'Students and collaborators' }
	];
	const rest = nav.filter((n) => n.id !== 'research');
</script>

<section
	class="doors"
	id="doors"
	data-tone="light"
	data-hg-host
	aria-label="Where to next"
	class:shown
	{@attach revealOnce(() => (shown = true))}
>
	<p class="label" data-hg><i aria-hidden="true"></i>{lab.name} · {lab.fullName}</p>
	<ul data-hg>
		{#each doors as d, i (d.id)}
			<li id={d.id} style:--d={i}>
				<a href={d.href}>
					<span class="n">{String(i + 1).padStart(2, '0')}</span>
					<span class="name">{d.label}</span>
					<span class="note">{d.note}</span>
				</a>
			</li>
		{/each}
	</ul>
</section>

<footer class="index" id="index" data-tone="dark" aria-label="Site index">
	<ol>
		{#each rest as item, i (item.id)}
			<li><span class="n">{String(i + 2).padStart(2, '0')}</span>{item.en}</li>
		{/each}
		<li id="ko" lang="ko"><span class="n">KO</span>{lab.nameKo}</li>
	</ol>
	<div class="identity">
		<span class="mark"><Wordmark size={['2xl', 'xl']} /></span>
		<p>{lab.school}, {lab.university} · {lab.city}</p>
	</div>
</footer>

<style>
	.doors {
		box-sizing: border-box;
		min-height: 80vh;
		padding: 120px 120px 96px;
		background: var(--b-canvas);
		color: var(--b-ink);
		display: flex;
		flex-direction: column;
		justify-content: center;
	}
	.label {
		display: flex;
		align-items: center;
		gap: 8px;
		margin: 0 0 40px;
		font: 400 11px/1 var(--b-mono);
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--b-muted);
	}
	.label i {
		width: 6px;
		height: 6px;
		background: var(--b-ink);
	}
	ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}
	li {
		position: relative;
		scroll-margin-top: 120px;
	}
	/* Hairline above each row draws left to right on arrival. */
	li::before {
		content: '';
		position: absolute;
		left: 0;
		right: 0;
		top: 0;
		height: 1px;
		background: rgba(43, 40, 38, 0.28);
		transform-origin: 0 50%;
		transform: scaleX(0);
		transition: transform 1s cubic-bezier(0.6, 0, 0.2, 1);
		transition-delay: calc(0.1s + var(--d) * 0.15s);
	}
	li:last-child {
		border-bottom: 1px solid rgba(43, 40, 38, 0.28);
	}
	.shown li::before {
		transform: none;
	}
	a {
		display: grid;
		grid-template-columns: 64px 1fr auto;
		align-items: baseline;
		gap: 24px;
		padding: 28px 0 30px;
		color: inherit;
		text-decoration: none;
	}
	.n {
		font: 400 11px/1 var(--b-mono);
		letter-spacing: 0.08em;
		color: var(--b-muted);
	}
	.name {
		font: 300 56px/1 var(--b-sans);
		letter-spacing: -0.015em;
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.16em;
		text-decoration-color: color-mix(in srgb, currentColor 58%, transparent);
		transition:
			text-decoration-color 0.3s ease,
			transform 0.35s cubic-bezier(0.2, 0.7, 0.1, 1);
	}
	a:hover .name,
	a:focus-visible .name {
		text-decoration-color: var(--b-ink);
		transform: translateY(-2px);
	}
	.note {
		font: 400 11px/1 var(--b-mono);
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--b-muted);
	}
	a:focus-visible {
		outline: 2px solid var(--b-ink);
		outline-offset: 4px;
	}

	.index {
		background: var(--b-night);
		color: #fff;
		padding: 64px 120px 28px;
	}
	ol {
		display: grid;
		grid-template-columns: repeat(4, max-content);
		gap: 10px 64px;
		margin: 0;
		padding: 0;
		list-style: none;
		font: 400 11px/1.3 var(--b-mono);
		letter-spacing: 0.08em;
		text-transform: uppercase;
	}
	ol .n {
		display: inline-block;
		min-width: 3em;
		color: rgba(255, 255, 255, 0.55);
	}
	.identity {
		display: flex;
		align-items: flex-end;
		justify-content: space-between;
		gap: 24px;
		margin-top: 96px;
	}
	/* The wordmark keeps the box and the baseline of the line of type it took the place of. */
	.mark {
		display: flex;
		align-items: flex-end;
		box-sizing: border-box;
		height: 0.8em;
		padding-bottom: 0.04em;
		font-size: 72px;
	}
	.identity p {
		margin: 0;
		font: 400 11px/1.4 var(--b-mono);
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: rgba(255, 255, 255, 0.7);
	}

	@media (prefers-reduced-motion: no-preference) {
		a {
			opacity: 0;
			transform: translateY(14px);
			transition:
				opacity 0.8s ease,
				transform 0.9s cubic-bezier(0.2, 0.7, 0.1, 1);
			transition-delay: calc(0.25s + var(--d) * 0.15s);
		}
		.shown a {
			opacity: 1;
			transform: none;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		li::before {
			transform: none;
			transition: none;
		}
	}
	@media (max-width: 1100px) {
		.doors,
		.index {
			padding-left: 48px;
			padding-right: 48px;
		}
	}
	@media (max-width: 700px) {
		.doors {
			min-height: 0;
			padding: 80px 16px 64px;
		}
		a {
			grid-template-columns: 40px 1fr;
			gap: 12px;
			padding: 22px 0 24px;
		}
		.note {
			display: none;
		}
		.name {
			font-size: 38px;
		}
		.index {
			padding: 48px 16px 64px;
		}
		ol {
			grid-template-columns: repeat(2, max-content);
			gap: 10px 32px;
		}
		.identity {
			flex-direction: column;
			align-items: flex-start;
			margin-top: 56px;
		}
		.mark {
			font-size: 56px;
		}
		.mark :global(svg[data-size='2xl']) {
			display: none;
		}
		.mark :global(svg[data-size='xl']) {
			display: block;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.name {
			transition: none;
		}
		a:hover .name,
		a:focus-visible .name {
			transform: none;
		}
	}
</style>
