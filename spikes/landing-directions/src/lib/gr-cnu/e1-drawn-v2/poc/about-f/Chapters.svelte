<script lang="ts">
	// The film's chapters, as a thin bar at the foot of the screen once the opening is passed: how far the
	// page has run, and on the wide screen every chapter, the one on screen lit, each a way to jump to it. On
	// the phone only the chapter on screen is named. It steps aside when the page's foot comes up.
	import { onMount } from 'svelte';

	let { chapters, label }: { chapters: { id: string; label: string }[]; label: string } = $props();

	let now = $state('');
	let run = $state(0);
	let shown = $state(false);
	let atFoot = $state(false);

	const current = $derived(chapters.find((c) => c.id === now));

	onMount(() => {
		let raf = 0;
		const update = () => {
			raf = 0;
			const doc = document.documentElement;
			const max = doc.scrollHeight - innerHeight;
			run = max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0;
			shown = scrollY > innerHeight * 0.55;
			const line = innerHeight * 0.5;
			let on = chapters[0]?.id ?? '';
			for (const c of chapters) {
				const el = document.getElementById(c.id);
				if (el && el.getBoundingClientRect().top <= line) on = c.id;
			}
			now = on;
		};
		const onScroll = () => {
			if (!raf) raf = requestAnimationFrame(update);
		};
		const foot = document.querySelector('.dr footer');
		const io = new IntersectionObserver(([e]) => (atFoot = e.isIntersecting));
		if (foot) io.observe(foot);
		update();
		addEventListener('scroll', onScroll, { passive: true });
		addEventListener('resize', onScroll);
		return () => {
			io.disconnect();
			removeEventListener('scroll', onScroll);
			removeEventListener('resize', onScroll);
			cancelAnimationFrame(raf);
		};
	});
</script>

<nav class="chapters" class:shown={shown && !atFoot} aria-label={label}>
	<span class="run" style:transform="scaleX({run})" aria-hidden="true"></span>
	<ol>
		{#each chapters as c (c.id)}
			<li><a href="#{c.id}" aria-current={now === c.id ? 'true' : undefined}>{c.label}</a></li>
		{/each}
	</ol>
	<p class="here" aria-hidden="true">{current?.label ?? ''}</p>
</nav>

<style>
	.chapters {
		position: fixed;
		left: 0;
		right: 0;
		bottom: 0;
		z-index: 30;
		height: 44px;
		background: rgb(11 20 32 / 0.84);
		backdrop-filter: blur(10px);
		-webkit-backdrop-filter: blur(10px);
		color: var(--ink-3);
		transform: translateY(100%);
		opacity: 0;
		transition:
			transform 320ms ease,
			opacity 320ms ease;
	}
	.chapters.shown,
	.chapters:focus-within {
		transform: none;
		opacity: 1;
	}
	.run {
		position: absolute;
		left: 0;
		right: 0;
		top: 0;
		height: 2px;
		background: var(--glow);
		transform-origin: 0 50%;
	}
	ol {
		list-style: none;
		margin: 0 auto;
		padding: 0 var(--pad);
		max-width: var(--max);
		box-sizing: border-box;
		height: 100%;
		display: flex;
		align-items: stretch;
		gap: clamp(16px, 2.4vw, 40px);
	}
	a {
		display: flex;
		align-items: center;
		height: 100%;
		font-size: 13px;
		font-weight: var(--fw-ui);
		text-decoration: none;
		white-space: nowrap;
		color: var(--ink-3);
		transition: color 160ms ease;
	}
	a:hover,
	a[aria-current] {
		color: var(--ink);
	}
	.here {
		display: none;
	}
	@media (max-width: 720px) {
		.chapters {
			height: 36px;
		}
		ol {
			display: none;
		}
		.here {
			display: flex;
			align-items: center;
			height: 100%;
			padding: 0 var(--pad);
			font-size: 13px;
			font-weight: var(--fw-ui);
			color: var(--ink-2);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.chapters {
			transition: none;
		}
	}
</style>
