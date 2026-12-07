<script lang="ts">
	// dartwork landing — one long architectural model, cut through the ground, shows what the
	// company does: a question asked in a field, an experiment and a computation, a system that
	// runs. The camera travels along the model and the lights come on where it looks.
	// See notes/dartwork/miniature.md.
	import '@fontsource-variable/hanken-grotesk/wght.css';
	import type { Attachment } from 'svelte/attachments';
	import Wordmark from '#lib/dartwork/Wordmark.svelte';
	import SiteHeader from '#lib/dartwork/miniature/SiteHeader.svelte';
	import Stage from '#lib/dartwork/miniature/Stage.svelte';
	import Still from '#lib/dartwork/miniature/Still.svelte';
	import Crop from '#lib/dartwork/miniature/Crop.svelte';
	import { LAND } from '#lib/dartwork/miniature/plate.js';
	import { nav, products, site } from '#lib/dartwork/miniature/copy.js';

	/** the still composition replaces the moving scene: by preference, or when it cannot be drawn */
	let reduced = $state(false);
	let undrawable = $state(false);
	/** the last scene has come into view: its one light comes on */
	let arrived = $state(false);

	const year = new Date().getFullYear();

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
				if (r.top < head + 8 && r.bottom > 0) el.style.setProperty('--cut', `${head - r.top}px`);
				else el.style.removeProperty('--cut');
			}
		};
		const onScroll = () => {
			if (!raf) raf = requestAnimationFrame(fade);
		};
		addEventListener('scroll', onScroll, { passive: true });
		addEventListener('resize', onScroll);
		fade();

		const end = root.querySelector('#contact')!;
		const io = new IntersectionObserver(([e]) => (arrived = e.isIntersecting), { threshold: 0.45 });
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
	<a class="skip" href="#about">Skip to the company</a>
	<SiteHeader />

	<main lang="en">
		{#if reduced || undrawable}
			<Still />
		{:else}
			<Stage onfail={() => (undrawable = true)} />
		{/if}

		<section class="about" id="about">
			<div class="wrap" data-under>
				<h2>Research made faster by AI, delivered as verified results.</h2>
				<div class="notes">
					<p>We study and refine the procedure of doing research with AI, and apply it to client work.</p>
					<p>
						Dartwork Co., Ltd. was founded in Seoul in February 2026. The name reads
						<span class="nb">d’artwork</span>: data artwork.
					</p>
				</div>
			</div>
		</section>

		<section class="products" id="products">
			<div class="wrap" data-under>
				<h2>Methods we kept using became products.</h2>
				<ul>
					{#each products as p (p.name)}
						<li>
							<h3><a href={p.href}>{p.name}</a></h3>
							<p>{p.what}</p>
							<p class="terms">
								Open source, {p.license}{#if p.source !== p.href}<span class="dot">·</span><a href={p.source}>Source on GitHub</a>{/if}
							</p>
						</li>
					{/each}
				</ul>
			</div>
		</section>

		<section class="contact" id="contact">
			<div class="wrap" data-under>
				<h2>The problem does not have to be defined yet.</h2>
				<p class="lead">We start with you, from defining it.</p>
				<p class="write"><a href="mailto:{site.email}">Write to {site.email}</a></p>
				<p class="reply">We typically respond within 2 business days.</p>
			</div>
			<div class="field" data-under>
				<Crop
					src={LAND.stillUnlit ?? LAND.still}
					over={LAND.still}
					on={arrived || reduced}
					plate={LAND}
					view={[0, 1040, 1700, 2330]}
					alt="The empty end of the model: a staked survey field with one drilling rig, and under it a single borehole."
				/>
			</div>
		</section>
	</main>

	<footer>
		<div class="top">
			<a class="home" href="#top" aria-label="dartwork, back to the top"><Wordmark height={22} /></a>
			<nav aria-label="Company">
				{#each nav as item (item.label)}
					<a href={item.href}>{item.label}</a>
				{/each}
				<a href="#contact">Contact</a>
			</nav>
		</div>
		<p>Dartwork Co., Ltd. · CEO Sangwon Lee · Business Registration No. 892-81-03744</p>
		<p>© {year} Dartwork Co., Ltd. All rights reserved.</p>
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
		--mn-line: rgb(21 23 28 / 0.16);
		/* the copper of the model's pipes */
		--mn-copper: #b0561f;
		--mn-copper-deep: #8a4014;
		--mn-gut: clamp(20px, 4.6vw, 72px);
		--mn-head: 72px;
		--mn-foot: 216px;
		font-family: 'Hanken Grotesk Variable', 'Helvetica Neue', Arial, sans-serif;
		font-size: 16px;
		font-weight: 400;
		font-feature-settings: 'tnum' 0;
		color: var(--mn-ink);
		background: var(--mn-paper);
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

	/* about: one statement, two short notes set off to the right */
	.about {
		padding-bottom: clamp(56px, 6vw, 96px);
	}
	.notes {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 22rem));
		gap: 20px clamp(28px, 4vw, 64px);
		margin: clamp(40px, 5vw, 76px) 0 0 auto;
		width: fit-content;
		font-size: clamp(1.0625rem, 1.3vw, 1.25rem);
		line-height: 1.5;
		color: var(--mn-ink-2);
		text-wrap: pretty;
	}
	.nb {
		white-space: nowrap;
	}

	/* products: two wide rows, the name first */
	.products {
		padding-top: clamp(56px, 6vw, 96px);
	}
	.products ul {
		margin: clamp(44px, 5.5vw, 84px) 0 0;
		padding: 0;
		list-style: none;
	}
	.products li {
		display: grid;
		grid-template-columns: minmax(0, 5fr) minmax(0, 4fr) minmax(0, 3fr);
		gap: 8px clamp(20px, 3vw, 48px);
		align-items: baseline;
		padding: clamp(22px, 2.6vw, 36px) 0;
		border-top: 1px solid var(--mn-ink);
	}
	.products h3 {
		margin: 0;
		font-size: clamp(1.75rem, 2.9vw, 2.75rem);
		font-weight: 430;
		line-height: 1.1;
		letter-spacing: -0.028em;
	}
	.products h3 a {
		text-decoration-color: transparent;
		text-decoration-thickness: 2px;
		text-underline-offset: 0.16em;
	}
	.products h3 a:hover {
		text-decoration-color: var(--mn-copper);
	}
	.products p {
		font-size: clamp(1.0625rem, 1.3vw, 1.25rem);
		line-height: 1.45;
		color: var(--mn-ink-2);
	}
	.products .terms {
		font-size: 0.9375rem;
		justify-self: end;
		text-align: right;
		white-space: nowrap;
	}
	.products .dot {
		margin: 0 0.5em;
	}

	/* contact: back on the studio paper, at the empty end of the model */
	.contact {
		position: relative;
		overflow: hidden;
		box-sizing: border-box;
		/* with the footer it fills the last screen, so the heading rests clear of the header */
		min-height: calc(100svh - var(--mn-foot));
		padding-top: clamp(120px, 10vw, 152px);
		padding-bottom: 0;
		background: var(--mn-stage);
	}
	.contact .wrap {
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
	.write {
		margin-top: clamp(32px, 4vw, 56px);
		font-size: clamp(1.25rem, 1.9vw, 1.75rem);
		font-weight: 460;
		letter-spacing: -0.012em;
	}
	.write a {
		text-decoration-thickness: 2px;
		text-underline-offset: 0.24em;
	}
	.reply {
		margin-top: 14px;
		font-size: 0.9375rem;
		color: var(--mn-ink-2);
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
		flex-direction: column;
		min-height: var(--mn-foot);
		padding: clamp(28px, 3vw, 40px) var(--mn-gut) clamp(24px, 2.6vw, 36px);
		background: var(--mn-ink);
		color: #c9cbd3;
		font-size: 0.875rem;
		line-height: 1.6;
	}
	footer .top {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 20px 40px;
		margin-bottom: clamp(28px, 3.4vw, 48px);
		color: var(--mn-paper);
	}
	footer .top + p {
		margin-top: auto;
	}
	footer .home {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
	}
	footer nav {
		display: flex;
		gap: 28px;
		font-size: 0.9375rem;
	}
	footer nav a {
		padding: 10px 0;
		text-decoration-color: transparent;
	}
	footer nav a:hover {
		text-decoration-color: var(--mn-copper);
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
		.notes {
			grid-template-columns: minmax(0, 1fr);
			width: auto;
			max-width: 26rem;
			margin-left: 0;
		}
		.products li {
			grid-template-columns: minmax(0, 1fr);
		}
		.products .terms {
			justify-self: start;
			text-align: left;
		}
		.contact {
			display: flex;
			flex-direction: column;
			padding-top: 112px;
		}
		.contact .wrap {
			padding-bottom: clamp(28px, 6vw, 56px);
		}
		.field {
			position: relative;
			width: min(calc(100% + var(--mn-gut)), 56svh);
			margin: auto 0 0 auto;
		}
	}
</style>
