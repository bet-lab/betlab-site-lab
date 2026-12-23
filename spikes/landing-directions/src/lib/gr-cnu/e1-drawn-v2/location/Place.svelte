<script lang="ts">
	// What is said before the building: the floor, the office, the address and the way there.
	import Phrases from '../gr/Phrases.svelte';
	import { LOCATION } from '../pages.js';
	import { PLACE } from './copy.js';
</script>

<h2><span class="end"><Phrases of={PLACE.head} /></span></h2>
<p><Phrases of={PLACE.office} /></p>
<address><Phrases of={LOCATION.address} /></address>
<a class="under" href={PLACE.route.href} target="_blank" rel="noopener noreferrer">{PLACE.route.label}<span class="sr"> (새 창)</span></a>

<style>
	h2 {
		font-size: var(--fs-scene);
		font-weight: var(--fw-scene);
		letter-spacing: var(--ls-head);
		line-height: var(--lh-head);
	}
	.end {
		display: inline-block;
	}
	p {
		margin-top: 10px;
		color: var(--paper-ink-2);
	}
	address {
		margin-top: 2px;
		font-style: normal;
		color: var(--paper-ink-2);
	}
	a {
		display: inline-block;
		margin-top: 14px;
		padding: 6px 0;
		font-weight: var(--fw-item);
		text-decoration-color: var(--lamp-deep);
	}
</style>
