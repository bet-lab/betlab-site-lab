<script lang="ts">
	// Who the company is: the way of working in three steps, and a word on the open-source tools.
	import { PAGE } from '../copy.js';
	import ContactBlock from '../ContactBlock.svelte';
	import Meta from '../Meta.svelte';
	import PageHead from '../PageHead.svelte';
	import Section from '../Section.svelte';
	import Steps from '../Steps.svelte';
	import { getSite } from '../nav.js';

	const site = getSite();
</script>

<Meta title="About" description={PAGE.about.lede} />

<PageHead title={PAGE.about.title} lede={PAGE.about.lede} plate="path" />
<Section title="One method, carried through many fields.">
	<div class="prose">
		<p>{PAGE.about.body[0]}</p>
	</div>
</Section>
<Section title="How we work">
	<Steps />
</Section>
<Section title="Open source">
	<div class="prose">
		<p>{PAGE.about.body[1]}</p>
		<p><a href={site.to('works/')}>See the tools</a></p>
		<p class="place">{PAGE.about.place}</p>
	</div>
</Section>

<div class="end"></div>

<ContactBlock />

<style>
	.prose {
		max-width: 38em;
	}
	.prose p {
		margin: 0 0 18px;
		color: var(--text-2);
		font-size: clamp(17px, 1.35vw, 19px);
		line-height: 1.55;
		text-wrap: balance;
	}
	.prose p:first-child {
		color: var(--text);
	}
	.prose .place {
		margin-top: 32px;
		color: var(--text-3);
		font-size: 15.5px;
	}
	.prose a {
		color: var(--text);
		font-weight: 500;
		text-decoration: underline;
		text-decoration-color: rgb(255 244 230 / 0.42);
		text-decoration-thickness: 1px;
		text-underline-offset: 0.22em;
		transition: text-decoration-color 0.2s ease;
	}
	.prose a:hover {
		text-decoration-color: #fff;
	}
	.prose a:focus-visible {
		outline: 2px solid #fff;
		outline-offset: 4px;
		border-radius: 2px;
	}
	.end {
		height: clamp(48px, 6vw, 88px);
	}
</style>
