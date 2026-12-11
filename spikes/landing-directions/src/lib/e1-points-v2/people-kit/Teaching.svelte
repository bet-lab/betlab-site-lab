<script lang="ts">
	// The group leader's courses: the undergraduate ones, then the graduate ones. A course's last two
	// words stay together, so no line of it ends on a word of its own.
	import { t } from '#lib/site/copy.js';
	import { leader } from '#lib/site/facts.js';
	import type { Lang } from '#lib/site/topics.js';
	import { tie } from './words.js';

	let { lang }: { lang: Lang } = $props();
	const levels = [
		['undergraduate', leader.teaching.undergraduate],
		['graduate', leader.teaching.graduate]
	] as const;
</script>

<div class="levels">
	{#each levels as [level, list] (level)}
		<div>
			<h3>{t[level][lang]}</h3>
			<ul class="rows" lang="en">
				{#each list as c (c)}
					{@const [head, end] = tie(c)}
					<li>{head}<span class="unit">{end}</span></li>
				{/each}
			</ul>
		</div>
	{/each}
</div>

<style>
	.levels {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 260px), 1fr));
		gap: 32px clamp(24px, 3vw, 48px);
	}
	h3 {
		margin-bottom: 10px;
		font-size: 14px;
		line-height: 1.3;
		font-weight: 520;
		letter-spacing: 0.01em;
		color: var(--ink-3);
	}
	li {
		padding: 11px 0;
	}
	.unit {
		white-space: nowrap;
	}
</style>
