<script lang="ts">
	// The day something is on, or the first and the last of its days.
	import { iso } from '../site.js';
	import { until, type Span } from './calendar.js';

	let { of }: { of: Span } = $props();
</script>

<p class="muted num">
	<time datetime={iso(of.from)}>{of.from}</time>{#if of.to}{' '}<span>~ <time datetime={iso(of.to)}>{until(of)}</time></span>{/if}
</p>

<style>
	p > * { white-space: nowrap; }
</style>
