<script lang="ts">
	// dartwork landing: a walk through one building. Scroll moves a camera along a single axis, from
	// a hall that holds an uncut boulder to an open colonnade of finished instruments; the page then
	// continues on that last hall's light as an ordinary company page (how we work, contact).
	import '@fontsource-variable/onest/wght.css';
	import Wordmark from '#lib/dartwork/Wordmark.svelte';
	import Header from '#lib/dartwork/journey/Header.svelte';
	import Stage from '#lib/dartwork/journey/Stage.svelte';
	import { contact } from '#lib/dartwork/journey/content.js';
	import { still } from '#lib/dartwork/journey/media.js';

	let stage: Stage | undefined = $state();
	let live = $state(false);
	let day = $state(false);
	let past = $state(false);

	const links: { name: string; href: string; hall?: number }[] = [
		{ name: 'About', href: '#about' },
		{ name: 'Products', href: '#jr-hall-3', hall: 3 },
		{ name: 'Contact', href: '#contact' }
	];
</script>

<svelte:head>
	<title>dartwork — From an open question to a running system</title>
	<meta
		name="description"
		content="Your problem, turned into results that work in the field. Contract research in engineering and science, from research to software, in the form you need."
	/>
	<link rel="preload" as="image" href={still(0, 'tall')} media="(max-width: 760px)" fetchpriority="high" />
	<link
		rel="preload"
		as="image"
		imagesrcset="{still(0, 'wide')} 1600w, {still(0, 'wide-2x')} 2560w"
		imagesizes="100vw"
		media="(min-width: 761px)"
		fetchpriority="high"
	/>
</svelte:head>

<div class="jr" id="top">
	<Header dark={!live || !(day || past)} pinned={live} onhall={(i) => stage?.walkTo(i) ?? false} />
	<div class="fade" class:on={live && past} aria-hidden="true"></div>

	<main>
		<Stage
			bind:this={stage}
			onreport={(r) => {
				live = r.live;
				day = r.day;
				past = r.past;
			}}
		/>

		<section class="how" id="about" aria-labelledby="jr-how">
			<h2 id="jr-how">Research made faster by AI, delivered as verified results.</h2>
			<div class="side">
				<p>We study and refine the procedure of doing research with AI, and apply it to client work.</p>
				<dl class="since">
					<div>
						<dt>2023</dt>
						<dd>Research started as Dartwork</dd>
					</div>
					<div>
						<dt>February 2026</dt>
						<dd>Dartwork Co., Ltd. founded in Seoul</dd>
					</div>
				</dl>
			</div>
		</section>

		<section class="reach" id="contact" aria-labelledby="jr-reach">
			<h2 id="jr-reach">The problem does not have to be defined yet.</h2>
			<p class="next">We start with you, from defining it.</p>
			<p class="mail"><a href="mailto:{contact.email}">{contact.email}</a></p>
			<p class="terms">
				<span>{contact.reply}</span>
				<span>{contact.office}</span>
			</p>
		</section>
	</main>

	<footer class="foot">
		<a class="home" href="#top" aria-label="dartwork, back to the top"><Wordmark height={22} /></a>
		<nav aria-label="Footer">
			{#each links as l (l.name)}
				<a
					href={l.href}
					onclick={(e) => {
						if (l.hall !== undefined && stage?.walkTo(l.hall)) e.preventDefault();
					}}
				>
					{l.name}
				</a>
			{/each}
		</nav>
		<p class="legal">© 2026 Dartwork Co., Ltd. All rights reserved.</p>
	</footer>
</div>

<style>
	:global(html) {
		background: #f1f0ea;
	}
	:global(body) {
		margin: 0;
	}

	.jr {
		--jr-night: #101214;
		--jr-chalk: #f3f2ec;
		--jr-ink: #15171a;
		--jr-paper: #f1f0ea;
		--jr-signal: #f2c230;
		--jr-rule: rgb(21 23 26 / 0.16);
		--jr-quiet: #50545a;
		--jr-gutter: clamp(20px, 4.4vw, 64px);
		--jr-col: clamp(300px, 31vw, 560px);
		--jr-bar: 72px;

		position: relative;
		background: var(--jr-paper);
		color: var(--jr-ink);
		font-family: 'Onest Variable', system-ui, sans-serif;
		font-size: 17px;
		font-weight: 400;
		line-height: 1.55;
		-webkit-font-smoothing: antialiased;
		-webkit-text-size-adjust: 100%;
		text-size-adjust: 100%;
	}

	/* Once the building is behind, type that scrolls up thins out before it reaches the bar. */
	.fade {
		position: fixed;
		z-index: 20;
		top: 0;
		right: 0;
		left: 0;
		height: calc(var(--jr-bar) + 56px);
		background: linear-gradient(180deg, var(--jr-paper) 0%, var(--jr-paper) 52%, rgb(241 240 234 / 0) 100%);
		opacity: 0;
		pointer-events: none;
	}
	.fade.on {
		opacity: 1;
	}

	h2 {
		margin: 0;
		font-weight: 420;
		letter-spacing: -0.026em;
		text-wrap: balance;
	}
	p,
	dl,
	dd {
		margin: 0;
		padding: 0;
	}
	a {
		color: inherit;
	}
	a:focus-visible {
		outline: 2px solid var(--jr-ink);
		outline-offset: 4px;
	}

	.how,
	.reach {
		padding: clamp(84px, 14svh, 150px) var(--jr-gutter) 0;
		scroll-margin-top: 24px;
	}

	/* ---------- how we work ---------- */
	.how {
		display: grid;
		grid-template-columns: minmax(0, 1.05fr) minmax(0, 1fr);
		gap: clamp(32px, 6vw, 96px);
		align-items: start;
	}
	.how h2 {
		max-width: 12.5em;
		font-size: clamp(34px, 3.4vw, 50px);
		line-height: 1.06;
	}
	.side p {
		max-width: 27em;
		padding-top: 0.4em;
		font-size: clamp(18px, 1.45vw, 21px);
		line-height: 1.45;
	}
	.since {
		display: grid;
		margin-top: 34px;
	}
	.since div {
		display: grid;
		grid-template-columns: 9.5em minmax(0, 1fr);
		gap: 16px;
		padding: 14px 0;
		border-top: 1px solid var(--jr-rule);
		font-size: 16px;
	}
	.since dt {
		color: var(--jr-quiet);
	}

	/* ---------- contact ---------- */
	.reach {
		padding-bottom: clamp(64px, 9svh, 100px);
	}
	.reach h2,
	.next {
		max-width: 26em;
		font-size: clamp(27px, 2.5vw, 37px);
		font-weight: 420;
		line-height: 1.16;
		letter-spacing: -0.026em;
		text-wrap: balance;
	}
	.next {
		color: var(--jr-quiet);
	}
	.mail {
		margin-top: clamp(30px, 5svh, 52px);
	}
	.mail a {
		display: inline-block;
		font-size: clamp(34px, 7vw, 108px);
		font-weight: 400;
		line-height: 1.08;
		letter-spacing: -0.04em;
		text-decoration: underline;
		text-decoration-color: var(--jr-signal);
		text-decoration-thickness: 0.055em;
		text-decoration-skip-ink: none;
		text-underline-offset: 0.16em;
		transition: text-decoration-color 0.18s ease;
	}
	.mail a:hover {
		text-decoration-color: var(--jr-ink);
	}
	.terms {
		display: flex;
		flex-wrap: wrap;
		gap: 4px 40px;
		margin-top: clamp(26px, 4svh, 40px);
		color: #33373c;
		font-size: 16px;
	}

	/* ---------- footer ---------- */
	.foot {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		gap: 40px clamp(48px, 8vw, 128px);
		align-items: start;
		padding: 48px var(--jr-gutter) 30px;
		background: var(--jr-night);
		color: var(--jr-chalk);
	}
	.foot .home {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		justify-self: start;
	}
	.foot nav {
		display: grid;
		gap: 2px;
		min-width: 8em;
	}
	.foot nav a {
		display: flex;
		align-items: center;
		min-height: 36px;
		font-size: 16px;
		text-decoration: underline;
		text-decoration-color: transparent;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.3em;
		transition: text-decoration-color 0.18s ease;
	}
	.foot nav a:hover {
		text-decoration-color: var(--jr-signal);
	}
	.foot a:focus-visible {
		outline-color: var(--jr-signal);
	}
	.legal {
		grid-column: 1 / -1;
		margin-top: 28px;
		padding-top: 22px;
		border-top: 1px solid rgb(243 242 236 / 0.16);
		color: #a3a69f;
		font-size: 14px;
	}

	@media (max-width: 900px) {
		.jr {
			--jr-bar: 60px;
		}
		.how {
			grid-template-columns: minmax(0, 1fr);
		}
	}
	@media (max-width: 760px) {
		.jr {
			font-size: 16px;
		}
		.how,
		.reach {
			padding-top: 72px;
		}
		.how h2 {
			font-size: clamp(30px, 8.6vw, 38px);
		}
		.reach {
			padding-bottom: 80px;
		}
		.mail a {
			font-size: clamp(27px, 8.4vw, 40px);
			letter-spacing: -0.03em;
		}
		.since div {
			grid-template-columns: 8em minmax(0, 1fr);
		}
		.foot {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			gap: 28px 24px;
			padding-top: 44px;
		}
		.foot .home {
			grid-column: 1 / -1;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		a {
			transition: none !important;
		}
	}
</style>
