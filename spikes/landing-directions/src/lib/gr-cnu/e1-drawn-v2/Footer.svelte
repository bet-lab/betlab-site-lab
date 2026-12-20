<script lang="ts">
	// The foot of every page, the landing's included, as wide as the header: the name and its house
	// with the address, then the site map — every part of the site, linked.
	import { page } from '$app/state';
	import { ABOUT_PAGE } from './content.js';
	import { LOGIN, MAP, PORTAL, SIGNED, SITE, pathOf, to } from './site.js';

	const path = $derived(pathOf(page.url.pathname));
	let signed = $state(false);
	$effect(() => {
		void page.url.pathname;
		signed = sessionStorage.getItem(SIGNED) === '1';
	});
</script>

<footer>
	<div class="in">
		<div class="who">
			<span class="name">{SITE.name}</span>
			<span class="house">{SITE.house}</span>
			<address>
				{#each ABOUT_PAGE.where.address as part (part)}<span class="unit">{part}</span>{' '}{/each}
			</address>
		</div>
		<nav aria-label="사이트 지도">
			{#each MAP as c (c.head)}
				<div class="col">
					<h2>{c.head}</h2>
					<ul>
						{#each c.links as link (link.path)}
							{@const l = signed && link.path === LOGIN.path ? PORTAL : link}
							<li><a class="under" href={to(l.path)} aria-current={path === l.path ? 'page' : undefined}>{l.label}</a></li>
						{/each}
					</ul>
				</div>
			{/each}
		</nav>
	</div>
</footer>

<style>
	footer {
		background: var(--paper);
		color: var(--paper-ink);
		border-top: 1px solid var(--paper-rule);
	}
	.in {
		max-width: var(--max);
		box-sizing: border-box;
		margin-inline: auto;
		display: grid;
		grid-template-columns: 1fr 2fr;
		gap: 48px;
		padding: 56px var(--pad) 72px;
		font-size: var(--fs-small);
	}
	.who {
		display: flex;
		flex-direction: column;
		gap: 4px;
	}
	.name {
		font-size: 15px;
		font-weight: var(--fw-mark);
		letter-spacing: -0.01em;
	}
	.house,
	address {
		color: var(--paper-ink-3);
		font-style: normal;
	}
	address {
		margin-top: 14px;
	}
	.unit {
		white-space: nowrap;
	}
	nav {
		display: grid;
		grid-template-columns: repeat(4, 1fr);
		gap: clamp(16px, 2.2vw, 32px);
	}
	h2 {
		font-size: var(--fs-small);
		color: var(--paper-ink-3);
		font-weight: var(--fw-ui);
		letter-spacing: 0;
		line-height: 1.5;
	}
	ul {
		list-style: none;
		margin: 14px 0 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 6px;
	}
	li a.under {
		display: inline-block;
		padding: 4px 0;
		text-decoration-color: transparent;
	}
	li a.under:hover,
	li a.under[aria-current] {
		text-decoration-color: var(--lamp-deep);
	}
	/* a finger needs a taller row than a mouse does */
	@media (pointer: coarse) {
		ul {
			gap: 0;
		}
		li a {
			display: inline-flex;
			align-items: center;
			min-height: 44px;
			min-width: 44px;
			padding: 0;
		}
	}
	@media (max-width: 860px) {
		.in {
			grid-template-columns: 1fr;
		}
		nav {
			grid-template-columns: 1fr 1fr;
			row-gap: 36px;
		}
	}
</style>
