<script lang="ts">
	// Small closing index on the wall: wordmark and affiliation at left, the menu at right.
	import { lab, nav, join } from '#lib/content.js';
</script>

<footer class="foot">
	<div class="sig">
		<a class="wordmark" href="#top">betlab</a>
		<p>
			{lab.fullName}<br />
			{lab.school}, {lab.university}<br />
			{lab.city}
		</p>
	</div>
	<nav aria-label="Index">
		<ul>
			{#each nav as item (item.id)}
				<li><a href="#top">{item.en}</a></li>
			{/each}
			<li><a href="#top">{join.en}</a></li>
		</ul>
	</nav>
</footer>

<style>
	.foot {
		display: flex;
		justify-content: space-between;
		align-items: flex-start;
		gap: 40px;
		margin: 0 var(--w-margin);
		padding: 36px 0 64px;
		border-top: 1px solid rgba(35, 38, 47, 0.16);
		color: var(--w-ink);
	}
	.wordmark {
		color: inherit;
		text-decoration: none;
		font: 400 30px/1 var(--w-serif);
		font-optical-sizing: auto;
		letter-spacing: -0.02em;
	}
	p {
		margin: 16px 0 0;
		font: 400 13.5px/1.55 var(--w-sans);
		color: var(--w-muted);
	}
	ul {
		display: grid;
		grid-template-columns: repeat(2, auto);
		gap: 10px 40px;
		margin: 4px 0 0;
		padding: 0;
		list-style: none;
		font: 400 14px/1.2 var(--w-sans);
	}
	a {
		color: inherit;
	}
	ul a {
		text-decoration: none;
	}
	ul a:hover {
		text-decoration: underline;
		text-underline-offset: 3px;
	}
	a:focus-visible {
		outline: 2px solid var(--w-ink);
		outline-offset: 3px;
	}
	@media (max-width: 899px) {
		.foot {
			flex-direction: column;
			margin: 0 16px;
			padding: 28px 0 56px;
		}
	}
</style>
