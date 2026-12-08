<script lang="ts">
	import '@fontsource-variable/archivo/standard.css';
	import Wordmark from '#lib/dartwork/Wordmark.svelte';
	import Closing from '#lib/dartwork/type-v2/Closing.svelte';
	import Header from '#lib/dartwork/type-v2/Header.svelte';
	import Stage from '#lib/dartwork/type-v2/Stage.svelte';
	import { CONTACT, LINKS, THEMES, WORKS } from '#lib/dartwork/type-v2/content.js';
	import { score } from '#lib/dartwork/type-v2/score.js';

	const { askAt, aboutAt } = score(THEMES.length);
	// where in the pinned stage the links of the header land, in screens
	const inside: Record<string, number> = { '#fields': askAt[0] ?? 0, '#about': aboutAt };

	let root = $state<HTMLElement>();
	let section = $state<HTMLElement>();
	let logo = $state<HTMLElement>();
	let live = $state(false);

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
		// names that are set as they come up the screen: thin and narrow at first, then as they are
		const setting = matchMedia('(prefers-reduced-motion: reduce)').matches
			? []
			: [...el.querySelectorAll<HTMLElement>('[data-setting]')].map((line) => ({
					line,
					letters: [...line.querySelectorAll<HTMLElement>('.g')],
					at: -1
				}));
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
			for (const s of setting) {
				const box = s.line.getBoundingClientRect();
				const p = Math.round(Math.min(1, Math.max(0, (innerHeight * 0.96 - box.top) / (innerHeight * 0.4))) * 200) / 200;
				if (p === s.at) continue;
				s.at = p;
				const last = Math.max(1, s.letters.length - 1);
				s.letters.forEach((g, j) => {
					const x = Math.min(1, Math.max(0, p * 1.7 - (j / last) * 0.7));
					const f = x * x * (3 - 2 * x);
					g.style.fontVariationSettings = f >= 1 ? '' : `"wght" ${(110 + 320 * f).toFixed(0)}, "wdth" ${(62 + 38 * f).toFixed(1)}`;
					g.style.opacity = f >= 1 ? '' : (0.22 + 0.78 * f).toFixed(3);
				});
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
			for (const s of setting) for (const g of s.letters) g.style.fontVariationSettings = g.style.opacity = '';
		};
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
			.dw-type .brand .g {
				opacity: 1 !important;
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
						<a href={item.href} target="_blank" rel="noopener" aria-label={item.name} data-setting
							>{#each [...item.name] as ch, k (k)}<span class="g" aria-hidden="true">{ch}</span>{/each}</a
						>
						<p>{item.text}</p>
						<p class="license">{item.license}</p>
					</li>
				{/each}
			</ul>
		</section>

		<Closing />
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
		/* one scene alone has a colour of its own */
		--warm: #f03e14;

		--pad: clamp(24px, 3.9vw, 60px);
		--bar: 68px;
		--ledger: 138px;
		/* what is left free above the row of fields */
		--floor: 26px;
		--rule-w: 3px;
		/* every size on the stage answers to the height of the screen as well as its width */
		--h1: clamp(28px, min(4.5vw, 8.2svh), 68px);
		--q: clamp(34px, min(7.4vw, 13.2svh), 118px);
		--about: clamp(40px, min(11.5vw, 18.4svh), 190px);
		--lead: clamp(17px, 1.45vw, 21px);
		--cap: 17px;
		--cap-top: 24px;
		--area-top: 100px;
		--hero-top: 4.6svh;
		--q-top: 3svh;
		--about-top: 3svh;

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

	.works {
		padding: clamp(84px, 15svh, 150px) var(--pad) 0;
	}
	.works h2 {
		font-size: clamp(24px, 2.5vw, 38px);
		line-height: 1.16;
		font-weight: 430;
		letter-spacing: -0.022em;
		max-width: 21em;
	}
	.works ul {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 0 40px;
		margin-top: clamp(36px, 6svh, 60px);
		border-top: 1px solid var(--rule);
	}
	.works li {
		padding: 24px 0 0;
	}
	.works li a {
		display: inline-block;
		font-size: clamp(40px, 7vw, 112px);
		line-height: 1.02;
		font-weight: 430;
		letter-spacing: -0.03em;
		white-space: nowrap;
		color: var(--ink);
		text-decoration: none;
		background: linear-gradient(var(--mark), var(--mark)) no-repeat 0 100% / 0 100%;
		transition: background-size 0.26s ease;
	}
	.works li a:hover {
		background-size: 100% 100%;
	}
	.works li a .g {
		display: inline-block;
	}
	.works li p {
		margin-top: 14px;
		font-size: var(--lead);
		line-height: 1.45;
		color: var(--ink-2);
	}
	.works li .license {
		margin-top: 4px;
		font-size: 15px;
		color: var(--dim);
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
			--floor: 18px;
			--rule-w: 2px;
			--h1: clamp(26px, min(8.8vw, 5.4svh), 60px);
			--q: clamp(26px, min(13.2vw, 7.4svh), 96px);
			--about: clamp(30px, min(14vw, 8.4svh), 120px);
			--lead: 17px;
			--cap: 12.5px;
			--cap-top: 14px;
			--area-top: 110px;
			--hero-top: 2.6svh;
			--q-top: 2svh;
			--about-top: 2.4svh;
		}
		.works ul {
			grid-template-columns: 1fr;
		}
		.works li a {
			font-size: clamp(40px, 12.5vw, 84px);
		}
		.works li + li {
			margin-top: 30px;
			border-top: 1px solid var(--rule);
		}
	}
	/* a short screen: the row of fields is set tighter, with every line still on it, and the stage
	   starts higher */
	@media (max-height: 540px), (max-width: 860px) and (max-height: 620px) {
		.dw-type {
			--ledger: 118px;
			--floor: 14px;
			--cap-top: 12px;
			--area-top: 76px;
			--hero-top: 2svh;
		}
	}
	@media (max-width: 860px) and (max-height: 620px) {
		.dw-type {
			--ledger: 92px;
		}
	}
	@media (max-width: 860px) and (orientation: landscape) {
		.dw-type {
			--h1: clamp(22px, min(4.6vw, 8.6svh), 44px);
			--q: clamp(24px, min(6.4vw, 11.5svh), 64px);
			--about: clamp(26px, min(8vw, 14svh), 80px);
			--lead: 15px;
			--area-top: 64px;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.works li a {
			transition: none;
		}
	}
</style>
