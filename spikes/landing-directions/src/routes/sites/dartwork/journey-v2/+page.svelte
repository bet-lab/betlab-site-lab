<script lang="ts">
	// dartwork landing: one walk through one building. Scroll moves a camera along a single axis:
	// from a hall that holds an uncut boulder, past five halls where the same kind of object takes
	// the form of a field we work in, through the hall of the running machine and the colonnade of
	// finished instruments, out to the open end of the terrace, where the line in the floor stops and
	// the contact stands. The whole page is that walk; only the footer comes after it.
	import '@fontsource-variable/onest/wght.css';
	import Wordmark from '#lib/dartwork/Wordmark.svelte';
	import Header from '#lib/dartwork/journey-v2/Header.svelte';
	import { tools } from '#lib/dartwork/journey-v2/content.js';
	import Stage from '#lib/dartwork/journey-v2/Stage.svelte';
	import { still } from '#lib/dartwork/journey-v2/media.js';

	let stage: Stage | undefined = $state();

	type Link = { name: string; href: string; view?: number };
	const company: Link[] = [
		{ name: 'Fields', href: '#fields', view: 1 },
		{ name: 'About', href: '#about', view: 6 },
		{ name: 'Contact', href: '#contact', view: 8 }
	];
	const resources: Link[] = tools.items.map((p) => ({ name: p.name, href: p.href }));
	const walk = (view: number) => stage?.walkTo(view) ?? false;
</script>

<svelte:head>
	<title>dartwork — From an open question to a running system</title>
	<meta
		name="description"
		content="Contract research in engineering and science. Your problem, turned into results that work in the field: Bayesian inference, machine learning, molecular chemistry, energy systems and numerical simulation."
	/>
	<link
		rel="preload"
		as="image"
		href={still(0, 'tall')}
		media="(max-width: 760px), (max-aspect-ratio: 1/1)"
		fetchpriority="high"
	/>
	<link
		rel="preload"
		as="image"
		imagesrcset="{still(0, 'wide')} 1600w, {still(0, 'wide-2x')} 2560w"
		imagesizes="100vw"
		media="(min-width: 761px) and (min-aspect-ratio: 1001/1000)"
		fetchpriority="high"
	/>
</svelte:head>

<div class="jv" id="top">
	<Header onview={walk} />

	<main>
		<Stage bind:this={stage} />
	</main>

	<footer class="foot">
		<a class="home" href="#top" aria-label="dartwork, back to the top"><Wordmark height={22} /></a>
		<nav aria-label="Company">
			<h2>Company</h2>
			{#each company as l (l.name)}
				<a
					href={l.href}
					onclick={(e) => {
						if (l.view !== undefined && walk(l.view)) e.preventDefault();
					}}
				>
					{l.name}
				</a>
			{/each}
		</nav>
		<nav aria-label="Open source">
			<h2>Open source</h2>
			{#each resources as l (l.name)}
				<a
					href={l.href}
					onclick={(e) => {
						if (l.view !== undefined && walk(l.view)) e.preventDefault();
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
		background: #101214;
	}
	:global(body) {
		margin: 0;
	}

	.jv {
		--jv-night: #101214;
		--jv-chalk: #f3f2ec;
		--jv-ink: #15171a;
		--jv-signal: #f2c230;
		--jv-gutter: clamp(20px, 4.4vw, 64px);
		--jv-col: clamp(300px, 31vw, 560px);
		--jv-bar: 64px;

		position: relative;
		background: var(--jv-night);
		color: var(--jv-chalk);
		font-family: 'Onest Variable', system-ui, sans-serif;
		font-size: 17px;
		font-weight: 400;
		line-height: 1.55;
		-webkit-font-smoothing: antialiased;
		-webkit-text-size-adjust: 100%;
		text-size-adjust: 100%;
	}
	main {
		padding-top: var(--jv-bar);
	}

	.foot {
		position: relative;
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto auto;
		gap: 40px clamp(48px, 8vw, 128px);
		align-items: start;
		padding: 48px var(--jv-gutter) 30px;
		background: var(--jv-night);
		color: var(--jv-chalk);
	}
	.foot .home {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		justify-self: start;
		color: inherit;
	}
	.foot nav {
		display: grid;
		gap: 2px;
		min-width: 8em;
	}
	.foot h2 {
		margin: 0 0 8px;
		color: #a3a69f;
		font-size: 14px;
		font-weight: 450;
		letter-spacing: 0;
	}
	.foot nav a {
		display: flex;
		align-items: center;
		min-height: 36px;
		color: inherit;
		font-size: 16px;
		text-decoration: underline;
		text-decoration-color: transparent;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.3em;
		transition: text-decoration-color 0.18s ease;
	}
	.foot nav a:hover {
		text-decoration-color: var(--jv-signal);
	}
	.foot a:focus-visible {
		outline: 2px solid var(--jv-signal);
		outline-offset: 4px;
	}
	.legal {
		grid-column: 1 / -1;
		margin: 28px 0 0;
		padding-top: 22px;
		border-top: 1px solid rgb(243 242 236 / 0.16);
		color: #a3a69f;
		font-size: 14px;
	}

	@media (max-width: 900px) {
		.jv {
			--jv-bar: 56px;
		}
		.foot {
			grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
			gap: 32px 24px;
		}
		.foot .home {
			grid-column: 1 / -1;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.foot nav a {
			transition: none;
		}
	}
</style>
