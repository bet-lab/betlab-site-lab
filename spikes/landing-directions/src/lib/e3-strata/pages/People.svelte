<script lang="ts">
	// Who the lab is: its own statement first (this page is also where the site says what the lab
	// is), the lab's scene, still moving, and under it the members side by side, all alike — the
	// group leader is one of them. Each name opens that member's page; the scene goes with it.
	import Stage from '../Stage.svelte';
	import { getSite } from '../context.js';
	import { sceneLabel } from '../copy.js';
	import { t } from '#lib/site/copy.js';
	import { lab } from '#lib/site/facts.js';
	import { people } from '#lib/site/people.js';

	const site = getSite();
	const lang = $derived(site.lang);
</script>

<svelte:head>
	<title>People · betlab</title>
</svelte:head>

<section class="pad pg-top opening">
	<h1 class="page-h hg" lang="en">People</h1>
	<div class="statement" lang="en">
		{#each lab.statement as p (p)}
			<p class="hg">{p}</p>
		{/each}
	</div>
</section>

<div class="pad">
	<div class="frame">
		<Stage id="open" label={sceneLabel.open[lang]} eager sizes="100vw" vt="e3-scene" at={[0.5, 0.53]} class="fill" />
	</div>
</div>

<section class="pad members">
	<h2 class="cap hg">{t.members[lang]}</h2>
	<ul lang="en">
		{#each people as p (p.slug)}
			<li class="hg">
				<a href={site.to(`people/${p.slug}/`)}>
					<span class="name">{p.name}</span>
					<span class="role">{p.role}</span>
					{#if p.interest}<span class="interest">{p.interest}</span>{/if}
				</a>
			</li>
		{/each}
	</ul>
</section>

<style>
	.statement {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 18px clamp(28px, 4vw, 64px);
		margin-top: 32px;
		max-width: 1120px;
	}
	.statement p {
		font-size: clamp(17px, 1.3vw, 19px);
		line-height: 1.55;
		color: var(--ink-2);
	}
	.statement p:first-child {
		color: var(--ink);
	}
	.frame {
		position: relative;
		height: clamp(300px, 40vw, 620px);
		margin-top: clamp(44px, 4.8vw, 72px);
		border-radius: 4px;
		overflow: hidden;
	}
	.frame :global(.fill) {
		position: absolute;
		inset: 0;
	}

	/* the members: one row of equals */
	.members {
		margin-top: clamp(48px, 5vw, 80px);
		padding-bottom: clamp(96px, 10vw, 160px);
	}
	.members ul {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: 0 clamp(20px, 2.6vw, 40px);
	}
	.members li {
		display: flex;
	}
	.members a {
		position: relative;
		display: flex;
		flex: 1;
		flex-direction: column;
		padding: 24px 0 30px;
		border-bottom: 1px solid var(--line);
	}
	/* the line over a member draws across while the pointer or the focus is on them */
	.members a::before {
		content: '';
		position: absolute;
		left: 0;
		top: -1px;
		width: 100%;
		height: 1.5px;
		background: var(--ink);
		transform: scaleX(0);
		transform-origin: 0 50%;
		transition: transform 0.45s var(--ease);
	}
	.members a:hover::before,
	.members a:focus-visible::before {
		transform: none;
	}
	.name {
		font-size: var(--t-2);
		line-height: 1.15;
		font-weight: 300;
		letter-spacing: -0.012em;
	}
	.role {
		margin-top: 12px;
		font-size: 15px;
		line-height: 1.45;
		font-weight: 500;
		color: var(--ink-2);
		text-wrap: balance;
	}
	.interest {
		margin-top: 8px;
		font-size: 15px;
		line-height: 1.5;
		color: var(--ink-3);
		text-wrap: pretty;
	}
	.members a:hover .name {
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.18em;
	}
	@media (max-width: 1100px) {
		.members ul {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
	@media (max-width: 900px) {
		.statement {
			grid-template-columns: 1fr;
		}
		.frame {
			height: 46svh;
		}
	}
	@media (max-width: 560px) {
		.members ul {
			grid-template-columns: 1fr;
		}
		.members a {
			padding: 20px 0 22px;
		}
		.name {
			font-size: 26px;
		}
	}
</style>
