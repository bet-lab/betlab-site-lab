<script lang="ts">
	// The building the pieces make. One set of 54 pieces serves two elevations: a wide one of three
	// floors and, on a narrow screen, a tall one of four. Every cell carries both places and the
	// stylesheet picks. Pieces are wall; a dark cell is an old window or the doorway; a pink cell is
	// a place already mended (a new window, a roof panel).
	import { ATLAS, TALL, TILES, WIDE, cells, home, media } from './media.js';
	import { FEED, NEWS } from './copy.js';

	type Props = {
		/** How many window openings are mended, counted from the top floor. */
		mended: number;
		/** Roof panels in place. */
		panels: number;
		/** 'cover' builds itself as the page opens; 'done' builds when it comes into view. */
		mode: 'cover' | 'done';
		label: string;
		/** Tells the page which record a piece under the pointer belongs to. */
		onpick?: (title: string | null) => void;
	};
	let { mended, panels, mode, label, onpick }: Props = $props();

	const wide = cells(WIDE);
	const tall = cells(TALL);
	const of = (kind: string) => ({ wide: wide.filter((c) => c.kind === kind), tall: tall.filter((c) => c.kind === kind) });
	const pieces = of('piece');
	const windows = of('window');
	const roof = of('panel');
	const doors = of('door');

	const titles = new Map<string, string>([
		...NEWS.stories.map((s) => [s.photo, s.title] as [string, string]),
		...FEED.records.map((r) => [r.photo, r.text.split('. ')[0].replace(/\.$/, '')] as [string, string])
	]);
	const titleOf = (photo: string) => titles.get(photo) ?? '과정 소개';

	const place = (w: { r: number; c: number }, t: { r: number; c: number }) =>
		`--r:${w.r + 1};--c:${w.c + 1};--tr:${t.r + 1};--tc:${t.c + 1};`;
	const cut = (k: number) =>
		`background-position:${((k % ATLAS.cols) / (ATLAS.cols - 1)) * 100}% ${(Math.floor(k / ATLAS.cols) / (ATLAS.rows - 1)) * 100}%;`;
	const sheet = `background-image:url(${media(ATLAS.file)});`;
</script>

<div class="building {mode}" role="img" aria-label={label} style="--cols:{WIDE[0].length};--rows:{WIDE.length};--tcols:{TALL[0].length};--trows:{TALL.length}">
	{#each pieces.wide as cell, k (k)}
		{@const [photo, kind] = TILES[k]}
		<a
			class="piece"
			href={home(photo)}
			tabindex="-1"
			aria-hidden="true"
			data-piece={k}
			data-photo={photo}
			data-cut={kind}
			style="{place(cell, pieces.tall[k])}--i:{k};"
			onpointerenter={() => onpick?.(titleOf(photo))}
			onpointerleave={() => onpick?.(null)}
		>
			<i style="{sheet}{cut(k)}"></i>
		</a>
	{/each}
	{#each windows.wide as cell, k (k)}
		<span class="open window" class:new={k < mended} data-mend style="{place(cell, windows.tall[k])}--o:{k};"><b></b></span>
	{/each}
	{#each roof.wide as cell, k (k)}
		{#if k < panels}
			<span class="open panel new" data-mend style="{place(cell, roof.tall[k])}--o:{mended + k};"><b></b></span>
		{/if}
	{/each}
	{#each doors.wide as cell, k (k)}
		<span class="open door" class:top={k === 0} data-mend style={place(cell, doors.tall[k])}><b></b></span>
	{/each}
</div>

<style>
	.building {
		--u: var(--cell, 52px);
		--gap: 4px;
		--old: #383838;
		display: grid;
		grid-template-columns: repeat(var(--cols), var(--u));
		grid-template-rows: repeat(var(--rows), var(--u));
		gap: var(--gap);
		width: max-content;
	}

	.piece,
	.open {
		position: relative;
		grid-row: var(--r);
		grid-column: var(--c);
	}

	.piece {
		display: block;
		will-change: transform;
	}

	.piece i {
		position: absolute;
		inset: 0;
		background-size: 900% 600%;
		background-color: #cfcfcf;
		filter: grayscale(1) contrast(1.06) brightness(0.9);
		transition: filter 0.25s;
	}

	.done .piece i {
		filter: none;
	}

	.piece:hover i {
		filter: none;
	}

	.piece:hover {
		z-index: 2;
		outline: 2px solid var(--pink);
		outline-offset: 1px;
	}

	/* An opening in the wall. Old: a dark pane with its mullion, or the doorway, two cells high.
	   Mended: the pane is pink. A roof panel is a low pink slab, tilted to the sun.
	   The cell is moved by the scroll (flight.ts); the shape inside it has the opening animation. */
	.open b {
		position: absolute;
		inset: 0;
		background: var(--old);
	}

	.new b {
		background: var(--pink);
	}

	.window b::after {
		content: '';
		position: absolute;
		inset: 0 calc(50% - 1px);
		background: var(--paper);
	}

	.door b {
		background: var(--ink);
	}

	.door.top b {
		bottom: calc(-1 * var(--gap));
	}

	.panel b {
		clip-path: polygon(0 74%, 100% 48%, 100% 74%, 0 100%);
	}

	/* Opening: the wall rises floor by floor from the ground with its old windows, then the windows
	   are changed one by one from the top floor down, and the panel is set on the roof. */
	@keyframes mz-rise {
		from {
			opacity: 0;
			transform: translateY(18px);
		}
	}

	@keyframes mz-mend {
		from {
			background-color: var(--old);
		}
	}

	@keyframes mz-set {
		from {
			opacity: 0;
			transform: translateY(40%);
		}
	}

	@media (prefers-reduced-motion: no-preference) {
		.cover .piece i,
		.cover .open b {
			animation: mz-rise 0.5s cubic-bezier(0.2, 0.7, 0.2, 1) both;
			animation-delay: calc((var(--rows) - var(--r)) * 70ms + var(--c) * 14ms);
		}

		.cover .window.new b {
			animation:
				mz-rise 0.5s cubic-bezier(0.2, 0.7, 0.2, 1) both,
				mz-mend 0.45s ease backwards;
			animation-delay:
				calc((var(--rows) - var(--r)) * 70ms + var(--c) * 14ms),
				calc(1.45s + var(--o) * 0.3s);
		}

		.cover .panel b {
			animation: mz-set 0.55s cubic-bezier(0.3, 0.7, 0.2, 1) backwards;
			animation-delay: calc(1.45s + var(--o) * 0.3s);
		}

		/* The closing building waits out of sight and builds when the page reaches it. */
		:global(.mz-on .mz-wait) .done .piece i,
		:global(.mz-on .mz-wait) .done .open b {
			opacity: 0;
		}

		:global(.mz-on .mz-built) .done .piece i,
		:global(.mz-on .mz-built) .done .open b {
			animation: mz-rise 0.55s cubic-bezier(0.2, 0.7, 0.2, 1) both;
			animation-delay: calc((var(--rows) - var(--r)) * 60ms + var(--c) * 12ms);
		}

		:global(.mz-on .mz-built) .done .window.new b {
			animation:
				mz-rise 0.55s cubic-bezier(0.2, 0.7, 0.2, 1) both,
				mz-mend 0.4s ease backwards;
			animation-delay:
				calc((var(--rows) - var(--r)) * 60ms + var(--c) * 12ms),
				calc(0.9s + var(--o) * 0.09s);
		}

		:global(.mz-on .mz-built) .done .panel b {
			animation: mz-set 0.5s cubic-bezier(0.3, 0.7, 0.2, 1) backwards;
			animation-delay: calc(0.9s + var(--o) * 0.09s);
		}
	}

	@media (max-width: 760px) {
		.building {
			--gap: 3px;
			grid-template-columns: repeat(var(--tcols), var(--u));
			grid-template-rows: repeat(var(--trows), var(--u));
		}

		.piece,
		.open {
			grid-row: var(--tr);
			grid-column: var(--tc);
		}
	}

	@media (max-width: 760px) and (prefers-reduced-motion: no-preference) {
		.cover .piece i,
		.cover .open b {
			animation-delay: calc((var(--trows) - var(--tr)) * 60ms + var(--tc) * 14ms);
		}

		.cover .window.new b {
			animation-delay:
				calc((var(--trows) - var(--tr)) * 60ms + var(--tc) * 14ms),
				calc(1.5s + var(--o) * 0.3s);
		}
	}
</style>
