<script lang="ts">
	// The three working steps. Short: each step's name and line, side by side. In full: for each step
	// what the client brings, what we do, and what they receive.
	import { STEPS } from '../content.js';
	import { STEP_DETAIL } from './copy.js';

	let { full = false, level = 3 }: { full?: boolean; level?: 2 | 3 } = $props();

	const parts = [
		{ key: 'bring', name: 'You bring' },
		{ key: 'do', name: 'We do' },
		{ key: 'get', name: 'You receive' }
	] as const;
</script>

<ol class="steps" class:full>
	{#each STEPS as step, i (step.title)}
		<li>
			<div class="head">
				<svelte:element this={`h${level}`} class="title">{step.title}</svelte:element>
				<p class="line">{step.line}</p>
			</div>
			{#if full}
				<dl>
					{#each parts as part (part.key)}
						<div>
							<dt>{part.name}</dt>
							<dd>{STEP_DETAIL[i][part.key]}</dd>
						</div>
					{/each}
				</dl>
			{/if}
		</li>
	{/each}
</ol>

<style>
	ol {
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.steps:not(.full) {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 28px clamp(24px, 3vw, 48px);
	}
	.steps:not(.full) li {
		padding-top: 18px;
		border-top: 1px solid var(--line);
	}
	.title {
		margin: 0;
		font-size: clamp(19px, 1.6vw, 22px);
		font-weight: 500;
		line-height: 1.2;
		letter-spacing: -0.012em;
		text-wrap: balance;
	}
	.line {
		max-width: 22em;
		margin: 8px 0 0;
		color: var(--text-2);
		font-size: 16px;
		line-height: 1.5;
		text-wrap: balance;
	}

	/* In full: one step under another, its three parts across. */
	.full li {
		display: grid;
		grid-template-columns: minmax(0, 4fr) minmax(0, 8fr);
		gap: 24px clamp(32px, 5vw, 80px);
		padding: clamp(32px, 4vw, 56px) 0;
		border-top: 1px solid var(--line);
	}
	.full li:last-child {
		border-bottom: 1px solid var(--line);
	}
	.full .title {
		font-size: clamp(26px, 2.6vw, 36px);
		line-height: 1.12;
		letter-spacing: -0.02em;
	}
	.full .line {
		margin-top: 12px;
		font-size: clamp(16px, 1.25vw, 18px);
	}
	dl {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 24px clamp(20px, 2.4vw, 36px);
		margin: 0;
	}
	dt {
		margin-bottom: 8px;
		color: var(--text-3);
		font-size: 14px;
		font-weight: 500;
	}
	dd {
		margin: 0;
		color: var(--text);
		font-size: 16px;
		line-height: 1.5;
		text-wrap: balance;
	}

	@media (max-width: 859.98px) {
		.steps:not(.full) {
			grid-template-columns: minmax(0, 1fr);
		}
		.full li {
			grid-template-columns: minmax(0, 1fr);
		}
	}
	@media (max-width: 599.98px) {
		dl {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
