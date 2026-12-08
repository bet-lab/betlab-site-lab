<script lang="ts">
	// The doors: the five scenes side by side, each read in its own colour, each the way into its
	// topic's page. When the row comes into view one front crosses all of it from left to right;
	// under the pointer or the keyboard a door is read again.
	import type { Attachment } from 'svelte/attachments';
	import { addressOf } from '#lib/site/context.js';
	import { lab } from '#lib/site/facts.js';
	import { media } from './media.js';
	import { full, scenes, tint } from './scenes.js';

	/** Holds the row unread until it is in view, then lets the front cross it once. */
	const arrive: Attachment<HTMLElement> = (row) => {
		if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		let done = 0;
		row.classList.add('wait');
		const io = new IntersectionObserver(
			([e]) => {
				if (!e.isIntersecting) return;
				io.disconnect();
				row.classList.replace('wait', 'go');
				// once the front has passed, the row rests read
				done = window.setTimeout(() => row.classList.remove('go'), 2600);
			},
			{ threshold: 0.3 }
		);
		io.observe(row);
		return () => {
			io.disconnect();
			clearTimeout(done);
			row.classList.remove('wait', 'go');
		};
	};
</script>

<section class="doors" aria-labelledby="r2-doors">
	<div class="head">
		<h2 id="r2-doors" data-under>Research topics</h2>
		<p data-under>{lab.statement[1]}</p>
	</div>
	<ul {@attach arrive}>
		{#each scenes as s, i (s.id)}
			<li style:--i={i} style:--tint={tint(s)} style:--full={full(s)}>
				<a href={addressOf('en', `research/${s.topic.slug}/`)}>
					<span class="pic" style:--fx="{s.id === 'steam' ? 14 : 50}%">
						<img src={media(`${s.id}-p-seen.webp`)} alt="" loading="lazy" />
						<img class="read" src={media(`${s.id}-p-read.webp`)} alt={s.alt} loading="lazy" />
						<span class="front"></span>
					</span>
					<span class="text" data-under>
						<span class="name">{s.topic.name}</span>
						<span class="about">{s.topic.about.en}</span>
					</span>
				</a>
			</li>
		{/each}
	</ul>
</section>

<style>
	.doors {
		padding: clamp(72px, 13vh, 150px) var(--r2-gut) clamp(64px, 11vh, 130px);
		color: var(--r2-ink);
	}
	.head {
		display: grid;
		grid-template-columns: minmax(0, 5fr) minmax(0, 6fr);
		gap: 24px clamp(24px, 5vw, 80px);
		align-items: end;
		margin-bottom: clamp(32px, 6vh, 64px);
	}
	h2 {
		margin: 0;
		font-family: var(--r2-display);
		font-weight: 470;
		font-size: clamp(1.75rem, 3.1vw, 3rem);
		line-height: 1.08;
		letter-spacing: -0.022em;
	}
	.head p {
		margin: 0;
		max-width: 34em;
		font-size: clamp(1rem, 1.18vw, 1.1875rem);
		line-height: 1.5;
		color: var(--r2-soft);
		text-wrap: pretty;
	}
	ul {
		display: flex;
		gap: clamp(10px, 1.3vw, 20px);
		margin: 0;
		padding: 0;
		list-style: none;
	}
	li {
		flex: 1 1 0;
		min-width: 0;
	}
	a {
		display: block;
		color: inherit;
		text-decoration: none;
	}
	a:focus-visible {
		outline: 2px solid var(--r2-ink);
		outline-offset: 6px;
	}
	.pic {
		position: relative;
		display: block;
		height: clamp(280px, 54vh, 560px);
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
		object-position: var(--fx) 50%;
	}
	.front {
		position: absolute;
		top: 0;
		bottom: 0;
		left: 0;
		width: 1px;
		background: rgb(214 224 236 / 0.9);
		opacity: 0;
	}
	.text {
		display: block;
	}
	.name {
		display: block;
		margin-top: 16px;
		font-family: var(--r2-display);
		font-size: clamp(1.0625rem, 1.45vw, 1.375rem);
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
	a:hover .name,
	a:focus-visible .name {
		text-decoration-color: var(--full);
	}
	.about {
		display: block;
		margin-top: 8px;
		font-size: 0.9375rem;
		line-height: 1.45;
		color: var(--r2-dim);
		text-wrap: pretty;
	}

	@keyframes r2-read {
		from {
			clip-path: inset(0 100% 0 0);
		}
		to {
			clip-path: inset(0 0 0 0);
		}
	}
	@keyframes r2-front {
		from {
			left: 0;
			opacity: 1;
		}
		96% {
			opacity: 1;
		}
		to {
			left: 100%;
			opacity: 0;
		}
	}
	@keyframes r2-reread {
		from {
			clip-path: inset(0 100% 0 0);
		}
		to {
			clip-path: inset(0 0 0 0);
		}
	}
	@keyframes r2-refront {
		from {
			left: 0;
			opacity: 1;
		}
		96% {
			opacity: 1;
		}
		to {
			left: 100%;
			opacity: 0;
		}
	}
	@media (prefers-reduced-motion: no-preference) {
		ul:global(.wait) .read {
			clip-path: inset(0 100% 0 0);
		}
		ul:global(.go) .read {
			animation: r2-read 0.36s linear both;
			animation-delay: calc(var(--i) * 0.36s);
		}
		ul:global(.go) .front {
			animation: r2-front 0.36s linear both;
			animation-delay: calc(var(--i) * 0.36s);
		}
		ul:not(:global(.wait), :global(.go)) a:hover .read,
		ul:not(:global(.wait), :global(.go)) a:focus-visible .read {
			animation: r2-reread 0.8s cubic-bezier(0.35, 0, 0.25, 1);
		}
		ul:not(:global(.wait), :global(.go)) a:hover .front,
		ul:not(:global(.wait), :global(.go)) a:focus-visible .front {
			animation: r2-refront 0.8s cubic-bezier(0.35, 0, 0.25, 1);
		}
	}

	@media (max-width: 760px) {
		.head {
			grid-template-columns: 1fr;
		}
		ul {
			flex-direction: column;
			gap: 0;
		}
		li + li {
			border-top: 1px solid rgb(230 235 241 / 0.16);
		}
		a {
			display: grid;
			grid-template-columns: 96px minmax(0, 1fr);
			gap: 18px;
			align-items: center;
			padding: 16px 0;
		}
		.pic {
			height: 128px;
		}
		.name {
			margin-top: 0;
			font-size: 1.125rem;
		}
	}
	@media (orientation: landscape) and (max-height: 480px) {
		.pic {
			height: 200px;
		}
	}
</style>
