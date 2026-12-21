<script lang="ts">
	// The same building before and after, in the same light: a line across the picture, the old building on
	// its left and the repaired one on its right. It sweeps in once when the picture comes into view; then a
	// drag across the picture, or the arrow keys, move it.
	import { E } from './copy.js';

	let { before, after }: { before: string; after: string } = $props();

	let x = $state(100);
	let el: HTMLElement | undefined = $state();
	let dragging = false;
	let touched = false;

	function sweep() {
		if (touched) return;
		const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
		if (reduce) {
			x = 50;
			return;
		}
		const t0 = performance.now();
		const dur = 1800;
		const tick = (t: number) => {
			if (touched) return;
			const k = Math.min(1, (t - t0) / dur);
			const e = 1 - Math.pow(1 - k, 3);
			x = 100 - 50 * e;
			if (k < 1) requestAnimationFrame(tick);
		};
		requestAnimationFrame(tick);
	}

	$effect(() => {
		if (!el) return;
		const io = new IntersectionObserver(
			(es) => {
				if (es.some((e) => e.intersectionRatio > 0.5)) {
					sweep();
					io.disconnect();
				}
			},
			{ threshold: [0, 0.5, 1] }
		);
		io.observe(el);
		return () => io.disconnect();
	});

	function at(e: PointerEvent) {
		const r = el!.getBoundingClientRect();
		x = Math.max(0, Math.min(100, ((e.clientX - r.left) / r.width) * 100));
	}
	function down(e: PointerEvent) {
		touched = true;
		dragging = true;
		el!.setPointerCapture(e.pointerId);
		// a finger moves the line only as it slides, so a swipe up the page does not jump it
		if (e.pointerType === 'mouse') at(e);
	}
	function move(e: PointerEvent) {
		if (dragging) at(e);
	}
	function up() {
		dragging = false;
	}
</script>

<figure
	class="wipe"
	bind:this={el}
	style:--x="{x}%"
	onpointerdown={down}
	onpointermove={move}
	onpointerup={up}
	onpointercancel={up}
>
	<img class="a" src={before} alt={E.photoAlt} loading="lazy" decoding="async" width="2720" height="1530" />
	<img class="b" src={after} alt={E.afterAlt} loading="lazy" decoding="async" width="2720" height="1530" />
	<span class="tag l">{E.after.before}</span>
	<span class="tag r">{E.after.now}</span>
	<input
		class="range"
		type="range"
		min="0"
		max="100"
		step="1"
		bind:value={x}
		oninput={() => (touched = true)}
		aria-label={E.after.range}
	/>
	<span class="line" aria-hidden="true"><span class="grip"></span></span>
</figure>

<style>
	.wipe {
		position: relative;
		margin: 0;
		aspect-ratio: 16 / 9;
		overflow: hidden;
		background: var(--ground-2);
		touch-action: pan-y;
		cursor: ew-resize;
		user-select: none;
		-webkit-user-select: none;
	}
	img {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
		object-position: 66% 50%;
		pointer-events: none;
	}
	.b {
		clip-path: inset(0 0 0 var(--x));
	}
	.tag {
		position: absolute;
		bottom: 16px;
		padding: 4px 10px;
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: var(--ink);
		background: rgb(11 20 32 / 0.62);
		pointer-events: none;
	}
	.l {
		left: 16px;
	}
	.r {
		right: 16px;
	}
	.line {
		position: absolute;
		top: 0;
		bottom: 0;
		left: var(--x);
		width: 0;
		border-left: 2px solid var(--glow);
		pointer-events: none;
	}
	/* a slim bar on the line: the handle to take hold of */
	.grip {
		position: absolute;
		top: 50%;
		left: -1px;
		width: 12px;
		height: 56px;
		transform: translate(-50%, -50%);
		border: 2px solid var(--glow);
		background: var(--ground);
		box-sizing: border-box;
	}
	/* the slider itself is there for the keys; the picture takes the pointer */
	.range {
		position: absolute;
		inset: auto 0 0 0;
		width: 100%;
		height: 1px;
		margin: 0;
		opacity: 0;
		pointer-events: none;
	}
	.range:focus-visible ~ .line .grip {
		outline: 2px solid var(--ink);
		outline-offset: 3px;
	}
	@media (max-width: 720px) {
		/* the phone keeps the whole building: a little taller than the photograph, its left edge let go */
		.wipe {
			aspect-ratio: 4 / 3;
		}
		img {
			object-position: 100% 50%;
		}
	}
</style>
