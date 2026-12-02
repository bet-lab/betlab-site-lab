<script lang="ts">
	// Compact footer. It also holds the fragment targets the menu points at (#projects, #join, #ko…),
	// because this spike builds only the first screen and its first chapter.
	import { lab, nav, join } from '#lib/content.js';

	const rest = nav.filter((n) => n.id !== 'research');
</script>

<footer class="foot">
	<div class="inner">
		<div class="id">
			<p class="wordmark">{lab.name}</p>
			<p class="line">{lab.fullName}</p>
			<p class="line">{lab.school}, {lab.university}</p>
			<p class="line">{lab.city}</p>
		</div>
		<div class="dest">
			<p class="note">Not built in this first-screen study</p>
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
	.wordmark {
		margin-bottom: 16px;
		font: 500 19px/1 var(--a-sans);
		color: var(--a-text);
	}
	.line {
		font: 400 14px/24px var(--a-sans);
		color: var(--a-secondary);
	}
	.note {
		margin-bottom: 12px;
		font: 400 12px/20px var(--a-mono);
		letter-spacing: 0.03em;
		text-transform: uppercase;
		color: var(--a-muted);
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
