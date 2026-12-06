<script lang="ts">
	// Compact footer. It also holds the fragment targets the menu points at (#projects, #join, #ko…),
	// because this spike builds only the first screen and its first chapter.
	import Wordmark from '#lib/brand/Wordmark.svelte';
	import { lab, nav, join } from '#lib/content.js';

	const rest = nav.filter((n) => n.id !== 'research');
</script>

<footer class="foot">
	<div class="inner">
		<div class="id">
			<p class="wordmark"><Wordmark size="xs" label={lab.name} /></p>
			<p class="line">{lab.fullName}</p>
			<p class="line">{lab.school}, {lab.university}</p>
			<p class="line">{lab.city}</p>
		</div>
		<div class="dest">
			<ul>
				{#each rest as item (item.id)}
					<li id={item.id}>{item.en}</li>
				{/each}
				<li id="join">{join.en}</li>
				<li id="ko" lang="ko">{lab.nameKo}</li>
			</ul>
		</div>
	</div>
</footer>

<style>
	.foot {
		border-top: 1px solid var(--a-rule);
		background: var(--a-canvas);
	}
	.inner {
		box-sizing: border-box;
		max-width: 1546px;
		margin: 0 auto;
		padding: 72px 64px 96px;
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 48px;
	}
	p {
		margin: 0;
	}
	/* The logo keeps the box and the baseline of the line of type it took the place of. */
	.wordmark {
		display: flex;
		align-items: flex-end;
		box-sizing: border-box;
		height: 19px;
		padding-bottom: 2.67px;
		margin-bottom: 16px;
		color: var(--a-text);
	}
	.wordmark :global(svg) {
		height: var(--wordmark-xs);
	}
	.line {
		font: 400 14px/24px var(--a-sans);
		color: var(--a-secondary);
	}
	ul {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 12px 20px;
		margin: 0;
		padding: 0;
		list-style: none;
		font: 400 14px/24px var(--a-sans);
		color: var(--a-secondary);
	}
	@media (max-width: 719px) {
		.inner {
			grid-template-columns: 1fr;
			padding: 56px 16px 96px;
		}
	}
</style>
