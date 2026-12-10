<script lang="ts">
	// The notices: administrative lines without photographs, each with its state in front. A line
	// opens to its text. The first one is the way to apply, and every "지원 안내" on the page leads to
	// it; arriving there opens it.
	import type { Attachment } from 'svelte/attachments';
	import { NOTICES, STATUS, day } from './copy.js';

	const openTarget: Attachment<HTMLElement> = (list) => {
		const open = () => {
			const id = location.hash.slice(1);
			if (!id) return;
			const row = list.querySelector<HTMLDetailsElement>(`details[id="${CSS.escape(id)}"]`);
			if (row) row.open = true;
		};
		open();
		addEventListener('hashchange', open);
		return () => removeEventListener('hashchange', open);
	};
</script>

<section class="notices" id="notice" aria-labelledby="mz-notice">
	<div class="mz-wrap">
		<div class="mz-ground cols">
			<div class="say">
				<h2 class="mz-h2" id="mz-notice">{NOTICES.title}</h2>
				<p>{NOTICES.body}</p>
			</div>
			<div class="list" {@attach openTarget}>
				{#each NOTICES.list as n, i (n.id)}
					<details id={n.id} open={i === 0}>
						<summary>
							<span class="state {n.status}">{STATUS[n.status]}</span>
							<span class="kind">{n.kind}</span>
							<span class="title">{n.title}</span>
							<time datetime={n.date}>{day(n.date)}</time>
							<span class="sign" aria-hidden="true"></span>
						</summary>
						<p class="text">{n.body}</p>
					</details>
				{/each}
			</div>
		</div>
	</div>
</section>

<style>
	.notices {
		padding-bottom: 128px;
	}

	.cols {
		display: grid;
		grid-template-columns: minmax(0, 4fr) minmax(0, 8fr);
		column-gap: 40px;
		padding-top: 30px;
	}

	.say p {
		margin-top: 18px;
		color: var(--ink-2);
		max-width: 24em;
	}

	details {
		border-bottom: 1px solid var(--rule);
	}

	details:first-child {
		border-top: 1px solid var(--ink);
	}

	summary {
		display: grid;
		grid-template-columns: 76px 52px minmax(0, 1fr) auto 18px;
		align-items: center;
		column-gap: 16px;
		padding: 17px 0;
		cursor: pointer;
		list-style: none;
	}

	summary::-webkit-details-marker {
		display: none;
	}

	.state {
		justify-self: start;
		padding: 3px 9px;
		font-size: 13px;
		font-weight: 500;
		line-height: 1.5;
		white-space: nowrap;
	}

	.state.open {
		background: var(--pink);
	}

	.state.soon,
	.state.info {
		box-shadow: inset 0 0 0 1px var(--ink);
	}

	.state.closed {
		background: var(--wash);
		color: var(--ink-2);
	}

	.kind {
		font-size: 14px;
		color: var(--ink-2);
	}

	.title {
		font-family: var(--serif);
		font-weight: 600;
		font-size: 19px;
		letter-spacing: -0.03em;
		line-height: 1.45;
	}

	summary:hover .title {
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.25em;
	}

	time {
		font-size: 13px;
		color: var(--ink-2);
		font-variant-numeric: tabular-nums;
	}

	/* Open or shut: a plus that loses its upright. */
	.sign {
		position: relative;
		width: 14px;
		height: 14px;
		justify-self: end;
	}

	.sign::before,
	.sign::after {
		content: '';
		position: absolute;
		background: var(--ink);
		inset: 6px 0;
		transition: transform 0.25s;
	}

	.sign::after {
		transform: rotate(90deg);
	}

	details[open] .sign::after {
		transform: rotate(0deg);
	}

	.text {
		padding: 0 34px 22px 160px;
		max-width: 52em;
		color: var(--ink);
		font-size: 15px;
		line-height: 1.8;
	}

	details:target .title {
		background: linear-gradient(var(--pink-pale), var(--pink-pale)) 0 100% / 100% 45% no-repeat;
	}

	@media (max-width: 1100px) {
		.cols {
			grid-template-columns: minmax(0, 1fr);
			row-gap: 32px;
		}
	}

	@media (max-width: 760px) {
		.notices {
			padding-bottom: 80px;
		}

		.cols {
			padding-top: 22px;
			row-gap: 24px;
		}

		summary {
			grid-template-columns: auto auto minmax(0, 1fr) 16px;
			grid-template-areas:
				'state kind date sign'
				'title title title title';
			row-gap: 8px;
			column-gap: 10px;
			padding: 15px 0;
		}

		.state {
			grid-area: state;
		}

		.kind {
			grid-area: kind;
			font-size: 13px;
		}

		time {
			grid-area: date;
		}

		.sign {
			grid-area: sign;
		}

		.title {
			grid-area: title;
			font-size: 18px;
		}

		.text {
			padding: 0 0 18px;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.sign::before,
		.sign::after {
			transition: none;
		}
	}
</style>
