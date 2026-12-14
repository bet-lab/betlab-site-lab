<script lang="ts" module>
	import { PICTURE_ALT } from '../content.js';
	import { PLATE_H, PLATE_W, pictureOf } from '../media.js';
	import { plate, type PlateId } from '../world.js';

	/** A part of a plate, in fractions of its width (x) and height (y). */
	export type Focus = { x0: number; x1: number; y0: number; y1: number };

	/** How far up the wall a piece reaches, where it stands taller than the rest (the turbines' blades). */
	const TOP: Partial<Record<PlateId, number>> = { forecast: 0.24 };
	/** And how far across, where it reaches wider than the beam's way through it. */
	const REACH: Partial<Record<PlateId, [number, number]>> = { forecast: [0.28, 0.72] };

	/** The piece of glass on a plate, with a little of the floor and the wall around it. */
	export const glass = (id: PlateId, room = 0.05): Focus => {
		const p = plate(id);
		const [a, b] = REACH[id] ?? [p.entry - p.c + 0.5, p.exit - p.c + 0.5];
		return { x0: Math.max(0, a - room), x1: Math.min(1, b + room), y0: TOP[id] ?? 0.36, y1: 0.98 };
	};

	/** A wide band across the whole plate, around the beam. */
	export const BAND: Focus = { x0: 0, x1: 1, y0: 0.22, y1: 0.96 };

	export const describe = (id: PlateId) => PICTURE_ALT[pictureOf(id)] ?? '';
</script>

<script lang="ts">
	// A window onto one plate. The window keeps the shape its container gives it (`--r`, its width
	// over its height, which may change with the screen) and is filled by the plate so that the
	// chosen part of it is covered and centred, as far as the plate's edges allow. The pictures are
	// always reached through plateSrc, so a plate whose picture is replaced follows by itself.
	import { plateSrc } from '../media.js';

	let {
		id,
		focus = glass(id),
		sizes,
		alt = '',
		eager = false
	}: {
		id: PlateId;
		focus?: Focus;
		/** How wide the window is on the screen; the picture is drawn wider by the crop. */
		sizes: string;
		alt?: string;
		eager?: boolean;
	} = $props();
</script>

<span
	class="crop"
	style:--fw={focus.x1 - focus.x0}
	style:--fh={focus.y1 - focus.y0}
	style:--cx={(focus.x0 + focus.x1) / 2}
	style:--cy={(focus.y0 + focus.y1) / 2}
	style:--ar={PLATE_W / PLATE_H}
>
	<img
		src={plateSrc(id, 'lit', 1912)}
		srcset="{plateSrc(id, 'lit', 1912)} 1912w, {plateSrc(id, 'lit', 2864)} 2864w"
		{sizes}
		width={PLATE_W}
		height={PLATE_H}
		{alt}
		loading={eager ? 'eager' : 'lazy'}
		fetchpriority={eager ? 'high' : 'auto'}
		decoding="async"
	/>
</span>

<style>
	.crop {
		/* --r: width over height of the window, set by the container. */
		--s: max(calc(1 / var(--fw)), calc(var(--ar) / (var(--r, 1.7701) * var(--fh))));
		position: relative;
		display: block;
		width: 100%;
		aspect-ratio: var(--r, 1.7701);
		overflow: hidden;
		background: #191615;
	}
	img {
		position: absolute;
		left: clamp(calc((1 - var(--s)) * 100%), calc((0.5 - var(--s) * var(--cx)) * 100%), 0%);
		top: clamp(
			calc((1 - var(--s) * var(--r, 1.7701) / var(--ar)) * 100%),
			calc((0.5 - var(--s) * var(--cy) * var(--r, 1.7701) / var(--ar)) * 100%),
			0%
		);
		display: block;
		width: calc(var(--s) * 100%);
		max-width: none;
		height: auto;
	}
</style>
