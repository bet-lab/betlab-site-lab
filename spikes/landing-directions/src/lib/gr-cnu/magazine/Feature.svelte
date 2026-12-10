<script lang="ts">
	// The course, written as the magazine's feature: a long article in five parts that follows the
	// order the work itself takes. Beside it stands the building of the cover drawn small, and the
	// part each passage works on is the part that turns pink. A table of the five cuts in midway.
	import type { Attachment } from 'svelte/attachments';
	import Plan from './Plan.svelte';
	import { COURSE } from './copy.js';
	import { PHOTOS, media } from './media.js';

	const fields = COURSE.fields;
	const lead = PHOTOS.c0;
	const CUT = 2; // the table comes after this passage

	let active = $state(0);

	// The passage crossing the upper middle of the screen is the one the drawing shows.
	const follow: Attachment<HTMLElement> = (body) => {
		const seen = new IntersectionObserver(
			(entries) => {
				for (const e of entries) if (e.isIntersecting) active = Number((e.target as HTMLElement).dataset.part);
			},
			{ rootMargin: '-38% 0px -58% 0px' }
		);
		for (const p of body.querySelectorAll<HTMLElement>('[data-part]')) seen.observe(p);
		return () => seen.disconnect();
	};
</script>

<section class="feature" id="course" aria-labelledby="mz-course">
	<div class="mz-wrap">
		<div class="mz-ground open">
			<h2 class="mz-h2" id="mz-course">
				{#each COURSE.title as line, i (line)}<span>{i ? ` ${line}` : line}</span>{/each}
			</h2>
			<p class="stand">{COURSE.standfirst}</p>
		</div>

		<figure class="lead">
			<span class="mz-frame" data-arrive style="aspect-ratio:{lead.w}/{lead.h}">
				<img
					src={media('c0-1000.webp')}
					srcset="{media('c0-1000.webp')} 1000w, {media('c0.webp')} {lead.w}w"
					sizes="(max-width: 760px) 100vw, 92vw"
					alt={lead.alt}
					width={lead.w}
					height={lead.h}
					loading="lazy"
					decoding="async"
				/>
			</span>
			<figcaption>{COURSE.leadCaption}</figcaption>
		</figure>

		<div class="run">
			<aside class="rail" aria-label="과정의 다섯 묶음">
				<Plan step={active} />
				<p class="where"><b>{fields[active].name}</b>{fields[active].row.where}</p>
				<ol>
					{#each fields as f, i (f.id)}
						<li><a href="#course-{f.id}" aria-current={i === active ? 'step' : undefined}>{f.name}</a></li>
					{/each}
				</ol>
			</aside>

			<div class="body" {@attach follow}>
				{#each fields as f, i (f.id)}
					<article class="part" class:pictured={f.photo} id="course-{f.id}" data-part={i}>
						<div class="mini">
							<Plan step={i} />
							<p>{f.name}</p>
						</div>
						<div class="prose">
							<h3>{f.title}</h3>
							{#each f.paras as para (para)}<p>{para}</p>{/each}
						</div>
						{#if f.photo}
							{@const p = PHOTOS[f.photo.id]}
							<figure>
								<span class="mz-frame" data-arrive style="aspect-ratio:{p.w}/{p.h}">
									<img
										src={media(`${p.small}.webp`)}
										srcset="{media(`${p.small}.webp`)} 640w, {media(`${f.photo.id}.webp`)} {p.w}w"
										sizes="(max-width: 760px) 100vw, (max-width: 1100px) 92vw, 30vw"
										alt={p.alt}
										width={p.w}
										height={p.h}
										loading="lazy"
										decoding="async"
									/>
								</span>
								<figcaption>{f.photo.caption}</figcaption>
							</figure>
						{/if}
					</article>

					{#if i === CUT}
						<div class="cut">
							<table>
								<caption>{COURSE.tableTitle}</caption>
								<thead>
									<tr>
										{#each COURSE.tableHead as head (head)}<th scope="col">{head}</th>{/each}
									</tr>
								</thead>
								<tbody>
									{#each fields as row, k (row.id)}
										<tr>
											<th scope="row"><span class="key"><Plan step={k} /></span>{row.name}</th>
											<td data-label={COURSE.tableHead[1]}>{row.row.where}</td>
											<td data-label={COURSE.tableHead[2]}>{row.row.tools}</td>
											<td data-label={COURSE.tableHead[3]}>{row.row.leaves}</td>
										</tr>
									{/each}
								</tbody>
							</table>
						</div>
					{/if}
				{/each}
			</div>
		</div>
	</div>
</section>

<style>
	.feature {
		padding-bottom: 128px;
	}

	.open {
		display: grid;
		grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
		column-gap: 40px;
		align-items: end;
		padding-top: 30px;
	}

	.mz-h2 span {
		display: block;
	}

	.stand {
		font-size: 17px;
		line-height: 1.8;
		padding-bottom: 6px;
	}

	.lead {
		margin-top: 52px;
	}

	figcaption {
		margin-top: 10px;
		font-size: 13px;
		line-height: 1.6;
		color: var(--ink-2);
	}

	.run {
		display: grid;
		grid-template-columns: minmax(0, 3fr) minmax(0, 9fr);
		column-gap: 40px;
		margin-top: 88px;
	}

	.rail {
		--cell: clamp(18px, 1.55vw, 23px);
		position: sticky;
		top: calc(var(--head) + 44px);
		align-self: start;
	}

	.where {
		margin-top: 18px;
		display: flex;
		flex-direction: column;
		font-size: 14px;
		color: var(--ink-2);
		min-height: 3.6em;
	}

	.where b {
		font-family: var(--serif);
		font-weight: 700;
		font-size: 22px;
		letter-spacing: -0.03em;
		color: var(--ink);
	}

	.rail ol {
		margin-top: 22px;
		border-top: 1px solid var(--ink);
		max-width: 232px;
	}

	.rail li {
		border-bottom: 1px solid var(--rule);
	}

	.rail li a {
		display: block;
		padding: 9px 0;
		font-size: 15px;
		text-decoration: none;
		color: var(--ink-2);
		transition: color 0.2s;
	}

	.rail li a:hover {
		color: var(--ink);
	}

	.rail li a[aria-current] {
		color: var(--ink);
		font-weight: 500;
		background: linear-gradient(var(--pink), var(--pink)) 100% 50% / 10px 10px no-repeat;
	}

	.part {
		display: grid;
		grid-template-columns: minmax(0, 5fr) minmax(0, 4fr);
		column-gap: 40px;
		align-items: start;
		padding-bottom: 84px;
	}

	.part:last-child {
		padding-bottom: 0;
	}

	.mini {
		display: none;
	}

	h3 {
		font-family: var(--serif);
		font-weight: 700;
		font-size: clamp(22px, 1.9vw, 27px);
		line-height: 1.4;
		letter-spacing: -0.03em;
	}

	.prose p {
		margin-top: 18px;
		font-family: var(--serif);
		font-weight: 400;
		font-size: 17px;
		line-height: 1.9;
		letter-spacing: -0.012em;
	}

	.part figure {
		margin-top: 8px;
	}

	/* The table of the five: it cuts across the article at its full width. */
	.cut {
		margin-bottom: 84px;
		border-top: 3px solid var(--ink);
	}

	table {
		width: 100%;
		border-collapse: collapse;
		font-size: 15px;
		line-height: 1.6;
	}

	caption {
		text-align: left;
		padding: 16px 0 18px;
		font-family: var(--serif);
		font-weight: 700;
		font-size: 20px;
		letter-spacing: -0.03em;
	}

	thead th {
		text-align: left;
		font-weight: 400;
		font-size: 13px;
		color: var(--ink-2);
		padding: 0 16px 10px 0;
		border-bottom: 1px solid var(--ink);
	}

	tbody th,
	td {
		text-align: left;
		vertical-align: middle;
		padding: 14px 16px 14px 0;
		border-bottom: 1px solid var(--rule);
	}

	tbody th {
		font-weight: 500;
		white-space: nowrap;
	}

	.key {
		--cell: 5px;
		display: inline-block;
		vertical-align: middle;
		margin-right: 16px;
	}

	@media (max-width: 1100px) {
		.open {
			grid-template-columns: minmax(0, 1fr);
			row-gap: 22px;
		}

		.run {
			grid-template-columns: minmax(0, 1fr);
			margin-top: 64px;
		}

		.rail {
			display: none;
		}

		.mini {
			--cell: 9px;
			display: flex;
			align-items: flex-end;
			gap: 14px;
			grid-column: 1 / -1;
			margin-bottom: 18px;
			padding-top: 14px;
			border-top: 1px solid var(--ink);
		}

		.mini p {
			font-size: 14px;
			font-weight: 500;
		}
	}

	@media (max-width: 760px) {
		.feature {
			padding-bottom: 80px;
		}

		.open {
			padding-top: 22px;
		}

		.mz-h2 span {
			display: inline;
		}

		.stand {
			font-size: 16px;
		}

		.lead {
			margin-top: 30px;
		}

		.run {
			margin-top: 48px;
		}

		.part {
			grid-template-columns: minmax(0, 1fr);
			padding-bottom: 56px;
		}

		.prose p {
			font-size: 16px;
			line-height: 1.85;
			margin-top: 14px;
		}

		.part figure {
			margin-top: 24px;
		}

		.cut {
			margin-bottom: 56px;
		}

		/* The table becomes five short entries; each cell says what it is. */
		thead {
			position: absolute;
			width: 1px;
			height: 1px;
			overflow: hidden;
			clip-path: inset(50%);
		}

		table,
		caption,
		tbody,
		tr,
		tbody th,
		td {
			display: block;
		}

		tr {
			padding: 14px 0;
			border-bottom: 1px solid var(--rule);
		}

		tbody th,
		td {
			border: 0;
			padding: 0;
		}

		tbody th {
			font-size: 16px;
			margin-bottom: 8px;
		}

		td {
			display: grid;
			grid-template-columns: 88px minmax(0, 1fr);
			font-size: 14px;
			padding: 2px 0;
		}

		td::before {
			content: attr(data-label);
			color: var(--ink-2);
		}
	}
</style>
