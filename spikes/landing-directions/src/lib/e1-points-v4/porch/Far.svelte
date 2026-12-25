<script lang="ts">
	// The hall out of focus: what is seen of it, in a few soft lights and in its own place, until its picture is in and
	// comes up over it. It is measured in units of the photograph (1344 × 640), and laid like it: `--k` a unit in px,
	// `--foot` the ground's line, and the photograph's place `--px` at `--at` across.
	let { gone }: { gone: boolean } = $props();
</script>

<span class="far" class:gone aria-hidden="true"></span>

<style>
	.far {
		position: absolute;
		left: calc(var(--at) - var(--px) * var(--k));
		top: calc(var(--foot) - 585 * var(--k));
		width: calc(1344 * var(--k));
		height: calc(612 * var(--k));
		filter: blur(calc(5 * var(--k)));
		pointer-events: none;
		transition: opacity 0.35s 0.2s;
		background:
			/* the frame of the glass */
			linear-gradient(#17191b, #17191b) calc(126 * var(--k)) calc(488 * var(--k)) / calc(512 * var(--k)) calc(5 * var(--k)) no-repeat,
			repeating-linear-gradient(90deg, #17191b 0 calc(6 * var(--k)), transparent 0 calc(46.3 * var(--k))) calc(124 * var(--k)) calc(393 * var(--k)) / calc(516 * var(--k)) calc(190 * var(--k)) no-repeat,
			/* the lit room behind it, brighter toward its far end, and the wall beside it */
			linear-gradient(90deg, rgb(6 13 22 / 0.16) 20%, rgb(6 13 22 / 0.3) 40%, rgb(200 170 125 / 0.3) 84%) calc(126 * var(--k)) calc(393 * var(--k)) / calc(512 * var(--k)) calc(190 * var(--k)) no-repeat,
			linear-gradient(#4a4138, #7d674e 24%, #a08565 48%, #a98d6c 82%, #947a5c) calc(126 * var(--k)) calc(393 * var(--k)) / calc(512 * var(--k)) calc(190 * var(--k)) no-repeat,
			linear-gradient(#332d28, #6f5e4c 50%, #7d6c59) calc(76 * var(--k)) calc(376 * var(--k)) / calc(50 * var(--k)) calc(207 * var(--k)) no-repeat,
			/* its roof and its end wall */
			linear-gradient(#1b1f23, #24262a) 0 calc(354 * var(--k)) / calc(656 * var(--k)) calc(229 * var(--k)) no-repeat,
			/* its light on the wet ground */
			linear-gradient(#3f3a35, rgb(18 20 23 / 0.9) 60%, transparent) calc(60 * var(--k)) calc(583 * var(--k)) / calc(590 * var(--k)) calc(29 * var(--k)) no-repeat,
			/* a lamp across the plaza, and the windows of the next house */
			radial-gradient(closest-side, #3f4f5c, transparent) calc(672 * var(--k)) calc(450 * var(--k)) / calc(70 * var(--k)) calc(74 * var(--k)) no-repeat,
			linear-gradient(#8a6d4a, #8a6d4a) calc(776 * var(--k)) calc(302 * var(--k)) / calc(30 * var(--k)) calc(34 * var(--k)) no-repeat,
			linear-gradient(#8a6d4a, #8a6d4a) calc(776 * var(--k)) calc(428 * var(--k)) / calc(30 * var(--k)) calc(34 * var(--k)) no-repeat,
			/* the sky at night */
			linear-gradient(transparent 46%, #0e1723 51%, #131d2b 57%, #101a27 74%, #141a20 88%, transparent);
	}
	/* (a picture that is there almost at once comes up alone) */
	@starting-style {
		.far {
			opacity: 0;
		}
	}
	/* (it stays until the lamps are on) */
	.gone {
		opacity: 0;
		visibility: hidden;
		transition:
			opacity 0.9s 0.45s,
			visibility 0s 1.35s;
	}
	/* (where there is no script the photograph itself is there) */
	:global(html:not([data-e1v4-theme])) .far {
		display: none;
	}
</style>
