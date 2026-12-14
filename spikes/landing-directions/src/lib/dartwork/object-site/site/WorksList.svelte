<script lang="ts">
	// The two open-source tools: name, what it is, its licence and where to find it.
	import { TOOLS } from '../content.js';
	import { TOOL_DETAIL } from './copy.js';

	let { level = 2 }: { level?: 2 | 3 } = $props();
</script>

<ul class="works">
	{#each TOOLS as tool (tool.name)}
		{@const detail = TOOL_DETAIL[tool.name]}
		<li>
			<svelte:element this={`h${level}`} class="name">{tool.name}</svelte:element>
			<p class="what">{detail.what}</p>
			<dl>
				<div>
					<dt>Licence</dt>
					<dd>{tool.license}</dd>
				</div>
				<div>
					<dt>Code and documentation</dt>
					<dd><a href={tool.href} rel="noopener">{detail.shown}</a></dd>
				</div>
			</dl>
		</li>
	{/each}
</ul>

<style>
	ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}
	li {
		display: grid;
		grid-template-columns: minmax(0, 4fr) minmax(0, 4fr) minmax(0, 4fr);
		align-items: baseline;
		gap: 16px clamp(24px, 4vw, 64px);
		padding: clamp(28px, 3.4vw, 44px) 0;
		border-top: 1px solid var(--line);
	}
	li:last-child {
		border-bottom: 1px solid var(--line);
	}
	.name {
		margin: 0;
		font-size: clamp(26px, 2.6vw, 36px);
		font-weight: 500;
		line-height: 1.12;
		letter-spacing: -0.02em;
		white-space: nowrap;
	}
	.what {
		margin: 0;
		color: var(--text-2);
		font-size: clamp(16px, 1.25vw, 18px);
		line-height: 1.5;
		text-wrap: pretty;
	}
	dl {
		display: grid;
		gap: 12px;
		margin: 0;
	}
	dt {
		color: var(--text-3);
		font-size: 14px;
		font-weight: 500;
	}
	dd {
		margin: 2px 0 0;
		font-size: 16px;
	}
	a {
		color: var(--text);
		white-space: nowrap;
		text-decoration: underline;
		text-decoration-color: rgb(255 244 230 / 0.42);
		text-decoration-thickness: 1px;
		text-underline-offset: 0.22em;
		transition: text-decoration-color 0.2s ease;
	}
	a:hover {
		text-decoration-color: #fff;
	}
	a:focus-visible {
		outline: 2px solid #fff;
		outline-offset: 4px;
		border-radius: 2px;
	}
	@media (max-width: 859.98px) {
		li {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
