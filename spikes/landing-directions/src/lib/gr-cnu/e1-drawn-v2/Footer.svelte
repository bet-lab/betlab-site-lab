<script lang="ts">
	// The foot of every page, the landing's included, as wide as the pages' own text: the name and its house
	// with the address, the e-mail and the sign-in, then the site map — the four parts of the menu with their pages.
	import { page } from '$app/state';
	import { LOCATION } from './pages.js';
	import { LOGIN, MENU, PORTAL, SITE, pathOf, to, visitingPortal } from './site.js';

	const path = $derived(pathOf(page.url.pathname));
	let signed = $state(false);
	$effect(() => {
		void page.url.pathname;
		signed = visitingPortal();
	});
	const way = $derived(signed ? PORTAL : LOGIN);
</script>

<footer>
	<div class="in">
		<div class="who">
			<span class="name">{SITE.name}</span>
			<span class="house">{SITE.house}</span>
			<address>
				{#each LOCATION.address as part (part)}<span class="unit">{part}</span>{' '}{/each}
			</address>
			<a class="under mail" href="mailto:{LOCATION.mail}">{LOCATION.mail}</a>
			<a class="under sign" href={to(way.path)} aria-current={path === way.path ? 'page' : undefined}>{way.label}</a>
		</div>
		<nav aria-label="사이트 지도">
			{#each MENU as part (part.label)}
				<div class="col">
					<h2>{part.label}</h2>
					<ul>
						{#each part.pages as link (link.path)}
							<li><a class="under" href={to(link.path)} aria-current={path === link.path ? 'page' : undefined}>{link.label}</a></li>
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
		--ring: var(--lamp-deep);
	}
	.in {
		max-width: var(--max);
		box-sizing: border-box;
		margin-inline: auto;
		display: grid;
		grid-template-columns: 1fr 2.4fr;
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
	.who .mail {
		align-self: flex-start;
		padding: 4px 0;
		color: var(--paper-ink-2);
		text-decoration-color: transparent;
	}
	.who .mail:hover {
		text-decoration-color: var(--lamp-deep);
	}
	.who .sign {
		align-self: flex-start;
		margin-top: 18px;
		padding: 4px 0;
		text-decoration-color: var(--paper-rule);
	}
	.who .sign:hover,
	.who .sign[aria-current] {
		text-decoration-color: var(--lamp-deep);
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
