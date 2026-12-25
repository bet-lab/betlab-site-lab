<script lang="ts">
	// The still of an area's place at the head of its page, and before it is there the same one out of focus, in the few
	// soft shapes of its own lights. The box they share is as large as the still laid over the whole head.
	import type { TopicId } from '#lib/site/topics.js';
	import { pinned } from '#lib/people-kit/photos.js';
	import { FOLD, PHONE, SQUARE, still } from '../context.js';
	import { come, TAG } from './come.js';

	let { id, alt }: { id: TopicId; alt: string } = $props();
</script>

<div class="poster">
	<div class="box" {@attach come}>
		<i class="far {id}" aria-hidden="true"></i>
		<picture>
			<source media={PHONE} srcset={still(id, 'tall', true)} {@attach pinned} />
			<source media={FOLD} srcset={still(id, 'fold', true)} {@attach pinned} />
			<source media={SQUARE} srcset={still(id, 'square', true)} {@attach pinned} />
			<img src={still(id, 'wide', true)} {@attach pinned} {alt} fetchpriority="high" decoding="async" />
		</picture>
		<!-- eslint-disable-next-line svelte/no-at-html-tags -- the script of come.ts, no reader's words -->
		{@html TAG}
	</div>
</div>

<style>
	.poster {
		position: absolute;
		inset: 0;
		container-type: size;
	}
	/* (the still's own shape: wide, about square and a little wider, or upright) */
	.box {
		--shape: 20 / 11;
		--turn: 11 / 20;
		position: absolute;
		left: 0;
		top: 0;
		width: 100%;
		height: 100%;
		overflow: hidden;
		container-type: inline-size;
		left: calc(50cqw - 0.5 * max(100cqw, 100cqh * var(--shape)));
		top: calc(50cqh - 0.5 * max(100cqh, 100cqw * var(--turn)));
		width: max(100cqw, 100cqh * var(--shape));
		height: max(100cqh, 100cqw * var(--turn));
	}
	img {
		/* (over the soft one) */
		position: relative;
		width: 100%;
		height: 100%;
		max-width: none;
		object-fit: cover;
	}
	/* the still is dimmed under the head line as the dots are (engine/shaders.ts) */
	.poster::after {
		content: '';
		position: absolute;
		inset: 0 0 auto;
		height: calc(var(--head) + 48px);
		background: linear-gradient(to bottom, rgb(var(--bg-rgb) / 0.8) var(--head), rgb(var(--bg-rgb) / 0));
	}

	/* The stills out of focus, in hundredths of their width (each reaches a little past its edges, which the blur would
	   otherwise thin out). */
	.far {
		position: absolute;
		inset: -3cqw;
		filter: blur(0.85cqw);
	}
	@media (max-aspect-ratio: 5/4) {
		.box {
			--shape: 1326 / 1275;
			--turn: 1275 / 1326;
		}
		.far {
			inset: -4cqw;
			filter: blur(1.2cqw);
		}
	}
	@media (min-aspect-ratio: 1/1) and (max-aspect-ratio: 5/4) {
		.box {
			--shape: 884 / 730;
			--turn: 730 / 884;
		}
		.far {
			filter: blur(1.1cqw);
		}
	}
	@media (max-width: 559px), (max-width: 700px) and (orientation: portrait) {
		.box {
			--shape: 780 / 1486;
			--turn: 1486 / 780;
		}
		.far {
			inset: -5cqw;
			filter: blur(1.6cqw);
		}
	}

	/* ---- a night by the water: the city's light low in the middle ---- */
	.ai {
		--water: 69%;
		background:
			radial-gradient(closest-side, rgb(226 170 98 / 0.5), rgb(226 170 98 / 0)) 46% var(--water) / 76% 15%,
			radial-gradient(closest-side, rgb(74 122 168 / 0.42), rgb(74 122 168 / 0)) 40% calc(var(--water) + 6%) / 120% 48%,
			linear-gradient(#050b14, #081322 calc(var(--water) - 34%), #11233a var(--water), #0b1624 calc(var(--water) + 7%), #070e18);
		background-repeat: no-repeat;
	}
	@media (max-width: 559px), (max-width: 700px) and (orientation: portrait) {
		.ai {
			--water: 50%;
		}
	}

	/* <pictures> */
	/* ---- the mornings that may come, and the building that weighs them ---- */
	.probabilistic {
		background:
			/* the building, a window for each of them, and the same in the water */
			repeating-linear-gradient(180deg, #2b2a29 0 1.1cqw, #0000 0 3cqw) 62.4cqw 10.9cqw / 34.3cqw 50.1cqw,
			repeating-linear-gradient(90deg, #1f2224 0 1cqw, #0000 0 3.3cqw) 62.3cqw 11.8cqw / 34.4cqw 49.2cqw,
			linear-gradient(#3e3530, #3a332d, #020308) 63.4cqw 42.4cqw / 32.6cqw 18.6cqw,
			linear-gradient(#2e6cc1, #2e6cc1) 73.8cqw 38.6cqw / 2.2cqw 6cqw,
			linear-gradient(90deg, #335b8d 0 3.4cqw, #0000 0 3.8cqw, #564b49 0) 85.6cqw 32.4cqw / 6.2cqw 4.2cqw,
			linear-gradient(#997956, #997855) 63.4cqw 11.8cqw / 32.6cqw 29.6cqw,
			linear-gradient(#665846, #665846) 62.4cqw 10.6cqw / 34.3cqw 31.8cqw,
			/* the mornings that may come */
			linear-gradient(131.2deg, #0000 28%, #d5a26e 0 48.4%, #0000 0) 49.6cqw 12.8cqw / 12.8cqw 18.2cqw,
			conic-gradient(from 105.2deg at 0 15.5%, #c79160 8.7deg, #0000 0) 18cqw 11cqw / 31.6cqw 22cqw,
			linear-gradient(131deg, #0000 21.1%, #876749 0 56.1%, #0000 0) 49.6cqw 12.6cqw / 12.8cqw 18.4cqw,
			conic-gradient(from 101.1deg at 0 15.5%, #c79461 16deg, #0000 0) 18cqw 11cqw / 31.6cqw 22cqw,
			/* the coldest of the mornings */
			linear-gradient(131.4deg, #0000 31.3%, #102242 0 56%, #0000 0) 49.6cqw 17cqw / 12.8cqw 17.4cqw,
			conic-gradient(from 105.2deg at 0 14.2%, #34323e 16.1deg, #0000 0) 18cqw 11cqw / 31.6cqw 24cqw,
			linear-gradient(#3d3e3d, #3d3e3d) 0 14cqw / 18cqw 0.8cqw,
			/* the water */
			linear-gradient(#36353d, #000312) 96.6cqw 41.8cqw / 9.4cqw 19.2cqw,
			linear-gradient(#0e141d, #080f18, #080f16) 0 41.8cqw / 106cqw 19.2cqw,
			linear-gradient(#e19667, #e19667) 48.5cqw 40.7cqw / 14cqw 1.2cqw,
			/* the night, with the last of the day behind the building */
			linear-gradient(#020911, #0c192a, #3b405b, #9b6b5d) 96.6cqw 6cqw / 9.4cqw 35.6cqw,
			radial-gradient(closest-side, #695967, #0000) 46cqw 17cqw / 34cqw 48cqw,
			linear-gradient(#0c1219, #0a121b) 0 0 / 106cqw 41.6cqw;
		background-repeat: no-repeat;
	}
	@media (max-aspect-ratio: 5/4) {
		.probabilistic {
			background:
				/* the building, a window for each of them, and the same in the water */
				repeating-linear-gradient(180deg, #4c4437 0 0.9cqw, #0000 0 2.8cqw) 79.6cqw 16cqw / 17cqw 56cqw,
				repeating-linear-gradient(90deg, #1e2b41 0 0.9cqw, #0000 0 3.1cqw) 79.4cqw 16cqw / 17.6cqw 88.2cqw,
				linear-gradient(#31281e, #2e271c, #151109) 79.6cqw 72cqw / 17cqw 32.2cqw,
				linear-gradient(#444246, #444246) 87cqw 57.6cqw / 4.6cqw 9.4cqw,
				linear-gradient(#785b3b, #614a33) 79.6cqw 16cqw / 17cqw 56cqw,
				/* the mornings that may come */
				linear-gradient(122.3deg, #0000 31.4%, #dea871 0 47.7%, #0000 0) 61.6cqw 19.6cqw / 18cqw 33.4cqw,
				conic-gradient(from 110deg at 0 12.2%, #c79160 10.9deg, #0000 0) 19cqw 18cqw / 42.6cqw 37cqw,
				linear-gradient(123deg, #0000 24.6%, #bc8c5a 0 54.6%, #0000 0) 61.6cqw 19.4cqw / 18cqw 33.6cqw,
				conic-gradient(from 103.8deg at 0 12.2%, #ae8359 21.2deg, #0000 0) 19cqw 18cqw / 42.6cqw 37cqw,
				/* the coldest of the mornings */
				linear-gradient(123.3deg, #0000 33.7%, #16213d 0 53.6%, #0000 0) 61.6cqw 26cqw / 18cqw 32cqw,
				conic-gradient(from 112.3deg at 0 11%, #2d303f 17.1deg, #0000 0) 19cqw 18cqw / 42.6cqw 41cqw,
				linear-gradient(#52504a, #52504a) 0 21.8cqw / 19cqw 1.2cqw,
				/* the water */
				linear-gradient(#37353c, #000413) 96.4cqw 71.6cqw / 11.6cqw 32.6cqw,
				linear-gradient(#10151d, #060e18, #080e16) 0 71.6cqw / 108cqw 32.6cqw,
				linear-gradient(#f8a570, #f8a570) 60.8cqw 70cqw / 19cqw 1.8cqw,
				/* the night, with the last of the day behind the building */
				linear-gradient(#040b15, #0f1c2f, #41445f, #9f6e5d) 96.4cqw 14cqw / 11.6cqw 57.4cqw,
				radial-gradient(closest-side, #615565, #0000) 52cqw 28cqw / 60cqw 84cqw,
				linear-gradient(#0e131a, #070f19) 0 0 / 108cqw 71.4cqw;
			background-repeat: no-repeat;
		}
	}
	@media (min-aspect-ratio: 1/1) and (max-aspect-ratio: 5/4) {
		.probabilistic {
			background:
				/* the building, a window for each of them, and the same in the water */
				repeating-linear-gradient(180deg, #000000 0 0.8cqw, #0000 0 2.3cqw) 82.6cqw 14.4cqw / 13.8cqw 48cqw,
				repeating-linear-gradient(90deg, #32393f 0 0.8cqw, #0000 0 2.7cqw) 82.2cqw 14.4cqw / 14.6cqw 76.2cqw,
				linear-gradient(#282220, #2e2620, #161310) 82.6cqw 62.4cqw / 13.8cqw 28.2cqw,
				linear-gradient(#77706d, #77706d) 88.4cqw 50.6cqw / 5cqw 7.8cqw,
				linear-gradient(#b0906b, #a08161) 82.6cqw 14.4cqw / 13.8cqw 48cqw,
				/* the mornings that may come */
				linear-gradient(124.9deg, #0000 30.3%, #dea771 0 46%, #0000 0) 64cqw 18.2cqw / 18.6cqw 28.8cqw,
				conic-gradient(from 105.9deg at 0 9.3%, #d59b66 9.3deg, #0000 0) 19cqw 18cqw / 45cqw 30cqw,
				linear-gradient(124.6deg, #0000 21.4%, #cc9a63 0 51%, #0000 0) 64cqw 18cqw / 18.6cqw 29cqw,
				conic-gradient(from 100.3deg at 0 9.3%, #b98b5d 18.5deg, #0000 0) 19cqw 18cqw / 45cqw 30cqw,
				/* the coldest of the mornings */
				linear-gradient(127.8deg, #0000 30.8%, #282e40 0 49.6%, #0000 0) 64cqw 24cqw / 18.6cqw 28cqw,
				conic-gradient(from 108.7deg at 0 8%, #323340 15.2deg, #0000 0) 19cqw 18cqw / 45cqw 35cqw,
				linear-gradient(#4f4e48, #4f4e48) 0 20.2cqw / 19cqw 1.2cqw,
				/* the water */
				linear-gradient(#37363e, #00000f) 96.4cqw 62.2cqw / 11.6cqw 28.4cqw,
				linear-gradient(#0f151d, #060e18, #070e16) 0 62.2cqw / 108cqw 28.4cqw,
				linear-gradient(#ffab6f, #ffab6f) 63.2cqw 60.8cqw / 19.4cqw 1.8cqw,
				/* the night, with the last of the day behind the building */
				linear-gradient(#050b14, #111d2e, #42445e, #9d6d5d) 96.4cqw 12cqw / 11.6cqw 49.8cqw,
				radial-gradient(closest-side, #5d5262, #0000) 55cqw 22cqw / 56cqw 76cqw,
				linear-gradient(#0e131a, #071019) 0 0 / 108cqw 61.8cqw;
			background-repeat: no-repeat;
		}
	}
	@media (max-width: 559px), (max-width: 700px) and (orientation: portrait) {
		.probabilistic {
			background:
				/* the building, a window for each of them, and the same in the water */
				repeating-linear-gradient(180deg, #5a4d3e 0 1.5cqw, #0000 0 4.6cqw) 72cqw 27.4cqw / 27cqw 92.6cqw,
				repeating-linear-gradient(90deg, #282f37 0 1.4cqw, #0000 0 5cqw) 71.6cqw 27.4cqw / 27.8cqw 92.6cqw,
				linear-gradient(#2a2929, #2f2b27, #0f1419) 72cqw 120cqw / 27cqw 80.6cqw,
				linear-gradient(#29374c, #29374c) 84cqw 102cqw / 8.6cqw 11cqw,
				linear-gradient(#775d40, #65513b) 72cqw 27.4cqw / 27cqw 92.6cqw,
				/* the mornings that may come */
				linear-gradient(115.9deg, #0000 30.7%, #ffb482 0 46%, #0000 0) 57cqw 60.4cqw / 15cqw 37.6cqw,
				conic-gradient(from 115.4deg at 0 9.8%, #ffbe7f 13.3deg, #0000 0) 22cqw 59cqw / 35cqw 41cqw,
				linear-gradient(116deg, #0000 23.9%, #ffff9f 0 52.4%, #0000 0) 57cqw 60cqw / 15cqw 38cqw,
				conic-gradient(from 108.9deg at 0 9.8%, #ffc57b 25.2deg, #0000 0) 22cqw 59cqw / 35cqw 41cqw,
				/* the coldest of the mornings */
				linear-gradient(116.6deg, #0000 31.8%, #71597a 0 52.1%, #0000 0) 57cqw 69cqw / 15cqw 36cqw,
				conic-gradient(from 119.7deg at 0 8.3%, #695965 20deg, #0000 0) 22cqw 59cqw / 35cqw 48cqw,
				linear-gradient(#817866, #817866) 0 62.4cqw / 22cqw 1.6cqw,
				/* the water */
				linear-gradient(#272a32, #00020d) 99cqw 120cqw / 11cqw 80.6cqw,
				radial-gradient(closest-side, #242220, #0000) 21cqw 143cqw / 52cqw 36cqw,
				linear-gradient(#0d121c, #060e17, #060d16) 0 120cqw / 110cqw 80.6cqw,
				linear-gradient(#ffb674, #ffb674) 55.6cqw 118cqw / 16.4cqw 2.4cqw,
				/* the night, with the last of the day behind the building */
				linear-gradient(#040b14, #162336, #404158, #8d6255) 99cqw 25cqw / 11cqw 94.4cqw,
				radial-gradient(closest-side, #78636f, #0000) 47cqw 55cqw / 56cqw 124cqw,
				linear-gradient(#080f18, #11161d) 0 0 / 110cqw 119.4cqw;
			background-repeat: no-repeat;
		}
	}

	/* ---- a flame’s worth of energy, falling ---- */
	.exergy {
		background:
			/* fire that falls */
			radial-gradient(closest-side, #ffc3c0 30%, #0000) 47.5cqw 9cqw / 4cqw 12.8cqw,
			linear-gradient(#ff9d9e, #fe3a41, #a2101e, #31161c) 47.2cqw 11.8cqw / 5.4cqw 24.8cqw,
			radial-gradient(closest-side, #f9545d, #0000) 44.4cqw 6cqw / 10.8cqw 30cqw,
			/* the pool, and the fall again in the water */
			linear-gradient(#54363b, #54363b) 44.2cqw 36.4cqw / 14.6cqw 3.6cqw,
			linear-gradient(#59484e, #59484e) 59cqw 38.2cqw / 14cqw 1.6cqw,
			linear-gradient(#371b26, #6d1925, #5a1e22) 46.6cqw 44cqw / 6cqw 17cqw,
			/* the water */
			radial-gradient(closest-side, #331722, #0000) 35.8cqw 35cqw / 28cqw 32cqw,
			linear-gradient(#101923, #0d141e) 0 40.8cqw / 106cqw 20.2cqw,
			linear-gradient(#242b33, #242b33) 0 38.6cqw / 106cqw 2.2cqw,
			/* the houses in the dark */
			linear-gradient(#191923, #171b25) 66.1cqw 18.6cqw / 29.9cqw 20.4cqw,
			linear-gradient(#0c121c, #0c121c) 20.8cqw 32cqw / 5.4cqw 7cqw,
			linear-gradient(#10151f, #10151f) 10.9cqw 26.8cqw / 7.8cqw 12.2cqw,
			/* the night, reddened around the fall */
			radial-gradient(closest-side, #261119, #0000) 32.6cqw -3cqw / 34cqw 48cqw,
			linear-gradient(#090e17, #050c15) 0 0 / 106cqw 39cqw;
		background-repeat: no-repeat;
	}
	@media (max-aspect-ratio: 5/4) {
		.exergy {
			background:
				/* fire that falls */
				radial-gradient(closest-side, #feb9b7 30%, #0000) 59.6cqw 12.6cqw / 6.4cqw 20cqw,
				linear-gradient(#ffa7a8, #ff5d61, #ae0c1a, #2f1c21) 59.2cqw 15.4cqw / 8.8cqw 47.6cqw,
				radial-gradient(closest-side, #d91a27, #0000) 54.6cqw 9cqw / 18cqw 50cqw,
				/* the pool, and the fall again in the water */
				linear-gradient(#56393e, #56393e) 55cqw 63.4cqw / 23cqw 5.2cqw,
				linear-gradient(#3b1b26, #5b1723, #681a1f) 59.6cqw 75cqw / 9.4cqw 29.2cqw,
				/* the water */
				radial-gradient(closest-side, #381824, #0000) 40cqw 64cqw / 48cqw 48cqw,
				linear-gradient(#101923, #0f131d) 0 70cqw / 108cqw 34.2cqw,
				linear-gradient(#2f323a, #2f323a) 0 66cqw / 108cqw 4cqw,
				/* the houses in the dark */
				linear-gradient(#1a1922, #28202a) 76cqw 46cqw / 32cqw 21cqw,
				linear-gradient(#0d101a, #0d101a) 33.6cqw 59cqw / 5.8cqw 8cqw,
				linear-gradient(#11141e, #11141e) 23.4cqw 53.4cqw / 8.2cqw 13.6cqw,
				/* the night, reddened around the fall */
				radial-gradient(closest-side, #28131b, #0000) 34cqw -8cqw / 60cqw 84cqw,
				linear-gradient(#0a0e17, #050b15) 0 0 / 108cqw 67cqw;
			background-repeat: no-repeat;
		}
	}
	@media (min-aspect-ratio: 1/1) and (max-aspect-ratio: 5/4) {
		.exergy {
			background:
				/* fire that falls */
				radial-gradient(closest-side, #ffd4d0 30%, #0000) 60.2cqw 11.2cqw / 6.4cqw 14.8cqw,
				linear-gradient(#e36167, #ff7275, #bd0b19, #2e1f25) 60.2cqw 13.6cqw / 7.6cqw 41cqw,
				radial-gradient(closest-side, #c10f1c, #0000) 56cqw 9cqw / 16cqw 44cqw,
				/* the pool, and the fall again in the water */
				linear-gradient(#53464d, #53464d) 56cqw 57cqw / 42cqw 2.4cqw,
				linear-gradient(#5b2327, #5b2327) 57.4cqw 54.4cqw / 18.6cqw 3cqw,
				linear-gradient(#391b27, #751926, #682024) 60.4cqw 66cqw / 8.6cqw 24.6cqw,
				/* the water */
				radial-gradient(closest-side, #351722, #0000) 42.6cqw 56cqw / 44cqw 44cqw,
				linear-gradient(#101823, #0e141e) 0 61cqw / 108cqw 29.6cqw,
				linear-gradient(#272d36, #272d36) 0 57.6cqw / 108cqw 3.4cqw,
				/* the houses in the dark */
				linear-gradient(#1e1b25, #1c1b25) 76cqw 37.6cqw / 32cqw 20.4cqw,
				linear-gradient(#0d111b, #0d111b) 33.4cqw 50.4cqw / 5.8cqw 7.6cqw,
				linear-gradient(#11151f, #11151f) 23.4cqw 45cqw / 8cqw 13cqw,
				/* the night, reddened around the fall */
				radial-gradient(closest-side, #26131b, #0000) 36cqw -6cqw / 56cqw 72cqw,
				linear-gradient(#080d17, #060c16) 0 0 / 108cqw 59cqw;
			background-repeat: no-repeat;
		}
	}
	@media (max-width: 559px), (max-width: 700px) and (orientation: portrait) {
		.exergy {
			background:
				/* fire that falls */
				radial-gradient(closest-side, #ffdad5 30%, #0000) 61.8cqw 23cqw / 7.6cqw 30cqw,
				linear-gradient(#f3797f, #ff7678, #d20e1b, #2a1b21) 61.9cqw 26cqw / 9.9cqw 80cqw,
				radial-gradient(closest-side, #fb2e39, #0000) 53.8cqw 15cqw / 25.2cqw 76cqw,
				/* the pool, and the fall again in the water */
				linear-gradient(#562a2f, #562a2f) 57.6cqw 106cqw / 26.8cqw 8cqw,
				radial-gradient(closest-side, #d12f36 30%, #0000) 59.6cqw 145cqw / 16cqw 34cqw,
				/* the water */
				radial-gradient(closest-side, #31131d, #0000) 33cqw 125cqw / 68cqw 60cqw,
				linear-gradient(#10141e, #0e121c, #0b0e17) 0 118.8cqw / 110cqw 81.8cqw,
				linear-gradient(#383a43, #383a43) 0 114.4cqw / 110cqw 4.4cqw,
				/* a house in the dark */
				linear-gradient(#211720, #30262e) 84cqw 74.6cqw / 26cqw 40.4cqw,
				/* the night, reddened around the fall */
				radial-gradient(closest-side, #34131b, #0000) 20cqw -17cqw / 92cqw 144cqw,
				linear-gradient(#0a0d16, #040b15) 0 0 / 110cqw 115cqw;
			background-repeat: no-repeat;
		}
	}

	/* ---- the houses in the snow, on the heat of the summer ---- */
	.renewable {
		background:
			/* the snow on the lawn */
			linear-gradient(#ae9e9c, #ae9e9c) 0 25cqw / 106cqw 1.1cqw,
			/* the houses, warm on every floor */
			linear-gradient(90deg, #c69f7a 0 17.4cqw, #0000 0 25cqw, #b49475 0) 31.8cqw 23.2cqw / 43cqw 1.8cqw,
			linear-gradient(90deg, #b39372 0 17.4cqw, #0000 0 25cqw, #b6926f 0) 31.8cqw 19.4cqw / 43cqw 1.6cqw,
			linear-gradient(90deg, #7e6a5a 0 17.4cqw, #0000 0 25cqw, #99765d 0) 31.8cqw 15.4cqw / 43cqw 1.6cqw,
			linear-gradient(90deg, #3c424c 0 18.4cqw, #0000 0 25.2cqw, #3b424c 0) 31.2cqw 12.4cqw / 44cqw 13cqw,
			linear-gradient(90deg, #86a1c5 0 17cqw, #0000 0 23.8cqw, #86a1c5 0) 32.6cqw 9.2cqw / 41cqw 3.2cqw,
			linear-gradient(179.1deg, #0000 52.2%, #c09f7f 0 93.5%, #0000 0) 87.6cqw 21cqw / 13.2cqw 4.4cqw,
			linear-gradient(173.2deg, #0000 52.2%, #bb9875 0 72.2%, #0000 0) 87.6cqw 14cqw / 13.2cqw 8cqw,
			linear-gradient(165.8deg, #0000 52.9%, #685b57 0 68.2%, #0000 0) 87.6cqw 8cqw / 13.2cqw 9.5cqw,
			linear-gradient(180.9deg, #0000 52.2%, #c09f80 0 93.5%, #0000 0) 5.2cqw 21cqw / 13.2cqw 4.4cqw,
			linear-gradient(186.8deg, #0000 52.2%, #b99876 0 72.2%, #0000 0) 5.2cqw 14cqw / 13.2cqw 8cqw,
			linear-gradient(194.2deg, #0000 52.9%, #756457 0 68.2%, #0000 0) 5.2cqw 8cqw / 13.2cqw 9.5cqw,
			linear-gradient(147.5deg, #0000 37.6%, #1f2e40 0 48.1%, #0000 0) 87cqw 0 / 19cqw 15cqw,
			linear-gradient(212.5deg, #0000 37.6%, #223144 0 48.1%, #0000 0) 0 0 / 19cqw 15cqw,
			linear-gradient(147.5deg, #0000 31.5%, #33373f 0) 87cqw 0 / 19cqw 25.4cqw,
			linear-gradient(212.5deg, #0000 31.5%, #33363d 0) 0 0 / 19cqw 25.4cqw,
			/* a sky full of snow */
			linear-gradient(#03090f, #17212d, #24313d) 0 0 / 106cqw 25.4cqw,
			/* the heat of the summer in the ground */
			radial-gradient(closest-side, #7f402e, #0000) 33cqw 13cqw / 40cqw 42cqw,
			radial-gradient(closest-side, #54312a, #0000) 19cqw 11cqw / 68cqw 52cqw,
			linear-gradient(#1e1b20, #0b1019, #16151b) 0 25cqw / 106cqw 36cqw;
		background-repeat: no-repeat;
	}
	@media (max-aspect-ratio: 5/4) {
		.renewable {
			background:
				/* the snow on the lawn */
				linear-gradient(#caad9f, #caad9f) 0 39cqw / 108cqw 1.8cqw,
				/* the houses, warm on every floor */
				repeating-linear-gradient(90deg, #a5a9aa 0 0.8cqw, #0000 0 7.1cqw) 59.4cqw 20cqw / 30cqw 19.4cqw,
				repeating-linear-gradient(90deg, #9fa3a7 0 0.8cqw, #0000 0 7.1cqw) 19.2cqw 20cqw / 29.7cqw 19.4cqw,
				linear-gradient(90deg, #b18f6f 0 27.8cqw, #0000 0 40cqw, #9d8168 0) 20cqw 35.6cqw / 68.4cqw 3.2cqw,
				linear-gradient(90deg, #a28466 0 27.8cqw, #0000 0 40cqw, #a58262 0) 20cqw 29.8cqw / 68.4cqw 3cqw,
				linear-gradient(90deg, #756152 0 27.8cqw, #0000 0 40cqw, #8e6c53 0) 20cqw 23.6cqw / 68.4cqw 3cqw,
				linear-gradient(90deg, #28303d 0 29.1cqw, #0000 0 40.4cqw, #28303e 0) 19.2cqw 19.2cqw / 69.8cqw 20.2cqw,
				linear-gradient(90deg, #8ea9cd 0 26.7cqw, #0000 0 38cqw, #8ea9cd 0) 21.6cqw 14cqw / 64.8cqw 5.2cqw,
				/* a sky full of snow */
				linear-gradient(#030910, #18222f, #1d2c39) 0 0 / 108cqw 39.4cqw,
				/* the heat of the summer in the ground */
				radial-gradient(closest-side, #7c3e2e, #0000) 27cqw 25cqw / 54cqw 66cqw,
				radial-gradient(closest-side, #5c352c, #0000) 2cqw 16cqw / 104cqw 84cqw,
				linear-gradient(#382625, #060f19, #12131a, #13141a) 0 39cqw / 108cqw 65.2cqw;
			background-repeat: no-repeat;
		}
	}
	@media (min-aspect-ratio: 1/1) and (max-aspect-ratio: 5/4) {
		.renewable {
			background:
				/* the snow on the lawn */
				linear-gradient(#d9c1b8, #d9c1b8) 0 35cqw / 108cqw 1.6cqw,
				/* the houses, warm on every floor */
				repeating-linear-gradient(90deg, #bab6b2 0 0.7cqw, #0000 0 5.8cqw) 59cqw 18.4cqw / 25cqw 17cqw,
				repeating-linear-gradient(90deg, #bcbcbb 0 0.7cqw, #0000 0 5.8cqw) 24.6cqw 18.4cqw / 24.6cqw 17cqw,
				linear-gradient(90deg, #a88a75 0 7cqw, #0000 0 25.4cqw, #ac896a 0 48.4cqw, #0000 0 59.6cqw, #9a7f65 0 82.6cqw, #0000 0 101.4cqw, #a3846c 0) 0 32cqw / 108cqw 3cqw,
				linear-gradient(90deg, #d8a67a 0 7cqw, #0000 0 25.4cqw, #af8965 0 48.4cqw, #0000 0 59.6cqw, #b38862 0 82.6cqw, #0000 0 101.4cqw, #e1ab7d 0) 0 27cqw / 108cqw 2.2cqw,
				linear-gradient(90deg, #7c6453 0 7cqw, #0000 0 25.4cqw, #745f51 0 48.4cqw, #0000 0 59.6cqw, #8d6b54 0 82.6cqw, #0000 0 101.4cqw, #70605a 0) 0 21.6cqw / 108cqw 2.6cqw,
				linear-gradient(90deg, #2f3844 0 24.4cqw, #0000 0 34.4cqw, #303946 0) 24.6cqw 18cqw / 58.8cqw 17.4cqw,
				linear-gradient(90deg, #a2bfe5 0 22.6cqw, #0000 0 32.6cqw, #a3c0e6 0) 26.4cqw 13.6cqw / 55.2cqw 4.4cqw,
				/* a sky full of snow */
				linear-gradient(#00060c, #1b2632, #27343f) 0 0 / 108cqw 35.6cqw,
				/* the heat of the summer in the ground */
				radial-gradient(closest-side, #854331, #0000) 30cqw 22cqw / 48cqw 56cqw,
				radial-gradient(closest-side, #59342c, #0000) 8cqw 17cqw / 92cqw 72cqw,
				linear-gradient(#352728, #080f19, #11131a, #12131a) 0 35cqw / 108cqw 55.6cqw;
			background-repeat: no-repeat;
		}
	}
	@media (max-width: 559px), (max-width: 700px) and (orientation: portrait) {
		.renewable {
			background:
				/* the snow on the lawn */
				linear-gradient(#dbb5a4, #dbb5a4) 0 77.2cqw / 110cqw 2.2cqw,
				/* the houses, warm on every floor */
				repeating-linear-gradient(90deg, #878b8e 0 1.2cqw, #0000 0 9cqw) 62cqw 53cqw / 37.4cqw 24.6cqw,
				repeating-linear-gradient(90deg, #8c8e8f 0 1.2cqw, #0000 0 9cqw) 11.2cqw 53cqw / 36.8cqw 24.6cqw,
				linear-gradient(90deg, #bc9975 0 35cqw, #0000 0 50.8cqw, #a18b72 0) 12cqw 73.8cqw / 86.2cqw 3.6cqw,
				linear-gradient(90deg, #9e8265 0 35cqw, #0000 0 50.8cqw, #9c7f62 0) 12cqw 66.4cqw / 86.2cqw 3.6cqw,
				linear-gradient(90deg, #735f50 0 35cqw, #0000 0 50.8cqw, #836753 0) 12cqw 58.4cqw / 86.2cqw 3.6cqw,
				linear-gradient(90deg, #2d333f 0 36.4cqw, #0000 0 51cqw, #2c313c 0) 11.2cqw 52cqw / 87.8cqw 25.6cqw,
				linear-gradient(90deg, #849fc1 0 33.4cqw, #0000 0 48.4cqw, #7e97b9 0) 14cqw 45cqw / 82.4cqw 7cqw,
				/* a sky full of snow */
				linear-gradient(#111923, #15202b, #202c39) 0 0 / 110cqw 77.6cqw,
				/* the heat of the summer in the ground */
				radial-gradient(closest-side, #894430, #0000) 17cqw 53cqw / 76cqw 88cqw,
				radial-gradient(closest-side, #342222, #0000) -15cqw 51cqw / 140cqw 104cqw,
				linear-gradient(#402c29, #19171d, #14141a, #15141a) 0 77cqw / 110cqw 123.6cqw;
			background-repeat: no-repeat;
		}
	}

	/* ---- a room at night, and the air about the city ---- */
	.environment {
		background:
			/* the wet ground */
			radial-gradient(closest-side, #434f5a, #0000) 99.2cqw 39cqw / 3.6cqw 3.6cqw,
			radial-gradient(closest-side, #707578, #0000) 5.2cqw 39cqw / 3.6cqw 3.6cqw,
			radial-gradient(closest-side, #1a2735, #0000) 52cqw 36cqw / 10cqw 26cqw,
			linear-gradient(#232629, #202327, #0c131a) 0 40.8cqw / 106cqw 20.2cqw,
			/* its breath going out */
			radial-gradient(closest-side, #575a4a, #0000) 45cqw 16.6cqw / 12cqw 5.6cqw,
			radial-gradient(closest-side, #ffce8e, #0000) 51cqw 16cqw / 8.8cqw 14cqw,
			/* the lit room, warm air over cold */
			radial-gradient(closest-side, #2e4f73, #0000) 51.4cqw 27cqw / 7.2cqw 14cqw,
			linear-gradient(#798998, #798998) 27cqw 37.6cqw / 29cqw 2.6cqw,
			radial-gradient(closest-side, #737b81, #0000) 32cqw 27cqw / 26cqw 16cqw,
			linear-gradient(#6b533b, #806b54, #776653) 11cqw 25.6cqw / 44cqw 15.2cqw,
			linear-gradient(#282d30, #282d30) 0 25.6cqw / 11cqw 15.2cqw,
			linear-gradient(#2a2d30, #2a2d30) 0 22.6cqw / 54cqw 3cqw,
			/* the building across the alley */
			linear-gradient(90deg, #aa9c87 0 3.8cqw, #0000 0 4.8cqw, #9c8e7b 0) 72.4cqw 34.2cqw / 8.6cqw 3.7cqw,
			linear-gradient(90deg, #826f5c 0 3.8cqw, #0000 0 4.8cqw, #726251 0 8.6cqw, #0000 0 9.5cqw, #c5b69b 0 13.3cqw, #0000 0 14.3cqw, #857c6b 0) 62.9cqw 28.4cqw / 18.1cqw 2.4cqw,
			linear-gradient(90deg, #bcac91 0 3.8cqw, #0000 0 4.8cqw, #b7a890 0 8.6cqw, #0000 0 9.5cqw, #6f675c 0 13.3cqw, #0000 0 14.3cqw, #686056 0) 72.4cqw 23.4cqw / 18.1cqw 2.4cqw,
			linear-gradient(90deg, #c1af93 0 3.8cqw, #0000 0 4.8cqw, #bfb097 0) 62.9cqw 18.2cqw / 8.6cqw 2.4cqw,
			linear-gradient(90deg, #ad9d87 0 3.8cqw, #0000 0 14.3cqw, #7e705f 0 18.1cqw, #0000 0 23.9cqw, #60594f 0) 62.9cqw 13.4cqw / 27.6cqw 2.4cqw,
			linear-gradient(90deg, #978c7b 0 3.8cqw, #0000 0 14.3cqw, #887e6e 0 18.1cqw, #0000 0 19.1cqw, #71695d 0 22.9cqw, #0000 0 23.9cqw, #5d5950 0) 62.9cqw 8.6cqw / 27.6cqw 2.4cqw,
			linear-gradient(#121920, #1b2228) 61cqw 7cqw / 31cqw 34cqw,
			/* the wind over the roofs */
			linear-gradient(#141e26, #0a1923, #131d28) 92cqw 4cqw / 14cqw 30cqw,
			linear-gradient(#091119, #1a232d) 60cqw 0 / 46cqw 41cqw,
			radial-gradient(closest-side, #07131e, #0000) 5cqw 0 / 32cqw 18cqw,
			radial-gradient(closest-side, #162c34, #0000) 33cqw 11.6cqw / 24cqw 12cqw,
			radial-gradient(closest-side, #16232b, #0000) 35cqw -2cqw / 24cqw 18cqw,
			linear-gradient(#050a11, #0e1f28, #0c1f2f) 0 0 / 60cqw 22.6cqw;
		background-repeat: no-repeat;
	}
	@media (max-aspect-ratio: 5/4) {
		.environment {
			background:
				/* the wet ground */
				radial-gradient(closest-side, #373737, #0000) 79cqw 66cqw / 20cqw 40cqw,
				radial-gradient(closest-side, #142333, #0000) 53.6cqw 66cqw / 12cqw 36cqw,
				linear-gradient(#2e2f31, #202327, #0d131a) 0 69cqw / 108cqw 35.2cqw,
				/* its breath going out */
				radial-gradient(closest-side, #7e7c5f, #0000) 42.4cqw 29.2cqw / 18cqw 8.8cqw,
				radial-gradient(closest-side, #f8bf84, #0000) 52cqw 30cqw / 14cqw 22cqw,
				/* the lit room, warm air over cold */
				radial-gradient(closest-side, #0b3157, #0000) 53cqw 46cqw / 12cqw 24cqw,
				linear-gradient(#708091, #708091) 18cqw 64.6cqw / 42cqw 3.8cqw,
				radial-gradient(closest-side, #7f8281, #0000) 20cqw 46cqw / 36cqw 26cqw,
				linear-gradient(#6c543d, #6a5947, #757777) 0 43.6cqw / 62cqw 25.4cqw,
				linear-gradient(#2c2f32, #2c2f32) 0 38cqw / 56cqw 5.6cqw,
				/* the building across the alley */
				linear-gradient(90deg, #a69985 0 6.4cqw, #0000 0 8.3cqw, #948775 0) 87.5cqw 58cqw / 14.8cqw 7.4cqw,
				linear-gradient(90deg, #7a6a57 0 6.4cqw, #0000 0 8.4cqw, #716150 0 14.8cqw, #0000 0 16.7cqw, #c0b298 0 23.1cqw, #0000 0 25cqw, #766f61 0) 70.8cqw 48.5cqw / 31.5cqw 4.5cqw,
				linear-gradient(90deg, #baaa8f 0 6.4cqw, #0000 0 8.3cqw, #aa9e88 0) 87.5cqw 39.8cqw / 14.8cqw 4.5cqw,
				linear-gradient(90deg, #afa088 0 6.4cqw, #0000 0 8.4cqw, #b3a790 0) 70.8cqw 31.3cqw / 14.8cqw 4.5cqw,
				linear-gradient(90deg, #a69883 0 6.4cqw, #0000 0 25cqw, #796d5c 0) 70.8cqw 22.8cqw / 31.5cqw 4.5cqw,
				linear-gradient(90deg, #a59983 0 6.4cqw, #0000 0 25cqw, #a0937e 0) 70.8cqw 14.4cqw / 31.5cqw 4.5cqw,
				linear-gradient(#121820, #1d242a) 66.6cqw 11cqw / 41.4cqw 57cqw,
				/* the wind over the roofs */
				linear-gradient(#070f18, #27303a) 64cqw 0 / 44cqw 70cqw,
				radial-gradient(closest-side, #13262d, #0000) 16cqw 20cqw / 48cqw 20cqw,
				radial-gradient(closest-side, #17242c, #0000) 16cqw -5cqw / 52cqw 34cqw,
				linear-gradient(#00030b, #10232c, #08182a) 0 0 / 64cqw 38cqw;
			background-repeat: no-repeat;
		}
	}
	@media (min-aspect-ratio: 1/1) and (max-aspect-ratio: 5/4) {
		.environment {
			background:
				/* the wet ground */
				radial-gradient(closest-side, #373737, #0000) 75cqw 57cqw / 18cqw 34cqw,
				radial-gradient(closest-side, #142435, #0000) 54.4cqw 56cqw / 10cqw 30cqw,
				linear-gradient(#313233, #1e2125, #0f151c) 0 59.4cqw / 108cqw 31.2cqw,
				/* its breath going out */
				radial-gradient(closest-side, #b0a176, #0000) 45cqw 25.2cqw / 15.2cqw 7.6cqw,
				radial-gradient(closest-side, #ffe39d, #0000) 53cqw 27.4cqw / 12cqw 18cqw,
				/* the lit room, warm air over cold */
				radial-gradient(closest-side, #033267, #0000) 53.6cqw 39cqw / 10.8cqw 20cqw,
				linear-gradient(#7c94aa, #7c94aa) 16cqw 55.6cqw / 44cqw 3.4cqw,
				radial-gradient(closest-side, #6a7b89, #0000) 28cqw 40cqw / 28cqw 22cqw,
				linear-gradient(#806142, #997d5e, #998975) 0 37.6cqw / 61.6cqw 21.8cqw,
				linear-gradient(#2d3135, #2d3135) 0 33cqw / 54cqw 4.6cqw,
				/* the building across the alley */
				linear-gradient(90deg, #aa9c89 0 5.2cqw, #0000 0 7.2cqw, #938775 0) 82.9cqw 50.2cqw / 12.4cqw 6.2cqw,
				linear-gradient(90deg, #83705b 0 5.2cqw, #0000 0 7.2cqw, #766452 0 12.4cqw, #0000 0 14.4cqw, #c7b99d 0 19.6cqw, #0000 0 21.6cqw, #7c7465 0) 68.5cqw 42.2cqw / 26.8cqw 3.6cqw,
				linear-gradient(90deg, #c1b093 0 5.2cqw, #0000 0 7.2cqw, #baac93 0 12.4cqw, #0000 0 14.4cqw, #6f685c 0) 82.9cqw 34.8cqw / 19.6cqw 3.6cqw,
				linear-gradient(90deg, #b3a489 0 5.2cqw, #0000 0 7.2cqw, #c2b399 0) 68.5cqw 27.6cqw / 12.4cqw 3.6cqw,
				linear-gradient(90deg, #a59682 0 5.2cqw, #0000 0 21.6cqw, #817260 0) 68.5cqw 20.2cqw / 26.8cqw 3.6cqw,
				linear-gradient(90deg, #918775 0 5.2cqw, #0000 0 21.6cqw, #887f6f 0 26.8cqw, #0000 0 28.8cqw, #7a7164 0) 68.5cqw 13.2cqw / 34cqw 3.6cqw,
				linear-gradient(#131920, #1c2228) 66.4cqw 10cqw / 41.6cqw 48cqw,
				/* the wind over the roofs */
				linear-gradient(#08121b, #20262d) 64cqw 0 / 44cqw 60cqw,
				radial-gradient(closest-side, #152d34, #0000) 20cqw 18cqw / 44cqw 16cqw,
				radial-gradient(closest-side, #21333a, #0000) 24cqw -1cqw / 44cqw 28cqw,
				linear-gradient(#03060d, #0b1e29, #152c3d) 0 0 / 64cqw 33cqw;
			background-repeat: no-repeat;
		}
	}
	@media (max-width: 559px), (max-width: 700px) and (orientation: portrait) {
		.environment {
			background:
				/* the wet ground */
				radial-gradient(closest-side, #0d1721, #0000) 79cqw 105cqw / 18cqw 68cqw,
				linear-gradient(#232629, #13181e, #0f151c, #0c121a) 0 108cqw / 110cqw 92.6cqw,
				/* its breath going out */
				radial-gradient(closest-side, #929a7a, #0000) 69cqw 67cqw / 22cqw 8.8cqw,
				radial-gradient(closest-side, #ffc281, #0000) 79cqw 68cqw / 15.2cqw 22cqw,
				/* the lit room, warm air over cold */
				radial-gradient(closest-side, #001141, #0000) 82cqw 85cqw / 12cqw 22cqw,
				linear-gradient(#6a7c8d, #6a7c8d) 33cqw 103.6cqw / 58cqw 4cqw,
				radial-gradient(closest-side, #5b6b7a, #0000) 47cqw 85cqw / 44cqw 26cqw,
				linear-gradient(#68523c, #7c6852, #6a5c4d) 6.8cqw 81.6cqw / 85.8cqw 26.4cqw,
				linear-gradient(#252729, #252729) 0 76cqw / 87cqw 5.6cqw,
				/* the building across the alley */
				linear-gradient(90deg, #554b3e 0) 100.6cqw 86cqw / 9.4cqw 5cqw,
				linear-gradient(90deg, #736a5b 0) 101cqw 68.4cqw / 9cqw 4.4cqw,
				linear-gradient(90deg, #7f7363 0) 101cqw 59cqw / 9cqw 4.4cqw,
				linear-gradient(90deg, #766f63 0) 101cqw 50.6cqw / 9cqw 4.4cqw,
				linear-gradient(#111a22, #1a2129) 94cqw 43cqw / 16cqw 66cqw,
				/* the wind over the roofs */
				radial-gradient(closest-side, #4e5962, #0000) 17cqw 24cqw / 92cqw 18cqw,
				radial-gradient(closest-side, #283e45, #0000) 37cqw 27cqw / 60cqw 36cqw,
				linear-gradient(#132832, #0d1c26, #122a38) 0 51cqw / 93cqw 25cqw,
				linear-gradient(#040a12, #374f57, #092a31) 0 26.6cqw / 110cqw 24.4cqw,
				linear-gradient(#050d16, #050d16) 0 0 / 110cqw 26.6cqw;
			background-repeat: no-repeat;
		}
	}
	/* </pictures> */
</style>
