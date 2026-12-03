<script lang="ts">
	// Closing: the same city, small, on its plinth with the four lens colours turning around it, and an invitation.
	// Then the ink footer with the menu, the software docs and the lab's address (content.ts only).
	import { onMount } from 'svelte';
	import { lab, nav, software, join } from '#lib/content.js';
	import { lenses } from './lenses.js';
	import MiniCity from './MiniCity.svelte';

	let figure: HTMLElement | undefined = $state();
	let shown = $state(false);

	onMount(() => {
		const io = new IntersectionObserver(
			(es) => {
				if (es[0].isIntersecting) {
					shown = true;
					io.disconnect();
				}
			},
			{ rootMargin: '0px 0px -15% 0px' }
		);
		if (figure) io.observe(figure);
		return () => io.disconnect();
	});
</script>

<section class="join" id="people" aria-labelledby="join">
	<div class="copy">
		<p class="kicker"><span class="sq" aria-hidden="true"></span><em>join the lab</em></p>
		<h2 id="join">There is room<br />for a fifth lens.</h2>
		<p class="lede">
			Students and collaborators who want to look at buildings, cities and energy systems through data are welcome at betlab, {lab.school},
			{lab.university}.
		</p>
		<div class="actions">
			<a class="btn" href="#research">Start with the lenses<span aria-hidden="true"> ↑</span></a>
			<a class="text" href="#publications">Read the papers</a>
		</div>
		<p class="note">Contact details and openings will be listed with the full site.</p>
	</div>
	<figure class="plinth" class:shown bind:this={figure}>
		<MiniCity ring title="The same illustrative city, small, with the four lens colours around it" />
		<figcaption>
			{#each lenses as l (l.id)}<span>{l.n} <em>{l.label.replace('the ', '').replace(' lens', '')}</em></span>{/each}
		</figcaption>
	</figure>
</section>

<footer class="foot" id="site-footer">
	<div class="foot-top">
		<a class="word" href="#top">betlab</a>
		<p class="addr">
			{lab.fullName}<br />{lab.school}, {lab.university}<br />{lab.city}
		</p>
	</div>
	<div class="cols">
		<div>
			<h3>Menu</h3>
			<ul>
				{#each nav as n (n.id)}<li><a href="#{n.id}">{n.en}</a></li>{/each}
				<li><a href="#join">{join.en}</a></li>
			</ul>
		</div>
		<div>
			<h3>Research lenses</h3>
			<ul>
				{#each lenses as l (l.id)}<li><a href="#{l.anchor}">{l.topic}</a></li>{/each}
			</ul>
		</div>
		<div>
			<h3>Software docs</h3>
			<ul>
				{#each software as s (s)}<li><a href="https://bet-lab.github.io/{s}/">{s}</a></li>{/each}
			</ul>
		</div>
		<div>
			<h3 id="news">News</h3>
			<p>Lab news will be posted here.</p>
			<h3 id="blog">Blog</h3>
			<p>Notes from the lab will be posted here.</p>
		</div>
	</div>
	<div class="foot-bottom">
		<span>{lab.nameKo} · {lab.universityKo}</span>
		<span>Direction study K1 — not the published site</span>
	</div>
</footer>

<style>
	.join {
		display: grid;
		grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.1fr);
		gap: 48px;
		align-items: center;
		min-height: 100svh;
		padding: 120px var(--gutter) 96px;
		background: var(--paper);
		overflow: hidden;
	}
	.kicker {
		display: flex;
		align-items: center;
		gap: 10px;
		margin: 0 0 20px;
		padding-top: 14px;
		border-top: 1px solid var(--line-strong);
	}
	.kicker em {
		font: italic 300 20px/1.2 var(--serif);
	}
	.sq {
		width: 10px;
		height: 10px;
		background: var(--ink);
	}
	h2 {
		margin: 0;
		font: 400 clamp(44px, 5.4vw, 84px) / 0.98 var(--sans);
		letter-spacing: -0.045em;
		color: var(--ink);
	}
	.lede {
		max-width: 480px;
		margin: 26px 0 0;
		font: 400 17px/1.5 var(--sans);
		color: var(--ink-2);
	}
	.actions {
		display: flex;
		align-items: center;
		gap: 24px;
		margin-top: 32px;
	}
	.btn {
		display: inline-flex;
		align-items: center;
		height: 50px;
		padding: 0 22px;
		background: var(--ink);
		color: var(--paper);
		text-decoration: none;
		font: 500 15px/1 var(--sans);
	}
	.btn:hover {
		background: #2a3238;
	}
	.text {
		color: var(--ink);
		font: 500 15px/1 var(--sans);
		text-underline-offset: 4px;
	}
	.note {
		margin: 22px 0 0;
		font: 400 12px/1.4 var(--mono);
		color: var(--muted);
	}
	.plinth {
		margin: 0;
		transform: translateY(40px) scale(0.94);
		opacity: 0;
		transition:
			transform 1.1s cubic-bezier(0.2, 0.7, 0.2, 1),
			opacity 0.9s;
	}
	.plinth.shown {
		transform: none;
		opacity: 1;
	}
	figcaption {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 6px 18px;
		margin-top: 8px;
		font: 500 11px/1.4 var(--mono);
		color: var(--muted);
	}
	figcaption em {
		font: italic 400 15px/1 var(--serif);
		color: var(--ink);
	}

	.foot {
		padding: 88px var(--gutter) 40px;
		background: var(--ink);
		color: var(--paper);
	}
	.foot-top {
		display: flex;
		justify-content: space-between;
		align-items: flex-end;
		gap: 32px;
		padding-bottom: 48px;
		border-bottom: 1px solid rgba(237, 240, 235, 0.16);
	}
	.word {
		color: var(--paper);
		text-decoration: none;
		font: 500 clamp(64px, 11vw, 168px) / 0.8 var(--sans);
		letter-spacing: -0.06em;
	}
	.addr {
		margin: 0;
		font: 400 14px/1.55 var(--sans);
		color: #c9d1d6;
		text-align: right;
	}
	.cols {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: 32px;
		padding: 40px 0 56px;
	}
	.cols h3 {
		margin: 0 0 12px;
		font: italic 400 18px/1.2 var(--serif);
		color: var(--paper);
	}
	.cols h3:not(:first-child) {
		margin-top: 24px;
	}
	.cols ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.cols li {
		padding: 4px 0;
	}
	.cols a {
		color: #d5dce0;
		text-decoration: none;
		font: 400 14px/1.4 var(--sans);
	}
	.cols a:hover {
		color: var(--paper);
		text-decoration: underline;
		text-underline-offset: 3px;
	}
	.cols p {
		margin: 0;
		font: 400 13px/1.45 var(--sans);
		color: #b8c2c8;
	}
	.foot-bottom {
		display: flex;
		justify-content: space-between;
		gap: 16px;
		padding-top: 20px;
		border-top: 1px solid rgba(237, 240, 235, 0.16);
		font: 400 11px/1.4 var(--mono);
		color: #b8c2c8;
	}

	@media (max-width: 899px) {
		.join {
			grid-template-columns: 1fr;
			padding: 96px 16px 64px;
			gap: 24px;
		}
		.actions {
			flex-wrap: wrap;
		}
		.foot {
			padding: 64px 16px 72px;
		}
		.foot-top {
			flex-direction: column;
			align-items: flex-start;
		}
		.addr {
			text-align: left;
		}
		.cols {
			grid-template-columns: 1fr 1fr;
		}
		.foot-bottom {
			flex-direction: column;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.plinth {
			transform: none;
			opacity: 1;
			transition: none;
		}
	}
</style>
