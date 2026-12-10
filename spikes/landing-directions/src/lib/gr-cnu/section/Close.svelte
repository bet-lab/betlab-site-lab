<script lang="ts">
	// The end: where to apply and whom to ask, and the mended building standing on its ground line.
	import Detail from './Detail.svelte';
	import { close } from './copy.js';
</script>

<section id="apply" aria-labelledby="sx-apply">
	<div class="words">
		<h2 id="sx-apply">
			{#each close.h2 as line (line)}<span>{line}</span>{/each}
		</h2>
		<p>{close.body}</p>
		<div class="actions">
			<a class="solid" href={close.actions[0].href}>{close.actions[0].text}</a>
			<a class="plain" href={close.actions[1].href}>{close.actions[1].text}</a>
		</div>
	</div>
	<div class="detail"><Detail at={[38, -8]} span={292} ratio={1.12} label="고치기를 마친 건물" framed={false} /></div>
</section>
<footer>
	<span>{close.foot[0]}</span>
	<span>{close.foot[1]}</span>
</footer>

<style>
	section {
		display: grid;
		grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
		align-items: center;
		gap: 0 48px;
		padding: 120px var(--sx-edge) 72px;
		scroll-margin-top: var(--sx-bar);
	}
	h2 {
		margin: 0;
		font-size: clamp(34px, 3.3vw, 54px);
		font-weight: 600;
		line-height: 1.24;
		letter-spacing: -0.02em;
		word-break: keep-all;
	}
	h2 span {
		display: block;
	}
	p {
		max-width: 25em;
		margin: 26px 0 0;
		font-size: 18px;
		line-height: 1.75;
		color: var(--sx-soft);
		word-break: keep-all;
	}
	.actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 12px 28px;
		margin-top: 36px;
	}
	.solid {
		display: inline-flex;
		align-items: center;
		min-height: 48px;
		padding: 0 24px;
		font-size: 16px;
		font-weight: 600;
		color: var(--sx-paper);
		background: var(--sx-ink);
		text-decoration: none;
		transition: background 0.15s linear;
	}
	.solid:hover {
		background: #2e3439;
	}
	.plain {
		display: inline-flex;
		align-items: center;
		min-height: 48px;
		font-size: 16px;
		font-weight: 600;
		color: var(--sx-ink);
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 6px;
	}
	.plain:hover {
		text-decoration-thickness: 2px;
	}
	.detail {
		justify-self: end;
		width: min(100%, 720px);
	}

	footer {
		display: flex;
		justify-content: space-between;
		gap: 24px;
		margin: 0 var(--sx-edge);
		padding: 22px 0 40px;
		font-size: 14px;
		color: var(--sx-soft);
		border-top: 2px solid var(--sx-ink);
	}

	@media (max-width: 899px) {
		section {
			display: block;
			padding: 72px var(--sx-edge) 24px;
		}
		p {
			margin-top: 16px;
			font-size: 16px;
		}
		.actions {
			margin-top: 24px;
		}
		.detail {
			width: auto;
			margin: 32px calc(var(--sx-edge) * -0.5) 0;
		}
		footer {
			flex-direction: column;
			gap: 2px;
			padding: 18px 0 36px;
			font-size: 13px;
		}
	}
</style>
