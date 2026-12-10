<script lang="ts">
	// The list: everyone in the lab as one column of names at one size, the group leader among them.
	// A name is the way to that person's page. Beside each name stands the position; pointing at a row
	// (or reaching it with the keyboard) opens it — the research interest and the signs of the research
	// areas come out, the other names step back, and the band of dots slides behind it in the colours
	// of that person's areas (the neutral light for someone without publications).
	import { afterNavigate } from '$app/navigation';
	import { areasOf, people } from '#lib/site/people.js';
	import { topics } from '#lib/site/topics.js';
	import AreaMark from '../AreaMark.svelte';
	import { getSite } from '../context.js';
	import { say } from './copy.js';
	import { getBand, HERE, moves, NAME, pageOf, ROLE, tonesOf } from './state.svelte.js';

	const site = getSite();
	const lang = $derived(site.lang);
	const band = getBand();

	const rows = people.map((p) => ({
		p,
		areas: areasOf(p).map((id) => topics.find((t) => t.id === id)!),
		tones: tonesOf(p)
	}));

	type Els = { name?: HTMLElement; side?: HTMLElement; link?: HTMLAnchorElement };
	const els: Record<string, Els> = $state(Object.fromEntries(people.map((p) => [p.slug, {}])));

	/** the row under a mouse, the row with the focus, the row a finger is on, the row come back to */
	let hovered = $state<string | null>(null);
	let focused = $state<string | null>(null);
	let pressed = $state<string | null>(null);
	let kept = $state<string | null>(null);
	/**
	 * the hand the reader used last. Each row above stays true to its own hand (a mouse resting on a
	 * row still rests there after a finger has scrolled the list); this only says which of them leads,
	 * on a device with a mouse, a keyboard and a touch screen at once.
	 */
	let lead = $state<'mouse' | 'key' | 'touch'>('mouse');
	const active = $derived(
		pressed ?? (lead === 'key' ? focused : null) ?? (lead === 'touch' ? kept : null) ?? hovered ?? focused ?? kept
	);
	let from: { x: number; y: number } | undefined;

	$effect(() => {
		const slug = active;
		const row = rows.find((r) => r.p.slug === slug);
		const e = slug ? els[slug] : undefined;
		if (!row || !e?.name) {
			band.aim = null;
			return;
		}
		// beside the name (a wide window) the band ends before the words; under it (a phone) it runs across
		const beside = !!e.side && e.side.getBoundingClientRect().top < e.name.getBoundingClientRect().bottom - 4;
		band.aim = { el: e.name, end: beside ? e.side : undefined, tones: row.tones, key: row.p.slug, reach: beside ? 0.66 : 0.95, from };
	});

	// One touch runs from the first finger down to the last one up. Before it, what led is put aside, to
	// go back to if every finger of it turns into a scroll; a finger lifted on a row keeps that row.
	/** the fingers down now, and the row each came down on */
	const touches = new Map<number, string>();
	let before: { lead: typeof lead; kept: string | null } | null = null;
	let lifted: string | null = null;

	const enter = (slug: string) => (e: PointerEvent) => {
		if (e.pointerType !== 'mouse') return;
		from = { x: e.clientX, y: e.clientY };
		kept = null;
		hovered = slug;
		lead = 'mouse';
		before = null;
	};
	const leave = (slug: string) => (e: PointerEvent) => {
		if (e.pointerType === 'mouse' && hovered === slug) hovered = null;
	};
	// a finger on a row leads over a row the keyboard left open or a mouse rests on, also after it lifts
	const down = (slug: string) => (e: PointerEvent) => {
		if (e.pointerType === 'mouse') return;
		from = { x: e.clientX, y: e.clientY };
		// the first finger of a touch (a fresh one also clears fingers whose end never came)
		if (e.isPrimary) touches.clear();
		if (!touches.size) {
			before = { lead, kept };
			lifted = null;
		}
		touches.set(e.pointerId, slug);
		kept = null;
		pressed = slug;
		lead = 'touch';
	};
	// A finger lifted (`done`) or turned into a scroll. While others are down the latest of them stays
	// pressed; when the last is up, a row a finger was lifted on stays open like a row come back to, and
	// if every finger scrolled, everything is as it was before the touch.
	const end = (done: boolean) => (e: PointerEvent) => {
		const slug = touches.get(e.pointerId);
		if (e.pointerType === 'mouse' || slug === undefined) return;
		touches.delete(e.pointerId);
		if (done) lifted = slug;
		pressed = [...touches.values()].at(-1) ?? null;
		if (touches.size) return;
		if (lifted) kept = lifted;
		else if (before) ({ lead, kept } = before);
		before = lifted = null;
	};
	const focus = (slug: string) => () => {
		focused = slug;
		// a row reached with the keyboard leads, even while a mouse rests on another or a finger was last on one
		if (moves.byKey) {
			from = undefined;
			kept = pressed = null;
			lead = 'key';
			before = null;
		}
	};
	const blur = (slug: string) => () => {
		if (focused === slug) focused = null;
	};

	// Back from a profile by its link, the list is where it was left and that person's row open: from
	// the keyboard the focus is on their name, from a pointer the row stays open until another is met.
	// If the reader went on from profile to profile (or came to a profile directly), that row may not be
	// where the list was left: then the list moves just enough to show it under the header.
	// Through the browser's history the list is put back where the browser kept it, and the row is only
	// taken up if it is there to see.
	afterNavigate((nav) => {
		const left = pageOf(nav.from?.url.pathname);
		if (left.kind !== 'profile') return;
		const link = els[left.slug]?.link;
		if (!link) return;
		const head = parseFloat(getComputedStyle(link).getPropertyValue('--head')) || 64;
		const shown = () => {
			const r = link.getBoundingClientRect();
			return r.top >= head && r.bottom <= innerHeight;
		};
		if (nav.type === 'popstate') {
			if (!shown()) return;
		} else {
			scrollTo({ top: moves.listY, behavior: 'instant' });
			if (!shown()) {
				// under the header, towards the middle of the window
				const r = link.getBoundingClientRect();
				scrollTo({ top: scrollY + r.top - Math.max(head, (innerHeight - r.height) / 2), behavior: 'instant' });
			}
		}
		if (moves.byKey) link.focus({ preventScroll: true });
		else kept = left.slug;
	});
</script>

<svelte:head>
	<title>People · betlab</title>
</svelte:head>

<section class="wrap head">
	<h1 lang="en">People</h1>
	<p class="lead">
		{#each say.lead[lang] as part, i (part)}{i ? ' ' : ''}<span class="unit">{part}</span>{/each}
	</p>
</section>

<ul class={['wrap list rows', { open: active !== null }]}>
	{#each rows as { p, areas } (p.slug)}
		{@const id = `pb-${p.slug}`}
		<li data-pb-row={p.slug} class={{ on: active === p.slug }}>
			<!-- the link is named by the name and the position; the interest and the areas describe it -->
			<a
				bind:this={els[p.slug].link}
				href={site.to(`${HERE}${p.slug}/`)}
				aria-labelledby="{id}-name {id}-role"
				aria-describedby={[p.interest && `${id}-interest`, areas.length && `${id}-areas`].filter(Boolean).join(' ') || undefined}
				onpointerenter={enter(p.slug)}
				onpointerleave={leave(p.slug)}
				onpointerdown={down(p.slug)}
				onpointerup={end(true)}
				onpointercancel={end(false)}
				onfocus={focus(p.slug)}
				onblur={blur(p.slug)}
			>
				<span
					id="{id}-name"
					class="name"
					lang="en"
					data-pb-name
					bind:this={els[p.slug].name}
					style:view-transition-name={moves.travel === p.slug ? NAME : null}>{p.name}</span
				>
				<span class="side" bind:this={els[p.slug].side}>
					<span id="{id}-role" class="role" lang="en" data-pb-role style:view-transition-name={moves.travel === p.slug ? ROLE : null}
						>{p.role}</span
					>
					{#if p.interest}
						<span id="{id}-interest" class="more interest" lang="en">{p.interest}</span>
					{/if}
					{#if areas.length}
						<span id="{id}-areas" class="more areas" lang="en">
							{#each areas as a (a.id)}
								<span class="area" style:--tone={a.hue}><AreaMark area={a.id} />{a.name}</span>
							{/each}
						</span>
					{/if}
				</span>
			</a>
		</li>
	{/each}
</ul>

<style>
	/* one column for the words beside every name */
	.list {
		--side: clamp(250px, 24vw, 420px);
	}

	.head {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 6px clamp(20px, 2.4vw, 36px);
		padding-top: calc(var(--head) + clamp(26px, 5vh, 60px));
		padding-bottom: clamp(16px, 2.6vh, 30px);
	}
	h1 {
		font-family: var(--display);
		font-size: clamp(30px, 3vw, 44px);
		line-height: 1.05;
		font-weight: 340;
		letter-spacing: -0.024em;
	}
	.lead {
		max-width: none;
		font-size: 16px;
		line-height: 1.5;
		color: var(--ink-2);
	}
	.unit {
		white-space: nowrap;
	}

	/* ---- the names ---- */
	.list li > a {
		position: relative;
		display: grid;
		grid-template-columns: minmax(0, 1fr) var(--side);
		align-items: start;
		gap: 10px clamp(24px, 3vw, 56px);
		padding-block: clamp(10px, 2vh, 26px) clamp(12px, 2.3vh, 30px);
		outline-offset: -2px;
	}
	.name {
		position: relative;
		justify-self: start;
		width: fit-content;
		font-family: var(--display);
		/* as large as the window lets four names stand in it, the same for all */
		font-size: clamp(56px, min(9.2vw, 15.2vh), 188px);
		line-height: 0.94;
		font-weight: 300;
		letter-spacing: -0.042em;
		white-space: nowrap;
		color: var(--ink);
		/* the screen gives way around the letters, as a printer knocks the dots out under type */
		text-shadow:
			0 0 max(0.04em, 3px) var(--bg),
			0 0 max(0.04em, 4px) var(--bg),
			0 0 max(0.12em, 10px) rgb(6 13 22 / 0.8);
		transition: opacity 0.35s var(--ease);
	}
	/* the row that is open: a fine dotted line in the colour of what is chosen draws under its name */
	.name::after {
		content: '';
		position: absolute;
		left: 0.02em;
		right: 0.04em;
		bottom: -0.02em;
		border-bottom: 2px dotted var(--amber);
		clip-path: inset(0 100% 0 0);
		transition: clip-path 0.55s var(--ease);
	}
	.on .name::after {
		clip-path: inset(0 0 0 0);
	}
	/* stepped back, still above 4.5:1 on the ground */
	.open li:not(.on) .name {
		opacity: 0.54;
	}

	.side {
		display: grid;
		align-content: start;
		gap: 8px;
		padding-top: 0.5em;
	}
	.role {
		justify-self: start;
		font-size: 17px;
		line-height: 1.35;
		font-weight: 480;
		color: var(--ink);
	}
	.interest {
		font-size: 15.5px;
		line-height: 1.45;
		color: var(--ink-2);
		text-wrap: pretty;
	}
	.areas {
		display: flex;
		flex-wrap: wrap;
		gap: 6px 16px;
		margin-top: 2px;
		font-size: 14px;
		line-height: 1.3;
		color: var(--ink-2);
	}
	.area {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		white-space: nowrap;
	}
	/* the sign of an area in that area's colour, which is the colour its dots take behind the name */
	.area :global(.mark) {
		color: hsl(var(--tone) 66% 64%);
	}

	/* where a mouse can point, the row opens: the interest and the areas come out of it in turn */
	@media (hover: hover) and (min-width: 701px) {
		.more {
			opacity: 0;
			transform: translateY(-4px);
			transition:
				opacity 0.3s var(--ease),
				transform 0.45s var(--ease);
		}
		.on .more {
			opacity: 1;
			transform: none;
		}
		.on .areas {
			transition-delay: 0.07s;
		}
	}

	/* ---- a narrow window: the words go under the name and stay open ---- */
	@media (max-width: 700px) {
		.head {
			flex-direction: column;
			gap: 8px;
		}
		.list li > a {
			grid-template-columns: 1fr;
			gap: 10px;
			padding-block: 18px 20px;
		}
		.name {
			font-size: clamp(36px, 12.4vw, 64px);
		}
		.side {
			padding-top: 0;
			gap: 6px;
		}
		.role {
			font-size: 16px;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.name,
		.name::after,
		.more {
			transition: none;
		}
	}
</style>
