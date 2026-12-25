<script lang="ts">
	// The grant for what is shown outside the classes: the house of the scene above, half drawn and half built, now hangs in a
	// hall, and people stand before it. The wall is the paper of the page, and the words stand on it beside the picture.
	import Phrases from '../Phrases.svelte';
	import { PLAN } from '../programme.js';
	import { to } from '../site.js';
	import { AWARDS } from './copy.js';
	import { media } from './pictures.js';
</script>

<section class="awards" aria-labelledby="awards-title">
	<div class="words">
		<div>
			<h2 id="awards-title">{AWARDS.name}</h2>
			<p>{#each AWARDS.line as l, i (i)}{i ? ' ' : ''}<span class="ln"><Phrases of={l} /></span>{/each}</p>
		</div>
		<div class="what">
			<ul>
				{#if PLAN}
					{#each PLAN.awards as a (a.name)}<li><span>{a.name}</span><span class="amount">{a.amount}</span></li>{/each}
				{:else}
					{#each AWARDS.of as a (a)}<li>{a}</li>{/each}
				{/if}
			</ul>
			<a class="under" href={to(AWARDS.link.path)}>{AWARDS.link.label}</a>
		</div>
	</div>
	<div class="hall" style:--floor="url({media('d/floor')})">
		<img class="wide" src={media('d/hall')} srcset="{media('d/hall')} 2880w, {media('d/hall-l')} 4320w" sizes="(max-width: 1160px) 170vw, max(100vw, 1102px)" alt={AWARDS.alt} width="2880" height="1620" loading="lazy" decoding="async" />
		<img class="near" src={media('p/hall')} alt={AWARDS.alt} width="1170" height="1070" loading="lazy" decoding="async" />
	</div>
</section>

<style>
	/* `--u` px to a unit of the photograph: 1440 to its width, 810 to its height. The picture on the wall reaches from 517 to 1264
	   across and from 101 to 575 down, and the floor begins at 683 */
	.awards {
		position: relative;
		--u: calc(min(56.25vw, max(620px, 100svh - var(--head-h))) / 810);
		height: calc(810 * var(--u));
		margin-bottom: var(--gap-sec);
		overflow: hidden;
		background: var(--paper);
		color: var(--paper-ink);
		--ring: var(--lamp-deep);
	}
	/* as high as the picture on the wall: the title at its upper edge, what is counted at its lower */
	.words {
		position: absolute;
		z-index: 1;
		left: max(var(--pad), calc((100% - var(--max)) / 2 + var(--pad)));
		right: calc((1440 - 517) * var(--u) + clamp(24px, 3.2vw, 48px));
		top: calc(101 * var(--u) - 0.3 * var(--fs-scene));
		min-height: calc(474 * var(--u) + 0.3 * var(--fs-scene));
		max-width: 26.5em;
		display: flex;
		flex-direction: column;
		justify-content: space-between;
		gap: 16px;
	}
	h2 {
		font-size: var(--fs-scene);
		font-weight: var(--fw-scene);
		letter-spacing: var(--ls-head);
		line-height: var(--lh-head);
	}
	p {
		margin-top: 10px;
		color: var(--paper-ink-2);
	}
	.ln {
		display: block;
	}
	ul {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	li {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		justify-content: space-between;
		column-gap: 12px;
		padding-block: clamp(5px, 0.5vw, 7px);
		border-top: 1px solid rgb(32 37 43 / 0.24);
		font-size: clamp(16px, calc(14px + 0.2vw), 17px);
		font-weight: var(--fw-ui);
		line-height: 1.5;
	}
	.amount {
		font-size: var(--fs-small);
		font-weight: var(--fw-item);
		color: var(--lamp-deep);
	}
	.what a {
		display: inline-block;
		margin-top: 8px;
	}

	.hall {
		position: absolute;
		inset: 0;
	}
	.hall img {
		position: absolute;
		bottom: 0;
		max-width: none;
	}
	.wide {
		right: 0;
		width: calc(1440 * var(--u));
		height: calc(810 * var(--u));
	}
	/* on a wide window the floor goes on to the left, and the wall as it darkens towards it: the same, turned over and over */
	.hall::before {
		content: '';
		position: absolute;
		left: 0;
		right: calc(1440 * var(--u) - 1px);
		bottom: 0;
		height: calc(380 * var(--u));
		background: var(--floor) right bottom / auto 100% repeat-x;
	}
	.near {
		display: none;
	}

	/* narrower: the words above the picture on the wall, and that nearer, in the middle of the page */
	@media (max-width: 1160px) {
		.awards {
			--u: calc(min(100vw / 842, max(300px, 100svh - var(--head-h)) / 770));
			height: auto;
			padding-top: clamp(56px, 9vw, 84px);
		}
		.words {
			position: relative;
			inset: auto;
			min-height: 0;
			max-width: none;
			padding-inline: var(--pad);
			display: grid;
			grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
			gap: 24px clamp(20px, 4vw, 40px);
		}
		.what {
			padding-top: 8px;
		}
		.hall {
			position: relative;
			inset: auto;
			height: calc(770 * var(--u));
		}
		.wide {
			right: auto;
			left: max(50% - 890.5 * var(--u), 100% - 1440 * var(--u));
		}
		.hall::before {
			right: calc(1440 * var(--u) - 1px);
		}
	}
	@media (max-width: 599px) {
		.words {
			grid-template-columns: minmax(0, 1fr);
			gap: 18px;
		}
		.what {
			padding-top: 0;
		}
		li {
			padding-block: 8px;
		}
	}
	@media (max-width: 460px) {
		.wide {
			display: none;
		}
		.near {
			display: block;
			left: calc(50% - 421 * var(--u));
			width: calc(842 * var(--u));
			height: calc(770 * var(--u));
		}
	}
</style>
