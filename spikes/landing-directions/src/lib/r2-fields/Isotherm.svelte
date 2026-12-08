<script lang="ts">
	// The one ornament of the page: a thin line that bends a little, like the front on the stage.
	// It stands between sections.
	let { flip = false }: { flip?: boolean } = $props();
</script>

<svg class:flip viewBox="0 0 1200 20" preserveAspectRatio="none" aria-hidden="true">
	<path
		d="M0 11 C 140 3, 310 17, 480 9 S 790 3, 960 11 S 1120 15, 1200 7"
		vector-effect="non-scaling-stroke"
	/>
</svg>

<style>
	svg {
		display: block;
		width: 100%;
		height: 20px;
		overflow: visible;
	}
	.flip {
		transform: scaleX(-1);
	}
	path {
		fill: none;
		stroke: rgb(230 235 241 / 0.4);
		stroke-width: 1;
	}
</style>
