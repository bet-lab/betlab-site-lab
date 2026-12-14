<script lang="ts">
	// Who the company is, in its own words: the mission, how it works, what it does, the person who
	// leads it and its history. Some of the fields it takes on stand after what it does, each a way
	// into that field's page.
	import { ABOUT } from '../../io.js';
	import { PAGE } from '../copy.js';
	import ContactBlock from '../ContactBlock.svelte';
	import Meta from '../Meta.svelte';
	import PageHead from '../PageHead.svelte';
	import Prose from '../Prose.svelte';
	import Section from '../Section.svelte';
	import Strip from '../Strip.svelte';
	import Trio from '../Trio.svelte';
	import { line, short, title } from '../wrap.js';
</script>

<Meta title="About" description={`${ABOUT.lede} ${ABOUT.mission}`} />

<PageHead title={PAGE.about.title} lede={PAGE.about.lede} plate="path" />

<Section title="Mission">
	<Prose><p class="lead">{ABOUT.mission}</p></Prose>
</Section>
<Section title="How we work">
	<Prose><p class:short={short(ABOUT.how)}>{line(ABOUT.how)}</p></Prose>
</Section>
<Section title="What we do" stacked>
	<Trio items={ABOUT.what} />
</Section>

<Section id="fields" title="Fields" lede={PAGE.fields.lede} stacked>
	<div class="strip"><Strip /></div>
</Section>

<Section id="leadership" title="Leadership">
	<div class="leader">
		<p class="role">{ABOUT.leader.role}</p>
		<h3>{ABOUT.leader.name}</h3>
		<Prose>
			<p>{line(ABOUT.leader.bio)}</p>
			<p>
				{#each ABOUT.leader.links as link (link.href)}<a href={link.href} rel="noopener">{link.label}</a>{/each}
			</p>
		</Prose>
	</div>
</Section>

<Section id="history" title="History">
	<ol class="history">
		{#each ABOUT.history as h (h.when)}
			<li>
				<span class="when">{h.when}</span>
				<ul>
					{#each h.what as w (w)}<li>{title(w)}</li>{/each}
				</ul>
			</li>
		{/each}
	</ol>
</Section>

<div class="end"></div>

<ContactBlock />

<style>
	.strip {
		margin: clamp(8px, 1vw, 16px) calc(-1 * var(--gutter)) 0;
	}
	.role {
		margin: 0 0 6px;
		color: var(--text-3);
		font-size: 14.5px;
		font-weight: 500;
	}
	h3 {
		margin: 0 0 18px;
		font-size: clamp(24px, 2.2vw, 32px);
		font-weight: 500;
		line-height: 1.15;
		letter-spacing: -0.018em;
	}
	.leader :global(.prose p:first-child) {
		color: var(--text-2);
	}
	.history {
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.history > li {
		display: grid;
		grid-template-columns: minmax(0, 2fr) minmax(0, 6fr);
		gap: 8px 24px;
		padding: 18px 0;
		border-top: 1px solid var(--line);
	}
	.history > li:last-child {
		border-bottom: 1px solid var(--line);
	}
	.when {
		color: var(--text-3);
		font-size: 15px;
		font-variant-numeric: tabular-nums;
	}
	.history ul {
		margin: 0;
		padding: 0;
		list-style: none;
		color: var(--text);
		font-size: 17px;
		line-height: 1.6;
	}
	.end {
		height: clamp(48px, 6vw, 88px);
	}
</style>
