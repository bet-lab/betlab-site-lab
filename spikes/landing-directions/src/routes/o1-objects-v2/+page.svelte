<script lang="ts">
	// Concept O1 — the specimen room. Everything the lab works on is shown as a white scale model of
	// the same size: a sensor weighs as much as a city block. The models float, are called forward and
	// measured, stand in one grid that sorts itself, and one of them is opened. Revision of O1: see
	// notes/o1-objects-v2.md (what changed) and notes/o1-objects.md (the concept).
	import '@fontsource-variable/hanken-grotesk/wght.css';
	import '@fontsource-variable/red-hat-mono/wght.css';
	import type { Attachment } from 'svelte/attachments';
	import SpikeBadge from '#lib/SpikeBadge.svelte';
	import Nav from '#lib/o1-objects-v2/Nav.svelte';
	import Stage from '#lib/o1-objects-v2/Stage.svelte';
	import Static from '#lib/o1-objects-v2/Static.svelte';
	import Doors from '#lib/o1-objects-v2/Doors.svelte';

	let noWebgl = $state(false);
	let dark = $state(false);

	/** The navigation turns white while the dark closing section sits under it. */
	const tone: Attachment<HTMLElement> = (root) => {
		let raf = 0;
		const update = () => {
			raf = 0;
			const el = root.querySelector<HTMLElement>('[data-tone="dark"]');
			if (!el) return;
			const r = el.getBoundingClientRect();
			dark = r.top <= 32 && r.bottom > 32;
		};
		const on = () => {
			if (!raf) raf = requestAnimationFrame(update);
		};
		update();
		addEventListener('scroll', on, { passive: true });
		addEventListener('resize', on);
		return () => {
			cancelAnimationFrame(raf);
			removeEventListener('scroll', on);
			removeEventListener('resize', on);
		};
	};
</script>

<svelte:head>
	<title>betlab · O1 v2 — the specimen room</title>
	<meta
		name="description"
		content="betlab, the Building Energy Technology lab at Chonnam National University — concept study O1, revision 2."
	/>
	<link rel="icon" href="data:," />
	<link rel="preload" as="image" href="media/poster-wide.webp" media="(min-width: 720px)" />
	<link rel="preload" as="image" href="media/poster-phone.webp" media="(max-width: 719px)" />
</svelte:head>

<div class="o1" class:no-webgl={noWebgl} id="top" {@attach tone}>
	<a class="skip" href="#doors">Skip to Research and Join</a>
	<Nav {dark} />
	<main>
		<div class="moving">
			<Stage onNoWebgl={() => (noWebgl = true)} />
		</div>
		<div class="still">
			<Static />
		</div>
		<Doors />
	</main>
	<SpikeBadge label="O1 v2" />
</div>

<style>
	:global(html) {
		background: #cdcdcc;
	}
	:global(body) {
		margin: 0;
	}
	.o1 {
		--o1-stage: #cdcdcc;
		--o1-ink: #141517;
		--o1-ink-2: #3c3e41;
		--o1-line: rgba(20, 21, 23, 0.24);
		--o1-amber: #f0a81e;
		--o1-night: #131416;
		--o1-gut: clamp(20px, 3.4vw, 56px);
		--o1-sans: 'Hanken Grotesk Variable', 'Helvetica Neue', Arial, sans-serif;
		--o1-mono: 'Red Hat Mono Variable', ui-monospace, 'SFMono-Regular', Menlo, monospace;
		font-family: var(--o1-sans);
		font-size: 16px;
		color: var(--o1-ink);
		background: var(--o1-stage);
		-webkit-font-smoothing: antialiased;
		text-rendering: optimizeLegibility;
	}
	.still {
		display: none;
	}
	.no-webgl .moving {
		display: none;
	}
	.no-webgl .still {
		display: block;
	}
	@media (prefers-reduced-motion: reduce) {
		.moving {
			display: none;
		}
		.still {
			display: block;
		}
	}
	.skip {
		position: fixed;
		left: 12px;
		top: 12px;
		z-index: 100;
		padding: 10px 14px;
		background: var(--o1-ink);
		color: #f3f3f1;
		font-size: 14px;
		text-decoration: none;
		transform: translateY(-200%);
	}
	.skip:focus-visible {
		transform: none;
		outline: 2px solid #f3f3f1;
		outline-offset: 2px;
	}
</style>
