<script lang="ts">
	// How to reach the lab: the address to write to, the number to call, the place to visit. The page of
	// each way to write and the page where one is chosen both hold it.
	import { t } from '#lib/site/copy.js';
	import { contact } from '#lib/site/facts.js';
	import Mail from '#lib/site/Mail.svelte';
	import { getSite } from './context.js';

	const site = getSite();
	const lang = $derived(site.lang);
</script>

<dl class="reach">
	<div id="e2-mail">
		<dt>{t.email[lang]}</dt>
		<dd><Mail class="link" /></dd>
	</div>
	<div>
		<dt>{t.phone[lang]}</dt>
		<dd><a class="link" href="tel:{contact.phone}">{contact.phone}</a></dd>
	</div>
	<div>
		<dt>{t.visit[lang]}</dt>
		<!-- A line breaks only between the parts of the name or the address, never inside one. -->
		<dd>
			{#if lang === 'en'}
				{#each contact.placeParts as part, i (part)}{i ? ' ' : ''}<span class="unit">{part}</span>{/each}
			{:else}
				{t.footLine[lang]}
			{/if}<br />
			<span lang="en">{#each contact.addressParts as part, i (part)}{i ? ' ' : ''}<span class="unit">{part}</span>{/each}</span>
		</dd>
	</div>
</dl>

<style>
	dl {
		display: grid;
		gap: 14px;
		font-size: 15.5px;
		line-height: 1.5;
	}
	dt {
		font-size: 14px;
		color: var(--ink-2);
	}
	.unit {
		white-space: nowrap;
	}
	/* where the button leads before the page runs (Mail's `before`): the row stands below the head line and its fade below */
	#e2-mail {
		scroll-margin-top: calc(var(--head) + 40px);
	}
	/* without boxes (?box=), a window with the room for it sets the place beside the address and the number */
	@media (min-width: 600px) and (max-width: 900px) {
		:global(:root[data-e2-box]) dl {
			grid-template: auto 1fr / repeat(2, minmax(0, 1fr));
			gap: 14px;
		}
		:global(:root[data-e2-box]) dl > :last-child {
			grid-area: 1 / 2 / span 2;
		}
	}
</style>
