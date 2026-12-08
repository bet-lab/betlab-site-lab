<script lang="ts">
	// The end of the page. The closing sentence hides one more word, and the page does once more
	// what it has done all along: the marked letters leave the sentence and set the word large.
	// Here the word is the way in: it is the link that starts a message.
	import { CONTACT } from './content.js';
	import Type from './Type.svelte';

	let root = $state<HTMLElement>();
	let seen = $state(false);
	let lifted = $state(false);
	// the letters of the word wait out of sight until they are brought
	let waiting = $state(false);

	$effect(() => {
		const el = root;
		if (!el) return;
		if (matchMedia('(prefers-reduced-motion: reduce)').matches || typeof el.animate !== 'function') {
			seen = true;
			return;
		}
		waiting = true;
		const watch = new IntersectionObserver(
			(entries) => {
				if (!entries.some((e) => e.isIntersecting)) return;
				watch.disconnect();
				seen = true;
				lifted = true;
				const from = [...el.querySelectorAll<HTMLElement>('h2 .g.t')];
				el.querySelectorAll<HTMLElement>('.start .g').forEach((to, j) => {
					const a = from[j]?.getBoundingClientRect();
					const b = to.getBoundingClientRect();
					if (!a || !b.height) return;
					const dx = a.left + a.width / 2 - (b.left + b.width / 2);
					const dy = a.top + a.height / 2 - (b.top + b.height / 2);
					to.animate(
						[
							{ transform: `translate(${dx}px,${dy}px) scale(${a.height / b.height})`, opacity: 0 },
							{ opacity: 1, offset: 0.14 },
							{ transform: 'none', opacity: 1 }
						],
						{ duration: 950, delay: 520 + j * 80, easing: 'cubic-bezier(0.2, 0.7, 0.1, 1)', fill: 'backwards' }
					);
				});
				waiting = false;
			},
			{ threshold: 0.3 }
		);
		watch.observe(el);
		return () => watch.disconnect();
	});
</script>

<section class="contact" id="contact" bind:this={root}>
	<h2 data-fade><Type s={CONTACT.headline} marked={seen} {lifted} /></h2>
	<div class="reach" data-fade>
		<a class="start" class:waiting href={`mailto:${CONTACT.email}`} aria-label={CONTACT.action}
			>{#each [...CONTACT.word] as ch, k (k)}<span class="g" aria-hidden="true">{ch}</span>{/each}</a
		>
		<div class="by">
			<a class="mail" href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a>
			<p>{CONTACT.note}</p>
		</div>
	</div>
</section>

<style>
	h2,
	p {
		margin: 0;
		padding: 0;
	}
	.contact {
		/* one whole screen: the sentence at its top, the word it hides standing on its floor */
		box-sizing: border-box;
		min-height: 100svh;
		display: flex;
		flex-direction: column;
		padding: clamp(96px, 20svh, 200px) var(--pad) clamp(40px, 7svh, 72px);
	}
	h2 {
		font-size: var(--h1);
		line-height: 1.05;
		font-weight: 430;
		letter-spacing: -0.03em;
	}
	.reach {
		display: flex;
		align-items: flex-end;
		gap: clamp(28px, 5vw, 84px);
		margin-top: auto;
		padding-top: clamp(18px, 4svh, 44px);
	}
	.start {
		/* five letters, as large as the screen lets them be */
		font-size: min(calc((100vw - 2 * var(--pad)) / 2.08), 46svh);
		line-height: 0.82;
		letter-spacing: -0.04em;
		font-weight: 430;
		color: var(--ink);
		text-decoration: none;
		white-space: nowrap;
		margin-left: -0.035em;
		background: linear-gradient(var(--mark), var(--mark)) no-repeat 0 100% / 0 86%;
		transition: background-size 0.3s ease;
	}
	.start:hover {
		background-size: 100% 86%;
	}
	.start .g {
		display: inline-block;
	}
	.start.waiting .g {
		opacity: 0;
	}
	.by {
		padding-bottom: clamp(6px, 1.6svh, 18px);
		min-width: 0;
	}
	.mail {
		font-size: clamp(22px, 2.2vw, 34px);
		line-height: 1.15;
		font-weight: 430;
		letter-spacing: -0.022em;
		color: var(--ink);
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-decoration-color: var(--rule-2);
		text-underline-offset: 6px;
		transition: text-decoration-color 0.18s ease;
	}
	.mail:hover {
		text-decoration-color: var(--ink);
	}
	.by p {
		margin-top: 12px;
		font-size: var(--lead);
		line-height: 1.45;
		color: var(--ink-2);
		max-width: 16em;
	}
	a:focus-visible {
		outline: 2px solid var(--ink);
		outline-offset: 4px;
	}
	@media (max-width: 860px) {
		.reach {
			display: block;
		}
		.start {
			display: inline-block;
			font-size: min(calc((100vw - 2 * var(--pad)) / 2.08), 30svh);
		}
		.by {
			margin-top: clamp(22px, 4svh, 40px);
		}
		.by p {
			max-width: none;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.start {
			transition: none;
		}
	}
</style>
