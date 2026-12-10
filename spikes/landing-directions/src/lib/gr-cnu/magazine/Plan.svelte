<script lang="ts">
	// The building of the cover, drawn small in flat squares, as the legend of the course: the part
	// a field works on is pink, the parts already worked on stay pale, the rest is still ink.
	// Step 0 reads the whole building (every cell outlined); the last step leaves all of it mended.
	import { COURSE, type Part } from './copy.js';
	import { WIDE } from './media.js';

	let { step, label }: { step: number; label?: string } = $props();

	type Kind = Exclude<Part, 'all'>;
	const kindOf: { [ch: string]: Kind | undefined } = { X: 'wall', S: 'wall', T: 'plant', w: 'window', p: 'roof' };

	// The elevation, with one more cell on the ground beside it: the outdoor unit.
	const plan = [...WIDE.map((row) => row + '..')];
	plan[plan.length - 1] = WIDE[WIDE.length - 1] + '.u';
	const drawn = plan.flatMap((row, r) =>
		[...row].flatMap((ch, c) => {
			const kind = ch === 'u' ? 'plant' : kindOf[ch];
			return kind ? [{ r: r + 1, c: c + 1, kind, unit: ch === 'u' }] : [];
		})
	);

	const lit = (i: number, kind: Kind) => (COURSE.fields[i].lit as readonly Part[]).includes(kind);
	const state = (kind: Kind) => {
		if (step === 0) return 'scan';
		if (lit(step, kind)) return 'now';
		for (let i = 1; i < step; i++) if (lit(i, kind)) return 'done';
		return 'todo';
	};
</script>

<div class="plan" role="img" aria-label={label} aria-hidden={label ? undefined : 'true'} style="--cols:{plan[0].length};--rows:{plan.length}">
	{#each drawn as cell (`${cell.r}-${cell.c}`)}
		<i class="{cell.kind} {state(cell.kind)}" class:unit={cell.unit} style="grid-row:{cell.r};grid-column:{cell.c}"></i>
	{/each}
</div>

<style>
	.plan {
		--u: var(--cell, 20px);
		--gap: max(1px, calc(var(--u) * 0.09));
		display: grid;
		grid-template-columns: repeat(var(--cols), var(--u));
		grid-template-rows: repeat(var(--rows), var(--u));
		gap: var(--gap);
		width: max-content;
	}

	i {
		display: block;
		background: var(--ink);
		transition:
			background-color 0.45s,
			box-shadow 0.45s,
			opacity 0.45s;
	}

	.window.todo {
		background: transparent;
	}

	.plant.todo {
		background: #b9b9b9;
	}

	.roof.todo {
		opacity: 0;
	}

	.scan {
		box-shadow: inset 0 0 0 max(1px, calc(var(--u) * 0.09)) var(--pink);
	}

	.window.scan {
		background: transparent;
	}

	.plant.scan {
		background: #b9b9b9;
	}

	.roof.scan {
		opacity: 0;
	}

	.done {
		background: #f9b9cb;
	}

	.now {
		background: var(--pink);
	}

	/* The roof panel is a low slab tilted to the sun; the outdoor unit is a low box on the ground. */
	.roof {
		clip-path: polygon(0 74%, 100% 48%, 100% 74%, 0 100%);
	}

	.unit {
		align-self: end;
		height: 68%;
	}

	@media (prefers-reduced-motion: reduce) {
		i {
			transition: none;
		}
	}
</style>
