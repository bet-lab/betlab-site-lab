<script lang="ts">
	// The landing's first picture, and before it is there the same one out of focus: the sky after the rain, the lit
	// windows of the building and their light in the water. Both are laid where the stage draws the picture's dots
	// (engine.ts `frameOf`), so nothing moves as the one gives way to the other; on the page of stills (`plain`) they
	// fill the opening.
	import { media, PHONE } from '../context.js';
	import { say } from '../copy.js';
	import type { Lang } from '#lib/site/topics.js';
	import { come, TAG } from './come.js';

	let { lang, plain = false }: { lang: Lang; plain?: boolean } = $props();
</script>

<div class="sight" class:plain>
	<div class="photo" {@attach come}>
		<i class="far" aria-hidden="true"></i>
		<picture>
			<source media={PHONE} srcset={media('open-phone.webp')} />
			<img src={media('open-desk.webp')} alt={say.opening[lang]} fetchpriority="high" decoding="async" />
		</picture>
		<!-- eslint-disable-next-line svelte/no-at-html-tags -- the script of come.ts, no reader's words -->
		{@html TAG}
	</div>
</div>

<style>
	.sight {
		position: absolute;
		inset: 0;
		/* over the stage's canvas, under its words */
		z-index: 2;
		overflow: hidden;
		pointer-events: none;
		container-type: size;
	}
	/* (as large as the picture is laid: a little larger than the window, so that the camera can move in it) */
	.photo {
		position: absolute;
		left: 0;
		top: 0;
		width: 100%;
		height: 100%;
		overflow: hidden;
		container-type: inline-size;
		left: calc(50cqw - 0.53 * max(100cqw, 100cqh * 16 / 9));
		top: calc(50cqh - 0.53 * max(100cqh, 100cqw * 9 / 16));
		width: calc(1.06 * max(100cqw, 100cqh * 16 / 9));
		height: calc(1.06 * max(100cqh, 100cqw * 9 / 16));
	}
	.plain {
		z-index: auto;
	}
	.plain .photo {
		left: calc(50cqw - 0.5 * max(100cqw, 100cqh * 16 / 9));
		top: calc(50cqh - 0.5 * max(100cqh, 100cqw * 9 / 16));
		width: max(100cqw, 100cqh * 16 / 9);
		height: max(100cqh, 100cqw * 9 / 16);
	}
	img {
		/* (over the soft one) */
		position: relative;
		width: 100%;
		height: 100%;
		max-width: none;
		object-fit: cover;
	}
	.far {
		position: absolute;
	}
	/* a phone's is upright: it fills the width and stands on the lower edge */
	@media (max-width: 559px), (max-width: 700px) and (orientation: portrait) {
		.photo {
			left: 0;
			top: max(100cqh - 100cqw * 16 / 9, (100cqh - 100cqw * 16 / 9) / 2);
			width: 100%;
			height: calc(100cqw * 16 / 9);
		}
		.plain .photo {
			left: calc(50cqw - 0.5 * max(100cqw, 100cqh * 9 / 16));
			top: calc(50cqh - 0.5 * max(100cqh, 100cqw * 16 / 9));
			width: max(100cqw, 100cqh * 9 / 16);
			height: max(100cqh, 100cqw * 16 / 9);
		}
	}

	/* The picture out of focus, in hundredths of its width (it reaches a little past its edges, which the blur would
	   otherwise thin out). */
	/* <pictures> */
	.far {
		inset: -3cqw;
		filter: blur(0.85cqw);
		background:
			/* the two low lamps before it */
			linear-gradient(#b2a08e, #b2a08e) 86.5cqw 49.6cqw / 3.3cqw 2.6cqw,
			linear-gradient(#211e17, #211e17) 86.3cqw 52.2cqw / 3.6cqw 7.4cqw,
			linear-gradient(#bcaa9c, #bcaa9c) 14.5cqw 45.6cqw / 1.8cqw 1.4cqw,
			linear-gradient(#221f12, #221f12) 14.3cqw 47cqw / 2cqw 5.7cqw,
			/* the trees with their lamps */
			linear-gradient(#3f3320, #3f3320) 100cqw 43cqw / 2.6cqw 19.5cqw,
			radial-gradient(closest-side, #563e12 20%, #0000) 96.4cqw 14cqw / 8cqw 26cqw,
			radial-gradient(closest-side, #3b3511 20%, #0000) 85.2cqw 22.4cqw / 22.8cqw 21.2cqw,
			radial-gradient(closest-side, #514219 25%, #0000) -4.8cqw 19.4cqw / 19.6cqw 24cqw,
			/* the wet paving */
			radial-gradient(closest-side, #bfa590, #0000) 8cqw 51.6cqw / 14cqw 10cqw,
			linear-gradient(186.5deg, #0000 46.8%, #302719 0) 0 48cqw / 94cqw 14.5cqw,
			/* the street lamps */
			radial-gradient(closest-side, #205d98, #0000) 85.4cqw 33.2cqw / 5.2cqw 5.2cqw,
			radial-gradient(closest-side, #455e79, #0000) 15.6cqw 33.4cqw / 5.2cqw 5.2cqw,
			linear-gradient(#4d6169, #4d6169) 87cqw 43.5cqw / 2.3cqw 5.5cqw,
			linear-gradient(#2d4757, #2d4757) 27.7cqw 42.5cqw / 1.9cqw 5.5cqw,
			linear-gradient(#718592, #718592) 17cqw 44cqw / 2.3cqw 5.2cqw,
			/* the windows again in it */
			linear-gradient(#352718, #352718) 69.8cqw 42cqw / 3cqw 11cqw,
			linear-gradient(#493a28, #493a28) 65.6cqw 47.4cqw / 3.1cqw 7.2cqw,
			linear-gradient(#442f1b, #442f1b) 61.6cqw 42cqw / 3.2cqw 4.8cqw,
			linear-gradient(#624b31, #624b31) 49.6cqw 47.6cqw / 2.9cqw 5.6cqw,
			linear-gradient(#735a3f, #735a3f) 41.6cqw 47.6cqw / 2.9cqw 4.6cqw,
			linear-gradient(#454033, #454033) 37.6cqw 44.5cqw / 2.9cqw 7.1cqw,
			linear-gradient(#b38a61, #2b2e28) 57.7cqw 42cqw / 2.9cqw 11.6cqw,
			linear-gradient(#c49d72, #735737) 45.3cqw 42cqw / 3.2cqw 8.2cqw,
			/* the water */
			radial-gradient(closest-side, #0f1414, #0000) 63cqw 43cqw / 48cqw 16cqw,
			linear-gradient(#303029, #211d17, #664a21) 0 40.8cqw / 106cqw 21.7cqw,
			/* its lit windows */
			linear-gradient(90deg, #c39d6f 0 3.1cqw, #0000 0 12.2cqw, #b68e62 0 15.3cqw, #0000 0 16.2cqw, #664d32 0) 45.4cqw 37.9cqw / 27.5cqw 2.9cqw,
			linear-gradient(90deg, #81603e 0 3.1cqw, #0000 0 12.2cqw, #bd925d 0 15.3cqw, #0000 0 24.4cqw, #ab8d62 0) 33.2cqw 33.8cqw / 27.5cqw 2.2cqw,
			linear-gradient(90deg, #938771 0 3.1cqw, #0000 0 4.1cqw, #b89361 0 7.2cqw, #0000 0 12.2cqw, #b89057 0 15.3cqw, #0000 0 28.4cqw, #736043 0 31.5cqw, #0000 0 32.5cqw, #9b6f3c 0) 37.3cqw 30.2cqw / 35.6cqw 2.2cqw,
			linear-gradient(90deg, #b99565 0 3.1cqw, #0000 0 8.1cqw, #4a351f 0 11.2cqw, #0000 0 20.3cqw, #af9b80 0 23.4cqw, #0000 0 28.4cqw, #b9935e 0) 37.3cqw 26.6cqw / 31.5cqw 2.2cqw,
			linear-gradient(90deg, #a78257 0 3.1cqw, #0000 0 8.1cqw, #a6875d 0 11.2cqw, #0000 0 20.3cqw, #997346 0 23.4cqw, #0000 0 28.4cqw, #49331d 0 31.5cqw, #0000 0 36.5cqw, #947853 0) 33.2cqw 22.9cqw / 39.6cqw 2.2cqw,
			linear-gradient(90deg, #7f6344 0 3.1cqw, #0000 0 8.1cqw, #9b703f 0 11.2cqw, #0000 0 24.4cqw, #b2864d 0) 41.3cqw 19.3cqw / 27.5cqw 2.2cqw,
			linear-gradient(90deg, #b19168 0 3.1cqw, #0000 0 12.2cqw, #b08c5f 0 15.3cqw, #0000 0 20.3cqw, #a47f56 0 23.4cqw, #0000 0 24.4cqw, #aa885e 0) 33.2cqw 15.7cqw / 27.5cqw 2.2cqw,
			/* the building */
			linear-gradient(#2c2c25, #2c2c25) 32.2cqw 37.6cqw / 41.6cqw 3.4cqw,
			linear-gradient(#161613, #1c1c18) 32.2cqw 14.2cqw / 41.6cqw 23.4cqw,
			linear-gradient(#1c1b1b, #1c1b1b) 40.5cqw 12.8cqw / 25cqw 1.6cqw,
			/* the houses around */
			linear-gradient(159.9deg, #0000 31.5%, #514b37 0) 89cqw 25cqw / 17cqw 16cqw,
			linear-gradient(#26211a, #26211a) 82cqw 31cqw / 9cqw 9.8cqw,
			linear-gradient(#25231a, #25231a) 23.6cqw 35cqw / 58.4cqw 5.8cqw,
			linear-gradient(#22241d, #22241d) 9.2cqw 28.6cqw / 14.4cqw 12.2cqw,
			linear-gradient(#242420, #242420) 0 17.5cqw / 9.2cqw 23.5cqw,
			/* the sky after the rain, lighter toward the horizon */
			linear-gradient(#050c14, #09131d, #1a2736, #353028) 0 0 / 106cqw 41.5cqw;
		background-repeat: no-repeat;
	}
	/* (context.ts `PHONE`) */
	@media (max-width: 559px), (max-width: 700px) and (orientation: portrait) {
		.far {
			inset: -5cqw;
			filter: blur(1.5cqw);
			background:
				/* a tree and a low lamp before it */
				linear-gradient(#a39281, #a39281) 95cqw 144.6cqw / 5.2cqw 4.8cqw,
				linear-gradient(#262014, #262014) 95.3cqw 149cqw / 4.9cqw 17cqw,
				radial-gradient(closest-side, #3c3919 40%, #0000) -4cqw 92cqw / 21cqw 34cqw,
				/* the wet paving */
				radial-gradient(closest-side, #b89b82, #0000) 87cqw 171cqw / 18cqw 20cqw,
				linear-gradient(186.1deg, #0000 24.7%, #2c2316 0) 0 145cqw / 110cqw 43cqw,
				/* the windows again in it */
				linear-gradient(#4c3d37, #4c3d37) 100cqw 119cqw / 2.4cqw 12cqw,
				linear-gradient(#382a1a, #382a1a) 89.5cqw 120cqw / 6.5cqw 26cqw,
				linear-gradient(#4c3c28, #4c3c28) 80.8cqw 127cqw / 6.7cqw 27.5cqw,
				linear-gradient(#47321e, #47321e) 72.5cqw 120cqw / 7cqw 10cqw,
				linear-gradient(#685035, #685035) 47.8cqw 135cqw / 6cqw 15.5cqw,
				linear-gradient(#6b5439, #6b5439) 31cqw 129cqw / 5.7cqw 19cqw,
				linear-gradient(#5c5341, #5c5341) 22.8cqw 127cqw / 6.2cqw 22cqw,
				linear-gradient(#31271b, #31271b) 13.8cqw 122cqw / 6.2cqw 16cqw,
				linear-gradient(#977653, #46453e) 64.3cqw 120cqw / 6.7cqw 33.5cqw,
				linear-gradient(#dbaf7d, #5c452a) 39cqw 120cqw / 6.8cqw 20cqw,
				/* the water */
				linear-gradient(#231f15, #231f15) 0 116cqw / 110cqw 3cqw,
				linear-gradient(#2a2b23, #0b0a05, #ffffff) 0 116cqw / 110cqw 72cqw,
				/* its lit windows */
				linear-gradient(90deg, #d0ac7c 0 6.2cqw, #0000 0 25.3cqw, #c49c6d 0 31.5cqw, #0000 0 33.6cqw, #6e5336 0) 39.4cqw 109.6cqw / 56.6cqw 6.6cqw,
				linear-gradient(90deg, #95693f 0 6.2cqw, #0000 0 25.3cqw, #d5a669 0 31.5cqw, #0000 0 50.5cqw, #c2a070 0) 14.1cqw 100cqw / 56.7cqw 4.6cqw,
				linear-gradient(90deg, #ab9e84 0 6.2cqw, #0000 0 8.4cqw, #cfa86e 0 14.6cqw, #0000 0 25.3cqw, #cda161 0 31.5cqw, #0000 0 58.9cqw, #85704f 0 65.1cqw, #0000 0 67.4cqw, #b18042 0) 22.5cqw 91.5cqw / 73.6cqw 4.6cqw,
				linear-gradient(90deg, #d2aa73 0 6.2cqw, #0000 0 16.8cqw, #553b23 0 23cqw, #0000 0 42.1cqw, #c6b093 0 48.3cqw, #0000 0 58.9cqw, #d2a86c 0) 22.5cqw 83cqw / 65.1cqw 4.6cqw,
				linear-gradient(90deg, #c39661 0 6.2cqw, #0000 0 16.8cqw, #c29e6e 0 23cqw, #0000 0 42.1cqw, #b58750 0 48.3cqw, #0000 0 58.9cqw, #553920 0 65.1cqw, #0000 0 75.8cqw, #ac8a60 0) 14.1cqw 74.5cqw / 82cqw 4.6cqw,
				linear-gradient(90deg, #957551 0 6.2cqw, #0000 0 16.8cqw, #b58247 0 23cqw, #0000 0 50.5cqw, #d19c59 0) 30.9cqw 65.9cqw / 56.7cqw 4.6cqw,
				linear-gradient(90deg, #c7a373 0 6.2cqw, #0000 0 25.3cqw, #c89f6b 0 31.5cqw, #0000 0 42.1cqw, #b78e5f 0 48.3cqw, #0000 0 50.5cqw, #c09869 0) 14.1cqw 57.4cqw / 56.7cqw 4.6cqw,
				/* the building */
				linear-gradient(#2f2f28, #2f2f28) 11.8cqw 109cqw / 86.5cqw 8cqw,
				linear-gradient(#171712, #1b1c17) 11.8cqw 53.5cqw / 86.5cqw 55.5cqw,
				linear-gradient(#191818, #191818) 29cqw 49.8cqw / 52cqw 4.2cqw,
				linear-gradient(#2d291f, #2d291f) 98.3cqw 100cqw / 11.7cqw 17cqw,
				/* the sky */
				linear-gradient(#03080f, #050d16, #091521, #1f2d3d, #312820) 0 0 / 110cqw 116cqw;
			background-repeat: no-repeat;
		}
	}
	/* </pictures> */
</style>
