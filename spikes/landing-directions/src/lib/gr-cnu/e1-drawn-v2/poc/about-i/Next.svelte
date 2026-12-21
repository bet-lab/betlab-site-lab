<script lang="ts">
	// Where to read on: the first page of the curriculum and the call for applicants, each under the part of
	// the menu it belongs to, as a link with the one line the menu gives it.
	import { MENU, to } from '../../site.js';
	import { NEXT } from './copy.js';
	import { reveal } from './reveal.js';

	const leaves = NEXT.paths.flatMap((path) =>
		MENU.flatMap((part) => part.pages.filter((p) => p.path === path).map((p) => ({ ...p, part: part.label })))
	);
</script>

<section class="body next" aria-labelledby="next-head">
	<h2 class="rule-head" id="next-head">{NEXT.head}</h2>
	<ul>
		{#each leaves as l, i (l.path)}
			<li use:reveal={i * 120}>
				<a href={to(l.path)}>
					<span class="part">{l.part}</span>
					<span class="t under">{l.label}</span>
					<span class="d">{l.line}</span>
				</a>
			</li>
		{/each}
	</ul>
</section>

<style>
	ul {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: clamp(24px, 3vw, 44px);
	}
	a {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		padding: clamp(20px, 2.4vw, 28px) 0 8px;
		text-decoration: none;
	}
	.part {
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: var(--paper-ink-3);
	}
	.t {
		margin-top: 6px;
		font-size: clamp(20px, 1.65vw, 24px);
		font-weight: var(--fw-item);
		letter-spacing: var(--ls-head);
		line-height: 1.4;
		color: var(--paper-ink);
	}
	.d {
		margin-top: 10px;
		color: var(--paper-ink-2);
	}
	a:is(:hover, :focus-visible) .t {
		text-decoration-color: var(--lamp-deep);
		color: var(--lamp-deep);
	}
	@media (max-width: 720px) {
		ul {
			grid-template-columns: minmax(0, 1fr);
			gap: 4px;
		}
	}
</style>
