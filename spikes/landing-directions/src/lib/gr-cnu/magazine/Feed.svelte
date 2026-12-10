<script lang="ts">
	// The activity records: photographs the operators post, each at its own proportion, standing in
	// rows on a common line the way the pieces stood on the ground. Under every photograph the same
	// three things in the same order: the kind, the date, one or two sentences. A record opens large.
	import { onMount, tick } from 'svelte';
	import { FEED, day, type Entry } from './copy.js';
	import { PHOTOS, media } from './media.js';

	const FIRST = 10; // how many a narrow screen shows before it is asked for more
	let all = $state(false);
	let shown = $state<Entry | null>(null);
	let sheet = $state<HTMLDialogElement>();
	let rows = $state<HTMLElement>();

	const show = (r: Entry) => {
		shown = r;
		sheet?.showModal();
	};

	// A piece of the cover can lead to a record a narrow screen has not shown yet: show them all,
	// then go to it.
	const sought = async () => {
		let id = location.hash.slice(1);
		try {
			id = decodeURIComponent(id);
		} catch {
			// not a fragment of this page
		}
		const i = FEED.records.findIndex((r) => r.id === id);
		if (i < FIRST || all) return;
		// On a wide screen every record already stands, and the browser has gone to it (or back to
		// where the visitor was): only a folded one needs fetching out.
		const folded = rows?.children[i] instanceof HTMLElement && getComputedStyle(rows.children[i]).display === 'none';
		all = true;
		if (!folded) return;
		await tick();
		document.getElementById(id)?.scrollIntoView();
	};
	onMount(() => void sought());
</script>

<svelte:window onhashchange={sought} />

<section class="feed" id="feed" aria-labelledby="mz-feed">
	<div class="mz-wrap">
		<div class="mz-ground top">
			<h2 class="mz-h2" id="mz-feed">{FEED.title}</h2>
			<p class="say">{FEED.body}</p>
		</div>
		<ul class="rows" class:all bind:this={rows}>
			{#each FEED.records as r, i (r.id)}
				{@const p = PHOTOS[r.photo]}
				<li class="rec" class:late={i >= FIRST} id={r.id}>
					<button class="shot" type="button" aria-haspopup="dialog" onclick={() => show(r)}>
						<span class="mz-frame" data-arrive={i % 5} style="aspect-ratio:{p.w}/{p.h}">
							<img src={media(`${r.photo}.webp`)} alt={p.alt} width={p.w} height={p.h} loading="lazy" decoding="async" />
						</span>
					</button>
					<div class="words">
						<p class="mz-meta"><b>{r.kind}</b><time datetime={r.date}>{day(r.date)}</time></p>
						<p class="text">{r.text}</p>
					</div>
				</li>
			{/each}
		</ul>
		{#if !all}
			<p class="more"><button type="button" class="mz-link" onclick={() => (all = true)}>기록 더 보기</button></p>
		{/if}
	</div>
</section>

<dialog class="sheet" bind:this={sheet} aria-label="활동 기록" onclose={() => (shown = null)}>
	{#if shown}
		{@const p = PHOTOS[shown.photo]}
		<button class="veil" type="button" tabindex="-1" aria-label="닫기" onclick={() => sheet?.close()}></button>
		<figure class="card" style="--ratio:{p.w / p.h}">
			<img src={media(`${shown.photo}.webp`)} alt={p.alt} width={p.w} height={p.h} />
			<figcaption>
				<p class="mz-meta"><b>{shown.kind}</b><time datetime={shown.date}>{day(shown.date)}</time></p>
				<p class="text">{shown.text}</p>
				<form method="dialog"><button class="mz-link">닫기</button></form>
			</figcaption>
		</figure>
	{/if}
</dialog>

<style>
	.feed {
		padding-bottom: 120px;
	}

	.top {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 16px 40px;
		flex-wrap: wrap;
		padding-top: 26px;
		margin-bottom: 56px;
	}

	.say {
		color: var(--ink-2);
		font-size: 15px;
	}

	/* Each record is two rows of the list's grid, so every photograph in a row ends on one line and
	   every caption starts on it. */
	.rows {
		display: grid;
		grid-template-columns: repeat(5, minmax(0, 1fr));
		column-gap: 24px;
		row-gap: 56px;
	}

	.rec {
		display: grid;
		grid-row: span 2;
		grid-template-rows: subgrid;
		row-gap: 0;
	}

	.shot {
		align-self: end;
		display: block;
		width: 100%;
		padding: 0;
		border: 0;
		background: none;
		cursor: zoom-in;
	}

	.shot .mz-frame {
		width: 100%;
	}

	.shot:hover .mz-frame {
		outline: 2px solid var(--pink);
		outline-offset: 2px;
	}

	.words {
		border-top: 1px solid var(--ink);
		margin-top: 10px;
		padding-top: 9px;
	}

	.text {
		margin-top: 5px;
		font-size: 14px;
		line-height: 1.65;
	}

	.more {
		display: none;
	}

	.more button {
		font: inherit;
		font-weight: 500;
		color: inherit;
		background: none;
		border: 0;
		padding: 12px 0;
		cursor: pointer;
	}

	/* A record opened large. */
	.sheet {
		position: fixed;
		inset: 0;
		width: 100%;
		height: 100%;
		max-width: none;
		max-height: none;
		margin: 0;
		padding: 24px;
		border: 0;
		background: none;
		color: var(--ink);
	}

	.sheet[open] {
		display: grid;
		place-items: center;
	}

	.sheet::backdrop {
		background: rgb(20 20 20 / 0.72);
	}

	.veil {
		position: absolute;
		inset: 0;
		border: 0;
		background: none;
		cursor: zoom-out;
	}

	.card {
		position: relative;
		display: grid;
		grid-template-columns: auto minmax(220px, 300px);
		max-width: min(1040px, 100%);
		max-height: 100%;
		background: var(--paper);
	}

	.card img {
		height: min(78vh, 720px);
		width: auto;
		max-width: min(62vw, 720px);
		aspect-ratio: var(--ratio);
		object-fit: cover;
	}

	.card figcaption {
		display: flex;
		flex-direction: column;
		padding: 26px 26px 20px;
	}

	.card .text {
		margin-top: 10px;
		font-family: var(--serif);
		font-weight: 600;
		font-size: 19px;
		line-height: 1.6;
		letter-spacing: -0.02em;
	}

	.card form {
		margin-top: auto;
		padding-top: 24px;
	}

	.card form button {
		font: inherit;
		font-weight: 500;
		color: inherit;
		background: none;
		border: 0;
		padding: 8px 0;
		cursor: pointer;
	}

	@media (max-width: 1100px) {
		.rows {
			grid-template-columns: repeat(4, minmax(0, 1fr));
			column-gap: 20px;
			row-gap: 44px;
		}
	}

	@media (max-width: 760px) {
		.feed {
			padding-bottom: 76px;
		}

		.top {
			padding-top: 20px;
			margin-bottom: 32px;
		}

		.rows {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			column-gap: 14px;
			row-gap: 36px;
		}

		.rows:not(.all) .late {
			display: none;
		}

		.text {
			font-size: 13.5px;
		}

		.more {
			display: block;
			margin-top: 28px;
			text-align: center;
		}

		.sheet {
			padding: 14px;
		}

		.card {
			grid-template-columns: minmax(0, 1fr);
			overflow-y: auto;
		}

		.card img {
			width: 100%;
			height: auto;
			max-width: none;
			max-height: 62vh;
		}

		.card figcaption {
			padding: 16px 18px 12px;
		}

		.card .text {
			font-size: 17px;
		}

		.card form {
			padding-top: 12px;
		}
	}
</style>
