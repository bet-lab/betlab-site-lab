<script lang="ts">
	// Where Contact leads: the two ways to write to the lab, to choose from, and its address. The menu of a narrow
	// window and the foot of every page open it; the head line of a wide window offers the same two in its panel.
	import { ways } from '#lib/site/copy.js';
	import Address from '../Address.svelte';
	import { getSite } from '../context.js';
	import { say } from '../copy.js';
	import Short from '../Short.svelte';

	const site = getSite();
	const lang = $derived(site.lang);
</script>

<svelte:head>
	<title>Contact · betlab</title>
</svelte:head>

<section class="wrap opening">
	<h1 class="h-page" lang="en">Contact</h1>
	<p class="lead"><Short text={say.contactLead[lang]} /></p>
</section>

<div class="wrap cols">
	<ul class="rows">
		{#each ways as w (w.id)}
			<li>
				<a href={site.to(w.path)}>
					<strong lang="en">{w.name}</strong>
					<span><Short text={w.about[lang]} /></span>
				</a>
			</li>
		{/each}
	</ul>
	<div class="address"><Address /></div>
</div>

<style>
	.cols {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(300px, 400px);
		column-gap: clamp(40px, 7vw, 120px);
		align-items: start;
	}
	a {
		display: grid;
		gap: 6px;
		padding-block: 22px 24px;
	}
	strong {
		font-family: var(--display);
		font-size: clamp(26px, 2.3vw, 32px);
		line-height: 1.2;
		font-weight: 360;
		letter-spacing: -0.02em;
		transition: color 0.2s;
	}
	a:active strong {
		color: var(--amber);
	}
	@media (hover: hover) {
		a:hover strong {
			color: var(--amber);
		}
	}
	a > span {
		max-width: 76ch;
		color: var(--ink-2);
		text-wrap: pretty;
	}
	@media (max-width: 900px) {
		.cols {
			grid-template-columns: minmax(0, 1fr);
		}
		.address {
			margin-top: 44px;
		}
	}
</style>
