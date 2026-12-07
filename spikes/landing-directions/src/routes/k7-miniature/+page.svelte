<script lang="ts">
	// K7 — one long architectural model, cut through the ground, shows what the lab does: the
	// ground measured at a test borehole, experiments and computation that turn it into models,
	// a building that runs on them. The camera travels along the model and the lights come on
	// where it looks. See notes/k7-miniature.md.
	import '@fontsource-variable/hanken-grotesk/wght.css';
	import type { Attachment } from 'svelte/attachments';
	import { lab } from '#lib/content.js';
	import Wordmark from '#lib/brand/Wordmark.svelte';
	import SiteHeader from '#lib/k7-miniature/SiteHeader.svelte';
	import Stage from '#lib/k7-miniature/Stage.svelte';
	import Still from '#lib/k7-miniature/Still.svelte';
	import Crop from '#lib/k7-miniature/Crop.svelte';
	import { LAND } from '#lib/k7-miniature/plate.js';
	import { doors, site } from '#lib/k7-miniature/copy.js';

	/** the still composition replaces the moving scene: by preference, or when it cannot be drawn */
	let reduced = $state(false);
	let undrawable = $state(false);
	/** the last scene has come into view: its one light comes on */
	let arrived = $state(false);

	const page: Attachment<HTMLElement> = (root) => {
		const mq = matchMedia('(prefers-reduced-motion: reduce)');
		const onMotion = () => (reduced = mq.matches);
		onMotion();
		mq.addEventListener('change', onMotion);

		// Text never runs under the header: each block fades out over the last stretch before it.
		// `--cut` is where the header's lower edge falls inside the block.
		let raf = 0;
		const fade = () => {
			raf = 0;
			const head = parseFloat(getComputedStyle(root).getPropertyValue('--mn-head')) || 72;
			for (const el of root.querySelectorAll<HTMLElement>('[data-under]')) {
				const r = el.getBoundingClientRect();
				// from the point where the fade's opaque end reaches the block's top edge (see the mask)
				if (r.top < head + 46 && r.bottom > 0) el.style.setProperty('--cut', `${head - r.top}px`);
				else el.style.removeProperty('--cut');
			}
		};
		const onScroll = () => {
			if (!raf) raf = requestAnimationFrame(fade);
		};
		addEventListener('scroll', onScroll, { passive: true });
		addEventListener('resize', onScroll);
		fade();

		const end = root.querySelector('#end')!;
		// the light at the end comes on once, when nearly half of the section is in view
		const io = new IntersectionObserver(
			([e]) => {
				if (e.intersectionRatio < 0.45) return;
				arrived = true;
				io.disconnect();
			},
			{ threshold: 0.45 }
		);
		io.observe(end);

		return () => {
			mq.removeEventListener('change', onMotion);
			removeEventListener('scroll', onScroll);
			removeEventListener('resize', onScroll);
			if (raf) cancelAnimationFrame(raf);
			io.disconnect();
		};
	};
</script>

<svelte:head>
	<title>{site.title}</title>
	<meta name="description" content={site.description} />
	<link rel="icon" href="data:," />
</svelte:head>

<div class="mn" id="top" {@attach page}>
	<a class="skip" href="#end">Skip the scene</a>
	<SiteHeader />

	<main lang="en">
		{#if reduced || undrawable}
			<Still />
		{:else}
			<Stage onfail={() => (undrawable = true)} />
		{/if}

		<section class="end" id="end">
			<div class="wrap" data-under>
				<h2>{lab.fullName}</h2>
				<p class="lead">{lab.school}, {lab.university}</p>
				<nav class="doors" aria-label="Continue">
					{#each doors as door (door.id)}
						<a href="#top">{door.en}</a>
					{/each}
				</nav>
			</div>
			<div class="field" data-under>
				<Crop
					src={LAND.stillUnlit ?? LAND.still}
					over={LAND.still}
					on={arrived || reduced}
					plate={LAND}
					view={[0, 1040, 1700, 2330]}
					alt="The near end of the model: a staked survey field with one drilling rig, and under it a single borehole."
				/>
			</div>
		</section>
	</main>

	<footer>
		<a class="home" href="#top" aria-label="{lab.name}, back to the top"><Wordmark size="m" /></a>
		<p>{lab.city}</p>
	</footer>
</div>

<style>
	:global(html) {
		background: rgb(200 201 210);
	}
	:global(body) {
		margin: 0;
	}
	.mn {
		/* the studio paper the model was photographed on */
		--mn-stage: rgb(200 201 210);
		/* a lighter sheet for reading */
		--mn-paper: #f4f4f1;
		/* graphite, a little blue like the paper's shadow */
		--mn-ink: #15171c;
		--mn-ink-2: #3b3e48;
		--mn-ink-3: #4b4e59;
		/* the copper of the model's pipes */
		--mn-copper: #b0561f;
		--mn-gut: clamp(20px, 4.6vw, 72px);
		--mn-head: 72px;
		--mn-foot: 104px;
		font-family: 'Hanken Grotesk Variable', 'Helvetica Neue', Arial, sans-serif;
		font-size: 16px;
		font-weight: 400;
		font-feature-settings: 'tnum' 0;
		color: var(--mn-ink);
		background: var(--mn-stage);
		-webkit-font-smoothing: antialiased;
		text-rendering: optimizeLegibility;
	}
	.mn :global(:focus-visible) {
		outline: 2px solid var(--mn-copper);
		outline-offset: 3px;
	}
	.mn :global([data-under]) {
		-webkit-mask-image: linear-gradient(
			to bottom,
			transparent calc(var(--cut, -400px) - 6px),
			#000 calc(var(--cut, -400px) + 46px)
		);
		mask-image: linear-gradient(
			to bottom,
			transparent calc(var(--cut, -400px) - 6px),
			#000 calc(var(--cut, -400px) + 46px)
		);
	}

	section {
		scroll-margin-top: var(--mn-head);
		padding: clamp(88px, 11vw, 176px) var(--mn-gut);
	}
	h2 {
		max-width: 17em;
		margin: 0;
		font-size: clamp(2rem, 3.5vw, 3.5rem);
		font-weight: 430;
		line-height: 1.06;
		letter-spacing: -0.028em;
		text-wrap: balance;
	}
	p {
		margin: 0;
	}
	a {
		color: inherit;
		text-decoration: underline;
		text-decoration-color: var(--mn-copper);
		text-decoration-thickness: 1.5px;
		text-underline-offset: 0.26em;
		transition: text-decoration-color 0.2s ease;
	}
	a:hover {
		text-decoration-color: currentColor;
	}

	/* the end: still on the studio paper, at the near end of the model, where its one light
	   comes on as the reader arrives */
	.end {
		position: relative;
		overflow: hidden;
		box-sizing: border-box;
		/* with the footer it fills the last screen, so the heading rests clear of the header */
		min-height: calc(100svh - var(--mn-foot));
		padding-top: clamp(120px, 10vw, 152px);
		padding-bottom: 0;
		background: var(--mn-stage);
	}
	.end .wrap {
		position: relative;
		z-index: 1;
		max-width: 40rem;
		padding-bottom: clamp(72px, 7vw, 112px);
	}
	.lead {
		margin-top: 20px;
		font-size: clamp(1.25rem, 1.9vw, 1.75rem);
		line-height: 1.3;
		letter-spacing: -0.012em;
		color: var(--mn-ink-2);
	}
	.doors {
		display: flex;
		flex-wrap: wrap;
		gap: 6px clamp(24px, 3vw, 44px);
		margin-top: clamp(32px, 4vw, 56px);
		font-size: clamp(1.25rem, 1.9vw, 1.75rem);
		font-weight: 460;
		letter-spacing: -0.012em;
	}
	.doors a {
		padding: 8px 0;
		text-decoration-thickness: 2px;
		text-underline-offset: 0.24em;
	}
	.field {
		position: absolute;
		right: 0;
		bottom: 0;
		width: min(46vw, 720px);
	}

	footer {
		box-sizing: border-box;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 8px 40px;
		min-height: var(--mn-foot);
		padding: 20px var(--mn-gut);
		background: var(--mn-ink);
		color: #c9cbd3;
		font-size: 0.875rem;
		line-height: 1.6;
	}
	footer .home {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		color: var(--mn-paper);
	}

	.skip {
		position: fixed;
		left: 12px;
		top: 12px;
		z-index: 100;
		padding: 10px 14px;
		background: var(--mn-ink);
		color: var(--mn-paper);
		font-size: 0.875rem;
		text-decoration: none;
		transform: translateY(-200%);
	}
	.skip:focus-visible {
		transform: none;
	}

	@media (max-width: 860px) {
		.mn {
			--mn-head: 60px;
		}
		.end {
			display: flex;
			flex-direction: column;
			padding-top: 112px;
		}
		.end .wrap {
			padding-bottom: clamp(28px, 6vw, 56px);
		}
		.field {
			position: relative;
			width: min(calc(100% + var(--mn-gut)), 56svh);
			margin: auto 0 0 auto;
		}
	}
</style>
