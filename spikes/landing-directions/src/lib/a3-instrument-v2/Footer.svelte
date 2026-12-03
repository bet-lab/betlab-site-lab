<script lang="ts">
	// Small footer: the lab's name and affiliation (facts), and the pages this landing study does not
	// build — they also carry the fragment targets the menu points at.
	import { lab, nav } from '#lib/content.js';
</script>

<footer class="foot">
	<div class="inner">
		<p class="wordmark">{lab.name}</p>
		<p class="line">{lab.fullName} · {lab.school}, {lab.university}</p>
		<p class="line ko" id="ko" lang="ko">{lab.nameKo} · {lab.universityKo}</p>
		<ul class="later" aria-label="Pages not built in this study">
			{#each nav as item (item.id)}
				<li id={item.id}>{item.en}</li>
			{/each}
		</ul>
	</div>
</footer>

<style>
	.foot {
		position: relative;
		z-index: 2;
		border-top: 1px solid var(--a-rule);
		background: var(--a-canvas);
	}
	.inner {
		box-sizing: border-box;
		max-width: 1546px;
		margin: 0 auto;
		padding: 36px 64px 64px;
		display: grid;
		grid-template-columns: auto 1fr auto;
		align-items: baseline;
		column-gap: 32px;
		row-gap: 6px;
	}
	p {
		margin: 0;
	}
	.wordmark {
		font: 500 17px/24px var(--a-sans);
		color: var(--a-text);
	}
	.line {
		font: 400 13px/20px var(--a-sans);
		color: var(--a-secondary);
	}
	.ko {
		grid-column: 2;
		color: var(--a-muted);
	}
	.later {
		grid-column: 3;
		grid-row: 1 / span 2;
		display: flex;
		gap: 18px;
		margin: 0;
		padding: 0;
		list-style: none;
		font: 400 11px/20px var(--a-mono);
		letter-spacing: 0.04em;
		text-transform: uppercase;
		color: var(--a-muted);
	}
	@media (max-width: 1079px) {
		.inner {
			grid-template-columns: 1fr;
			padding: 32px 16px 72px;
		}
		.ko,
		.later {
			grid-column: 1;
			grid-row: auto;
		}
		.later {
			flex-wrap: wrap;
			gap: 4px 14px;
			margin-top: 12px;
		}
	}
</style>
