<script lang="ts" generics="T extends string | number">
	// A blank in a sentence, to be filled out of a list: the words chosen stand in the line, underlined, and over them lies the
	// browser's own list, so it opens as every list of the device does.
	let { label, of, value = $bindable(), empty = '' }: { label: string; of: readonly { value: T; name: string }[]; value: T | undefined; empty?: string } = $props();
	const id = $props.id();
	const at = $derived(of.findIndex((o) => o.value === value));
</script>

<span class="blank" class:open={at < 0}>
	<span class="said" aria-hidden="true">{at < 0 ? empty : of[at].name}<svg viewBox="0 0 10 6" width="10" height="6"><path d="M1 1l4 4 4-4" /></svg></span>
	<select {id} aria-label={label} value={at < 0 ? '' : String(at)} onchange={(e) => (value = of[Number(e.currentTarget.value)]?.value)}>
		{#if at < 0}<option value="" disabled hidden>{empty}</option>{/if}
		{#each of as o, i (o.value)}<option value={String(i)}>{o.name}</option>{/each}
	</select>
</span>

<style>
	.blank {
		position: relative;
		display: inline-block;
		margin-right: 0.12em;
		white-space: nowrap;
	}
	.said {
		display: inline-flex;
		align-items: center;
		gap: 0.36em;
		padding: 0 0.06em 1px;
		line-height: 1.36;
		border-bottom: 2px solid var(--lamp-deep);
		font-weight: var(--fw-item);
		color: var(--paper-ink);
	}
	.open .said {
		color: var(--lamp-deep);
	}
	svg {
		flex: none;
		fill: none;
		stroke: currentColor;
		stroke-width: 1.6;
	}
	select {
		position: absolute;
		inset: -6px -4px;
		width: calc(100% + 8px);
		opacity: 0;
		/* under 16px a phone would zoom to it */
		font-size: 16px;
		cursor: pointer;
	}
	.blank:has(select:focus-visible) .said {
		outline: 2px solid var(--ring, currentColor);
		outline-offset: 4px;
	}
	@media (hover: hover) {
		.blank:hover .said {
			border-bottom-color: var(--paper-ink);
		}
	}
</style>
