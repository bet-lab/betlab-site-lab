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
	import { getBand, hand, HERE, moves, NAME, pageOf, ROLE, tonesOf } from './state.svelte.js';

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

	// Which row is open. Each hand keeps its own row: the row under the mouse, the row the keyboard has
	// reached, the row where the last touch was lifted, the row come back to from a profile. The hand
	// used last leads and its row is open. Between the mouse and the keyboard, if the one leading points
	// at no row, the other's row stands in; a touch lifted off the rows leaves none open. A row come back
	// to, or a touch's row, stays open until another hand is used.
	type Hand = 'mouse' | 'key' | 'touch' | 'back';
	let hovered = $state<string | null>(null);
	/** reached with the keyboard (a focus given by a pointer does not count) */
	let keyed = $state<string | null>(null);
	/** where the last touch was lifted: the row under that finger, or none */
	let touched = $state<string | null>(null);
	/** the row come back to from a profile by a pointer */
	let back = $state<string | null>(null);
	/** while a touch leads, the row its latest finger came down on */
	let pressed = $state<string | null>(null);
	let lead = $state<Hand>('mouse');
	const active = $derived.by(() => {
		if (lead === 'back') return back;
		if (lead === 'touch') return pressed ?? touched;
		if (lead === 'key') return keyed ?? hovered;
		return hovered ?? keyed;
	});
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

	// The mouse is used when it really moves (more than a hair from where it stood when another hand
	// took over, or by itself if it has not been seen yet: the browser also reports a mouse standing
	// still when the page changes under it) or presses. A key is used when it moves the focus, in the
	// list or out of it. One touch runs from the first finger (or pen) down to the last one up, wherever
	// they are: a finger on a row leads at once; a finger lifted (not turned into a scroll) leaves the row
	// under it open, or none; if every finger turned into a scroll, the hand that led before leads again.
	// If another hand is used during a touch, that touch no longer leads, whatever its fingers do until
	// it ends.
	/** where the mouse stood when another hand took over (none: not seen yet) */
	let anchor: { x: number; y: number } | null = null;
	const still = () => (Number.isNaN(hand.x) ? null : { x: hand.x, y: hand.y });
	/** the fingers (and pens) down now: what each is, and the row it came down on */
	const touches = new Map<number, { type: string; row: string | null }>();
	let touch: { was: Hand; done: boolean; lost: boolean } | null = null;
	const take = (to: Hand) => {
		lead = to;
		if (to !== 'touch') {
			if (touch) touch.lost = true;
			pressed = null;
		}
		if (to !== 'mouse') anchor = still();
	};
	const rowOf = (el: EventTarget | null) =>
		el instanceof Element ? (el.closest('[data-pb-row]') as HTMLElement | null)?.dataset.pbRow ?? null : null;

	$effect(() => {
		const move = (e: PointerEvent) => {
			if (e.pointerType !== 'mouse' || (lead === 'mouse' && !touch)) return;
			const at = { x: e.clientX, y: e.clientY };
			if (!anchor && !e.movementX && !e.movementY) anchor = at;
			else if (!anchor || Math.hypot(at.x - anchor.x, at.y - anchor.y) > 3) {
				anchor = at;
				from = at;
				take('mouse');
			}
		};
		const down = (e: PointerEvent) => {
			const at = { x: e.clientX, y: e.clientY };
			if (e.pointerType === 'mouse') {
				from = at;
				take('mouse');
				return;
			}
			// a first finger (or pen) clears the ones of its kind whose end never came; with none left, a
			// touch begins
			if (e.isPrimary) for (const [id, f] of touches) if (f.type === e.pointerType) touches.delete(id);
			if (!touches.size) touch = null;
			if (!touch) {
				touch = { was: lead, done: false, lost: false };
				anchor = still();
			}
			const slug = rowOf(e.target);
			touches.set(e.pointerId, { type: e.pointerType, row: slug });
			if (touch.lost || !slug) return;
			from = at;
			pressed = slug;
			take('touch');
		};
		// a finger lifted (`done`) or turned into a scroll
		const up = (done: boolean) => (e: PointerEvent) => {
			if (e.pointerType === 'mouse' || !touch || !touches.has(e.pointerId)) return;
			touches.delete(e.pointerId);
			if (!touch.lost) {
				if (done) {
					// the row under the finger where it left the glass (a finger keeps the row it came down on
					// as its target, wherever it goes)
					touch.done = true;
					touched = rowOf(document.elementFromPoint(e.clientX, e.clientY));
				}
				pressed = [...touches.values()].findLast((f) => f.row)?.row ?? null;
				// no finger on a row and none lifted yet: what was open before the touch shows meanwhile
				lead = pressed || touch.done ? 'touch' : touch.was;
			}
			if (!touches.size) finish();
		};
		// the last finger is up: the touch is over
		const finish = () => {
			if (!touch) return;
			const link = keyed ? els[keyed]?.link : undefined;
			if (!touch.lost && !touch.done && touch.was === 'key' && link) {
				// every finger scrolled: as it was, with the focus back on the keyboard's row if a finger moved it
				lead = 'key';
				if (document.activeElement !== link) link.focus({ preventScroll: true });
			} else {
				if (!touch.lost && !touch.done) lead = touch.was;
				// a focus a finger moved during the touch stays where it went: the keyboard's row is let go
				if (link && document.activeElement !== link) keyed = null;
			}
			touch = null;
		};
		const lift = up(true);
		const cancel = up(false);
		// the window loses the input (another window, another app): the ends of the fingers and pens down
		// may never come, so the touch ends here as if they had all scrolled
		const lose = () => {
			if (!touch) return;
			touches.clear();
			if (!touch.lost) {
				pressed = null;
				lead = touch.done ? 'touch' : touch.was;
			}
			finish();
		};
		const focusin = (e: FocusEvent) => {
			if (!moves.byKey) return;
			from = undefined;
			keyed = rowOf(e.target);
			take('key');
		};
		addEventListener('pointermove', move, true);
		addEventListener('pointerdown', down, true);
		addEventListener('pointerup', lift, true);
		addEventListener('pointercancel', cancel, true);
		document.addEventListener('focusin', focusin, true);
		addEventListener('blur', lose);
		return () => {
			removeEventListener('blur', lose);
			removeEventListener('pointermove', move, true);
			removeEventListener('pointerdown', down, true);
			removeEventListener('pointerup', lift, true);
			removeEventListener('pointercancel', cancel, true);
			document.removeEventListener('focusin', focusin, true);
		};
	});

	// the mouse's row is the row under it, whichever hand leads
	const enter = (slug: string) => (e: PointerEvent) => {
		if (e.pointerType !== 'mouse') return;
		hovered = slug;
		from = { x: e.clientX, y: e.clientY };
	};
	const leave = (slug: string) => (e: PointerEvent) => {
		if (e.pointerType === 'mouse' && hovered === slug) hovered = null;
	};
	// the keyboard's row is let go when the focus leaves it, except for a focus a finger moved during a
	// touch: if that touch turns into a scroll, the keyboard's row is open again
	const blur = (slug: string) => () => {
		if (keyed === slug && !(touches.size && !moves.byKey)) keyed = null;
	};

	// Back from a profile by its link, the list is where it was left and that person's row open: from
	// the keyboard the focus is on their name, from a pointer the row stays open until another hand is
	// used (the mouse moves, a key moves the focus, a finger touches). If the reader went on from profile
	// to profile (or came to a profile directly), that row may not be where the list was left: then the
	// list moves just enough to show it under the header. Through the browser's history the list is put
	// back where the browser kept it, and the row is only taken up if it is there to see.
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
		else {
			back = left.slug;
			take('back');
		}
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
