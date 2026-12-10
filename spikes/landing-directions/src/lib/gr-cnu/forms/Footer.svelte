<script lang="ts">
	// The foot: the winter night of the leaking building, as wide as the header — the name, the house
	// it belongs to, and the map of the site.
	import { FOOT, SITE } from './copy.js';
</script>

<footer class="foot" data-tone="night">
	<div class="who">
		<p class="nm">{SITE.name}</p>
		<p class="hm">{SITE.home}</p>
	</div>
	<nav aria-label="사이트맵">
		{#each FOOT.cols as c (c.head)}
			<div>
				<h2>{c.head}</h2>
				<ul>
					{#each c.items as it (it.label)}
						<li>{#if it.href}<a href={it.href}>{it.label}</a>{:else}<span>{it.label}</span>{/if}</li>
					{/each}
				</ul>
			</div>
		{/each}
	</nav>
</footer>

<style>
	.foot {
		display: grid;
		grid-template-columns: minmax(0, 4fr) minmax(0, 7fr);
		gap: 40px;
		padding: 72px var(--gut) 88px;
		background: var(--night);
		color: var(--night-ink);
	}
	.foot :global(:focus-visible) {
		outline-color: var(--night-ink);
	}
	.who p {
		margin: 0;
	}
	.nm {
		font-size: 19px;
		font-weight: var(--fw-mark);
		letter-spacing: -0.015em;
		line-height: 1.4;
	}
	.hm {
		margin-top: 4px !important;
		font-size: var(--fs-small);
		color: var(--night-ink-2);
	}
	nav {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: 28px;
	}
	h2 {
		margin: 0 0 14px;
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: var(--night-ink-2);
	}
	ul {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 4px;
		font-size: var(--fs-menu);
	}
	li a,
	li span {
		display: inline-block;
		padding: 5px 0;
		text-decoration: none;
	}
	li a:hover {
		text-decoration: underline;
		text-decoration-color: var(--heat);
		text-decoration-thickness: 2px;
		text-underline-offset: 5px;
	}
	li span {
		color: var(--night-ink-2);
	}
	@media (max-width: 899.98px) {
		.foot {
			grid-template-columns: 1fr;
			gap: 40px;
			padding: 56px var(--gut) 64px;
		}
		nav {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			gap: 32px 20px;
		}
	}
</style>
