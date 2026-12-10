<script lang="ts">
	// The foot of the page, as wide as the header: over it, the day once more as one thin band of its
	// colours; then the name and its house, and the site map — the four parts and the application
	// notice as links, the parts that have no page yet as plain words.
	import { FOOTER, LOGIN, SITE } from './copy.js';
	import { PAINT, colours } from './timeline.js';

	const day = `linear-gradient(90deg, ${PAINT.map((p) => colours(p).ground).join(', ')})`;
</script>

<footer>
	<div class="day" style="background:{day}" aria-hidden="true"></div>
	<div class="in">
		<div class="who">
			<span class="name">{SITE.name}</span>
			<span class="house">{SITE.house}</span>
		</div>
		<nav aria-label="사이트 지도">
			{#each FOOTER.columns as c (c.head)}
				<div class="col">
					<h2>{c.head}</h2>
					<ul>
						{#each c.links as l (l.label)}<li><a class="under" href={l.href}>{l.label}</a></li>{/each}
						{#if c.head === '지원'}<li class="plain">{LOGIN}</li>{/if}
					</ul>
				</div>
			{/each}
			<div class="col">
				<h2>사업단</h2>
				<ul>
					{#each FOOTER.plain as p (p)}<li class="plain">{p}</li>{/each}
				</ul>
			</div>
		</nav>
	</div>
</footer>

<style>
	.day {
		height: 6px;
	}
	.in {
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
	.house {
		color: var(--ink-2);
	}
	nav {
		display: grid;
		grid-template-columns: repeat(4, 1fr);
		gap: 32px;
	}
	h2 {
		font-size: var(--fs-small);
		color: var(--ink-2);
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
	li a {
		display: inline-block;
		padding: 4px 0;
		text-decoration-color: transparent;
	}
	li a:hover {
		text-decoration-color: currentColor;
	}
	.plain {
		color: var(--ink-2);
		padding: 4px 0;
	}
	@media (pointer: coarse) {
		ul {
			gap: 0;
		}
		li a,
		.plain {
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
