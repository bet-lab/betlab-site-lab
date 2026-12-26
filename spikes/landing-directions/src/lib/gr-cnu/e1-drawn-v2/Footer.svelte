<script lang="ts">
	// The foot of every page, the landing's included, as wide as the pages' own text: the name and its house
	// with the address and the e-mail, then the whole menu — its four parts, each over its pages. The sign-in is in the header alone.
	import { page } from '$app/state';
	import { LOCATION } from './pages.js';
	import { MENU, SITE, pathOf, to } from './site.js';

	const path = $derived(pathOf(page.url.pathname));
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
		</div>
		<nav aria-label="전체 메뉴">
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
	/* a part of the menu stands over its pages: larger, darker and heavier than they are */
	h2 {
		font-size: var(--fs-body);
		color: var(--paper-ink);
		font-weight: var(--fw-mark);
		letter-spacing: -0.01em;
		line-height: 1.5;
	}
	ul {
		list-style: none;
		margin: 12px 0 0;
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
	li a.under {
		display: inline-block;
		padding: 4px 0;
		color: var(--paper-ink-2);
		text-decoration-color: transparent;
	}
	li a.under:hover,
	li a.under[aria-current] {
		color: var(--paper-ink);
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
