<script lang="ts">
	// The questions in their four groups, each opening on its answer and the pages that answer it further. They open without
	// script. What is opened, shut and pointed at is told to the room beside them (Stage.svelte), and what is pointed at or
	// pressed there comes back here.
	import { tick } from 'svelte';
	import { LOCATION } from '../pages.js';
	import { to } from '../site.js';
	import { GROUPS } from './copy.js';
	import type { Thing } from './space.js';

	let {
		pointed,
		onask,
		onleave,
		onpoint
	}: {
		/** What is pointed at in the room. */
		pointed: Thing | null;
		/** A question was opened; `there`: it was open when the page came. */
		onask: (t: Thing, there?: boolean) => void;
		onleave: (t: Thing) => void;
		onpoint: (t: Thing | null) => void;
	} = $props();

	const rows = $state({} as Record<Thing, HTMLDetailsElement>);

	/** Its thing was pressed in the room: the question opens there, or shuts. */
	export async function press(t: Thing) {
		const row = rows[t];
		row.open = !row.open;
		if (!row.open) return;
		await tick();
		row.querySelector('summary')!.focus({ preventScroll: true });
		row.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
	}

	// a reader may have opened some before the page woke
	$effect(() => {
		for (const { of } of GROUPS) for (const { thing } of of) if (rows[thing].open) onask(thing, true);
	});

	/** A dot between two names stays with the first: no line begins with it. */
	const dots = (s: string) => s.replaceAll(' · ', '\u00a0· ');
	const near = (t: Thing | null) => (e: PointerEvent) => e.pointerType !== 'touch' && onpoint(t);
</script>

{#each GROUPS as g, i (g.name)}
	<section aria-labelledby="faq-{i}">
		<h2 id="faq-{i}">{g.name}</h2>
		<ul>
			{#each g.of as q (q.q)}
				<li>
					<details bind:this={rows[q.thing]} ontoggle={(e) => (e.currentTarget.open ? onask(q.thing) : onleave(q.thing))}>
						<summary
							class:lit={pointed === q.thing}
							onpointerenter={near(q.thing)}
							onpointerleave={near(null)}
							onfocus={(e) => e.currentTarget.matches(':focus-visible') && onpoint(q.thing)}
							onblur={() => onpoint(null)}
						>
							<span class="q">{q.q}</span><span class="mark" aria-hidden="true"></span>
						</summary>
						<div class="a">
							{#each q.a as a (a)}<p>{dots(a)}</p>{/each}
							<div class="actions">
								{#each q.actions as action (action.path)}
									<a class="under" href={to(action.path)}>{action.label}</a>
								{/each}
							</div>
						</div>
					</details>
				</li>
			{/each}
		</ul>
	</section>
{/each}
<p class="other">다른 질문은 <a class="under" href="mailto:{LOCATION.mail}">{LOCATION.mail}</a></p>

<style>
	section {
		display: grid;
		grid-template-columns: 80px minmax(0, 1fr);
		column-gap: clamp(10px, 1.6vw, 24px);
		border-top: 1px solid var(--paper-ink-3);
	}
	h2 {
		padding-top: 12px;
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		letter-spacing: 0;
		line-height: 1.6;
		color: var(--lamp-deep);
	}
	ul {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	li + li {
		border-top: 1px solid var(--paper-rule);
	}
	/* what is gone to is not left under the head of the page, nor under the room */
	details,
	summary,
	a {
		scroll-margin: calc(var(--head-h) + var(--stay, 0px) + 16px) 0 16px;
	}
	summary {
		display: grid;
		grid-template-columns: minmax(0, 1fr) 13px;
		gap: 16px;
		align-items: center;
		min-height: 45px;
		padding: 9px 0;
		box-sizing: border-box;
		cursor: pointer;
		list-style: none;
	}
	summary::-webkit-details-marker {
		display: none;
	}
	.q {
		font-size: 17px;
		font-weight: var(--fw-item);
		letter-spacing: -0.012em;
		line-height: 1.5;
		text-wrap: balance;
		text-decoration: underline transparent 1px;
		text-underline-offset: 0.3em;
		transition: text-decoration-color 160ms ease;
	}
	summary:hover .q,
	.lit .q {
		text-decoration-color: var(--lamp-deep);
	}
	/* open and shut: a pencil cross that loses its upright */
	.mark {
		position: relative;
		width: 13px;
		height: 13px;
	}
	.mark::before,
	.mark::after {
		content: '';
		position: absolute;
		left: 0;
		top: 6px;
		width: 13px;
		height: 1px;
		background: var(--paper-ink);
		transition: transform 200ms ease;
	}
	.mark::after {
		transform: rotate(90deg);
	}
	details[open] .mark::after {
		transform: rotate(0deg);
	}
	.a {
		padding: 0 0 14px;
		color: var(--paper-ink-2);
	}
	.a p + p {
		margin-top: 8px;
	}
	.actions {
		display: flex;
		flex-wrap: wrap;
		column-gap: 24px;
		margin-top: 2px;
	}
	.actions a {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: var(--paper-ink);
	}
	.other {
		padding-top: 12px;
		border-top: 1px solid var(--paper-ink-3);
		font-size: var(--fs-small);
		line-height: 1.6;
		color: var(--paper-ink-2);
	}
	.other a {
		display: inline-block;
		padding-block: 8px;
		color: var(--paper-ink);
		font-weight: var(--fw-ui);
	}
	/* the answer opens where the browser can grow a box to the height of its words */
	@supports (interpolate-size: allow-keywords) {
		@media (prefers-reduced-motion: no-preference) {
			details {
				interpolate-size: allow-keywords;
			}
			details::details-content {
				block-size: 0;
				overflow-y: clip;
				transition: block-size 320ms cubic-bezier(0.3, 0, 0.2, 1), content-visibility 320ms allow-discrete;
			}
			details[open]::details-content {
				block-size: auto;
			}
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.q,
		.mark::after {
			transition: none;
		}
	}
	@media (max-width: 639px) {
		section {
			grid-template-columns: minmax(0, 1fr);
			padding-bottom: 14px;
		}
		h2 {
			padding-bottom: 2px;
		}
		summary {
			min-height: 48px;
		}
	}
</style>
