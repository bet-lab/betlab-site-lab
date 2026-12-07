<script lang="ts">
	import '@fontsource-variable/archivo/standard.css';
	import Wordmark from '#lib/dartwork/Wordmark.svelte';
	import Header from '#lib/dartwork/type/Header.svelte';
	import Stage from '#lib/dartwork/type/Stage.svelte';
	import Type from '#lib/dartwork/type/Type.svelte';
	import { CONTACT, LINKS, THEMES, WORKS } from '#lib/dartwork/type/content.js';
	import { score } from '#lib/dartwork/type/score.js';

	const { askAt, aboutAt } = score(THEMES.length);
	// where in the pinned stage the links of the header land, in screens
	const inside: Record<string, number> = { '#fields': askAt[0] ?? 0, '#about': aboutAt };

	let root = $state<HTMLElement>();
	let section = $state<HTMLElement>();
	let logo = $state<HTMLElement>();
	let closing = $state<HTMLElement>();
	let live = $state(false);
	let seen = $state(false);

	/** Scrolls to a place inside the pinned stage. False where the link is an ordinary one. */
	const go = (hash: string, smooth: boolean) => {
		const tall = section;
		const at = inside[hash];
		if (!tall || !live || at === undefined) return false;
		// one screen is the height of the pinned stage; the section itself may be longer than its score
		const screen = (tall.firstElementChild as HTMLElement | null)?.offsetHeight || innerHeight;
		window.scrollTo({
			top: tall.offsetTop + at * screen,
			behavior: smooth ? 'smooth' : 'instant'
		});
		return true;
	};

	// A link into the page lands once, when the page has its layout: the stage is several screens
	// longer than the document the browser first scrolled. (Not on a reload: the stage sees to that.)
	const arrive = () => {
		const hash = location.hash;
		if (hash.length < 2) return;
		if (go(hash, false)) return;
		document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView({ behavior: 'instant', block: 'start' });
	};

	$effect(() => {
		const el = root;
		if (!el) return;
		const onClick = (ev: MouseEvent) => {
			// a click that opens the link elsewhere is not a move within the page
			if (ev.defaultPrevented || ev.button || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) {
				return;
			}
			const a = (ev.target as Element | null)?.closest?.('a[href^="#"]');
			const hash = a?.getAttribute('href');
			if (!hash || !go(hash, true)) return;
			// The link stays an ordinary one: the browser gives it an entry of its own in the history,
			// as it does for Works and Contact, and Back returns from it to where the reader was. Only
			// the scrolling is the page's. Where the browser would put the target is not where it reads
			// in the pinned stage, so for the moment of the click the link has no target to jump to.
			const id = decodeURIComponent(hash.slice(1));
			const target = document.getElementById(id);
			if (!target) return;
			target.removeAttribute('id');
			setTimeout(() => (target.id = id), 0);
		};
		el.addEventListener('click', onClick);
		return () => el.removeEventListener('click', onClick);
	});

	$effect(() => {
		const el = root;
		if (!el) return;
		const faders = [...el.querySelectorAll<HTMLElement>('[data-fade]')];
		let raf = 0;
		const update = () => {
			raf = 0;
			const bar = parseFloat(getComputedStyle(el).getPropertyValue('--bar')) || 64;
			// what passes beneath the header fades out before it reaches the bar
			for (const f of faders) {
				const box = f.getBoundingClientRect();
				let mask = '';
				if (f.dataset.fade === 'leaving') {
					// the pinned stage: only once it has let go, and no faster than it leaves
					const gone = -box.top;
					if (gone > 0.5 && box.bottom > 0) {
						const from = Math.round(bar - 6 + gone);
						mask = `linear-gradient(to bottom, transparent ${from}px, #000 ${from + Math.round(Math.min(76, gone))}px)`;
					}
				} else if (box.top < bar + 70 && box.bottom > 0 && scrollY > 0) {
					mask = `linear-gradient(to bottom, transparent ${Math.round(bar - 6 - box.top)}px, #000 ${Math.round(bar + 70 - box.top)}px)`;
				}
				if (f.dataset.mask !== mask) {
					f.dataset.mask = mask;
					f.style.setProperty('-webkit-mask-image', mask);
					f.style.setProperty('mask-image', mask);
				}
			}
		};
		const onScroll = () => {
			if (!raf) raf = requestAnimationFrame(update);
		};
		update();
		window.addEventListener('scroll', onScroll, { passive: true });
		window.addEventListener('resize', onScroll);
		return () => {
			if (raf) cancelAnimationFrame(raf);
			window.removeEventListener('scroll', onScroll);
			window.removeEventListener('resize', onScroll);
		};
	});

	$effect(() => {
		const el = closing;
		if (!el) return;
		const watch = new IntersectionObserver(
			(entries) => {
				if (entries.some((e) => e.isIntersecting)) seen = true;
			},
			{ threshold: 0.6 }
		);
		watch.observe(el);
		return () => watch.disconnect();
	});
</script>

<svelte:head>
	<title>dartwork — Hand us a hard question</title>
	<meta
		name="description"
		content="Dartwork is a contract research and AI software company. We take on engineering problems across molecules, heat, inference, learning and control, from an open question to a running system."
	/>
	<noscript>
		<style>
			.dw-type .g.t::before {
				opacity: 1 !important;
				transform: none !important;
			}
		</style>
	</noscript>
</svelte:head>

<div class="dw-type" id="top" bind:this={root}>
	<Header links={LINKS} email={CONTACT.email} place={CONTACT.place} bind:logo />

	<main>
		<Stage logo={() => logo} bind:live bind:section onsettle={arrive} />

		<section class="works" id="works">
			<h2 data-fade>{WORKS.headline}</h2>
			<ul>
				{#each WORKS.items as item (item.name)}
					<li data-fade>
						<a href={item.href} target="_blank" rel="noopener">{item.name}</a>
						<p>{item.text}</p>
						<p class="license">{item.license}</p>
					</li>
				{/each}
			</ul>
		</section>

		<section class="contact" id="contact">
			<h2 data-fade bind:this={closing}><Type s={CONTACT.headline} marked={seen} /></h2>
			<div class="reach" data-fade>
				<a class="mail" href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a>
				<p>{CONTACT.note}</p>
			</div>
		</section>
	</main>

	<footer>
		<a class="home" href="#top" aria-label="dartwork"><Wordmark height={20} /></a>
		<nav aria-label="Footer">
			{#each LINKS as link (link.name)}
				<a href={link.href}>{link.name}</a>
			{/each}
			<a href="#contact">Contact</a>
			{#each WORKS.items as item (item.name)}
				<a href={item.href} target="_blank" rel="noopener">{item.name}</a>
			{/each}
		</nav>
		<p>© 2026 Dartwork Co., Ltd. · {CONTACT.place}</p>
	</footer>
</div>

<style>
	:global(html) {
		background: #ffffff;
	}
	:global(body) {
		margin: 0;
	}
	.dw-type {
		--bg: #ffffff;
		--ink: #0b0b0c;
		--ink-2: #55575b;
		--dim: #74767a;
		--rule: #e6e6e4;
		--rule-2: #b9bab8;
		--mark: #e2ff4f;

		--pad: clamp(24px, 3.9vw, 60px);
		--bar: 68px;
		--ledger: 138px;
		/* every size on the stage answers to the height of the screen as well as its width */
		--h1: clamp(34px, min(6.5vw, 11.5svh), 104px);
		--q: clamp(30px, min(4.9vw, 9svh), 78px);
		--word-room: calc(100svh - var(--bar) - var(--word-top) - var(--ledger) - 40px);
		--word: max(44px, min(18.4vw, var(--word-room)));
		--lead: clamp(17px, 1.45vw, 21px);
		--cap: 17px;
		--cap-top: 26px;
		--area-top: 112px;
		--hero-top: 9svh;
		--q-top: 14svh;
		--q-measure: 16.5em;
		--word-top: 40svh;

		position: relative;
		background: var(--bg);
		color: var(--ink);
		font-family: 'Archivo Variable', 'Helvetica Neue', Arial, sans-serif;
		font-variation-settings: 'wdth' 100;
		font-kerning: none;
		font-synthesis: none;
		-webkit-font-smoothing: antialiased;
		-moz-osx-font-smoothing: grayscale;
		text-rendering: optimizeLegibility;
	}
	.dw-type :global(::selection) {
		background: var(--mark);
		color: var(--ink);
	}
	h2,
	p,
	ul {
		margin: 0;
		padding: 0;
	}
	ul {
		list-style: none;
	}

	.works,
	.contact {
		padding: 0 var(--pad);
	}
	.works {
		padding-top: clamp(84px, 15svh, 150px);
	}
	.works h2 {
		font-size: clamp(27px, 2.9vw, 44px);
		line-height: 1.16;
		font-weight: 430;
		letter-spacing: -0.022em;
		max-width: 21em;
	}
	.works ul {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 0 40px;
		margin-top: clamp(40px, 7svh, 72px);
		border-top: 1px solid var(--rule);
	}
	.works li {
		padding: 26px 0 0;
	}
	.works li a,
	.mail {
		font-size: clamp(34px, 4.9vw, 78px);
		line-height: 1.05;
		font-weight: 430;
		letter-spacing: -0.03em;
		color: var(--ink);
		text-decoration: none;
		background: linear-gradient(var(--mark), var(--mark)) no-repeat 0 100% / 0 100%;
		transition: background-size 0.26s ease;
	}
	.works li a:hover,
	.mail:hover {
		background-size: 100% 100%;
	}
	.works li p {
		margin-top: 16px;
		font-size: var(--lead);
		line-height: 1.45;
		color: var(--ink-2);
	}
	.works li .license {
		margin-top: 4px;
		font-size: 15px;
		color: var(--dim);
	}

	.contact {
		padding-top: clamp(110px, 22svh, 220px);
		padding-bottom: clamp(90px, 16svh, 160px);
	}
	.contact h2 {
		font-size: var(--h1);
		line-height: 1.04;
		font-weight: 430;
		letter-spacing: -0.028em;
	}
	.reach {
		margin-top: clamp(44px, 8svh, 84px);
		padding-top: 26px;
		border-top: 1px solid var(--rule);
	}
	.reach p {
		margin-top: 16px;
		font-size: var(--lead);
		line-height: 1.45;
		color: var(--ink-2);
	}

	footer {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 14px 40px;
		padding: 26px var(--pad) 34px;
		border-top: 1px solid var(--rule);
		font-size: 14px;
		color: var(--ink-2);
	}
	footer .home {
		display: inline-flex;
		align-items: center;
		height: 44px;
		color: var(--ink);
	}
	footer nav {
		display: flex;
		flex-wrap: wrap;
		gap: 4px 26px;
		margin-right: auto;
	}
	footer nav a {
		line-height: 44px;
		color: var(--ink);
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-decoration-color: transparent;
		text-underline-offset: 5px;
		transition: text-decoration-color 0.18s ease;
	}
	footer nav a:hover {
		text-decoration-color: var(--ink);
	}
	footer p {
		margin: 0;
	}
	a:focus-visible {
		outline: 2px solid var(--ink);
		outline-offset: 4px;
	}

	@media (max-width: 860px) {
		.dw-type {
			--bar: 58px;
			--ledger: 122px;
			--h1: clamp(28px, min(11.6vw, 6.8svh), 64px);
			--q: clamp(24px, min(9.4vw, 6.4svh), 54px);
			--word: max(44px, min(30vw, var(--word-room)));
			--lead: 17px;
			--cap: 12.5px;
			--cap-top: 18px;
			--area-top: 104px;
			--hero-top: 9svh;
			--q-top: 13svh;
			--word-top: 36svh;
		}
		.works ul {
			grid-template-columns: 1fr;
		}
		.works li + li {
			margin-top: 34px;
			border-top: 1px solid var(--rule);
		}
	}
	/* a short screen: the row of fields is set tighter, with every line still on it, and the stage
	   starts higher */
	@media (max-height: 540px), (max-width: 860px) and (max-height: 620px) {
		.dw-type {
			--ledger: 118px;
			--cap-top: 14px;
			--area-top: 78px;
			--hero-top: 5svh;
			--q-top: 9svh;
			--word-top: 34svh;
		}
	}
	@media (max-width: 860px) and (max-height: 620px) {
		.dw-type {
			--ledger: 92px;
		}
	}
	@media (max-width: 860px) and (max-height: 620px) and (orientation: landscape) {
		.dw-type {
			--word-top: 28svh;
			--hero-top: 2svh;
			--lead: 15px;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.works li a,
		.mail {
			transition: none;
		}
	}
</style>
