<script lang="ts">
	// The foot of every page: the wordmark and the address, a small map of the site's pages (the five
	// fields, the company, what it publishes), and the legal line with the city.
	import Wordmark from '#lib/dartwork/Wordmark.svelte';
	import { EMAIL, FIELDS } from './content.js';
	import { COMPANY } from './io.js';
	import { getSite } from './site/nav.js';
	import Name from './site/Name.svelte';

	const site = getSite();
	const year = new Date().getFullYear();
</script>

<footer>
	<div class="top">
		<div class="lead">
			<a class="home" href={site.to()} aria-label="Dartwork, home"><Wordmark height={20} /></a>
			<p class="mail"><a href={`mailto:${EMAIL}`}>{EMAIL}</a></p>
		</div>
		<nav aria-label="Sitemap">
			<div class="col">
				<p class="col-name"><a href={site.fieldsHref}>Fields</a></p>
				<ul>
					{#each FIELDS as f (f.slug)}
						<li><a href={site.fieldHref(f)}><Name text={f.name} /></a></li>
					{/each}
				</ul>
			</div>
			<div class="col">
				<p class="col-name">Company</p>
				<ul>
					{#each site.spec.company as item (item.path)}
						<li><a href={site.to(item.path)}>{item.label}</a></li>
					{/each}
				</ul>
			</div>
			<div class="col">
				<p class="col-name">Resources</p>
				<ul>
					{#each site.spec.resources as item (item.path)}
						<li><a href={site.to(item.path)}>{item.label}</a></li>
					{/each}
				</ul>
			</div>
		</nav>
	</div>
	<div class="legal">
		<p>© {year} {COMPANY.legal} All rights reserved.</p>
		<p class="reg"><span class="items"><span>{COMPANY.ceo}</span><span>{COMPANY.registration}</span></span></p>
		<p>{COMPANY.office}</p>
	</div>
</footer>

<style>
	footer {
		position: relative;
		padding: 40px max(24px, 4vw) 36px;
		border-top: 1px solid var(--line);
		background: var(--ink);
		color: var(--text-2);
	}
	.top {
		display: flex;
		justify-content: space-between;
		gap: 32px 64px;
		flex-wrap: wrap;
	}
	.lead {
		display: grid;
		align-content: start;
		gap: 10px;
	}
	.home {
		display: inline-flex;
		align-items: center;
		height: 44px;
		color: var(--text);
		justify-self: start;
	}
	p {
		margin: 0;
	}
	.mail a {
		color: var(--text);
		font-size: 15px;
		white-space: nowrap;
		text-decoration: underline;
		text-decoration-color: rgb(255 244 230 / 0.42);
		text-decoration-thickness: 1px;
		text-underline-offset: 0.25em;
		transition: text-decoration-color 0.2s ease;
	}
	.mail a:hover {
		text-decoration-color: #fff;
	}
	nav {
		display: flex;
		gap: 24px clamp(40px, 6vw, 96px);
		flex-wrap: wrap;
	}
	.col-name {
		margin-bottom: 6px;
		color: var(--text-3);
		font-size: 13.5px;
		font-weight: 500;
		line-height: 32px;
	}
	.col-name a {
		color: inherit;
		text-decoration: none;
		transition: color 0.2s ease;
	}
	ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}
	li a {
		display: inline-flex;
		align-items: center;
		min-height: 32px;
		color: var(--text-2);
		font-size: 14.5px;
		font-weight: 500;
		text-decoration: none;
		transition: color 0.2s ease;
	}
	li a:hover,
	.col-name a:hover {
		color: var(--text);
	}
	.legal {
		display: flex;
		justify-content: flex-start;
		gap: 8px 40px;
		flex-wrap: wrap;
		margin-top: 40px;
		padding-top: 20px;
		border-top: 1px solid var(--line);
		color: var(--text-3);
		font-size: 13.5px;
	}
	.legal p:last-child {
		margin-left: auto;
	}
	/* The name and the registration number each go to a new line whole rather than break; only one
	   wider than the whole column breaks inside. Between them on one line, a point; where the line
	   breaks, none. Every item carries its point in a room before it (as wide as " · " was, 0.5em), and
	   the row starts that far to the left of the column, behind an edge that hides it: an item that
	   begins a line has its point beyond the edge, and a line it continues on starts after the room,
	   inside the edge. The point is only drawn, not read. */
	.reg {
		overflow: hidden;
	}
	.items {
		display: flex;
		flex-wrap: wrap;
		margin-left: -0.5em;
	}
	.items > span {
		padding-left: 0.5em;
	}
	.items > span::before {
		display: inline-block;
		width: 0.5em;
		margin-left: -0.5em;
		text-align: center;
		content: '·';
		content: '·' / '';
	}
	a:focus-visible {
		outline: 2px solid #fff;
		outline-offset: 4px;
		border-radius: 2px;
	}
	@media (max-width: 859.98px) {
		li a {
			min-height: 40px;
		}
	}
</style>
