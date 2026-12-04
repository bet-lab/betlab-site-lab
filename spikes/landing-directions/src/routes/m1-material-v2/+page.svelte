<script lang="ts">
	// M1 v2 — one form, many materials. A single abstract mass stays in the same place for the whole
	// page while scroll changes what it is made of: concrete, glass over a glowing lattice, a wire
	// frame, strands of light, then solid again with the light kept inside. Generated renders and
	// transition clips are the picture; code only plays them.
	// Revision of /m1-material/: a resting material now breathes without going soft, and the phone
	// has a plate composed for a tall screen. See notes/m1-material-v2.md.
	import '@fontsource-variable/hanken-grotesk/wght.css';
	import '@fontsource-variable/red-hat-mono/wght.css';
	import SpikeBadge from '#lib/SpikeBadge.svelte';
	import Header from '#lib/m1-material-v2/Header.svelte';
	import Stage from '#lib/m1-material-v2/Stage.svelte';
	import StillList from '#lib/m1-material-v2/StillList.svelte';
	import { lab } from '#lib/content.js';
	import { media } from '#lib/m1-material-v2/scenes.js';
</script>

<svelte:head>
	<title>betlab · M1 v2 — one form, many materials</title>
	<meta
		name="description"
		content="betlab, the Building Energy Technology lab at Chonnam National University — landing study M1, revision 2."
	/>
	<link rel="icon" href="data:," />
	<link
		rel="preload"
		as="image"
		href={media.still('d', 0)}
		media="(min-aspect-ratio: 62/100)"
		fetchpriority="high"
	/>
	<link
		rel="preload"
		as="image"
		href={media.still('m', 0)}
		media="(max-aspect-ratio: 62/100)"
		fetchpriority="high"
	/>
</svelte:head>

<div class="m1" id="top">
	<a class="skip" href="#m1-end">Skip to the end</a>
	<Header />

	<main>
		<Stage />
		<StillList />
	</main>

	<footer id="m1-end">
		<p class="who">
			<span class="mark">{lab.name}</span>
			<span>{lab.fullName}</span>
		</p>
		<p class="where">{lab.school}, {lab.university} · {lab.city}</p>
		<a class="up" href="#top">Back to top <span aria-hidden="true">↑</span></a>
	</footer>

	<SpikeBadge label="M1 v2" note="이미지는 생성물 · 문구는 제안" />
</div>

<style>
	:global(html) {
		background: #e9e3dc;
	}
	:global(body) {
		margin: 0;
	}
	.m1 {
		--paper: #e9e3dc;
		--ink: #14171c;
		--ink-2: rgba(20, 23, 28, 0.82);
		--ink-3: rgba(20, 23, 28, 0.66);
		--line: rgba(20, 23, 28, 0.22);
		--amber: #f2a53a;
		--pad: clamp(20px, 4.4vw, 72px);
		--sans: 'Hanken Grotesk Variable', 'Helvetica Neue', Arial, sans-serif;
		--mono: 'Red Hat Mono Variable', ui-monospace, 'SFMono-Regular', Menlo, monospace;
		position: relative;
		background: var(--paper);
		color: var(--ink);
		font-family: var(--sans);
		-webkit-font-smoothing: antialiased;
		-moz-osx-font-smoothing: grayscale;
		text-rendering: optimizeLegibility;
	}
	.skip {
		position: absolute;
		left: 8px;
		top: 8px;
		z-index: 40;
		padding: 8px 12px;
		background: var(--ink);
		color: #fff;
		font: 400 13px/1 var(--sans);
		text-decoration: none;
		transform: translateY(-200%);
	}
	.skip:focus {
		transform: none;
	}

	footer {
		position: relative;
		display: grid;
		grid-template-columns: 1fr auto auto;
		align-items: baseline;
		gap: 12px 48px;
		padding: 34px var(--pad) 56px;
		border-top: 1px solid var(--line);
		font: 400 13px/1.4 var(--sans);
		color: var(--ink-2);
	}
	footer p {
		margin: 0;
	}
	.who {
		display: flex;
		align-items: baseline;
		gap: 14px;
	}
	.mark {
		font: 500 18px/1 var(--sans);
		letter-spacing: -0.035em;
		color: var(--ink);
	}
	.up {
		font: 500 11px/1 var(--mono);
		letter-spacing: 0.09em;
		text-transform: uppercase;
		color: var(--ink);
		text-decoration: none;
		padding: 6px 0;
	}
	.up:focus-visible {
		outline: 1px solid var(--ink);
		outline-offset: 4px;
	}
	.up span {
		display: inline-block;
		transition: transform 0.4s cubic-bezier(0.16, 0.84, 0.24, 1);
	}
	.up:hover span {
		transform: translateY(-3px);
	}
	@media (max-width: 860px) {
		footer {
			grid-template-columns: 1fr;
			padding: 26px var(--pad) 64px;
		}
		.who {
			flex-direction: column;
			gap: 8px;
		}
	}
</style>
