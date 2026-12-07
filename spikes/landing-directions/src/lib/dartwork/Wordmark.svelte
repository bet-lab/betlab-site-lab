<script lang="ts">
	// The dartwork wordmark the owner chose on 2026-12-07: betlab Sans lowercase, square ends
	// (candidate B on /sites/dartwork/logo/). It takes the colour of the text around it.
	//
	// `height` is the height of the d in px. Up to 24px it draws the small optical cut at S57,
	// above that the normal cut at S50 — the same outlines as the comparison page. `label` names it
	// for assistive technology where nothing around it does; without it the wordmark is hidden from
	// them (put the name on the link that holds it instead).
	import nav from './logo/logo-b-nav.svg';
	import big from './logo/logo-b-big.svg';

	let { height = 18, label }: { height?: number; label?: string } = $props();

	const mark = $derived(
		height <= 24 ? { url: nav, ratio: 4243.6 / 730 } : { url: big, ratio: 4151.0 / 730 }
	);
</script>

<span
	class="dw-mark"
	style:--u={`url("${mark.url}")`}
	style:height={`${height}px`}
	style:aspect-ratio={mark.ratio}
	role={label ? 'img' : undefined}
	aria-label={label}
	aria-hidden={label ? undefined : 'true'}
></span>

<style>
	.dw-mark {
		display: inline-block;
		flex: none;
		vertical-align: middle;
		background-color: currentColor;
		-webkit-mask: var(--u) left center / contain no-repeat;
		mask: var(--u) left center / contain no-repeat;
	}
</style>
