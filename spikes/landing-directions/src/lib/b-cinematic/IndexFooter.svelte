<script lang="ts">
	// Closing index (T1 "indexed identity ending"): numbered mono entries on night, then an
	// oversized plain wordmark. Outside the first-screen scope; it exists so every menu fragment
	// (#projects, #join, #ko …) has a real target in this one-page spike.
	import { lab, nav, join } from '#lib/content.js';

	const rest = nav.filter((n) => n.id !== 'research');
</script>

<footer class="index" aria-label="Site index">
	<ol class="entries">
		{#each rest as item, i (item.id)}
			<li id={item.id}><span class="n">{String(i + 2).padStart(2, '0')}</span>{item.en}</li>
		{/each}
		<li id="join"><span class="n">{String(rest.length + 2).padStart(2, '0')}</span>{join.en}</li>
		<li id="ko" lang="ko"><span class="n">KO</span>{lab.nameKo}</li>
	</ol>
	<p class="note">Chapters beyond the first screen are not built in this direction study.</p>
	<div class="identity">
		<span class="mark" aria-hidden="true">betlab</span>
		<p class="rights">{lab.fullName} · {lab.school}, {lab.university} · {lab.city}</p>
	</div>
</footer>

<style>
	.index {
		background: var(--b-night);
		color: #fff;
		padding: 82px 120px 30px;
	}
	.entries {
		display: grid;
		grid-template-columns: repeat(4, max-content);
		gap: 8px 72px;
		margin: 0;
		padding: 0;
		list-style: none;
		font: 400 12px/1.3 var(--b-mono);
		letter-spacing: 0.01em;
		text-transform: uppercase;
		scroll-margin-top: 120px;
	}
	.entries li {
		scroll-margin-top: 120px;
	}
	.n {
		display: inline-block;
		min-width: 2.6em;
		color: rgba(255, 255, 255, 0.6);
	}
	.note {
		margin: 24px 0 0;
		font: 400 12px/1.3 var(--b-mono);
		color: rgba(255, 255, 255, 0.6);
	}
	.identity {
		display: flex;
		align-items: flex-end;
		justify-content: space-between;
		gap: 24px;
		margin-top: 200px;
	}
	.mark {
		font: 300 168px/0.8 var(--b-sans);
		letter-spacing: -0.045em;
	}
	.rights {
		margin: 0;
		max-width: 360px;
		text-align: right;
		font: 400 12px/1.4 var(--b-mono);
		text-transform: uppercase;
		color: rgba(255, 255, 255, 0.7);
	}
	@media (max-width: 900px) {
		.index {
			padding: 56px 16px 24px;
		}
		.entries {
			grid-template-columns: repeat(2, max-content);
			gap: 8px 40px;
		}
		.identity {
			flex-direction: column;
			align-items: flex-start;
			margin-top: 96px;
		}
		.mark {
			font-size: 96px;
		}
		.rights {
			text-align: left;
		}
	}
</style>
