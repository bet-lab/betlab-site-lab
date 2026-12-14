<script lang="ts">
	// Working at the company: whether there are openings, its culture, and where to ask. Under its
	// head stands a glass of its own, a table with one chair pulled out.
	import { CAREERS } from '../../io.js';
	import { PAGE } from '../copy.js';
	import GlassBand from '../GlassBand.svelte';
	import Meta from '../Meta.svelte';
	import PageHead from '../PageHead.svelte';
	import Section from '../Section.svelte';
	import Trio from '../Trio.svelte';
</script>

<Meta title="Careers" description={CAREERS.lede} />

{#snippet glass()}
	<div class="figure"><GlassBand set="pages" slug="careers" eager /></div>
{/snippet}

<PageHead title={PAGE.careers.title} lede={PAGE.careers.lede} figure={glass} />

<Section title="Our Culture" stacked>
	<Trio items={CAREERS.culture} />
</Section>

<Section title="Email" lede={CAREERS.note}>
	<p class="mail"><a href={`mailto:${CAREERS.email}`}>{CAREERS.email}</a></p>
</Section>

<div class="end"></div>

<style>
	.figure {
		margin-top: clamp(8px, 2vw, 24px);
	}
	.mail {
		margin: 0;
		font-size: clamp(22px, 2.2vw, 30px);
		font-weight: 500;
		letter-spacing: -0.012em;
	}
	.mail a {
		color: var(--text);
		white-space: nowrap;
		text-decoration: underline;
		text-decoration-color: rgb(255 244 230 / 0.42);
		text-decoration-thickness: 1px;
		text-underline-offset: 0.18em;
		transition: text-decoration-color 0.2s ease;
	}
	.mail a:hover {
		text-decoration-color: #fff;
	}
	.mail a:focus-visible {
		outline: 2px solid #fff;
		outline-offset: 4px;
		border-radius: 2px;
	}
	.end {
		height: clamp(80px, 10vw, 144px);
	}
</style>
