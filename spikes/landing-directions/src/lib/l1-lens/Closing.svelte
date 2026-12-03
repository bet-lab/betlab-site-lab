<script lang="ts">
	// Join and footer: the opening city returns as a wide band, now read as a structure drawing
	// by a lens that walks it by itself; under it the invitation, the menu and the credits.
	import Stage from './Stage.svelte';
	import Overlay from './Overlay.svelte';
	import { closing } from './scenes.js';
	import { join, lab, nav } from '#lib/content.js';

	let { reduced = false }: { reduced?: boolean } = $props();

	const credits = [
		'Harbour city — K. Trolle, Wikimedia Commons, CC BY 4.0, modified',
		'Service pipes — J. Buchanan, Pexels License',
		'Office facade — M. Reding, Pexels License',
		'Office towers — Stephen JG, Wikimedia Commons, CC BY-SA 2.0, resized',
		'Cooling towers — K. Miller, Pexels License',
		'Control desk — D. Ponomarev, Pexels License'
	];
</script>

<section id="join" class="closing" aria-labelledby="l1-join">
	<div class="band">
		<Stage config={closing} {reduced} label={closing.photo.alt}>
			{#snippet overlay(v)}<Overlay view={v} reticle={-1} />{/snippet}
		</Stage>
		<div class="fade" aria-hidden="true"></div>
	</div>
	<div class="grid">
		<div class="invite">
			<h2 id="l1-join">Read buildings with us.</h2>
			<p>
				Students and researchers who want to work on building energy, forecasting and exergy are welcome to get in
				touch.
			</p>
			<a class="pill" href="#join">{join.en} {lab.name}</a>
		</div>
		<nav class="col" aria-label="Footer">
			<p class="k">Menu</p>
			<ul>
				{#each nav as item (item.id)}
					<li><a href="#{item.id}">{item.en}</a></li>
				{/each}
			</ul>
		</nav>
		<div class="col">
			<p class="k">Lab</p>
			<p class="lab">
				{lab.fullName}<br />{lab.school}<br />{lab.university}<br />{lab.city}
			</p>
			<p class="lab ko" lang="ko">{lab.universityKo}<br />{lab.nameKo}</p>
		</div>
		<div class="col soon">
			<p class="k" id="people">People</p>
			<p class="ph">placeholder</p>
			<p class="k" id="news">News</p>
			<p class="ph">placeholder</p>
			<p class="k" id="blog">Blog</p>
			<p class="ph">placeholder</p>
		</div>
	</div>
	<div class="foot">
		<p class="note">
			Direction study L1. Readings are computed from the photos in the browser; drawn values are illustrative, not lab
			measurements.
		</p>
		<ul class="credits">
			{#each credits as c (c)}
				<li>Temporary stock · {c}</li>
			{/each}
		</ul>
	</div>
</section>

<style>
	.closing {
		position: relative;
		background: var(--stage);
		color: var(--text);
		padding-bottom: 64px;
	}
	.band {
		position: relative;
		height: 48svh;
		min-height: 300px;
		overflow: hidden;
	}
	.fade {
		position: absolute;
		inset: auto 0 0 0;
		height: 40%;
		pointer-events: none;
		background: linear-gradient(to top, var(--stage), rgba(11, 12, 13, 0));
	}
	.grid {
		display: grid;
		grid-template-columns: repeat(12, 1fr);
		column-gap: 16px;
		padding: 56px var(--gutter) 0;
	}
	.invite {
		grid-column: 1 / span 5;
	}
	h2 {
		margin: 0;
		font: 300 40px/1.15 var(--sans);
		letter-spacing: -0.032em;
	}
	.invite p {
		margin: 20px 0 28px;
		max-width: 400px;
		font: 300 18px/1.5 var(--sans);
		color: var(--text-2);
	}
	.pill {
		display: inline-flex;
		align-items: center;
		height: 44px;
		padding: 0 26px;
		border: 1px solid var(--text);
		border-radius: 999px;
		color: var(--text);
		text-decoration: none;
		font: 300 18px/1 var(--sans);
		transition:
			background-color 0.3s cubic-bezier(0.4, 0, 0.2, 1),
			color 0.3s cubic-bezier(0.4, 0, 0.2, 1);
	}
	.pill:hover {
		background: var(--text);
		color: var(--stage);
	}
	.col {
		grid-column: span 2;
	}
	.col:first-of-type {
		grid-column: 7 / span 2;
	}
	.k {
		margin: 0 0 14px;
		font: 400 11.5px/1.4 var(--mono);
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: var(--muted);
	}
	.col ul {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 6px;
	}
	.col a {
		color: var(--text);
		text-decoration: none;
		font: 300 17px/1.4 var(--sans);
	}
	.col a:hover {
		color: var(--muted);
	}
	a:focus-visible {
		outline: 1px solid currentColor;
		outline-offset: 4px;
	}
	.lab {
		margin: 0 0 14px;
		font: 300 16px/1.5 var(--sans);
		color: var(--text-2);
	}
	.ko {
		font-size: 15px;
	}
	.soon .k {
		margin-bottom: 4px;
	}
	.ph {
		margin: 0 0 16px;
		font: 400 12px/1.4 var(--mono);
		color: var(--muted);
	}
	.foot {
		display: grid;
		grid-template-columns: repeat(12, 1fr);
		column-gap: 16px;
		margin-top: 88px;
		padding: 22px var(--gutter) 0;
		border-top: 1px solid var(--rule);
	}
	.note {
		grid-column: 1 / span 5;
		margin: 0;
		font: 400 11.5px/1.6 var(--mono);
		color: var(--muted);
	}
	.credits {
		grid-column: 7 / -1;
		list-style: none;
		margin: 0;
		padding: 0;
		font: 400 11px/1.7 var(--mono);
		color: var(--muted);
	}
	@media (max-width: 720px) {
		.band {
			height: 300px;
		}
		.grid,
		.foot {
			display: block;
		}
		.grid {
			padding-top: 32px;
		}
		h2 {
			font-size: 30px;
		}
		.invite p {
			font-size: 16px;
		}
		.col {
			margin-top: 40px;
		}
		.foot {
			margin-top: 56px;
		}
		.credits {
			margin-top: 18px;
			font-size: 10.5px;
		}
	}
</style>
