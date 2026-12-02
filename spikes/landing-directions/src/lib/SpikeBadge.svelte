<script lang="ts">
	// Fixed marker on every spike page: says this is a throwaway direction study and that some
	// numbers or images are illustrative stand-ins, so a capture can never pass for the real site.
	let { label, note = '일부 수치·이미지는 가짜(설명용)' }: { label: string; note?: string } = $props();
</script>

<aside class="spike-badge" aria-label="Spike notice">
	<span class="id">SPIKE · {label}</span>
	<span class="note">{note}</span>
</aside>

<style>
	.spike-badge {
		position: fixed;
		left: 8px;
		bottom: 8px;
		z-index: 2147483000;
		display: flex;
		gap: 8px;
		align-items: center;
		padding: 4px 8px;
		background: rgba(0, 0, 0, 0.72);
		color: #fff;
		font: 500 11px/1.3 ui-monospace, 'SFMono-Regular', Menlo, monospace;
		letter-spacing: 0.02em;
		pointer-events: none;
		border-radius: 0;
	}
	.note {
		opacity: 0.72;
	}
	@media (max-width: 480px) {
		.note {
			display: none;
		}
	}
</style>
